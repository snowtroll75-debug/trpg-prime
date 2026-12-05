/**
 * Rage (Chapter 4 — Invoke Rage / Revoke Rage). Pure logic;
 * rage-workflow.mjs drives the Foundry side.
 *
 * Both actions are unusual in the same way: their AP cost is the
 * *result* of the check, not an input to it ("Action varies"). Every
 * other action in this project spends AP before rolling; these two
 * cannot, so the workflow defers the spend until the degree is known
 * and reads the cost from here.
 *
 * Sparse tables, interpolated and recorded rather than silently
 * assumed (the convention used throughout this project):
 *
 * - Invoke Rage lists no Partial. Success already occupies the slowest
 *   successful entry (3 actions, the cap) and Failure already allows a
 *   re-roll next round, so there is no stated room between them:
 *   Partial is read as Failure. Inventing a "partial rage" would be
 *   inventing a mechanic the rulebook doesn't describe.
 * - Neither action lists a Blunder. Both are read as their Fumble, the
 *   worst stated result, rather than manufacturing something harsher.
 * - Revoke Rage lists no Heroic. Read as at least as good as Critical
 *   (1 action) — the established convention in this codebase, already
 *   used for Spell Concentration.
 *
 * Left deliberately unresolved: the rulebook says Revoke Rage's
 * difficulty is "based upon your original Invoke Rage Result" but never
 * gives the mapping. Per Graham directly, that clause is set aside
 * pending a rules revision — Revoke Rage is a plain level-based check
 * at Medium until then.
 */
import { stepDifficultyHarder } from "../dice/resolution.mjs";

/** The name of the Active Effect that *is* the rage state. */
export const RAGE_EFFECT_NAME = "Raging";

/** Rage lasts 1 minute unless revoked earlier. */
export const RAGE_DURATION_SECONDS = 60;

/**
 * The same minute, counted in rounds. A round is six seconds.
 *
 * BOTH ARE NEEDED, and it is not belt-and-braces. Foundry's world clock
 * does not necessarily advance during combat, and combat rounds do not
 * exist outside an encounter — so a rage measured only in seconds never
 * ends in a fight, and one measured only in rounds never ends in a
 * corridor. Graham's ruling was "one minute of game time", and game time
 * is read off whichever of the two clocks is actually running.
 */
export const RAGE_DURATION_ROUNDS = RAGE_DURATION_SECONDS / 6;

/**
 * When a rage begun now should end, on both clocks.
 *
 * NEW at 3.416.0, because until then NOTHING ENDED A RAGE. `endRage` had
 * exactly one caller — a SUCCESSFUL Revoke Rage roll — so the printed
 * minute was decorative, and a fumbled Revoke set `mustRideOut`, which
 * refuses every further attempt while waiting for a minute that was
 * measured nowhere. Found in Graham's live session on 26 August 2026:
 * combat ended with the rage still running, and there was no way out of
 * it from inside the system at all.
 *
 * Stamped at `beginRage` rather than computed at expiry, for the reason
 * every timed effect here is stamped: "when does this end" has one
 * answer, decided once, by the code that knows when it started.
 *
 * @param {object} options
 * @param {number} [options.worldTime] `game.time.worldTime` at the start
 * @param {number|null} [options.round] the combat round, or null if none
 * @returns {{endsAtWorldTime: number, endsOnRound: number|null}}
 */
export function rageExpiry({ worldTime = 0, round = null } = {}) {
  const start = Number(worldTime) || 0;
  const startRound = round === null || round === undefined ? null : Number(round) || 0;
  return {
    endsAtWorldTime: start + RAGE_DURATION_SECONDS,
    endsOnRound: startRound === null ? null : startRound + RAGE_DURATION_ROUNDS
  };
}

