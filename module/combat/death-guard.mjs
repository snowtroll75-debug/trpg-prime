/**
 * Death guards (3.627.0): "if damage would reduce you to 0 HP, …".
 *
 * Pillars of Faith, Chapter 9:
 *   Unliving Fortitude — "If damage would reduce you to 0 HP, make an
 *     opposed, level-based Fortitude saving throw. On a success, you drop to
 *     1 HP instead. This feat has no effect if the triggering damage is
 *     essence damage or a damage type to which you have Weakness."
 *   Zombie Fortitude — the same, "+2 racial bonus on the saving throw".
 *   Gaseous Escape — "Once per day, when you would be reduced to 0 HP, you
 *     may immediately become gaseous as if affected by Gaseous Form. This
 *     effect occurs before you resolve dying or destruction."
 *
 * NOTHING CAUGHT THIS MOMENT BEFORE. The core's Undead Fortitude creature
 * ability has always been text, and the damage path went straight from "this
 * reaches 0" to Dying, massive damage or destruction. The guard is asked
 * there, after subdual (an unconscious creature was never going to die) and
 * before everything else, because "drop to 1 HP instead" means none of the
 * zero-HP consequences happen.
 *
 * "OPPOSED, LEVEL-BASED" follows the core's own precedent — Resilience of
 * Stone and aligned control roll the defender's save against the OPPONENT's
 * Level DC. With no known source (a fall, a trap with no level) the
 * defender's own Level DC stands in, and the card says so.
 *
 * GASEOUS ESCAPE'S HIT POINTS. The page says what the vampire becomes, not
 * where its HP lands. Read, and said on the release notes for Graham: the
 * blow leaves it at 1 HP, gaseous — "before you resolve dying or
 * destruction" is only meaningful if neither then happens.
 *
 * Declaration, on any applied effect (a feat's transferred one):
 *
 *   flags.trg-prime.deathGuard = {
 *     label: "Unliving Fortitude",
 *     save: "fortitude",                  // a save guard rolls; omit for an offer
 *     exceptDamageTypes: ["essence"],
 *     exceptWeakness: true,
 *     frequency: "daily",                 // optional
 *     offer: true,                        // optional: asked rather than automatic
 *     spell: "Gaseous Form",              // optional: applied to self on success
 *     healTo: { level: true, ability: "wisdom" }, // optional (3.683.0): HP left = level + ability, not 1
 *     heal: "half"                        // optional (3.684.0): HP left = half the maximum, not 1
 *   }
 *
 * A GUARD THAT HOLDS SAYS SO (3.684.0; Eldritch Arts Block 6, G7):
 * `Hooks.callAll("trgPrimeDeathGuardHeld", { actor, label, hp, trigger })`,
 * after its hit points are written and its card is posted — `trigger` "zeroHp"
 * or "death". Pact Ascendant (Demonic)'s burst is run on it.
 *
 * Pure. The workflow rolls, asks and writes.
 */

const SYSTEM_ID = "trg-prime";
const DEATH_GUARD_FLAG = "deathGuard";
/** The action key a guard's save carries, so a conditional can scope to it. */
export const DEATH_GUARD_ACTION = "deathGuard";
/** Actor flag: label → true, for a guard used today. Cleared at daily preparation. */
export const DECLARED_USED_TODAY_FLAG = "declaredUsedToday";

const SAVES = Object.freeze(["fortitude", "reflex", "will"]);
const ABILITIES = Object.freeze(["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"]);
const lower = (v) => String(v ?? "").trim().toLowerCase();

