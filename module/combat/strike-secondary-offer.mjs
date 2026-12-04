/**
 * SECONDARY DAMAGE OFFERED ONCE A STRIKE'S BLOW HAS LANDED (3.721.10;
 * Echoes of Steel's Arcane Impact, seam D28). Pure; no Foundry.
 *
 * "After the attack has successfully inflicted HP damage, you may expend an
 * amount of PP up to your class bonus −1 to inflict additional secondary force
 * damage … treated as secondary damage and otherwise follows the normal rules
 * for secondary damage."
 *
 * The Strike's other secondary packets (runes, spell riders, ammunition, a
 * creature's printed "plus 2d6 good") are known before the blow. This one is
 * decided after the HP damage is seen, so `registerStrikeSecondaryOffer`'s
 * offers are asked once the main damage has landed, on the attacking client,
 * and what they answer joins the same loop: rolled, met against the target's
 * own defences and the struck location's DR, applied, and told to
 * `trgPrimeSecondaryDamage`, exactly as a Flaming rune's packet (Graham,
 * 4 December 2026, W5-12 (a)).
 *
 * An offer answers `{ packets: [{ dice, type, label }], line }` or null. A
 * packet is magical unless it says `mundane: true`. A malformed packet is
 * dropped, not guessed at.
 */

const DICE = /^\s*\d+d\d+(\s*[+-]\s*\d+)?\s*$/i;
const TYPE = /^[a-z][a-z -]*$/i;

/** The packets an offer's answer carries, in the shape the Strike's secondary loop reads. */
export function offeredSecondaryPackets(answer) {
  const rows = Array.isArray(answer?.packets) ? answer.packets : [];
  const out = [];
  for (const row of rows) {
    const dice = String(row?.dice ?? "").replace(/\s+/g, "");
    const type = String(row?.type ?? "").trim().toLowerCase();
    if (!DICE.test(dice) || !TYPE.test(type) || /^0d/i.test(dice)) continue;
    const label = String(row?.label ?? "").trim() || "Secondary damage";
    out.push({
      label: `${label} (${dice} ${type})`,
      dice, type, secondaryCritical: null, conditional: false, resolved: false, applies: true,
      why: "", parameter: "", against: "", mundane: row?.mundane === true, offered: true
    });
  }
  return out;
}

/** Whether a landed blow is one the offers are asked about: HP damage taken, and not held in stasis. */
export function strikeOffersAsked({ taken = 0, damageCase = null } = {}) {
  return Number(taken) > 0 && damageCase !== "stasis";
}