/**
 * Has the minute run out?
 *
 * EITHER CLOCK ENDS IT. Whichever one is moving measures the minute; the
 * other never reaches its mark and costs nothing.
 *
 * A RAGE WITH NO STAMP FALLS BACK TO FOUNDRY'S OWN CLOCK (3.417.1).
 *
 * 3.416.0 said such a rage had simply not expired, on the grounds that
 * "inventing a start time would end someone's rage at a moment nobody
 * chose". THAT REASONING WAS WRONG, and Throngar Redtusk proved it a day
 * later: his stuck rage carried `duration: {seconds: 60}` and Foundry
 * computed `remaining: -9459`. The start time was never missing. Foundry
 * had recorded it from the beginning and nothing had ever read it —
 * which is the same defect the release was written to fix, one level
 * down, in the fix itself.
 *
 * So there is no invention here: `durationRemaining` is the effect's own
 * recorded countdown, and a rage whose own clock has run out is over.
 * Only a rage with NEITHER a stamp NOR a countdown is genuinely
 * unmeasurable, and that one still waits to be revoked or switched off.
 *
 * @param {object|null} state the stored rage flag
 * @param {object} now {worldTime, round, durationRemaining}
 * @returns {boolean}
 */
export function rageHasElapsed(state, { worldTime = null, round = null, durationRemaining = null } = {}) {
  if (!state) return false;
  const stamped = (state.endsAtWorldTime ?? null) !== null || (state.endsOnRound ?? null) !== null;
  if (!stamped) {
    // Pre-3.416.0: read the effect's own Foundry countdown instead.
    return durationRemaining !== null && Number(durationRemaining) <= 0;
  }
  const byTime = state.endsAtWorldTime !== undefined && state.endsAtWorldTime !== null
    && worldTime !== null && Number(worldTime) >= Number(state.endsAtWorldTime);
  const byRound = state.endsOnRound !== undefined && state.endsOnRound !== null
    && round !== null && Number(round) >= Number(state.endsOnRound);
  return Boolean(byTime || byRound);
}

/** The circumstance bonus rage grants, and the DB penalty it costs. */
export const RAGE_BONUS = 2;
export const RAGE_DB_PENALTY = -2;

/** Fatigue taken when a rage ends normally, and after a fumbled Revoke. */
export const RAGE_FATIGUE = 1;
export const RAGE_FUMBLE_FATIGUE = 2;

/** Fatigue from rage lasts an hour — 3600 seconds. */
export const RAGE_FATIGUE_SECONDS = 3600;

const RAGE_TEMP_HP_MULTIPLIER = 20;

/**
 * Temporary HP granted on entering a rage: "temporary HP equal to your
 * class bonus x 20".
 *
 * @param {number} classBonus
 * @returns {number} Never negative — a missing or nonsense class bonus
 *   grants nothing rather than draining the actor.
 */
export function rageTemporaryHP(classBonus) {
  const bonus = Number(classBonus);
  if (!Number.isFinite(bonus) || bonus <= 0) return 0;
  return Math.floor(bonus) * RAGE_TEMP_HP_MULTIPLIER;
}

/**
 * Invoke Rage: how many actions it took, and whether a rage started.
 *
 * @param {string} degree A degree key.
 * @returns {{apCost: number, raging: boolean, confused: boolean}}
 */
export function invokeRageResult(degree) {
  switch (degree) {
    case "heroic":
      return { apCost: 1, raging: true, confused: false };
    case "critical":
      return { apCost: 2, raging: true, confused: false };
    case "success":
      return { apCost: 3, raging: true, confused: false };
    // Partial reads as Failure; see this file's header.
    case "partial":
    case "failure":
      return { apCost: 3, raging: false, confused: false };
    // Blunder reads as Fumble; see this file's header.
    case "fumble":
    case "blunder":
      return { apCost: 3, raging: true, confused: true };
    default:
      return { apCost: 3, raging: false, confused: false };
  }
}

/**
 * Revoke Rage: how many actions it took, whether the rage ended, and
 * how much Fatigue is owed when it eventually does.
 *
 * @param {string} degree A degree key.
 * @returns {{apCost: number, ended: boolean, mustRideOut: boolean, fatigue: number}}
 */
