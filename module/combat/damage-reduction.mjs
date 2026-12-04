/**
 * ONE BLOW'S HP DAMAGE REDUCED, AFTER ITS DEFENCES AND BEFORE TEMPORARY HP
 * (3.721.11; Echoes of Steel's Arcane Brace, seam D29). Pure; no Foundry.
 *
 * "Reduce the HP damage from the triggering attack by 4, after all normal
 * damage mitigation but before applying temporary HP. This does not prevent
 * any critical injury or other effect of the attack."
 *
 * Nothing could say that. A damage reaction (3.681.0) grants resistance or
 * immunity, which meet the blow WITH its defences, not after them; Sacrificing
 * Shield (3.499.0) moves damage below temporary HP, onto somebody else.
 *
 * THE DECLARATION: an applied effect carrying
 *
 *   flags.trg-prime.damageReduction = { amount: 4, label: "Arcane Brace" }
 *
 * is spent by the next blow to reach `applyDamageDirect` (the one primitive
 * every damage route crosses), whose number has already met DR, resistances,
 * weaknesses and immunities. The reduction comes off there, before Delayed
 * Respite holds the blow and before temporary HP absorbs it. The effect is
 * deleted by that blow, whatever is left of it. A spell lays it with a
 * `declare` row (magic/declared-effect.mjs); a module may lay it as it likes.
 *
 * ONLY THE NUMBER. A critical injury is rolled inline in the attack workflow,
 * and a condition is a separate path, so neither sees it, as the book asks.
 *
 * A REDIRECTED WOUND (Sacrificing Shield's caster taking the ally's share)
 * crosses no ward of its own, by the same loop guard, and does not spend it.
 */

const int = (v) => Math.trunc(Number(v) || 0);
const text = (v) => String(v ?? "").trim();

/** The flag, under the system's id. */
const DAMAGE_REDUCTION_FLAG = "damageReduction";

/** A declaration, or null when it is malformed or reduces nothing. */
export function normaliseDamageReduction(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const amount = int(raw.amount);
  if (amount <= 0) return null;
  return { amount, label: text(raw.label) || "Damage reduction" };
}

/** How the blow divides: what the reduction takes and what is left. A zero blow spends nothing. */
export function damageReductionSplit(record, damage) {
  const incoming = Math.max(0, int(damage));
  if (!record || incoming <= 0) return { reduced: 0, remaining: incoming, spent: false };
  const reduced = Math.min(record.amount, incoming);
  return { reduced, remaining: incoming - reduced, spent: true };
}

/** The first enabled effect carrying a declaration, with its record, or null. */
export function reductionCarrier(effects = [], systemId = "trg-prime") {
  for (const effect of Array.from(effects ?? [])) {
    if (!effect || effect.disabled) continue;
    const record = normaliseDamageReduction(effect.flags?.[systemId]?.[DAMAGE_REDUCTION_FLAG]);
    if (record) return { effect, record };
  }
  return null;
}

/** What the card says. */
export function damageReductionLine(targetName, label, split) {
  return `<strong>${label}</strong>: ${targetName}'s HP damage reduced by <strong>${split.reduced}</strong>`
    + ` (${split.reduced + split.remaining} → ${split.remaining}), after its defences and before temporary HP.`;
}
