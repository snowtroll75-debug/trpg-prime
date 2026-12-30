/**
 * The Foundry side of the eleven action-economy feats.
 *
 * See action-feats.mjs for the rules and for why the multiple attack
 * penalty is the part of this batch most likely to go wrong.
 *
 * EVERY STRIKE GOES THROUGH `strikePlan`. The previous batch shipped a
 * feat rolled at the wrong penalty because its table said one thing and
 * its call site did another; here there is exactly one place that turns
 * a feat's declared rule into attack options, and exactly one that
 * advances the counter afterwards.
 */

import { insideId, leaveChanges } from "../containers.mjs";
import { inWeaponGroup } from "../weapon-groups.mjs";
import { hasWeaponTrait } from "./weapon-chapter6-traits.mjs";
import { attackCountOf, setAttackCount } from "./turn-records.mjs";
import { hasFreeHandAvailable } from "../held-items.mjs";
import { hasQuickLoadTrait, needsReloading } from "./reload.mjs";
import { spendActionCost } from "./action-points-workflow.mjs";
import { activeToken, distanceBetween } from "./geometry.mjs";
import { hitLocationFromUnitDie } from "./hit-location.mjs";
import { chooseAnyAttack, chooseMeleeAttack, chooseWeaponToDraw, usableAttacks } from "./strike.mjs";
import { bindOnce } from "../dice/check-card-interactions.mjs";
import {
  ACTION_FEATS,
  SWIPE_MAX_TARGETS,
  VITAL_STRIKE_LOCATIONS,
  actionFeatState,
  combatGrappleGrab,
  quickDrawRestore,
  distractingStrike,
  ladderOwed,
  mapPlanFor,
  nextResultAtLocation,
  skirmishLeg,
  skirmishStrikeAllowed,
  stridingCharge,
  sweepAppliesToAll,
  swipeOutcome,
  lungeWeapons,
  lungingStanceActive,
  lungeStrikeTerms,
  lungeActionOptions
} from "./action-feats.mjs";

const SYSTEM_ID = "trg-prime";
const { DialogV2 } = foundry.applications.api;