/** One declaration, normalised; null when it is neither a save nor an offer. */
function normaliseDeathGuard(raw) {
  if (!raw || typeof raw !== "object") return null;
  const save = SAVES.includes(lower(raw.save)) ? lower(raw.save) : "";
  const offer = raw.offer === true;
  // AN UNCONDITIONAL GUARD (3.630.0): Second Heart, Phoenix Root, Prism
  // Lotus hold with no save and no question — the spell or herb already
  // decided. A guard must still be one of the three.
  const auto = raw.auto === true && !save && !offer;
  if (!save && !offer && !auto) return null;
  const out = {
    label: String(raw.label ?? "").trim() || "Death guard",
    save,
    offer,
    exceptDamageTypes: (Array.isArray(raw.exceptDamageTypes) ? raw.exceptDamageTypes : []).map(lower).filter(Boolean),
    exceptWeakness: raw.exceptWeakness === true,
    frequency: ["daily", "1/day"].includes(lower(raw.frequency)) ? "daily" : "",
    spell: String(raw.spell ?? "").trim()
  };
  // Keys added only when set, so a 3.627.0 declaration reads exactly as it did.
  if (auto) out.auto = true;
  // WHEN IT ANSWERS. "zeroHp" (the default): damage would reduce you to 0.
  // "death" (3.630.0): you would die — Phoenix Root's "Dying would exceed
  // your Death State", Prism Lotus's "the first time you would die".
  if (lower(raw.trigger) === "death") out.trigger = "death";
  // ONE USE: the effect carrying it is deleted when it fires.
  if (raw.once === true) out.once = true;
  // What a "death" guard leaves you on: 1 HP, or half your maximum.
  if (out.trigger === "death") out.heal = lower(raw.heal) === "half" ? "half" : "1";
  // …AND A ZERO-HP GUARD MAY LEAVE HALF TOO (3.684.0; Eldritch Arts Block 6,
  // G7). Pact Ascendant (Demonic): "when you would gain the dying condition,
  // you instead explode … You then rise with HP equal to half your maximum."
  // Graham's Q141: once a day, no Dying. Added only when declared, so every
  // older zero-HP guard reads exactly as it did. What the guard's holding
  // sets off (the burst) is the module's, on `trgPrimeDeathGuardHeld`.
  else if (lower(raw.heal) === "half") out.heal = "half";
  // OR YOUR LEVEL AND AN ABILITY (3.683.0; Eldritch Arts Block 5, C7).
  // Tideweaver's Resilience: "once per day when reduced to less than 0 HP,
  // you may immediately heal yourself of an amount of HP equal to your level
  // + wisdom ability modifier. Be aware that this prevents you from gaining
  // the dying condition." Graham's Q71: offered once a day when damage would
  // take you to 0 HP; you stay conscious at level + Wisdom (min 1), with no
  // Dying; not against a blow that kills outright, which is this guard's
  // existing `notOutright: true`. `healTo: { level: true, ability: "wisdom" }`
  // replaces the 1 HP (or a "death" guard's `heal`); the ability is its total
  // (the system's ability bonus). Added only when it names something.
  const healTo = normaliseHealTo(raw.healTo);
  if (healTo) out.healTo = healTo;
  // Second Heart: "cannot prevent an effect that kills the target outright"
  // (massive damage) "or destruction of a creature that does not use the
  // normal Dying rules".
  if (raw.notOutright === true) out.notOutright = true;
  if (raw.needsDeathState === true) out.needsDeathState = true;
  // AND WHAT IT LEAVES BEHIND (3.673.0, C1). Karmic Resilience: "Furthermore,
  // you gain a +2 circumstance bonus to all dying checks for 1 minute." An
  // effect on the creature, laid once the guard holds, carrying conditionals
  // for `seconds`. See `deathGuardGrantEffect`.
  // A REACTION, ASKED OF ITS OWN PLAYER (3.673.0, C1): Karmic Resilience is
  // "Activate Reaction", and its wearer chooses, wherever the blow is
  // resolved. `reaction` needs and spends one; `askOwner` puts the question
  // to the creature's player (owner-query-workflow.mjs).
  if (raw.reaction === true) out.reaction = true;
  if (raw.askOwner === true) out.askOwner = true;
  const grants = normaliseGuardGrants(raw.grants, out.label);
  if (grants) out.grants = grants;
  // A FEAT'S GUARD (3.721.98, R-0165; Unyielding Tenacity). Three things a
  // feat brings that an effect's guard did not: its uses are the feat item's
  // own (`usesItemId`; counted and reset where the sheet already counts
  // them), holding costs Injured (`injured`), and a line the card carries
  // (`note`). Added only when set, so every older guard reads as it did.
  if (String(raw.usesItemId ?? "").trim()) out.usesItemId = String(raw.usesItemId).trim();
  if (Math.trunc(Number(raw.injured) || 0) > 0) out.injured = Math.trunc(Number(raw.injured));
  if (String(raw.note ?? "").trim()) out.note = String(raw.note).trim();
  return out;
}

