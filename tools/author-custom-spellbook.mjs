#!/usr/bin/env node
/**
 * author-custom-spellbook — the Custom Spellbook, in the gear pack (3.721.137,
 * R-0215; Graham, 2 January 2027). Price, weight and size are the Spellbook's.
 * Re-runnable: it writes the same document under the same id.
 */
import path from "node:path";
import { ClassicLevel } from "classic-level";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

export const CUSTOM_SPELLBOOK_ID = "trgCustomSpellbk";

export const CUSTOM_SPELLBOOK = Object.freeze({
  _id: CUSTOM_SPELLBOOK_ID,
  name: "Custom Spellbook",
  type: "gear",
  img: "icons/sundries/books/book-worn-brown.webp",
  system: {
    quantity: 1, weight: 1, price: 50, equipped: false, invested: false,
    hp: { value: 0, max: 0 },
    traits: "Stores Spells",
    description: [
      "A spell book written in one tradition of magic: Arcane, Divinity, Ethereal or Verdant. A book of High Magic may hold spells of every tradition.",
      "The spells in this book may not be memorised during daily preparation. A caster can copy one into their own spell book with the Learn a Spell action, if the spell is of their tradition. It counts as learning from a spellbook: you gain a +2 item bonus to the check, and the lowest result available is a failure. The spell stays in this book.",
      "<em>On the sheet: choose the tradition, then press Add Spells or drag spells in. Cantrips and specialist spells cannot be written in it. Press Learn beside a spell, or use Learn a Spell while carrying the book.</em>"
    ].join("\n\n"),
    slot: "", uses: { value: 0, max: 0 }, itemSize: "T", itemLevel: 1, heldHands: 0,
    formulae: "", spellbookContainer: false, gearCategory: "Goods"
  },
  effects: [], folder: null, sort: 0, ownership: { default: 0 },
  flags: { "trg-prime": { customSpellbook: { tradition: "", spells: [] } } },
  _stats: {
    coreVersion: "14", systemId: "trg-prime", systemVersion: "3.721.137",
    createdTime: 1798848000000, modifiedTime: 1798848000000,
    lastModifiedBy: null, compendiumSource: null, duplicateSource: null
  }
});

if (import.meta.url === `file://${process.argv[1]}`) {
  const db = new ClassicLevel(path.join(SYSTEM_ROOT, "packs", "gear"), { valueEncoding: "json" });
  await db.open();
  for await (const [key, value] of db.iterator()) {
    if (key.startsWith("!items!") && value?.name === CUSTOM_SPELLBOOK.name && value._id !== CUSTOM_SPELLBOOK_ID) {
      await db.close();
      throw new Error(`packs/gear already holds another Custom Spellbook (${value._id})`);
    }
  }
  await db.put(`!items!${CUSTOM_SPELLBOOK_ID}`, CUSTOM_SPELLBOOK);
  await db.close();
  console.log("Custom Spellbook written to packs/gear");
}
