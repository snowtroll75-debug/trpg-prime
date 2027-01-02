/**
 * RUNES BOUGHT ON THEIR OWN (3.721.138, R-0216). Graham, 2 January 2027:
 * "Runes for armour, shields and weapons should be able to be purchased
 * separately, at the moment this is not possible."
 *
 * Chapter 11 already says what a rune on its own is: "A rune may also be
 * inscribed onto a special stone known as a Runestone. Creating a rune in this
 * way … stores the rune for later use." So that is what is bought: the rune's
 * printed price, and the stone's 80 gp unless the buyer has an empty one.
 * Transfer Runes then puts it on an item, as it always has.
 *
 * A LOOSE RUNE REMEMBERS WHAT IT IS FOR. The three Potency ladders share names
 * and not prices: Potency I is 200 gp for a weapon, 250 for armour and 550 for
 * a shield. A stone that said only "Potency I" would turn one into another.
 *
 * Pure. The window and the purse are in rune-purchase-workflow.mjs.
 */
import { perTierChoices, priceSelection, runePrice, runesFor, runesToField } from "./rune-catalogue.mjs";
import { parseSpellEffect, spellEffectFor } from "./rune-spell-effect.mjs";
import { runeKindOf } from "./rune-bearing.mjs";
import { isCracked, isRunestone, joinRuneEntries, splitRuneEntries, addRuneEntry } from "./rune-transfer.mjs";
import { normaliseRune, parseRunes } from "./runes.mjs";

const SYSTEM_ID = "trg-prime";
export const STORED_RUNE_FLAG = "storedRune";
export const RUNE_KINDS = Object.freeze({ weapon: "Weapon", armour: "Armour", shield: "Shield" });

/**
 * One rune's price, level and text, and what is still to be chosen.
 *
 * Priced by the Customise window's own sum. That one prices a whole item, so a
 * rune other than Potency is given a Potency I to stand on, whose price is
 * then taken off again.
 *
 * @param {string} kind weapon, armour or shield
 * @param {{key: string, tier: number, parameter?: string}} entry
 * @param {Array<{name: string, ppCost: number}>} spells
 */
export function looseRune(kind, entry, spells = []) {
  const rune = runesFor(kind).find((r) => r.key === entry?.key);
  const tier = rune?.tiers.find((t) => t.numeral === Number(entry?.tier));
  if (!rune || !tier) return { text: "", price: 0, level: 0, problems: ["Choose a rune."] };
  const stand = rune.potency ? [] : [{ key: "potency", tier: 1 }];
  const sum = priceSelection(kind, "legendary", [...stand, entry], { spells });
  const problems = [...sum.problems];
  // The Customise window lets a blank creature kind pass; a rune sold alone
  // has nobody left to ask.
  if (rune.parameter && !rune.parameter.choices.length && !rune.spell && !String(entry.parameter ?? "").trim()) {
    problems.push(`${rune.name} needs a ${rune.parameter.label.toLowerCase()} named.`);
  }
  // ONE ENERGY TYPE PER TIER, all named: there is no adding the second later.
  if (rune.parameter?.perTier && entry.parameter) {
    const { types, allowed } = perTierChoices(rune.key, entry.parameter, tier.numeral);
    if (types.length < allowed) problems.push(`${rune.name} ${tier.tier} protects against ${allowed} types. Choose ${allowed} different ones.`);
  }
  return {
    text: runesToField(kind, [entry]),
    price: sum.price - (rune.potency ? 0 : runePrice(kind, "potency", 1)),
    level: Math.max(Number(tier.level) || 0, sum.minimumLevel),
    problems
  };
}

/** The empty, uncracked stones a bought rune could go on. */
export function emptyRunestones(items = []) {
  return Array.from(items ?? []).filter((i) => i?.type === "gear" && isRunestone(i) && !isCracked(i)
    && Number(i.system?.quantity ?? 1) > 0 && !splitRuneEntries(i.system?.runes ?? "").length);
}

/**
 * What a stone becomes with this rune on it: worth the two together, at the
 * higher level, with a note of what to go back to.
 */
export function etchedStone(system, kind, rune) {
  const level = Number(system?.itemLevel) || 0;
  return {
    runes: rune.text,
    price: (Number(system?.price) || 0) + rune.price,
    itemLevel: Math.max(level, rune.level),
    stored: { kind, entry: rune.text, price: rune.price, level }
  };
}

/** What a stone goes back to when a bought rune leaves it, or null. */
export function emptiedStone(item, runes) {
  const stored = item?.flags?.[SYSTEM_ID]?.[STORED_RUNE_FLAG];
  if (!stored?.entry || splitRuneEntries(runes).includes(stored.entry)) return null;
  return { price: Math.max(0, (Number(item.system?.price) || 0) - (Number(stored.price) || 0)), itemLevel: Number(stored.level) || 0 };
}

const entryKey = (entry) => parseRunes(entry)[0]?.key ?? "";
const inCatalogue = (kind, key) => runesFor(kind).find((r) => r.key === key || normaliseRune(r.name) === key) ?? null;

/**
 * May this rune go on that item, and if not, why? "" when it may.
 *
 * A rune no book lists is the GM's own and is never refused. One that came off
 * a stone bought for another kind of item may still go on this one where it
 * costs the same there, as most armour and shield runes do.
 */
export function runeMisfit(source, entry, target) {
  const kind = runeKindOf(target);
  if (!kind) return "";
  const key = entryKey(entry);
  const homes = Object.keys(RUNE_KINDS).filter((k) => inCatalogue(k, key));
  if (!homes.length) return "";
  const list = homes.map((k) => RUNE_KINDS[k].toLowerCase()).join(" or ");
  if (!homes.includes(kind)) return `${entry} is a rune for ${list}, and ${target.name} is not.`;
  const bought = source?.flags?.[SYSTEM_ID]?.[STORED_RUNE_FLAG]?.kind ?? runeKindOf(source);
  if (!bought || bought === kind || !inCatalogue(bought, key)) return "";
  const worth = (k) => inCatalogue(k, key).spell
    ? spellEffectFor(k, { ppCost: 1, frequency: parseSpellEffect("").frequency }).price
    : runePrice(k, inCatalogue(k, key).key, parseRunes(entry)[0].tier);
  return worth(bought) === worth(kind) ? "" : `${entry} was made for ${bought === "armour" ? "armour" : `a ${bought}`}, and ${target.name} is ${kind === "armour" ? "armour" : `a ${kind}`}.`;
}

/**
 * The field with a rune inscribed: "If you inscribe a Potency Rune onto an
 * item that already has one, the previous rune is destroyed. The same applies
 * if you scribe the same rune onto an item for a second time."
 *
 * A specific item keeps its printed Spell Effects, of which it may have
 * several (R-0088).
 *
 * @returns {{field: string, destroyed: string[]}}
 */
export function inscribeRune(item, entry) {
  const key = entryKey(entry);
  const printed = Boolean(item?.flags?.[SYSTEM_ID]?.specificItem) && key === "spelleffect";
  const before = splitRuneEntries(item?.system?.runes ?? "");
  const destroyed = printed ? [] : before.filter((e) => entryKey(e) === key);
  return { field: addRuneEntry(joinRuneEntries(before.filter((e) => !destroyed.includes(e))), entry), destroyed };
}