/**
 * UNYIELDING TENACITY IS ASKED AT THE MOMENT IT ANSWERS (3.721.98, R-0165;
 * Graham, 24 December 2026: "Unyielding Tenacity should also prompt when the
 * character first goes into dying that day").
 *
 * Page 108: "Action Reaction; Trigger You gain the Dying Condition but are
 * not immediately killed; Frequency once per day … you avoid the Dying
 * Condition and maintain a single hit point. Additionally, any recurring
 * damage or bleed effects caused by the attack is reduced by 2. However, the
 * strain of the attack still takes its toll leaving you Injured 1."
 *
 * It was a Use button only: by the time anyone pressed it the character was
 * already Dying and unconscious. It is now a death guard in the guard's own
 * shape, the way Karmic Resilience is (rune-declarations.mjs): an offer, a
 * reaction, put to the character's own player, not against a blow that kills
 * outright. Its daily use is the feat's own counter; with Incredible Tenacity
 * ("once every hour") no counter is read, as its Use button already does not.
 *
 * "LEAVING YOU INJURED 1" is laid as the Use button has always laid it: one
 * more than the character's Injured.
 *
 * @param {Array<{id, type, name, system}>} items the character's items
 * @returns {Array<{id, name, disabled: false, flags}>} a carrier, or none
 */
export function featDeathGuardCarriers(items = []) {
  const feats = Array.from(items ?? []).filter((i) => i?.type === "feat");
  const feat = feats.find((i) => lower(i.name) === "unyielding tenacity");
  if (!feat) return [];
  const hourly = feats.some((i) => lower(i.name) === "incredible tenacity");
  return [{
    id: `feat-unyielding-tenacity-${feat.id ?? ""}`,
    name: "Unyielding Tenacity",
    disabled: false,
    flags: { [SYSTEM_ID]: { [DEATH_GUARD_FLAG]: {
      label: "Unyielding Tenacity", offer: true, reaction: true, askOwner: true, notOutright: true,
      injured: 1,
      ...(hourly ? {} : { usesItemId: String(feat.id ?? "") }),
      note: hourly
        ? "Reduce any recurring damage or bleed from the triggering attack by 2 (adjust the condition's value on the sheet). Recharges every hour (Incredible Tenacity; track the hour at the table)."
        : "Reduce any recurring damage or bleed from the triggering attack by 2 (adjust the condition's value on the sheet)."
    } } }
  }];
}

/**
 * Every guard on these effects, saves first: an automatic save is tried
 * before anyone is asked. `trigger` picks the 0-HP guards (the default) or
 * the "would die" ones (3.630.0).
 */
export function declaredDeathGuards(effects = [], { trigger = "zeroHp" } = {}) {
  return declaredDeathGuardSources(effects, { trigger }).map((row) => row.spec);
}

/** The same, each with the effect that carries it, so a one-use guard can be spent. */
export function declaredDeathGuardSources(effects = [], { trigger = "zeroHp" } = {}) {
  const out = [];
  const want = trigger === "death" ? "death" : "zeroHp";
  for (const effect of Array.from(effects ?? [])) {
    if (effect?.disabled) continue;
    const raw = effect?.flags?.[SYSTEM_ID]?.[DEATH_GUARD_FLAG];
    for (const row of Array.isArray(raw) ? raw : (raw ? [raw] : [])) {
      const spec = normaliseDeathGuard(row);
      if (!spec || (spec.trigger ?? "zeroHp") !== want) continue;
      // The same guard granted twice (Zombie Fortitude grants Unliving
      // Fortitude, which the character may also hold) is one guard.
      if (!out.some((g) => g.spec.label === spec.label)) out.push({ spec, effect });
    }
  }
  return out.sort((a, b) => Number(Boolean(a.spec.offer)) - Number(Boolean(b.spec.offer)));
}

/** A guard's `healTo` (3.683.0, C7), normalised; null when it names neither a level nor an ability. */
function normaliseHealTo(raw) {
  if (!raw || typeof raw !== "object") return null;
  const level = raw.level === true;
  const ability = ABILITIES.includes(lower(raw.ability)) ? lower(raw.ability) : "";
  if (!level && !ability) return null;
  return { level, ability };
}

/**
 * What a guard leaves the creature on. A "death" guard: 1 HP, or half the
 * maximum (at least 1). A zero-HP guard: 1 HP, or half the maximum when it
 * declares `heal: "half"` (3.684.0, G7). Either, with `healTo` (3.683.0,
 * C7): the character level plus the ability's total, at least 1 and never
 * above the maximum.
 *
 * @param {object} spec normalised
 * @param {number} maxHP
 * @param {{level?: number, attributes?: object}} [who] the creature's level and `system.attributes`
 */
