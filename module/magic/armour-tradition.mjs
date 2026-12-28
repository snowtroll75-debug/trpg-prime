/**
 * TRG Prime | WHICH TRADITION'S ARMOUR RULE A CAST FOLLOWS (3.721.110, R-0184).
 *
 * "Casting in Armour" is worded by the caster: "Arcane spellcasters are
 * prohibited from wearing any armour whilst casting." The cast handed the
 * rule the spell's whole tradition line instead, and "arcane, ethereal" is
 * none of the four words it knows, so a spell of two or more traditions was
 * never penalised for anybody.
 *
 * Graham's ruling, 28 December 2026: by the caster's own tradition. As
 * 3.713.1 already reads a spell of several traditions for Forbidden Magic
 * (high-magic.mjs), it is narrowed to the caster's when the spell lists it.
 *
 *   a feat slot's spell       that slot's tradition (a Divine Knight's
 *                             divinity spell is free in any armour);
 *   an archetype's cantrip    that archetype's tradition;
 *   otherwise                 the caster's own, when the spell lists it;
 *   none of those listed      the spell's own line, as before.
 *
 * A line of several left at the end is charged by its easiest tradition:
 * see `armourCastingPenalty`.
 */
import { actorCastTradition } from "./class-magic.mjs";
import { archetypeCantripMark, archetypeCastingByName } from "./archetype-casting.mjs";
import { featSlotMark } from "./feat-casting.mjs";
import { effectiveSpellTradition, traditionList } from "./tradition-gate.mjs";

/**
 * @param {Actor} actor the caster
 * @param {Item} spell the spell item, for the record of where it came from
 * @param {object} spellData its data as cast
 * @returns {string} one tradition, or a comma list
 */
export function armourTraditionOf(actor, spell, spellData) {
  const line = effectiveSpellTradition(spellData?.tradition, actor?.system?.magic?.tradition);
  const listed = traditionList(line);
  if (listed.length < 2) return line;
  const archetype = archetypeCantripMark(spell);
  const sources = [
    featSlotMark(spell)?.tradition,
    archetype ? archetypeCastingByName(archetype.source)?.tradition : "",
    actorCastTradition(actor, line)
  ];
  for (const source of sources) {
    const own = traditionList(source ?? "");
    const matched = listed.filter((t) => own.includes(t));
    if (matched.length) return matched.join(", ");
  }
  return line;
}
