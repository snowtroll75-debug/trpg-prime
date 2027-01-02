/**
 * The Foundry side of Learn a Spell (see learn-spell.mjs for the rule and
 * its provenance) — a General Skill Action, invoked from the tradition
 * skill (Arcana/Religion/Occultism/Nature) exactly like Create and Earn
 * Income, and wired through the same resolveAction pipeline
 * (combat/action-workflow.mjs): this module only supplies the pre-roll
 * setup dialog and the post-roll application of the rolled degree.
 *
 * Gated to book-style casters only (today, the Wizard) — a list-style
 * learned caster already has "blanket access to the whole tradition"
 * (spellbook.mjs's own docstring) with nothing to individually learn, and
 * an instinctive caster grows their repertoire through its own printed
 * schedule, not this action. The Wizard's own class text cross-references
 * this exact action: "you may add additional spells to your spell book by
 * following the rules for learning spells."
 */

import { rarityDCIncrease } from "../traits.mjs";
import { classItemOf } from "../class-progression.mjs";
import { deductCurrency, packItemData } from "../items.mjs";
import { pickFromPack } from "../picker-workflow.mjs";
import {
  LEARN_SPELL_SOURCES,
  learnSpellCost,
  learnSpellHours,
  learnSpellOutcome,
  learnSpellSourceModifier
} from "./learn-spell.mjs";
import { alreadyKnownSpell } from "./repertoire.mjs";
import { ownedEntryIds, spellBookContext } from "./spellbook-workflow.mjs";
import { spellBookPickEligible } from "./spellbook.mjs";
import { contentPack } from "../content-packs.mjs";
import {
  bookAdditionEligible,
  bookArchetype,
  bookSpellData,
  bookTraditionLabel,
  learnSpellRoute
} from "./arcanist-book.mjs";
import { asIndexEntry, customBookSpells, isCustomSpellbook } from "./custom-spellbook.mjs";

const { DialogV2 } = foundry.applications.api;
import { castingDerives } from "../creature-ability-rules.mjs";
import { actorPickRule, pickAllowed } from "./class-magic.mjs";
const SYSTEM_ID = "trg-prime";

/** Is this pack spell within the character's castable maximum right now?
 * No firstPick PP-2 restriction here — unlike the free ladder's opening
 * batch, Learn a Spell can target any spell the character could actually
 * cast, per "Have the minimum casting level required for the casting of
 * the spell." */
/**
 * Exported so the harness can RUN it. Already-held book spells are
 * excluded (3.328.0): Learn a Spell adds to the SAME book the free
 * ladder fills, and the picker used to offer a spell already in it —
 * which meant paying the gold and the hours, rolling the check, and
 * receiving a second identical entry.
 */
export function eligibilityFor(actor) {
  // THE ARCANIST'S BOOK (3.676.0) takes spells of its OWN tradition — a
  // Cleric/Arcanist learns arcane spells into it, not divinity ones —
  // capped by the caster level their slots are capped by.
  const route = routeFor(actor);
  if (route.kind === "archetype") {
    const casterLevel = Number(actor.system?.magic?.casterLevelValue ?? 0);
    const owned = ownedEntryIds(actor);
    return (entry) =>
      !alreadyKnownSpell(owned, entry) &&
      bookAdditionEligible(
        { tradition: entry.system?.tradition, ppCost: entry.system?.ppCost, specialist: entry.system?.specialist },
        { tradition: route.book.tradition, casterLevel }
      );
  }
  const tradition = String(actor.system?.magic?.tradition ?? "");
  // ARCADIAN CASTER / TRUE CASTER (Creature Codex; 3.631.0): the creature
  // may learn from more traditions than its own — "any" (True Caster), or
  // arcane and ethereal (Arcadian) — and casts them as its own. The
  // eligibility test is widened; the spell's tradition is left as printed.
  // …AND A CLASS'S OWN (3.680.0; Eldritch Arts D4): the Archmage's "all
  // traditions", the Witch's Ethereal and Verdant. Every tradition a spell
  // names is tried, not only its first (an "arcane, verdant" spell is a
  // verdant spell to a Witch). See magic/class-magic.mjs.
  const pickRule = actorPickRule(actor, castingDerives(Array.from(actor.items ?? [])).traditions);
  const casterLevel = Number(actor.system?.magic?.casterLevelValue ?? 0);
  const owned = ownedEntryIds(actor);
  return (entry) =>
    !alreadyKnownSpell(owned, entry) &&
    pickAllowed(pickRule, entry.system?.tradition) &&
    spellBookPickEligible(
      {
        tradition: entry.system?.tradition,
        ppCost: entry.system?.ppCost,
        specialist: entry.system?.specialist
      },
      { tradition: "", firstPick: false, casterLevel }
    );
}