export function deathGuardHealTo(spec, maxHP, { level = 0, attributes = {} } = {}) {
  if (spec?.healTo) {
    const lv = spec.healTo.level ? Math.max(0, Math.trunc(Number(level) || 0)) : 0;
    const ab = spec.healTo.ability ? Math.trunc(Number(attributes?.[spec.healTo.ability]?.total ?? 0) || 0) : 0;
    const hp = Math.max(1, lv + ab);
    const max = Math.trunc(Number(maxHP) || 0);
    return max > 0 ? Math.min(max, hp) : hp;
  }
  if (spec?.heal === "half") return Math.max(1, Math.floor((Number(maxHP) || 0) / 2));
  return 1;
}

/**
 * Why this guard does not answer this blow, or null when it does.
 *
 * @param {object} spec normalised
 * @param {{damageTypes?: string[], weaknesses?: Iterable<string>, usedToday?: object, massive?: boolean, noDeathState?: boolean}} ctx
 */
export function deathGuardExcepted(spec, ctx = {}) {
  if (!spec) return "no guard";
  if (spec.frequency === "daily" && ctx.usedToday?.[spec.label]) return "already used today";
  if (spec.usesItemId && !(Number(ctx.itemUses?.[spec.usesItemId] ?? 0) > 0)) return "no uses remain today";
  if (spec.notOutright && ctx.massive) return "the blow kills outright (massive damage)";
  if (spec.needsDeathState && ctx.noDeathState) return "the creature has no Death State";
  const types = (Array.isArray(ctx.damageTypes) ? ctx.damageTypes : []).map(lower).filter(Boolean);
  const hit = types.find((t) => spec.exceptDamageTypes.includes(t));
  if (hit) return `the damage is ${hit}`;
  if (spec.exceptWeakness) {
    const weak = new Set(Array.from(ctx.weaknesses ?? []).map(lower));
    const w = types.find((t) => weak.has(t));
    if (w) return `${w} is a damage type it is weak to`;
  }
  return null;
}

/**
 * Whose Level DC the save is against: the source's when known, else the
 * defender's own.
 *
 * @param {number|null} sourceLevel
 * @param {number} ownLevel
 * @param {(level: number) => number} levelDC
 */
export function deathGuardDC(sourceLevel, ownLevel, levelDC) {
  const known = Number.isFinite(Number(sourceLevel)) && sourceLevel !== null && sourceLevel !== "";
  const level = Math.max(0, Math.floor(Number(known ? sourceLevel : ownLevel) || 0));
  return { dc: levelDC(level), level, from: known ? "source" : "own" };
}

/** Did this degree save the creature? Success or better. */
export function deathGuardHolds(degreeKey) {
  return ["heroic", "critical", "success"].includes(lower(degreeKey));
}

/** Does the card need to say the type was not known? */
export function deathGuardTypeUnknown(spec, damageTypes = []) {
  return Boolean(spec && (spec.exceptDamageTypes.length || spec.exceptWeakness)
    && !(Array.isArray(damageTypes) && damageTypes.some((t) => lower(t))));
}

/** A guard's `grants`, normalised; null when it grants nothing usable. */
function normaliseGuardGrants(raw, label) {
  if (!raw || typeof raw !== "object") return null;
  const conditionals = (Array.isArray(raw.conditionals) ? raw.conditionals : []).filter((c) => c && typeof c === "object");
  const seconds = Math.max(0, Math.trunc(Number(raw.seconds) || 0));
  if (!conditionals.length || !seconds) return null;
  return { label: String(raw.label ?? "").trim() || label, seconds, conditionals };
}

/**
 * The effect a held guard's `grants` lays (3.673.0, C1): its conditionals,
 * timed to end `seconds` later by the world clock, and by the round in a
 * combat (six seconds a round, at least one).
 *
 * @param {object} grants normalised
 * @param {{worldTime?: number, round?: number|null}} now
 */
export function deathGuardGrantEffect(grants, { worldTime = 0, round = null } = {}) {
  if (!grants) return null;
  const flags = {
    conditionals: grants.conditionals,
    spellEffect: true,
    spellEffectEnd: Number(worldTime) + grants.seconds
  };
  if (Number.isFinite(Number(round)) && round !== null) flags.conditionExpiresRound = Number(round) + Math.max(1, Math.ceil(grants.seconds / 6));
  return { name: grants.label, img: "icons/svg/aura.svg", changes: [], flags: { [SYSTEM_ID]: flags } };
}
