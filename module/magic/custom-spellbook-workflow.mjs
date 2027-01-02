/**
 * The Custom Spellbook's windows and writing (3.721.137, R-0215). The rules are
 * in custom-spellbook.mjs; learning from it is Learn a Spell itself
 * (learn-spell-workflow.mjs), with the book already named as the source.
 *
 * WHO WRITES IN IT. A GM writes freely. A player asks the GM, as the
 * Spellbook's Free Spell does: a book anyone could fill would make every spell
 * one learned "from a spellbook", with its +2 and no Fumble.
 */

import { TRADITIONS } from "../config.mjs";
import { contentPack } from "../content-packs.mjs";
import { requestGMAuthorisation } from "../combat/gm-authorisation.mjs";
import { SKILL_ACTIONS } from "../data/skill-actions.mjs";
import { PICKER_FACETS } from "../picker-filters.mjs";
import { pickFromPack } from "../picker-workflow.mjs";
import {
  CUSTOM_BOOK_FLAG, CUSTOM_BOOK_TRADITIONS, asIndexEntry, customBookChoices, customBookEntry, customBookRefusal,
  customBookSourceId, customBookSpells, customBookTradition, isCustomSpellbook, learningTraditions, withCustomBookSpells, withoutCustomBookSpell
} from "./custom-spellbook.mjs";
import { learnRefusal, learningRule } from "./learn-spell-workflow.mjs";

const SPELLS_PATH = `flags.trg-prime.${CUSTOM_BOOK_FLAG}.spells`;

function esc(text) {
  return String(text ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]));
}

/** What the book's own sheet shows. */
export function customBookContext(item) {
  const reader = item.actor?.type === "character" || item.actor?.type === "npc" ? item.actor : null;
  return {
    tradition: customBookTradition(item),
    choices: customBookChoices(item),
    reader: reader?.name ?? "",
    isGM: Boolean(game.user?.isGM),
    spells: customBookSpells(item).map((spell) => {
      const refusal = reader ? learnRefusal(reader, asIndexEntry(spell)) : "";
      return { ...spell, traditionLabel: spell.tradition || "any", refusal, learnable: Boolean(reader) && !refusal };
    })
  };
}

/** Write these compendium spells in the book, asking the GM for a player. */
async function writeSpells(item, documents) {
  if (!documents.length) return null;
  const names = documents.map((d) => d.name).join(", ");
  if (!game.user?.isGM) {
    const allowed = await requestGMAuthorisation(item.actor ?? { name: game.user.name }, `write ${names}`, {
      title: "Custom Spellbook — GM Approval",
      question: `asks to write ${names} in ${item.name}. Nothing is paid, and it cannot be memorised from there; anyone holding the book may try to learn it with Learn a Spell.`,
      label: "Custom Spellbook entry"
    });
    if (!allowed) return null;
  }
  // ASKED AGAIN AFTER THE WAIT: the book may have changed while the GM decided.
  const entries = documents.filter((d) => !customBookRefusal(item, d)).map((d) => customBookEntry(d));
  if (!entries.length) return null;
  // ONE BOOK OF A STACK IS WRITTEN IN, and the blank ones stay a row of their own.
  const quantity = Math.floor(Number(item.system?.quantity ?? 1) || 0);
  if (quantity > 1) {
    const rest = item.toObject();
    delete rest._id;
    rest.system.quantity = quantity - 1;
    await item.constructor.create(rest, item.actor ? { parent: item.actor } : {});
  }
  await item.update({ [SPELLS_PATH]: withCustomBookSpells(item, entries), ...(quantity > 1 ? { "system.quantity": 1 } : {}) });
  ui.notifications.info(`Written in ${item.name}: ${entries.map((e) => e.name).join(", ")}.`);
  return entries;
}

/** The Add Spells button: any PP, several at once. */
export async function openCustomBookPick(item) {
  const tradition = customBookTradition(item);
  if (!tradition) return ui.notifications.warn(`${item.name}: choose the book's tradition first.`);
  const picked = await pickFromPack("spells", {
    title: `${item.name} — add ${CUSTOM_BOOK_TRADITIONS[tradition]} spells`,
    fields: ["system.tradition", "system.ppCost", "system.specialist"],
    filter: (entry) => !customBookRefusal(item, entry),
    facets: PICKER_FACETS.spellbook,
    multiple: true,
    emptyMessage: "Every spell this book can take is already in it."
  });
  if (!picked?.picks?.length) return null;
  const pack = contentPack("spells");
  const documents = [];
  for (const { itemId } of picked.picks) {
    const document = await pack?.getDocument(itemId);
    if (document) documents.push(document);
  }
  return writeSpells(item, documents);
}

/** A spell dropped on the book, from a compendium or a character's sheet. */
export async function dropOnCustomBook(item, data) {
  if (data?.type !== "Item" || !data.uuid) return null;
  const dropped = await fromUuid(data.uuid);
  if (dropped?.type !== "spell") return ui.notifications.warn(`${item.name}: only spells can be written in it.`);
  // THE COMPENDIUM'S SPELL, not the dropped copy: Learn a Spell teaches that one.
  const id = customBookSourceId(dropped);
  const document = id ? await contentPack("spells")?.getDocument(id) : null;
  if (!document) return ui.notifications.warn(`${dropped.name} is not in a spell compendium, so nobody could learn it from a book.`);
  const refusal = customBookRefusal(item, document);
  if (refusal) return ui.notifications.warn(`${item.name}: ${refusal}`);
  return writeSpells(item, [document]);
}

export async function removeFromCustomBook(item, id) {
  const spell = customBookSpells(item).find((s) => s.id === id);
  if (!spell) return null;
  const sure = await foundry.applications.api.DialogV2.confirm({
    window: { title: "Remove from the book", icon: "fa-solid fa-eraser" },
    classes: ["trg-prime"],
    content: `<p>Remove <strong>${esc(spell.name)}</strong> from ${esc(item.name)}? Anyone who has already learned it keeps it.</p>`,
    rejectClose: false
  });
  if (!sure) return null;
  return item.update({ [SPELLS_PATH]: withoutCustomBookSpell(item, id) });
}

/** The Learn button on a row: Learn a Spell, with this spell and this book. */
export async function learnFromCustomBook(item, id) {
  const actor = item.actor;
  const spell = customBookSpells(item).find((s) => s.id === id);
  if (!actor || !spell) return null;
  const refusal = learnRefusal(actor, asIndexEntry(spell));
  if (refusal) return ui.notifications.warn(`${spell.name}: ${refusal}`);
  const action = SKILL_ACTIONS.find((a) => a.key === "learnSpell");
  const skills = learningTraditions(learningRule(actor), spell.tradition).map((t) => TRADITIONS[t].skill);
  const { resolveAction } = await import("../combat/action-workflow.mjs");
  return resolveAction(actor, { ...action, skills }, {
    invokedSkillKey: skills.length === 1 ? skills[0] : null,
    learnFrom: { bookId: item.id, spellId: id }
  });
}

/**
 * AN OPEN BOOK KEEPS UP WITH ITS READER (found live, 2 January 2027): a spell
 * just learned still showed Learn, because the book itself had not changed.
 */
export function registerCustomSpellbookHooks() {
  const refresh = (item) => {
    if (item?.type !== "spell" || !item.parent?.items) return;
    for (const book of item.parent.items) {
      if (isCustomSpellbook(book) && Object.keys(book.apps ?? {}).length) book.render(false);
    }
  };
  Hooks.on("createItem", refresh);
  Hooks.on("deleteItem", refresh);
}