/**
 * Which book Learn a Spell writes into, worked out once. See
 * `learnSpellRoute` (arcanist-book.mjs) for the order.
 */
function routeFor(actor) {
  const book = bookArchetype(Array.from(actor?.items ?? []));
  return { kind: learnSpellRoute({ classBook: Boolean(spellBookContext(actor)), book }), book };
}

/** Only a caster who keeps a book has a Spell Library to add to — the
 * Wizard's class book, or (3.676.0) an Arcanist's spellbook. */
export function learnSpellEligible(actor) {
  return routeFor(actor).kind !== null;
}

/** The traditions this caster learns in: "any", a list, or null. */
export function learningRule(actor) {
  const route = routeFor(actor);
  if (route.kind === "archetype") return [String(route.book.tradition ?? "").trim().toLowerCase()];
  return actorPickRule(actor, castingDerives(Array.from(actor.items ?? [])).traditions);
}

/**
 * Why this caster cannot learn this spell now, or "" if they can
 * (3.721.137, R-0215). `eligibilityFor` decides; this puts words to its no.
 */
export function learnRefusal(actor, entry) {
  if (!learnSpellEligible(actor)) return `${actor?.name ?? "This character"} keeps no spell book to learn it into.`;
  if (eligibilityFor(actor)(entry)) return "";
  if (alreadyKnownSpell(ownedEntryIds(actor), entry)) return "Already known.";
  if (!pickAllowed(learningRule(actor), entry.system?.tradition)) return "Not of your tradition.";
  return "Above the PP you can cast.";
}

/** The Custom Spellbooks carried that hold something to learn (R-0215). */
function learnableBooks(actor) {
  const eligible = eligibilityFor(actor);
  return Array.from(actor.items ?? []).filter(isCustomSpellbook)
    .map((book) => ({ book, spells: customBookSpells(book).filter((s) => eligible(asIndexEntry(s))) }))
    .filter((entry) => entry.spells.length);
}

/**
 * Asked only of someone carrying such a book: learn from it, or from anything
 * else. Answers the book's entry, "other", or null when cancelled.
 */