export function revokeRageResult(degree) {
  switch (degree) {
    // Heroic reads as Critical; see this file's header.
    case "heroic":
    case "critical":
      return { apCost: 1, ended: true, mustRideOut: false, fatigue: RAGE_FATIGUE };
    case "success":
      return { apCost: 2, ended: true, mustRideOut: false, fatigue: RAGE_FATIGUE };
    case "partial":
      return { apCost: 3, ended: true, mustRideOut: false, fatigue: RAGE_FATIGUE };
    case "failure":
      return { apCost: 3, ended: false, mustRideOut: false, fatigue: RAGE_FATIGUE };
    // Blunder reads as Fumble; see this file's header.
    case "fumble":
    case "blunder":
      return { apCost: 3, ended: false, mustRideOut: true, fatigue: RAGE_FUMBLE_FATIGUE };
    default:
      return { apCost: 3, ended: false, mustRideOut: false, fatigue: RAGE_FATIGUE };
  }
}

/**
 * The difficulty of the next attempt to extend a rage.
 *
 * Per Graham directly: a level-based check with no stated modifier is
 * always Medium, and "the difficulty of this check increases by one step
 * each time" counts from there — so the first extension is Hard (+2),
 * the second Very Hard (+5), the third Incredibly Hard (+10), and the
 * fourth Impossible, which the difficulty ladder already resolves as an
 * automatic failure. No rage can be extended a fourth time; that falls
 * out of the table rather than being enforced separately.
 *
 * @param {number} previousExtensions How many times this rage has
 *   already been extended.
 * @returns {string} A DIFFICULTIES key.
 */
export function rageExtensionDifficulty(previousExtensions = 0) {
  const used = Math.max(0, Math.floor(Number(previousExtensions) || 0));
  let difficulty = "medium";
  for (let step = 0; step <= used; step++) {
    difficulty = stepDifficultyHarder(difficulty);
  }
  return difficulty;
}

/**
 * Whether an extension check's degree keeps the rage going.
 *
 * The rulebook gives the extension no outcome table of its own, only the
 * check and its escalating difficulty. Read conservatively: a success or
 * better extends, anything less does not — Partial included, matching
 * how Refocus already treats a Partial as a failure you may retry rather
 * than a qualified success. Recorded as an interpolation, not assumed.
 *
 * @param {string} degree
 * @returns {boolean}
 */
export function rageExtensionSucceeds(degree) {
  return ["heroic", "critical", "success"].includes(degree);
}

/**
 * The bonus package applied while raging, as bonus-pool change keys.
 *
 * "A +2-circumstance bonus to all Strength and Constitution based
 * checks" needs interpreting against this system's actual data: only
 * Athletics is Strength-keyed and no skill at all is Constitution-keyed,
 * so the literal skill-only reading would touch a single skill. Per
 * Graham directly, it covers Athletics, Fortitude saves (the one real
 * Constitution-based check here), Strength-based attack rolls, and the
 * base damage of Strength-based attacks (that last one applied at
 * damage time, not here — a damage formula isn't a bonus pool).
 *
 * The attack-roll half is decided when the rage begins rather than
 * expressed conditionally: an Active Effect can't ask "is this actor's
 * attack ability Strength?", so the caller passes the answer in.
 *
 * @param {object} [options]
 * @param {string} [options.attackAbilityKey] The actor's attack ability.
 * @returns {Array<{key: string, value: number}>}
 */
export function rageEffectChanges({ attackAbilityKey = "strength" } = {}) {
  const changes = [
    { key: "system.skills.athletics.circumstance", value: RAGE_BONUS },
    { key: "system.combat.saves.fortitude.circumstance", value: RAGE_BONUS },
    { key: "system.combat.saves.will.circumstance", value: RAGE_BONUS },
    { key: "system.combat.defence.circumstance", value: RAGE_DB_PENALTY }
  ];
  if (attackAbilityKey === "strength") {
    changes.push({ key: "system.combat.attack.circumstance", value: RAGE_BONUS });
  }
  return changes;
}

