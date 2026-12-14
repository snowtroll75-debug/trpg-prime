/**
 * THE ARCANIST KEEPS THE SPELLBOOK (3.721.51).
 *
 * Pure; no Foundry, so the harness drives every rule here.
 *
 * "You gain a spellbook containing four arcane cantrips" (Arcanist). Until
 * this release the Arcanist's book was drawn on the Magic tab as a card of
 * its own, and the core Spellbook gear item — the one the Wizard, Archmage,
 * Archivist and Spellblade keep — told an Arcanist that their "class doesn't
 * keep a growing spell book". Graham, 14 December 2026: "This is very
 * confusing, can we please address and fix it."
 *
 * HIS RULINGS, the same day:
 *
 *   Q1  The Arcanist feat grants the core Spellbook, like the Wizard; the
 *       book (its four cantrips and its levelled spells, with their Add
 *       buttons and counts) is browsed and grown from that item. Removing
 *       the feat removes it, unless a class also keeps one.
 *   Q2  The Magic tab keeps ONE Arcanist card for the day: today's two
 *       cantrips and the feat spell slots (Arcane Knight, Minor, Major,
 *       Master), all memorised from the book.
 *   Q3  Existing Arcanists are migrated: one without a Spellbook is given
 *       one; a Spellbook already held and granted by nothing is adopted as
 *       the Arcanist's. No spell moves: they already live on the character.
 *   Q4  A book-keeping class that also takes Arcanist keeps ONE Spellbook
 *       item, showing the class's book and the Arcanist's under separate
 *       headings.
 *
 * WHAT DOES NOT CHANGE. The book's spells keep their own flags
 * (`archetypeCantrip`, `archetypeBook`) and their own rules (arcanist-book.mjs,
 * archetype-casting.mjs). This file decides only where the book is kept and
 * shown.
 */

import { archetypeCastingByName } from "./archetype-casting.mjs";

const SYSTEM_ID = "trg-prime";

/** The core gear item every book caster keeps (data/spellbook-rename.mjs). */
export const ARCHETYPE_BOOK_GEAR = "Spellbook";

/**
 * The gear a feat grants for keeping a book (Q1): the Spellbook for an
 * archetype whose casting style is "book" (the Arcanist), else nothing.
 * @param {{type?: string, name?: string}} item
 * @returns {string}
 */
export function archetypeGrantedGear(item) {
  if (item?.type !== "feat") return "";
  return archetypeCastingByName(item?.name)?.style === "book" ? ARCHETYPE_BOOK_GEAR : "";
}

const isBook = (item) => item?.type === "gear" && Boolean(item?.system?.spellbookContainer);
const grantedById = (item) => String(item?.flags?.[SYSTEM_ID]?.grantedBy?.sourceId ?? "");

/**
 * What an existing Arcanist needs (Q3), from its items.
 *   - no book-keeping feat               → null
 *   - no Spellbook at all                → { action: "grant", featId }
 *   - Spellbooks held, none granted      → { action: "adopt", featId, bookId } (the first)
 *   - a Spellbook already granted        → { action: "none", featId }
 * @param {Array<object>} items the actor's items ({id, type, name, system, flags})
 */
export function archetypeBookNeed(items = []) {
  const list = Array.from(items ?? []);
  const feat = list.find((i) => archetypeGrantedGear(i));
  if (!feat) return null;
  const books = list.filter(isBook);
  if (!books.length) return { action: "grant", featId: feat.id ?? null };
  if (books.some((b) => grantedById(b))) return { action: "none", featId: feat.id ?? null };
  return { action: "adopt", featId: feat.id ?? null, bookId: books[0].id ?? null };
}

/**
 * The provenance stamp an adopted or granted book carries: the Arcanist
 * feat, so removing the feat removes the book through the ordinary
 * grant-cleanup chain.
 */
export function archetypeBookStamp(feat) {
  return { sourceId: feat?.id ?? null, sourceName: feat?.name ?? "", requested: ARCHETYPE_BOOK_GEAR };
}