async function promptBook(books) {
  const esc = foundry.utils.escapeHTML ?? ((t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`));
  const options = books.map(({ book, spells }) =>
    `<option value="${book.id}">${esc(book.name)} (${spells.length} you can learn)</option>`).join("");
  const chosen = await DialogV2.wait({
    window: { title: "Learn a Spell — from what?", icon: "fa-solid fa-book" },
    classes: ["trg-prime"],
    position: { width: 380 },
    content: `<div class="trg-prime trg-check-dialog"><div class="form-group stacked">
      <label>Where are you learning it from?</label>
      <select name="bookId">${options}<option value="other">Another book, a scroll or a teacher</option></select>
    </div></div>`,
    buttons: [
      { action: "ok", label: "Continue", icon: "fa-solid fa-check", default: true,
        callback: (event, button) => (button.form ?? button.closest("form")).elements.bookId.value },
      { action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark" }
    ],
    rejectClose: false
  });
  if (!chosen || chosen === "cancel") return null;
  return chosen === "other" ? "other" : books.find(({ book }) => book.id === chosen) ?? null;
}

async function promptSource() {
  const options = Object.values(LEARN_SPELL_SOURCES)
    .map((source) => `<option value="${source.key}">${source.label}</option>`)
    .join("");
  const result = await DialogV2.wait({
    window: { title: "Learn a Spell — source", icon: "fa-solid fa-feather" },
    classes: ["trg-prime"],
    position: { width: 380 },
    content: `<div class="trg-prime trg-check-dialog"><div class="form-group stacked">
      <label>Where are you learning it from?</label>
      <select name="sourceKey">${options}</select>
      <p class="hint" style="margin:4px 0 0">A spellbook grants a +2 item bonus, but the worst you can roll is a Failure. A scroll's materials survive a Critical untouched. Either way, materials are only spent on a Success, a halved amount on a Critical, and the full amount on a Fumble.</p>
    </div></div>`,
    buttons: [
      {
        action: "ok",
        label: "Continue",
        icon: "fa-solid fa-check",
        default: true,
        callback: (event, button) =>
          new (foundry.applications?.ux?.FormDataExtended ?? globalThis.FormDataExtended)(
            button.form ?? button.closest("form")
          ).object
      },
      { action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark" }
    ],
    rejectClose: false
  });
  if (!result || result === "cancel" || !result.sourceKey) return null;
  return result.sourceKey;
}

/**
 * Pre-roll setup: pick a castable spell from the pack, then where it's
 * being learned from. Returns everything the pre-roll DC/modifier
 * override and the post-roll application both need, or null if either
 * step was cancelled.
 *
 * FROM A CUSTOM SPELLBOOK (3.721.137, R-0215): the list is what the book holds
 * and this caster can learn, and the source is a spellbook, so it is not asked.
 *
 * @param {Actor} actor
 * @param {{bookId: string, spellId: string}|null} [learnFrom] The book and the
 *   spell already chosen, by the Learn button on the book's own sheet.
 * @returns {Promise<{spellId: string, spellName: string, ppCost: number,
 *   sourceKey: string, cost: {gp: number, dc: number},
 *   hours: number}|null>}
 */
export async function promptLearnSpellSetup(actor, learnFrom = null) {
  const books = learnableBooks(actor);
  let from = null;
  if (learnFrom) {
    from = books.find(({ book }) => book.id === learnFrom.bookId) ?? null;
    if (!from?.spells.some((s) => s.id === learnFrom.spellId)) return null;
  } else if (books.length) {
    from = await promptBook(books);
    if (!from) return null;
    if (from === "other") from = null;
  }
  const route = routeFor(actor);
  const tradition = route.kind === "archetype"
    ? bookTraditionLabel(route.book).toLowerCase()
    : String(actor.system?.magic?.tradition ?? "");
  const casterLevel = Number(actor.system?.magic?.casterLevelValue ?? 0);
  const eligible = eligibilityFor(actor);
  const written = from ? new Set(from.spells.map((s) => s.id)) : null;
  const picked = learnFrom ? { itemId: learnFrom.spellId } : await pickFromPack("spells", {
    title: from ? `Learn a Spell — from ${from.book.name}` : `Learn a Spell — any ${tradition || "tradition"} spell of PP ${casterLevel + 1} or less (your castable maximum)`,
    fields: ["system.tradition", "system.ppCost", "system.specialist"],
    filter: written ? (entry) => written.has(String(entry._id)) && eligible(entry) : eligible,
    emptyMessage: "No spells in the pack are within your castable maximum — spells already in your book are not listed."
  });
  if (!picked) return null;

  const pack = contentPack("spells");
  const document = await pack?.getDocument(picked.itemId);
  if (!document) {
    ui.notifications.warn("Learn a Spell: that spell's compendium is not available. Is its sourcebook turned on?");
    return null;
  }

  const sourceKey = from ? "spellbook" : await promptSource();
  if (!sourceKey) return null;

  const ppCost = Number(document.system?.ppCost ?? 0);
  // A RARE OR UNCOMMON SPELL IS HARDER TO LEARN (3.622.0; block 39's A19,
  // Graham's R10): "All checks in relation to the entity with this trait
  // have their DC increased by +5" (Rare), +2 (Uncommon).
  const rarityRaise = rarityDCIncrease(document.system ?? {});
  const cost = learnSpellCost(ppCost);
  return {
    route: route.kind,
    bookSource: route.book?.key ?? null,
    spellId: picked.itemId,
    spellName: document.name,
    ppCost,
    sourceKey,
    rarityRaise,
    cost: { ...cost, dc: cost.dc + rarityRaise },
    hours: learnSpellHours(ppCost)
  };
}

/** The situational check modifier the chosen source contributes (a
 * spellbook's +2 item bonus), or null for a source with none. */
export function learnSpellSetupModifier(setup) {
  return setup ? learnSpellSourceModifier(setup.sourceKey) : null;
}

/**
 * Post-roll: resolve the degree into the table's own outcome and, on a
 * Critical or Success, actually add the spell to the book — flagged
 * spellBookPick (so it reads, displays and memorises exactly like a
 * free-ladder pick) and learnedExtra (so it does NOT count against the
 * free ladder's own owed/remaining tally — see spellbook.mjs).
 *
 * @param {Actor} actor
 * @param {object} setup The object promptLearnSpellSetup returned.
 * @param {string} degreeKey The rolled check's degree.
 * @returns {Promise<{bucket: string, learned: boolean,
 *   materialsConsumed: string, canRetry: boolean, retryModifier: number,
 *   spellName: string, cost: {gp: number, dc: number}, created: Item|null}>}
 */
export async function applyLearnSpellOutcome(actor, setup, degreeKey) {
  const outcome = learnSpellOutcome(degreeKey, { sourceKey: setup.sourceKey });
  let created = null;

  // THE MATERIALS ARE PAID FOR HERE.
  //
  // `learnSpellCost` has always computed the gp, and the card has always
  // printed it — and nothing ever took it out of the purse. Reported by
  // Graham, 12 Aug 2026: "Learn a Spell does not deduct the gold."
  //
  // How much depends on the outcome, which `learnSpellOutcome` already
  // decided: "full" on a success, "half" on a critical (the spare
  // materials survive), and "none" on a partial or a failure — you keep
  // your reagents and may try again. So the fraction is read off the
  // outcome rather than re-derived, and a source that waives materials
  // (a scroll on a critical) pays nothing by the same route.
  //
  // A SHORT PURSE DOES NOT BLOCK THE LEARNING. The check has already
  // been rolled and the spell has already been learned by the time this
  // runs; refusing here would mean a player who mis-typed their gold
  // loses the roll as well. The shortfall is reported instead and the GM
  // settles it — the same way an over-spend on any other purchase is a
  // table matter, not a rules engine one.
  const fraction = { full: 1, half: 0.5, none: 0 }[outcome.materialsConsumed] ?? 0;
  const owedGP = Math.round((Number(setup.cost?.gp) || 0) * fraction * 100) / 100;
  let paid = { gp: 0, shortfallGP: 0 };
  if (owedGP > 0) {
    const deduction = deductCurrency(actor.system?.currency, owedGP);
    if (deduction.success) {
      await actor.update({ "system.currency": deduction.purse });
      paid = { gp: owedGP, shortfallGP: 0 };
    } else {
      paid = { gp: owedGP, shortfallGP: deduction.shortfallGP };
      ui.notifications?.warn(
        `Learn a Spell: ${setup.spellName} costs ${owedGP} gp in materials — ` +
        `short by ${deduction.shortfallGP} gp. Nothing was deducted.`
      );
    }
  }

  if (outcome.learned && setup.route === "archetype") {
    // INTO THE ARCANIST'S BOOK (3.676.0), owned by the archetype feat like
    // the rest of the book, and flagged "learned" so it never eats into
    // the caster feats' free additions.
    const feat = Array.from(actor.items ?? []).find(
      (i) => i.type === "feat" && String(i.name ?? "").trim().toLowerCase() === setup.bookSource
    ) ?? null;
    const document = await contentPack("spells")?.getDocument(setup.spellId);
    if (document) {
      const [item] = await actor.createEmbeddedDocuments("Item", [
        bookSpellData(packItemData(document), { feat, source: setup.bookSource, via: "learned", requested: document.name })
      ]);
      created = item ?? null;
    }
  } else if (outcome.learned) {
    const classItem = classItemOf(actor);
    const pack = contentPack("spells");
    const document = await pack?.getDocument(setup.spellId);
    if (document) {
      const data = packItemData(document);
      data.flags = {
        ...data.flags,
        [SYSTEM_ID]: {
          ...data.flags?.[SYSTEM_ID],
          spellBookPick: true,
          // Bought, not granted free at level-up — kept out of the
          // ladder's own owed/remaining tally. See spellbook.mjs.
          learnedExtra: true,
          grantedBy: {
            sourceId: classItem?.id ?? null,
            sourceName: "Learn a Spell",
            requested: document.name
          }
        }
      };
      const [item] = await actor.createEmbeddedDocuments("Item", [data]);
      created = item ?? null;
    }
  }

  return {
    ...outcome,
    spellName: setup.spellName,
    cost: setup.cost,
    created,
    paid,
    // What the card calls the book it landed in.
    bookLabel: setup.route === "archetype" ? "your spellbook" : "your Spell Library"
  };
}
