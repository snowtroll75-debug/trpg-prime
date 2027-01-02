/**
 * THE CUSTOM SPELLBOOK (3.721.137, R-0215). Graham, 2 January 2027:
 *
 *   "The Custom spellbook allows spells of a specific tradition to be added to
 *    it (Arcane, Divinity, Ethereal, Verdant or all if High Magic). Spells
 *    contained in this spell book may not be memorised by a caster during
 *    daily preparation but can be transferred to their spell book (if the
 *    tradition matches) using the learn a spell action."
 *
 * THE SPELLS ARE IN THE BOOK, NOT ON THE CHARACTER. The Spellbook's spells are
 * items on its owner, which is what lets them be memorised; this book keeps a
 * list on itself (`flags.trg-prime.customSpellbook`). So nothing in it can be
 * memorised or cast, whoever carries it, and what is written travels with it
 * when it is given away, sold, or found as treasure.
 *
 * Pure. The windows and the writing are in custom-spellbook-workflow.mjs.
 */

import { sourceEntryId } from "../items.mjs";
import { spellTraditions, traditionAllowed } from "./class-magic.mjs";
import { grantOnlySpell } from "./repertoire.mjs";

const SYSTEM_ID = "trg-prime";
export const CUSTOM_BOOK_FLAG = "customSpellbook";

/** What a book may be written in. High Magic takes every tradition. */
export const CUSTOM_BOOK_TRADITIONS = Object.freeze({
  arcane: "Arcane",
  divinity: "Divinity",
  ethereal: "Ethereal",
  verdant: "Verdant",
  high: "High Magic (all traditions)"
});

const flagOf = (item) => item?.flags?.[SYSTEM_ID]?.[CUSTOM_BOOK_FLAG];

export function isCustomSpellbook(item) {
  const flag = flagOf(item);
  return item?.type === "gear" && Boolean(flag) && typeof flag === "object";
}

/** The book's tradition key, or "" while nobody has chosen one. */
export function customBookTradition(item) {
  const key = String(flagOf(item)?.tradition ?? "").trim().toLowerCase();
  return Object.hasOwn(CUSTOM_BOOK_TRADITIONS, key) ? key : "";
}

/** What is written in it. */
export function customBookSpells(item) {
  const spells = flagOf(item)?.spells;
  return Array.isArray(spells) ? spells.filter((s) => s?.id && s?.name) : [];
}

/** May a spell of this printed tradition go in a book of that one? */
function traditionFitsBook(tradition, spellTradition) {
  if (!Object.hasOwn(CUSTOM_BOOK_TRADITIONS, tradition)) return false;
  return traditionAllowed(tradition === "high" ? "any" : [tradition], spellTradition);
}

/**
 * The traditions the book may be changed to: those every spell in it fits. A
 * change never leaves a spell in a book that could not have taken it.
 */
export function customBookChoices(item) {
  const spells = customBookSpells(item);
  const current = customBookTradition(item);
  return Object.entries(CUSTOM_BOOK_TRADITIONS).map(([value, label]) => ({
    value, label,
    selected: value === current,
    disabled: !spells.every((s) => traditionFitsBook(value, s.tradition))
  }));
}

/** One spell as the book records it: enough to list it and find it again. */
export function customBookEntry(document, uuid = document?.uuid) {
  return {
    id: String(document?._id ?? document?.id ?? ""),
    uuid: String(uuid ?? ""),
    name: String(document?.name ?? ""),
    img: String(document?.img ?? ""),
    tradition: String(document?.system?.tradition ?? ""),
    ppCost: Math.max(0, Math.floor(Number(document?.system?.ppCost) || 0))
  };
}

/** The compendium entry a dropped spell is, or came from. */
export function customBookSourceId(spell) {
  if (spell?.pack) return String(spell.id ?? spell._id ?? "");
  return sourceEntryId(spell?._stats?.compendiumSource) ?? "";
}

/**
 * Why a spell cannot be written in this book, or "" if it can.
 *
 * NO CANTRIPS: "Cantrips do not need to be written into a spell book". NO
 * SPECIALIST SPELLS: Learn a Spell refuses them, so one here could never
 * leave it.
 */
export function customBookRefusal(item, spell) {
  const name = spell?.name ?? "That";
  const tradition = customBookTradition(item);
  if (!tradition) return "Choose the book's tradition first.";
  if (Math.floor(Number(spell?.system?.ppCost) || 0) < 1) return `${name} is a cantrip, and cantrips are not written in spell books.`;
  if (spell?.system?.specialist) return `${name} is a specialist spell, which Learn a Spell cannot teach.`;
  if (grantOnlySpell(spell)) return `${name} is granted by a feat alone and cannot be learned.`;
  if (!traditionFitsBook(tradition, spell?.system?.tradition)) return `${name} is not ${/^[aeiou]/i.test(tradition) ? "an" : "a"} ${CUSTOM_BOOK_TRADITIONS[tradition]} spell.`;
  const id = String(spell?._id ?? spell?.id ?? "");
  if (customBookSpells(item).some((s) => s.id === id)) return `${name} is already in this book.`;
  return "";
}

/** The book's list with these added, in order of name, each once. */
export function withCustomBookSpells(item, entries) {
  const byId = new Map(customBookSpells(item).map((s) => [s.id, s]));
  for (const entry of entries ?? []) if (entry?.id && !byId.has(entry.id)) byId.set(entry.id, entry);
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function withoutCustomBookSpell(item, id) {
  return customBookSpells(item).filter((s) => s.id !== id);
}

/** A recorded spell in the shape the spell pickers' rules read. */
export function asIndexEntry(entry) {
  return { _id: entry.id, name: entry.name, system: { tradition: entry.tradition, ppCost: entry.ppCost, specialist: false } };
}

/**
 * The traditions whose skill may learn this spell: those the caster uses and
 * the spell prints. A caster of any tradition uses the spell's own; a spell
 * that prints none is learned with the caster's.
 *
 * @param {"any"|string[]|null} rule the caster's traditions
 */
export function learningTraditions(rule, spellTradition) {
  const printed = spellTraditions(spellTradition);
  const all = Object.keys(CUSTOM_BOOK_TRADITIONS).filter((k) => k !== "high");
  const own = Array.isArray(rule) && rule.length ? rule : all;
  return all.filter((t) => own.includes(t) && (!printed.length || printed.includes(t)));
}