/**
 * Q2: the Magic tab's one Arcanist card. Each book-style archetype card
 * takes the feat-slot group of its own tradition that memorises from its
 * book; that group leaves the stand-alone list. Other groups (a Knight
 * feat of another tradition, a Cleric's divine slots) stay where they were.
 *
 * @param {Array<object>} archetypes archetypeCastingContext's entries
 * @param {Array<object>} slotGroups featSlotContext's groups
 * @returns {{archetypes: Array<object>, slotGroups: Array<object>}}
 */
export function mergeArchetypeSlots(archetypes = [], slotGroups = []) {
  const groups = Array.from(slotGroups ?? []);
  const taken = new Set();
  const merged = Array.from(archetypes ?? []).map((arch) => {
    if (arch?.style !== "book") return arch;
    const index = groups.findIndex((g, i) => !taken.has(i) && g?.fromBook && String(g.tradition) === String(arch.tradition));
    if (index < 0) return { ...arch, keepsBookItem: true };
    taken.add(index);
    return { ...arch, keepsBookItem: true, slotGroup: groups[index] };
  });
  return { archetypes: merged, slotGroups: groups.filter((_, i) => !taken.has(i)) };
}

/**
 * Q4: what the Spellbook item shows. The class's book when the owner keeps
 * one; the archetype books beside it; and the "doesn't keep a book" note
 * only when there is neither.
 */
export function spellbookSections({ classBook = null, archetypeBooks = [] } = {}) {
  // Each cantrip in the book says whether it is one of today's (the daily
  // copies carry the same name).
  const books = Array.from(archetypeBooks ?? []).filter((a) => a?.style === "book").map((a) => {
    const today = new Set((a.daily ?? []).map((d) => d.name));
    return { ...a, permanent: (a.permanent ?? []).map((c) => ({ ...c, preparedToday: today.has(c.name) })) };
  });
  return {
    showClassBook: Boolean(classBook),
    archetypeBooks: books,
    showNoBookNote: !classBook && !books.length,
    // The class card is drawn for the class's book, or to carry the note.
    showClassCard: Boolean(classBook) || !books.length,
    // Two books in one item get their own headings (Q4).
    twoBooks: Boolean(classBook) && books.length > 0
  };
}

/**
 * WHO ELSE KEEPS THE BOOK (Q1, Q4). Removing the Arcanist feat takes the
 * Spellbook it granted, "unless a class also keeps one"; removing a class
 * whose book the Arcanist shares must not take the Arcanist's book either.
 * The first other keeper on the sheet takes the book over (a class whose
 * grantedGear names the Spellbook, or a book-keeping archetype feat), so
 * the cleanup re-stamps it instead of deleting it.
 *
 * @param {Array<object>} items the actor's items
 * @param {string} removedId the item being removed
 * @returns {object|null} the item to stamp as the book's keeper, or null
 */
export function bookKeeperAfter(items = [], removedId = "") {
  const names = (v) => String(v ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const book = ARCHETYPE_BOOK_GEAR.toLowerCase();
  return Array.from(items ?? []).find((i) => i?.id !== removedId && (
    (i?.type === "class" && names(i?.system?.grantedGear).includes(book))
    || archetypeGrantedGear(i) === ARCHETYPE_BOOK_GEAR
  )) ?? null;
}

/**
 * KEEP AN OPEN SPELLBOOK CURRENT (3.721.51). The book is now grown from the
 * item sheet (Q1), and its rows are the owner's spell items; a spell written
 * in, prepared or removed re-draws the owner's open Spellbook sheets, as the
 * actor sheet already re-draws itself.
 */
export function registerSpellbookRefresh() {
  const refresh = (item) => {
    const actor = item?.parent;
    if (item?.type !== "spell" || actor?.documentName !== "Actor") return;
    for (const book of actor.items) {
      if (book.type === "gear" && book.system?.spellbookContainer && book.sheet?.rendered) book.sheet.render(false);
    }
  };
  for (const hook of ["createItem", "updateItem", "deleteItem"]) Hooks.on(hook, refresh);
}