const line = (text) => `<p style="margin:2px 0">${text}</p>`;
const esc = (text) => String(text ?? "").replace(
  /[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/**
 * The line a feat prints when the attack workflow refused its Strikes.
 *
 * EXPORTED SO IT CAN BE DRIVEN. Left private, the only thing a harness
 * could do was assert the sentence exists somewhere in the file — and a
 * mutation that made it unreachable left the sentence exactly where it
 * was. Reading found nothing; running finds it at once.
 */
export function refusedLine(checks) {
  const refused = checks?.refused ?? 0;
  if (!refused) return "";
  // AND NOTHING SPENT (3.706.0): a feat that pays at its Strike, none made.
  const unpaid = checks?.unpaid ? " No AP was spent." : "";
  return line(refused === 1 && (checks?.resolved ?? 0) === 0
    ? `<strong>No Strike was made</strong> — see the warning above for why. The multiple attack penalty was not advanced.${unpaid}`
    : `<strong>${refused} of the Strikes could not be made</strong> — see the warning above for why.${unpaid}`);
}

/**
 * WHAT A STRIKE FEAT'S RUN RETURNS (3.705.2): its Strikes when at least one
 * was made, null when none was (refused, or no weapon).
 *
 * Found in the player-perspective live test of 3.705.1: a Lunge made with
 * Vital Strike, Distracting Strike, Combat Grapple or Quick Draw never
 * posted its Lunge card, because these handlers returned nothing and
 * `runLunge` reads nothing as "cancelled". The Reach -2 was applied; only
 * the card saying the action was a Lunge was missing. A feat whose Strike
 * was refused (out of reach even with the Lunge) is not a Lunge that
 * happened either, so it gets no card.
 *
 * @param {Array & {resolved?: number}} checks from `strikePlan`
 * @returns {Array|null}
 */
export function struckOrNull(checks) {
  return Number(checks?.resolved ?? 0) > 0 ? checks : null;
}

async function card(actor, title, lines) {
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="trg-prime trg-check-card"><h3 style="margin:0 0 4px 0">${esc(title)}</h3>${lines.filter(Boolean).join("")}</div>`
  });
}

/* ------------------------------------------------------------------ */
/* Reading the sheet for the requirement questions                     */
/* ------------------------------------------------------------------ */

/**
 * What `meetsRequirement` asks about, read off a live actor.
 *
 * EXPORTED AND PLAIN, so the harness drives the real reading rather than
 * a description of it — the same discipline as the reaction feats'
 * `actorReactionState`.
 */
export function actorActionState(actor) {
  const items = Array.from(actor?.items ?? []);
  const size = actor?.system?.identity?.size ?? "medium";
  const equipped = items.filter((i) => i.system?.equipped && i.type === "weapon");
  const ranged = equipped.find((w) => w.system?.attackMode === "missile" || w.system?.attackMode === "ranged");

  return {
    freeHand: hasFreeHandAvailable(items, size),
    rangedWeapon: Boolean(ranged),
    // "…and can reload it for 0 actions." A weapon that needs no
    // reloading at all qualifies, and so does one whose Quick Load makes
    // the first reload of the round free — which is exactly the pair of
    // cases the bow family splits into.
    freeReload: Boolean(ranged) && (
      !needsReloading(ranged.system?.traits) || hasQuickLoadTrait(ranged.system?.traits)
    ),
    knife: equipped.some((w) => inWeaponGroup(w.system?.group, "knife")),
    flankers: countFlankers(actor),
    // LUNGE (3.704.0): "You are wielding a melee weapon." A reach weapon
    // meets the requirement; whether it can lunge is asked by the chooser.
    meleeWeapon: (() => { const w = lungeWeapons(items); return w.eligible.length + w.reachAlready.length > 0; })()
  };
}

/** How many enemies are adjacent on opposite sides — Reverse Strike's gate. */
function countFlankers(actor) {
  const mine = activeToken(actor);
  if (!mine) return 0;
  return (canvas?.tokens?.placeables ?? []).filter((t) => {
    if (!t.actor || t.id === mine.id) return false;
    if (Number(t.document?.disposition ?? 0) === Number(mine.document?.disposition ?? 0)) return false;
    const feet = distanceBetween(mine, t);
    return feet !== null && feet <= 5;
  }).length;
}

/** The feat's state on this actor, requirements included. */
export function featStateFor(actor, featName) {
  return actionFeatState(featName, actorActionState(actor));
}

/* ------------------------------------------------------------------ */
/* Striking                                                            */
/* ------------------------------------------------------------------ */

/**
 * Roll a feat's Strikes and settle the multiple attack penalty once.
 *
 * ONE PLACE. `mapPlanFor` says how many Strikes, whether each is frozen,
 * and how far the counter then moves; this is the only code that acts on
 * that answer. Double Slice established the shape (roll frozen, then
 * advance by hand) and this generalises it.
 *
 * @returns {Array} the checks, in order
 */
export async function strikePlan(actor, weapon, featKey, { extraModifiers = [], targetsPerStrike = [], keepsStep = false, grantTraits = [], waiveReachPenalty = false } = {}) {
  const entry = ACTION_FEATS[featKey];
  const plan = mapPlanFor(entry?.map);
  const { rollWeaponAttack } = await import("./attack-workflow.mjs");

  // COMBAT ONLY (3.666.0) — see turn-records.mjs.
  const before = attackCountOf(actor);
  const checks = [];

  // NO WEAPON, NO STRIKE — and said, not thrown. `meleeWeapon` returns
  // null for a character carrying nothing usable, and handing that to
  // `rollWeaponAttack` threw on the target prompt's `weapon.name`. The
  // feat's AP is already spent by then, so an exception here would leave
  // the action half-taken with nothing on the card to explain it.
  // ONE ENDING, NOT TWO. This used to return here with its own hand-made
  // record, which meant the "what does the ladder owe" rule below was
  // never reached on the commonest refusal there is. Falling through to
  // the shared ending instead — with no Strikes rolled — is both simpler
  // and the only way a harness can drive the two together.
  const noWeapon = !weapon;
  if (noWeapon) {
    ui.notifications.warn(`${entry?.label ?? "This feat"}: you have no weapon to strike with.`);
  }
  // THE FEAT'S AP, ONCE, AT THE FIRST STRIKE MADE (3.706.0; `paysAtStrike`).
  const deferred = paysAtStrike(featKey);
  let paid = false;
  const commitCost = deferred ? async () => {
    if (paid) return;
    paid = true;
    await spendActionCost(actor, entry.apCost, entry.label, { traits: entry.traits });
  } : null;
  for (let i = 0; noWeapon ? false : i < plan.strikes; i += 1) {
    const token = targetsPerStrike[i] ?? null;
    if (token) token.setTarget(true, { user: game.user, releaseOthers: true });
    checks.push(await rollWeaponAttack(actor, weapon, {
      // The feat already charged its own AP — unless the Strike pays for
      // itself (Lunge, 3.704.0: "an action with the attack trait").
      apPaid: !entry?.strikePays,
      keepsStep,                  // Skirmish: its own Step is the same action
      grantTraits,                // Lunge: the Strike gains Reach
      waiveReachPenalty,          // Lunging Stance: the Reach -2 negated
      commitCost,                 // a Strike feat's AP, when the Strike is made (3.706.0)
      mapFrozen: plan.frozen,
      skipTargetPrompt: Boolean(token),
      extraModifiers: [
        ...extraModifiers,
        ...(entry?.strikePenalty
          ? [{ label: `${entry.label} (${entry.strikePenalty})`, value: entry.strikePenalty, type: "circumstance" }]
          : [])
      ]
    }));
  }
  // ADVANCED ONCE, AFTER ALL OF THEM, AND ONLY FOR STRIKES THAT
  // HAPPENED. `advanceBy: 0` means the attack workflow already did it
  // for an ordinary Strike; adding to it here would move the ladder
  // twice. And a Strike the workflow REFUSED — no ammunition, no reach,
  // no free hand — rolled nothing and owes nothing. See `ladderOwed`.
  const resolved = checks.filter(Boolean).length;
  // BACKSWING (3.668.1; Inner Tempest, Chapter 6): "Your multiple attack
  // penalty is only considered after a successful attack (one that inflicts
  // damage)." The feat's cost is the action's, as above: owed when one of
  // its Strikes inflicted damage, nothing when none did.
  const counted = weapon && hasWeaponTrait(weapon.system, "backswing")
    ? checks.filter((c) => c && Number(c.damageTaken) > 0).length
    : resolved;
  const owed = ladderOwed(plan.advanceBy, counted);
  if (owed > 0) {
    await setAttackCount(actor, before + owed);
  }
  // AND THE CARD SAYS SO. A feat that charged its AP and produced no
  // Strike is the most confusing possible outcome; the warning that
  // refused it scrolls away, and the summary card would otherwise
  // describe an action that never happened.
  // `unpaid` (3.706.0): a feat that pays at its Strike, none of them made.
  return Object.assign(checks, { resolved, refused: plan.strikes - resolved, unpaid: deferred && !paid });
}

/* ------------------------------------------------------------------ */
/* Choosers                                                            */
/* ------------------------------------------------------------------ */

async function chooseFrom(title, label, options) {
  if (!options.length) return null;
  const opts = options.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("");
  const result = await DialogV2.wait({
    window: { title, icon: "fa-solid fa-hand-fist" },
    classes: ["trg-prime"],
    position: { width: 460 },
    content: `<div class="trg-prime trg-check-dialog"><div class="form-group stacked">`
      + `<label>${esc(label)}</label><select name="choice">${opts}</select></div></div>`,
    buttons: [
      { action: "ok", label: "Confirm", icon: "fa-solid fa-check", default: true,
        callback: (e, b) => new (foundry.applications?.ux?.FormDataExtended ?? globalThis.FormDataExtended)(b.form ?? b.closest("form")).object },
      { action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark" }
    ],
    rejectClose: false
  });
  if (!result || result === "cancel") return null;
  return result.choice ?? null;
}

/** Tick-list of nearby enemies — Striding Charge's path, Swipe's arc. */
async function chooseMany(title, label, tokens) {
  if (!tokens.length) return [];
  const rows = tokens.map((t, i) =>
    `<div class="form-group"><label><input type="checkbox" name="t${i}" value="${t.id}"> ${esc(t.actor?.name ?? "creature")}</label></div>`
  ).join("");
  const result = await DialogV2.wait({
    window: { title, icon: "fa-solid fa-people-line" },
    classes: ["trg-prime"],
    position: { width: 460 },
    content: `<div class="trg-prime trg-check-dialog">${line(esc(label))}${rows}</div>`,
    buttons: [
      { action: "ok", label: "Confirm", icon: "fa-solid fa-check", default: true,
        callback: (e, b) => new (foundry.applications?.ux?.FormDataExtended ?? globalThis.FormDataExtended)(b.form ?? b.closest("form")).object },
      { action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark" }
    ],
    rejectClose: false
  });
  if (!result || result === "cancel") return [];
  const chosen = Object.values(result).filter(Boolean);
  return tokens.filter((t) => chosen.includes(t.id));
}

/** Enemies within `feet` of this actor. */
export function nearbyEnemies(actor, feet = 5) {
  const mine = activeToken(actor);
  if (!mine) return [];
  return (canvas?.tokens?.placeables ?? []).filter((t) => {
    if (!t.actor || t.id === mine.id) return false;
    if (Number(t.document?.disposition ?? 0) === Number(mine.document?.disposition ?? 0)) return false;
    const d = distanceBetween(mine, t);
    return d !== null && d <= feet;
  });
}

function meleeWeapon(actor) {
  const attacks = usableAttacks(Array.from(actor?.items ?? []));
  return attacks.find((w) => w.system?.attackMode === "melee") ?? attacks[0] ?? null;
}

/** The action feats whose Strike is made with a melee weapon. */
const MELEE_WEAPON_FEATS = new Set([
  "combat grapple", "distracting strike", "reverse strike",
  "striding charge", "swipe", "vital strike"
]);

/** The action feats whose Strike may be melee or ranged (3.700.0). */
const ANY_WEAPON_FEATS = new Set(Object.entries(ACTION_FEATS)
  .filter(([, entry]) => entry.anyWeapon).map(([key]) => key));

/**
 * THE FEATS THAT ARE A STRIKE, AND PAY WHEN IT IS MADE (3.706.0).
 *
 * Found in the player-perspective live test of 3.705.1: Vital Strike against
 * a target out of reach spent its 2 AP, then its Strike was refused ("No
 * Strike was made"). Every feat here paid before the attack workflow could
 * refuse its Strike — out of reach, out of range, unloaded, no free hand.
 * Asked, Graham ruled (21 November 2026) that a refused Strike should not
 * cost the feat's AP. So these pay through the Strike itself: `strikePlan`
 * hands `rollWeaponAttack` a `commitCost` that spends the feat's AP once,
 * at the first of its Strikes to pass every refusal. Lunge already pays
 * this way (`strikePays`, its Strike's own 1 AP).
 *
 * The feats whose handler is a Strike (`strikePlan`); not Skirmish (its
 * Strike comes later, from its button), Striding Charge or Void Step.
 */
const PAYS_AT_STRIKE = new Set([
  "combat grapple", "distracting strike", "double shot", "quick draw",
  "reverse strike", "swipe", "vital strike"
]);

/**
 * Whether this feat's AP is spent by its Strike rather than up front (3.706.0).
 *
 * @param {string} key the feat key
 * @returns {boolean}
 */
export function paysAtStrike(key) {
  const entry = ACTION_FEATS[key];
  return Boolean(entry) && PAYS_AT_STRIKE.has(key) && entry.apCost !== "0" && !entry.strikePays;
}

/* ------------------------------------------------------------------ */
/* The eleven                                                          */
/* ------------------------------------------------------------------ */

/**
 * Run one action feat.
 *
 * The AP is charged here, once, from the table — so no handler can
 * forget to pay for itself or invent a different price.
 */
export async function runActionFeat(actor, item) {
  const state = featStateFor(actor, item?.name);
  if (!state.known) return null;
  if (!state.usable) {
    ui.notifications.warn(`${state.label}: ${state.reason}.`);
    return null;
  }
  const entry = ACTION_FEATS[state.key];
  // A WEAPON TO DRAW (3.702.0; Quick Draw): one not yet in hand, its grip,
  // and a hand to hold it, all settled before any AP is spent.
  if (entry.draws) {
    const drawn = await readyToDraw(actor, entry.label);
    if (!drawn) return null;
    // PAID WHEN ITS STRIKE IS MADE (3.706.0) — see `paysAtStrike`.
    if (!paysAtStrike(state.key)) await spendActionCost(actor, entry.apCost, entry.label, { traits: entry.traits });
    const run = RUN[state.key];
    return run ? run(actor, item, entry, drawn) : null;
  }
  // LUNGE (3.704.0; 3.705.0 with any attack action): its own question —
  // which action — then that action, run as itself. See `runLunge`.
  if (entry.lunge) return runLunge(actor, item, entry);
  // THE STRIKE PAYS (`strikePays`, 3.704.0): its AP is charged by the attack
  // workflow, not here.
  const chosen = MELEE_WEAPON_FEATS.has(state.key) ? await chooseMeleeAttack(actor, entry.label)
    : ANY_WEAPON_FEATS.has(state.key) ? await chooseAnyAttack(actor, entry.label) : undefined;
  if (chosen === null) return null;
  if (entry.apCost !== "0" && !entry.strikePays) {
    // A STRIKE FEAT PAYS WHEN ITS STRIKE IS MADE (3.706.0) — see `paysAtStrike`.
    if (!paysAtStrike(state.key)) await spendActionCost(actor, entry.apCost, entry.label, { traits: entry.traits });
  }
  const run = RUN[state.key];
  return run ? run(actor, item, entry, chosen ?? null) : null;
}

/**
 * LUNGE WITH AN ACTION (3.705.0). Graham, 20 November 2026: "Using your melee
 * weapon, you may take an action with the attack trait" means any of them.
 *
 * Asked first, before anything is spent: which action (Strike, the basic
 * attack actions, the action feats this character has; `lungeActionOptions`).
 *   Strike          the 3.704.0 path: the weapon, then the Strike with Reach.
 *   anything else   run as itself — its own AP, gates, checks and card —
 *                   while the Lunge is in scope (lunge-scope.mjs): it gains
 *                   the Reach trait, 5 ft further at the trait's -2 there
 *                   (none in Lunging Stance; 3.705.1).
 * A short Lunge card follows an action that happened.
 */
async function runLunge(actor, item, entry) {
  const featNames = Array.from(actor?.items ?? []).filter((i) => i.type === "feat").map((i) => i.name);
  const options = lungeActionOptions({ featNames });
  const pick = await chooseFrom(`${entry.label} — Which Action?`, "Lunge with:",
    options.map((o) => [`${o.kind}:${o.key}`, o.label]));
  if (!pick) return null;
  const [kind, key] = pick.split(":");
  if (kind === "strike") {
    const chosen = await chooseLungeWeapon(actor, entry.label);
    if (chosen === null) return null;
    return RUN.lunge(actor, item, entry, chosen ?? null);
  }
  const lungingStance = lungingStanceActive(Array.from(actor.appliedEffects ?? actor.effects ?? []).map((e) => ({
    name: e.name, disabled: e.disabled, flags: e.flags
  })));
  const terms = lungeStrikeTerms({ lungingStance });
  const { withLunge } = await import("./lunge-scope.mjs");
  let result = null;
  let label = key;
  if (kind === "basic") {
    const { BASIC_ACTIONS } = await import("../data/basic-actions.mjs");
    const action = BASIC_ACTIONS.find((a) => a.key === key);
    if (!action) return null;
    label = action.name;
    const { resolveAction } = await import("./action-workflow.mjs");
    const { actionNeedsSkillChoice } = await import("./action.mjs");
    // AS THE SHEET'S ACTION BUTTON STARTS IT (actor-sheet `useStaticAction`).
    result = await withLunge(actor, terms, () => resolveAction(actor, action, {
      invokedSkillKey: actionNeedsSkillChoice(action) ? null : (action.skills?.[0] ?? null)
    }));
  } else if (kind === "feat") {
    const feat = Array.from(actor.items ?? []).find((i) => i.type === "feat" && String(i.name).trim().toLowerCase() === key);
    if (!feat) return null;
    label = feat.name;
    result = await withLunge(actor, terms, () => runActionFeat(actor, feat));
  }
  // NOTHING BACK IS "NOTHING HAPPENED": cancelled, refused before the roll,
  // or (a feat, `struckOrNull`, 3.705.2) no Strike made. No Lunge card then.
  if (result === null || result === undefined) return result;
  await card(actor, entry.label, [
    line(`<strong>${esc(actor.name)}</strong> lunges: <strong>${esc(label)}</strong> reaches 5 ft further.`),
    lungingStance
      ? line("<em>Lunging Stance: the Reach trait's -2 is negated — no penalty.</em>")
      : line("<em>The Reach trait's -2 applies when the target is in the extra 5 ft; nothing against an adjacent foe.</em>")
  ]);
  return result;
}

/**
 * LUNGE'S WEAPON (3.704.0). One wielded melee weapon that does not already
 * have Reach (`lungeWeapons`). Asked only when there are two or more; one is
 * used without a question. None, because every melee weapon in hand already
 * has Reach, is refused with the reason: Lunge would add only its -1.
 *
 * @returns {Promise<Item|null>} the weapon; null when cancelled or refused
 */
async function chooseLungeWeapon(actor, label) {
  const { eligible, reachAlready } = lungeWeapons(Array.from(actor?.items ?? []));
  if (!eligible.length) {
    ui.notifications.warn(reachAlready.length
      ? `${label}: ${reachAlready.map((w) => w.name).join(", ")} already ${reachAlready.length === 1 ? "has" : "have"} the Reach trait, so Lunge adds nothing. Use Strike.`
      : `${label}: you must be wielding a melee weapon.`);
    return null;
  }
  if (eligible.length === 1) return eligible[0];
  const pick = await chooseFrom(`${label} — Which Weapon?`, "Lunge with:",
    eligible.map((w) => [w.id, `${w.name}${w.system?.damage ? ` (${w.system.damage})` : ""}`]));
  return eligible.find((w) => w.id === pick) ?? null;
}

/**
 * QUICK DRAW'S DRAW, SETTLED BEFORE THE AP (3.702.0). Which weapon
 * (`chooseWeaponToDraw`), the Hand & a Half grip when it has one (asked as
 * the sheet's equip toggle asks), and whether a hand is free for it
 * (`canEquip`, the sheet's own test). Refused with the reason, at no cost,
 * when the hands are full.
 *
 * @returns {Promise<{weapon: Item, grip: boolean|null}|null>}
 */
async function readyToDraw(actor, label) {
  const weapon = await chooseWeaponToDraw(actor, label);
  if (!weapon) return null;
  const { canEquip, isHandAndAHalf, promptTwoHandedGrip } = await import("../held-items-workflow.mjs");
  let grip = null;
  if (isHandAndAHalf(weapon.system?.traits)) {
    grip = await promptTwoHandedGrip(weapon.name, Boolean(weapon.system?.twoHandedGrip));
    if (grip === null) return null;
  }
  const asHeld = grip === null
    ? weapon
    : { id: weapon.id, name: weapon.name, type: weapon.type, system: { ...weapon.system, twoHandedGrip: grip } };
  const hands = canEquip(actor, asHeld);
  if (!hands.allowed) {
    ui.notifications.warn(`${label}: ${hands.reason} Release something first.`);
    return null;
  }
  return { weapon, grip };
}

const RUN = {
  async "combat grapple"(actor, item, entry, chosen = null) {
    const weapon = chosen ?? meleeWeapon(actor);
    const checks = await strikePlan(actor, weapon, "combat grapple");
    const check = checks[0];
    const hit = Boolean(check?.attackOutcome?.hits);
    // THE GRAB IS LAID, NOT ONLY SAID (3.706.0; Graham: "Yes"). Grabbed, its
    // clock and who holds it, as a Grapple Attack lays them — through the
    // GM's client when the target is not this player's (3.706.0).
    const target = check?.strikeTarget ?? null;
    const grab = combatGrappleGrab({ hits: hit && Boolean(target), inCombat: Boolean(game.combat?.started), round: game.combat?.round });
    let grabbed = false;
    if (grab.grab) {
      const { applyBasicActionConditionEffects, recordInflictedBy } = await import("./basic-action-conditions.mjs");
      await applyBasicActionConditionEffects([{ target: "target", conditionKey: "grabbed", active: true }], actor, target,
        { expiresRound: grab.expiresRound });
      grabbed = Boolean(target.hasCondition?.("grabbed"));
      if (grabbed) await recordInflictedBy(target, actor, "grabbedBy");
    }
    await card(actor, entry.label, [
      refusedLine(checks),
      line(!hit
        ? `<strong>${esc(actor.name)}</strong> misses, and there is nothing to take hold of.`
        : grabbed
          ? `<strong>${esc(actor.name)}</strong> lands the blow and takes hold with the free hand — <strong>${esc(target?.name ?? "the target")}</strong> is <strong>Grabbed</strong>.`
          : `<strong>${esc(actor.name)}</strong> lands the blow, but <strong>${esc(target?.name ?? "the target")}</strong> could not be Grabbed.`),
      grabbed ? line(grab.expiresRound !== null
        ? "<em>Grabbed until the end of your next turn, or until they Escape.</em>"
        : "<em>Grabbed until the end of your next turn, or until they Escape — no encounter running, so clear it by hand.</em>") : ""
    ]);
    return struckOrNull(checks);
  },

  async "distracting strike"(actor, item, entry, chosen = null) {
    const weapon = chosen ?? meleeWeapon(actor);
    const checks = await strikePlan(actor, weapon, "distracting strike");
    const check = checks[0];
    const result = distractingStrike({
      hits: Boolean(check?.attackOutcome?.hits),
      critical: Boolean(check?.attackOutcome?.critical)
    });
    await card(actor, entry.label, [
      refusedLine(checks),
      line(result.flatFooted
        ? `The blow lands as a distraction — the target is <strong>flat-footed</strong> until the beginning of their next turn.`
        : `The manoeuvre misses.`),
      result.flatFooted
        ? line(result.damage
          ? "<em>A critical, so it deals its <strong>normal damage</strong> as well.</em>"
          : "<em>It deals <strong>no damage</strong> — that is the trade.</em>")
        : ""
    ]);
    return struckOrNull(checks);
  },

  async "double shot"(actor, item, entry, chosen = null) {
    const foes = nearbyEnemies(actor, 999);
    const picks = await chooseMany(entry.label, "Two different targets — tick exactly two:", foes);
    if (picks.length !== 2) {
      ui.notifications.warn(`${entry.label}: pick exactly two different targets.`);
      return;
    }
    const weapon = Array.from(actor.items).find((i) => i.type === "weapon" && i.system?.equipped
      && (i.system?.attackMode === "missile" || i.system?.attackMode === "ranged"));
    const checks = await strikePlan(actor, weapon, "double shot", { targetsPerStrike: picks });
    await card(actor, entry.label, [
      refusedLine(checks),
      line(`Two shots, at <strong>${esc(picks[0].actor?.name)}</strong> and <strong>${esc(picks[1].actor?.name)}</strong>, each at <strong>-2</strong>.`),
      line("<em>Both count toward your multiple attack penalty, but it did not climb between them.</em>")
    ]);
  },

  // LUNGE (3.704.0; Graham, 20 November 2026: "the Lunge feat does not work
  // correctly"). "Using your melee weapon, you may take an action with the
  // attack trait. This action gains the reach trait for that Strike. This
  // strike is subject to a -1-circumstance penalty." Until 3.704.0 it queued
  // a -1 tick-box and nothing else, so a foe at 10 ft was still refused as
  // beyond reach. Now the Strike has the Reach trait: +5 ft, and its -2 at the
  // extra distance (3.705.1, Graham's revised feat: no -1 of its own);
  // Lunging Stance negates the -2.
  async lunge(actor, item, entry, chosen = null) {
    const weapon = chosen ?? null;
    const lungingStance = lungingStanceActive(Array.from(actor.appliedEffects ?? actor.effects ?? []).map((e) => ({
      name: e.name, disabled: e.disabled, flags: e.flags
    })));
    const terms = lungeStrikeTerms({ lungingStance });
    const checks = await strikePlan(actor, weapon, "lunge", terms);
    if (!checks.resolved) return;
    await card(actor, entry.label, [
      line(`<strong>${esc(actor.name)}</strong> lunges with <strong>${esc(weapon?.name ?? "a melee weapon")}</strong>: the Strike has the <strong>Reach</strong> trait (+5 ft).`),
      lungingStance
        ? line("<em>Lunging Stance: the Reach trait's -2 is negated — no penalty.</em>")
        : line("<em>The Reach trait's -2 applies when the target is in the extra 5 ft; nothing against an adjacent foe.</em>")
    ]);
  },

  // THE DRAW, THEN THE STRIKE (3.702.0). The weapon goes into the hand
  // first, as the sheet's equip toggle puts it there (out of any sack, with
  // its grip), so the Strike is made with a held weapon. It stays drawn if
  // the Strike is refused (out of reach, no target): the Interact happened.
  async "quick draw"(actor, item, entry, drawn = null) {
    const weapon = drawn?.weapon ?? null;
    // WHERE IT WAS, so a refused Strike puts it back (3.706.0).
    const before = weapon ? quickDrawRestore(weapon.system, insideId(weapon)) : null;
    if (weapon) {
      const changes = { "system.equipped": true, ...leaveChanges(weapon) };
      if (drawn.grip !== null && drawn.grip !== undefined) changes["system.twoHandedGrip"] = drawn.grip;
      await weapon.update(changes);
    }
    const checks = await strikePlan(actor, weapon, "quick draw");
    // NO STRIKE, NO DRAW, NO AP (3.706.0). Quick Draw is one motion — the
    // draw and the Strike — and Graham ruled that a refused Strike costs the
    // feat nothing; a draw kept for free would be an Interact for 0 AP. The
    // weapon goes back where it was. (3.702.0 to 3.705.2 kept it drawn,
    // having already charged the AP.)
    const unmade = !checks.resolved;
    if (unmade && weapon && before) await weapon.update(before);
    await card(actor, entry.label, [
      refusedLine(checks),
      unmade
        ? line(`<em>${esc(weapon?.name ?? "The weapon")} goes back where it was: no Strike, so no draw.</em>`)
        : line(`<strong>${esc(actor.name)}</strong> draws <strong>${esc(weapon?.name ?? "a weapon")}</strong> and strikes in one motion — the Interact and the Strike together for <strong>1 AP</strong>.`)
    ]);
    return struckOrNull(checks);
  },

  async "reverse strike"(actor, item, entry, chosen = null) {
    const foes = nearbyEnemies(actor, 5);
    const picks = await chooseMany(entry.label, "Two of the enemies flanking you — tick exactly two:", foes);
    if (picks.length !== 2) {
      ui.notifications.warn(`${entry.label}: pick exactly two flanking enemies.`);
      return;
    }
    const weapon = chosen ?? meleeWeapon(actor);
    const checks = await strikePlan(actor, weapon, "reverse strike", { targetsPerStrike: picks });
    await card(actor, entry.label, [
      refusedLine(checks),
      line(`<strong>${esc(actor.name)}</strong> turns the flank against itself — one Strike each at `
        + `<strong>${esc(picks[0].actor?.name)}</strong> and <strong>${esc(picks[1].actor?.name)}</strong>.`),
      line("<em>Both at the same multiple attack penalty, and together they count as one attack for raising it.</em>")
    ]);
  },

  async skirmish(actor, item, entry, chosen = null) {
    // THE STEP AND THE STRIKE, IN EITHER ORDER (3.700.0; see action-feats.mjs
    // `skirmishLeg`). The 1 AP is already paid. Before, this rolled the
    // Strike here and granted no Step at all.
    const weapon = chosen ?? meleeWeapon(actor);
    if (!weapon) {
      ui.notifications.warn(`${entry.label}: you have no weapon to strike with.`);
    }
    const { stepDistance } = await import("./movement-workflow.mjs");
    const stepFeet = stepDistance(actor);
    const combat = game.combat?.started ? game.combat : null;
    const apAtArm = Number(actor.system?.resources?.ap?.value ?? 0);
    if (combat) {
      const { armCompoundLeg } = await import("./compound-action-workflow.mjs");
      await armCompoundLeg(actor, skirmishLeg(stepFeet, apAtArm), entry.label);
    }
    const button = weapon
      ? `<p style="margin:6px 0 2px"><button type="button" data-action="skirmishStrike">Strike: ${esc(weapon.name)}</button></p>`
      : "";
    return ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="trg-prime trg-check-card"><h3 style="margin:0 0 4px 0">${esc(entry.label)}</h3>${[
        line(`<strong>${esc(actor.name)}</strong> strikes and steps — both for <strong>1 AP</strong>, in either order.`),
        line(combat
          ? `<strong>Step:</strong> drag the token up to <strong>${stepFeet} ft</strong> — no AP, no reactions provoked.`
          : `<strong>Step:</strong> up to ${stepFeet} ft — out of combat, move the token freely.`),
        weapon ? line("<strong>Strike:</strong> target the creature and press the button — before or after the Step.") : "",
        combat ? line("<em>Taking any other action first removes whichever half is left.</em>") : "",
        button
      ].filter(Boolean).join("")}</div>`,
      flags: { [SYSTEM_ID]: { skirmish: {
        actorUuid: actor.uuid, weaponId: weapon?.id ?? null, used: false,
        combatId: combat?.id ?? null, round: Number(combat?.round ?? 0), turn: Number(combat?.turn ?? 0),
        apAtArm
      } } }
    });
  },

  async "striding charge"(actor, item, entry, chosen = null) {
    const inTheWay = nearbyEnemies(actor, 60);
    const blockers = await chooseMany(entry.label,
      "Tick every creature you are barging through, in the order you meet them:", inTheWay);
    const { TRGCheck } = await import("../dice/check.mjs");
    const results = [];
    for (const token of blockers) {
      const dc = Number(token.actor?.system?.combat?.saves?.fortitude?.dc
        ?? 10 + Number(token.actor?.system?.identity?.level ?? 0));
      const check = await TRGCheck.roll({
        actor, label: `${entry.label} — Athletics`, subtitle: `through ${token.actor?.name}`,
        type: "skill", dc
      });
      results.push({ name: token.actor?.name ?? "a creature", dc, roll: Number(check?.outcome?.total ?? 0) });
    }
    const outcome = stridingCharge(results);
    await card(actor, entry.label, [
      ...outcome.passed.map((p) => line(`Barged past <strong>${esc(p.name)}</strong> (DC ${p.dc}).`)),
      outcome.stoppedBy
        ? line(`<strong>Stopped</strong> before <strong>${esc(outcome.stoppedBy.name)}</strong> (DC ${outcome.stoppedBy.dc}) — your movement ends there.`)
        : line("<strong>You reach your target</strong> — take the 1 AP Attack action now."),
      line("<em>This movement does not provoke reactions.</em>")
    ]);
  },

  async swipe(actor, item, entry, chosen = null) {
    const foes = nearbyEnemies(actor, 5);
    const picks = await chooseMany(entry.label,
      `Up to ${SWIPE_MAX_TARGETS} adjacent foes to catch in the arc:`, foes);
    if (!picks.length) return;
    const weapon = chosen ?? meleeWeapon(actor);
    // TARGET THE FIRST OF THE ARC. Without this the player is asked who
    // is in the arc and then asked AGAIN who to hit — two target
    // questions for one action, found in the live pass. The Strike is
    // rolled against the first pick; the second is a comparison on the
    // card, which is exactly what "compare the attack result to the DB
    // of up to two adjacent foes" describes.
    const checks = await strikePlan(actor, weapon, "swipe", { targetsPerStrike: [picks[0]] });
    const check = checks[0];
    const total = Number(check?.outcome?.total ?? 0);
    const results = swipeOutcome(total, picks.map((t) => ({
      name: t.actor?.name,
      db: Number(t.actor?.system?.combat?.defence?.total ?? t.actor?.system?.combat?.defence ?? 0)
    })));
    await card(actor, entry.label, [
      refusedLine(checks),
      line(`One arc, result <strong>${total}</strong>:`),
      ...results.map((r) => line(`<strong>${esc(r.name)}</strong> — DB ${r.db}: ${r.hit ? "<strong>hit</strong>" : "missed"}.`)),
      line("<em>One damage roll, applied to each it reached — resolve it against each of their own DR.</em>"),
      sweepAppliesToAll(weapon?.system?.traits)
        ? line("<em>Sweep: its modifier applies to <strong>all</strong> Swipe attacks, not only the second.</em>")
        : "",
      line("<em>This counts as <strong>two</strong> attacks for your multiple attack penalty.</em>")
    ]);
  },

  async "vital strike"(actor, item, entry, chosen = null) {
    const location = await chooseFrom(entry.label, "Aim for which location?",
      Object.entries(VITAL_STRIKE_LOCATIONS).map(([k, v]) => [k, v]));
    if (!location) return;
    const weapon = chosen ?? meleeWeapon(actor);
    const checks = await strikePlan(actor, weapon, "vital strike");
    const check = checks[0];
    const critical = Boolean(check?.attackOutcome?.critical);
    await card(actor, entry.label, [
      refusedLine(checks),
      line(`<strong>${esc(actor.name)}</strong> aims for the <strong>${esc(VITAL_STRIKE_LOCATIONS[location])}</strong>.`),
      critical
        ? line(`<em>A critical — when you roll the injury, you may step the result up to the next one that strikes the ${esc(VITAL_STRIKE_LOCATIONS[location])}. `
          + `From a roll of R that is <strong>${esc(String(nextResultAtLocation(1, location, hitLocationFromUnitDie)))}</strong> and every tenth after it.</em>`)
        : line("<em>No critical, so the aim buys nothing this time.</em>")
    ]);
    if (critical) await actor.setFlag(SYSTEM_ID, "vitalStrikeLocation", location);
    return struckOrNull(checks);
  },

  async "void step"(actor, item, entry, chosen = null) {
    const watchers = nearbyEnemies(actor, 60);
    const pick = await chooseFrom(entry.label, "Slip out of whose sight?",
      watchers.map((t) => [t.id, t.actor?.name ?? "creature"]));
    const target = watchers.find((t) => t.id === pick) ?? null;
    const { TRGCheck } = await import("../dice/check.mjs");
    const dc = Number(target?.actor?.system?.combat?.perception?.dc
      ?? 10 + Number(target?.actor?.system?.identity?.level ?? 0));
    const check = target
      ? await TRGCheck.roll({ actor, label: `${entry.label} — Stealth`, subtitle: `against ${target.actor?.name}`, type: "skill", dc })
      : null;
    const hidden = Boolean(check && Number(check.outcome?.total ?? 0) >= dc);
    await card(actor, entry.label, [
      line("<strong>Stride</strong> without provoking reactions."),
      target
        ? line(hidden
          ? `<strong>Hidden</strong> from <strong>${esc(target.actor?.name)}</strong> until the start of your next turn.`
          : `<strong>${esc(target.actor?.name)}</strong> keeps you in sight.`)
        : line("<em>No watcher chosen — the movement alone is the benefit.</em>"),
      hidden ? line("<em>It ends the moment you attack or do anything else noticeable.</em>") : ""
    ]);
  }
};

