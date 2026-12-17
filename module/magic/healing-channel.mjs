/**
 * HEALING CHANNEL, and what "increased TO" means.
 *
 * NEW at 3.475.0. Pure; no Foundry.
 *
 * ─────────────────────────────────────────────────────────────────────
 * THE FEAT.
 *
 *   "Furthermore, when casting the Cure spell, the amount healed is
 *    INCREASED TO d10's (and +10 for ranged)."
 *
 * THE SPELL IT CHANGES.
 *
 *   Cure, 2 AP: "The spell has a range of 30 feet and restores an
 *   ADDITIONAL 8 HP" — the pack carries that mode as `1d8 + 8`.
 *
 * ─────────────────────────────────────────────────────────────────────
 * FOUND IN A LIVE SESSION, 2 September 2026: THE +10 WAS ADDED, NOT
 * SUBSTITUTED.
 *
 * The old code upgraded the dice and then appended a term:
 *
 *     "1d8 + 8"  →  "1d10 + 8"  →  "1d10 + 8 + 10"
 *
 * so a ranged Cure healed 1d10+18. Graham reported it from the table.
 * The comment beside it even stated the wrong reading out loud — "the
 * 2 AP Cure mode's own +8 stays — the +10 is IN ADDITION" — which is how
 * a misreading survives review: it had been written down as though it
 * were the rule.
 *
 * "INCREASED TO" IS A REPLACEMENT, AND THE SENTENCE PROVES ITSELF.
 * The same clause does both halves: d8 becomes d10, and 8 becomes 10.
 * Nobody reads "increased to d10's" as "roll a d8 AND a d10", so the
 * bracket that follows cannot mean "+8 AND +10". One sentence, one kind
 * of change, applied twice.
 *
 * WHY IT IS ITS OWN FILE. The rule lived inline in a 600-line cast
 * function, where nothing could test it and the only description of it
 * was a comment asserting the opposite of the book. Pulled out, it is
 * eight lines the harness can drive.
 */

/** The die faces this feat upgrades, and what to. */
const DIE_FROM = /d8\b/gi;
const DIE_TO = "d10";

/** The flat bonus a ranged Cure gets under this feat. */
export const RANGED_BONUS = 10;

/** A trailing flat term — "1d8 + 8" has one, "1d8" does not. */
const FLAT_TERM = /\s*\+\s*(\d+)\s*$/;

/**
 * Is this AP mode the ranged one the feat's bracket is about?
 *
 * ASKED OF THE RANGE, which is where Cure puts the distinction — the
 * 1 AP mode is "Touch" and the 2 AP mode is "30 feet". The 3 AP mode
 * carries no range at all (it is a radius) and has no flat bonus to
 * replace, so it is correctly not "ranged" for this purpose.
 */
export function isRangedCure(range) {
  return /\b(feet|ft)\b/i.test(String(range ?? ""));
}

/**
 * The healing formula this feat produces.
 *
 * @param {string} formula the AP mode's own formula
 * @param {boolean} ranged from `isRangedCure`
 * @returns {string}
 */
export function healingChannelFormula(formula, ranged) {
  const source = String(formula ?? "").trim();
  if (!source) return source;
  const upgraded = source.replace(DIE_FROM, DIE_TO);
  if (!ranged) return upgraded;
  // REPLACE THE FLAT TERM, DO NOT ADD TO IT. This is the whole fix:
  // "1d8 + 8" becomes "1d10 + 10" and not "1d10 + 8 + 10".
  if (FLAT_TERM.test(upgraded)) {
    return upgraded.replace(FLAT_TERM, ` + ${RANGED_BONUS}`);
  }
  // A RANGED MODE WITH NO FLAT TERM still gains the bonus — there is no
  // such mode in Cure today, and inventing a refusal for one would be a
  // rule about a spell nobody has written.
  return `${upgraded} + ${RANGED_BONUS}`;
}