/**
 * Whether an attack draws on Strength, and so takes rage's damage
 * bonus. Melee attacks always do; missile attacks only with the
 * Propulsive trait, which is exactly when this system already adds a
 * Strength modifier to their damage at all.
 *
 * @param {object} weaponSystem A weapon item's system data.
 * @returns {boolean}
 */
export function isStrengthBasedAttack(weaponSystem = {}) {
  const isMelee = (weaponSystem.attackMode ?? "melee") !== "missile";
  if (isMelee) return true;
  return /\bpropulsive\b/i.test(String(weaponSystem.traits ?? ""));
}

function traitList(traits) {
  return String(traits ?? "")
    .split(",")
    .map((trait) => trait.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Whether rage forbids an action, and why.
 *
 * Two of the three restrictions are genuinely detectable from data this
 * project already carries: actions record their traits, so "you cannot
 * use any action which has the Defence trait" and "you cannot use
 * actions with the concentrate trait unless they also have the rage
 * trait" are real checks rather than reminders. Revoke Rage is itself a
 * Concentrate action carrying the Rage trait, so it stays available by
 * the rule's own wording rather than by an exception.
 *
 * @param {object} action An action definition with a `traits` string.
 * @returns {{blocked: boolean, reason: string}}
 */
export function rageBlocksAction(action = {}) {
  const traits = traitList(action.traits);

  if (traits.includes("defence") || traits.includes("defense")) {
    return {
      blocked: true,
      reason: "you cannot use actions with the Defence trait while raging"
    };
  }

  if (traits.includes("concentrate") && !traits.includes("rage")) {
    return {
      blocked: true,
      reason:
        "you cannot use Concentrate actions while raging unless they also have the Rage trait"
    };
  }

  return { blocked: false, reason: "" };
}

/**
 * CASTING WHILE RAGING (3.684.0; Eldritch Arts Block 6, G10). Birthrager:
 * "you may cast spells ignoring any usual restrictions for casting spells
 * whilst raging and using concentrate actions." Graham's Q104: casting, and
 * the Concentrate actions that are PART OF casting or sustaining a spell;
 * every other Concentrate action stays barred while raging, and the Defence
 * rule stands.
 *
 * Declared, on a feat or ability item or an applied effect:
 *
 *   flags.trg-prime.castsWhileRaging: true
 *
 * which lifts Rage's "You cannot cast spells" (cast-workflow.mjs's two
 * refusals, through rage-workflow.mjs `rageBarsCasting`) and, for the actions
 * named below, its Concentrate bar. Nothing declared, nothing moves.
 */
/** The Concentrate actions that are part of casting or sustaining a spell (Q104). */
export const RAGE_CASTING_ACTIONS = Object.freeze(["sustainASpell"]);

/**
 * The first carrier that lets its owner cast while raging, as its label, or
 * "" when none does.
 *
 * @param {object[]} carriers the actor's items and applied effects
 * @returns {string}
 */
export function castsWhileRagingFrom(carriers = []) {
  for (const c of Array.from(carriers ?? [])) {
    if (!c || c.disabled) continue;
    if (c.type === "ability" && c.system?.active === false) continue;
    if (c.flags?.["trg-prime"]?.castsWhileRaging === true) return String(c.name ?? "").trim() || "Casting while raging";
  }
  return "";
}

/**
 * Whether rage's Concentrate bar lets this action through for a creature that
 * casts while raging: only an action that is part of casting or sustaining,
 * and only the Concentrate rule — a Defence action is still refused.
 *
 * @param {object} action an action definition (`key`, `traits`)
 * @param {{blocked: boolean, reason: string}} blocked `rageBlocksAction(action)`
 * @param {boolean} castsWhileRaging
 */
export function rageCastingActionAllowed(action = {}, blocked = {}, castsWhileRaging = false) {
  if (!castsWhileRaging || !blocked?.blocked) return false;
  if (!RAGE_CASTING_ACTIONS.includes(String(action?.key ?? ""))) return false;
  // Only the Concentrate bar: `rageBlocksAction` answers a Defence action's
  // own reason first, so a Defence-trait action is never let through.
  return /concentrate/i.test(String(blocked.reason ?? ""));
}

/*
 * RAGE RULES A FEAT DECLARES (3.721.14; Echoes of Steel's Raging Will and
 * Raging Recovery, seam D45, approved by Graham on 4 December 2026).
 *
 *   Raging Will: "end your rage for one less AP" → revokeApReduction: 1
 *   Raging Recovery: "only fatigued for 10 minutes after the rage action
 *     ends. If you are a Berserker, … only fatigued for 1 minute" →
 *     fatigueSeconds: 600 (or 60)
 *
 *   flags.trg-prime.rageRules = { revokeApReduction, fatigueSeconds, label }
 *
 * A FATIGUE MULTIPLIER (3.721.20, S5; Echoes of Steel's Furious Rager, approved
 * by Graham on 5 December 2026): "gain double the usual amount of fatigue upon
 * exiting" → fatigueMultiplier: 2. The Fatigued value a rage's end lays is
 * multiplied (a rage ridden out leaves 4, not 2); the largest declared holds,
 * never below 1. A rage that ends owing none still owes none.
 *
 * on a declaration carrier. Reductions add, one per label, and take Revoke
 * Rage's cost no lower than 0 when the rage ends (a failed Revoke still costs
 * what it costs: the rage did not end). The shortest fatigue duration holds;
 * none declared is the book's hour. "End your rage immediately" is the
 * module's own step, through the `endRage` helper.
 */
export function declaredRageRules(carriers = []) {
  let revokeApReduction = 0;
  let fatigueSeconds = null;
  let fatigueMultiplier = 1;
  const labels = [];
  const seen = new Set();
  for (const carrier of carriers ?? []) {
    if (!carrier || carrier.disabled) continue;
    const raw = carrier.flags?.["trg-prime"]?.rageRules;
    if (!raw || typeof raw !== "object") continue;
    const label = String(raw.label ?? carrier.name ?? "").trim();
    const key = label.toLowerCase();
    const cut = Math.trunc(Number(raw.revokeApReduction) || 0);
    if (cut > 0 && !seen.has(`ap:${key}`)) { seen.add(`ap:${key}`); revokeApReduction += cut; if (label) labels.push(label); }
    const secs = Math.trunc(Number(raw.fatigueSeconds) || 0);
    if (secs > 0 && (fatigueSeconds === null || secs < fatigueSeconds)) {
      fatigueSeconds = secs;
      if (label && !labels.includes(label)) labels.push(label);
    }
    const times = Math.trunc(Number(raw.fatigueMultiplier) || 0);
    if (times > fatigueMultiplier) {
      fatigueMultiplier = times;
      if (label && !labels.includes(label)) labels.push(label);
    }
  }
  return { revokeApReduction, fatigueSeconds: fatigueSeconds ?? RAGE_FATIGUE_SECONDS, fatigueMultiplier, labels };
}

/** The Fatigued value a rage's end lays, with a declared multiplier (3.721.20, S5). */
export function rageFatigueOwed(fatigue, multiplier = 1) {
  const owed = Math.max(0, Math.trunc(Number(fatigue) || 0));
  return owed * Math.max(1, Math.trunc(Number(multiplier) || 1));
}

/** Revoke Rage's AP with a declared reduction: lowered only when the rage ends, never below 0. */
export function revokeRageApCost(result, reduction = 0) {
  const cost = Math.max(0, Math.trunc(Number(result?.apCost) || 0));
  if (!result?.ended) return cost;
  return Math.max(0, cost - Math.max(0, Math.trunc(Number(reduction) || 0)));
}