/** Knife Flurry is triggered, not pressed — see action-feat-detection.mjs. */
export async function runKnifeFlurry(actor) {
  const entry = ACTION_FEATS["knife flurry"];
  const state = featStateFor(actor, "Knife Flurry");
  if (!state.usable) {
    ui.notifications.warn(`${entry.label}: ${state.reason}.`);
    return null;
  }
  const { resolveAction } = await import("./action-workflow.mjs");
  const { SKILL_ACTIONS } = await import("../data/skill-actions.mjs");
  const feint = (SKILL_ACTIONS ?? []).find((a) => a.key === "feint");
  await card(actor, entry.label, [
    line(`<strong>${esc(actor.name)}</strong> follows the knife with a feint — <strong>0 AP</strong>.`),
    line("<em>It carries the attack trait, so your multiple attack penalty applies and then climbs.</em>")
  ]);
  if (feint) await resolveAction(actor, { ...feint, apCost: "0" });
  // THE PENALTY CLIMBS. "This action has the attack trait and is
  // therefore subject to your multiple attack penalty" — subject to it
  // means it is one of your attacks, so it advances the ladder too.
  await setAttackCount(actor, attackCountOf(actor) + 1);
  return true;
}

/* ------------------------------------------------------------------ */
/* Skirmish's Strike button                                            */
/* ------------------------------------------------------------------ */