/**
 * THE WARP'S DICE, TOO (3.721.68, R-0130). Graham, 17 December 2026: "The
 * die increases to d10 from d8 but is still applying d8's when warped, this
 * should also be d10's." Cure's warp ("the amount of healing increases by
 * 1d8") adds its die through `warpMods.healDice` / `damageDice`, which this
 * feat's formula rewrite never saw, so a warped Channel Cure rolled
 * `1d10 + 1d8`. The same "increased to d10's" applies to every d8 the cast
 * heals with. The warp's flat step needs nothing: `warpedRowExtra` multiplies
 * the row's own constant, already 10 here, so it grows by 10 per step.
 *
 * @param {object} warpMods the cast's aggregated warp mods (not changed)
 * @returns {object} the same mods with their healing dice made d10
 */
export function healingChannelWarpMods(warpMods = {}) {
  const out = { ...warpMods };
  for (const key of ["healDice", "damageDice"]) {
    if (typeof out[key] === "string" && out[key]) out[key] = out[key].replace(DIE_FROM, DIE_TO);
  }
  return out;
}

/** Does this cast qualify at all? */
export function healingChannelApplies(spellName, hasFeat) {
  return Boolean(hasFeat) && /^cure$/i.test(String(spellName ?? "").trim());
}

/*
 * ─────────────────────────────────────────────────────────────────────
 * THE MEDICINE HALF, ASKED AT THE CHECK (3.721.34).
 *
 *   "When using the Medicine skill to heal the injuries of a target, you
 *    may expend PP to grant yourself a bonus to the check. You may expend
 *    an amount of PP equal to half your caster level (round up) to a
 *    maximum of 5 PP. Each PP grants you a +1-class bonus to the medicine
 *    check."
 *
 * FOUND AT GRAHAM'S TABLE, 9 December 2026: the bonus was not applied and
 * the PP was not spent. The only way in was the feat's own Use button,
 * which spent the PP and queued the bonus UNTICKED in whatever dialog came
 * next. A cleric who went straight to Treat Wounds was never asked; one who
 * pressed the button and did not tick the row paid for nothing.
 *
 * "You may expend PP ... to the check" is a choice made AT the check, so
 * it is asked there: after every prompt that can still cancel the action,
 * spent where the action is committed, and added to the roll itself.
 *
 * WHICH CHECKS. "Heal the injuries of a target" is the Healing trait on a
 * Medicine action: Treat Wounds and Treat Injury carry it. First Aid only
 * slows bleeding and does not; Treat Disease and Treat Toxin cure an
 * affliction. A Treat Wounds rolled with another skill (Natural Medicine's
 * Survival) is not "using the Medicine skill", so it is not offered.
 */

/** The Medicine actions that heal a target's injuries. */
export const HEALING_CHANNEL_ACTIONS = Object.freeze(["treatWounds", "treatInjury"]);

/** The feat's own cap, before half the caster level. */
const HEALING_CHANNEL_CAP = 5;

/**
 * The most PP this check may take: half the caster level rounded up, at
 * most 5, and no more than the pool holds. Overspending into Soul Drain is
 * not offered — "you may expend" reads as spending what you have.
 */
export function healingChannelMaxSpend(casterLevel, ppValue) {
  const half = Math.ceil(Math.max(0, Math.trunc(Number(casterLevel) || 0)) / 2);
  const pool = Math.max(0, Math.trunc(Number(ppValue) || 0));
  return Math.max(0, Math.min(HEALING_CHANNEL_CAP, half, pool));
}

/** Is this check one Healing Channel is offered on? */
export function healingChannelOffered(actionKey, skillKey, hasFeat) {
  return Boolean(hasFeat)
    && HEALING_CHANNEL_ACTIONS.includes(String(actionKey ?? ""))
    && String(skillKey ?? "").toLowerCase() === "medicine";
}

/** The roll's row for a spend: +1 class per PP. */
export function healingChannelRow(spend) {
  const n = Math.max(0, Math.trunc(Number(spend) || 0));
  return n ? { label: `Healing Channel (${n} PP)`, value: n, type: "class" } : null;
}

/**
 * Was the bonus already bought with the feat's Use button? Then the check
 * does not ask again: the queued row is the spend, and it arrives ticked.
 */
export function healingChannelQueued(pendingEntries) {
  return (Array.isArray(pendingEntries) ? pendingEntries : [])
    .some((e) => /^healing channel\b/i.test(String(e?.label ?? "")));
}