/** The card's Strike pressed: the feat's Strike, keeping its own Step. */
async function pressSkirmishStrike(message) {
  const raw = message.getFlag(SYSTEM_ID, "skirmish");
  const combat = game.combat?.started ? game.combat : null;
  const actorDoc = raw ? await fromUuid(raw.actorUuid).catch(() => null) : null;
  const actor = actorDoc?.actor ?? actorDoc;
  const allowed = skirmishStrikeAllowed(raw, {
    combatId: combat?.id ?? null, round: Number(combat?.round ?? 0), turn: Number(combat?.turn ?? 0),
    ap: Number(actor?.system?.resources?.ap?.value ?? 0)
  });
  if (!allowed.ok) { ui.notifications.warn(`Skirmish: ${allowed.reason}.`); return null; }
  const weapon = actor?.items?.get?.(raw.weaponId);
  if (!actor || !weapon) { ui.notifications.warn("Skirmish: that creature or weapon is no longer there."); return null; }
  const checks = await strikePlan(actor, weapon, "skirmish", { keepsStep: true });
  // A STRIKE THE WORKFLOW REFUSED (no reach, no target, no ammunition)
  // was not made, so the button stays live for another go.
  if (checks.resolved > 0) await message.setFlag(SYSTEM_ID, "skirmish", { ...raw, used: true });
  else if (checks.refused) await card(actor, "Skirmish", [refusedLine(checks)]);
  return checks;
}

export function registerSkirmishHooks() {
  Hooks.on("renderChatMessageHTML", (message, html) => {
    const raw = message.getFlag?.(SYSTEM_ID, "skirmish");
    if (!raw) return;
    for (const button of html.querySelectorAll?.('[data-action="skirmishStrike"]') ?? []) {
      if (raw.used) { button.disabled = true; button.textContent = `✓ ${button.textContent.replace(/^✓ /, "")}`; continue; }
      bindOnce(button, "click", async (event) => {
        event.preventDefault();
        button.disabled = true;
        try {
          const checks = await pressSkirmishStrike(message);
          if (!checks?.resolved) button.disabled = false;
        } catch (err) { button.disabled = false; throw err; }
      });
    }
  });
}
