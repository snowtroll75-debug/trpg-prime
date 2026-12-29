#!/usr/bin/env node
/**
 * verify-fixes-3721-51 — the Arcanist keeps the Spellbook (R-0112; Graham's
 * rulings of 14 December 2026):
 *   Q1  the Arcanist feat grants the core Spellbook; the book is grown there
 *   Q2  one Arcanist card on the Magic tab: today's cantrips and the feat slots
 *   Q3  existing Arcanists given a Spellbook, or adopting the one they hold
 *   Q4  a book class with Arcanist: one Spellbook, two sections
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const mod = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, "module", ...p)).href);
const AS = await mod("magic", "archetype-spellbook.mjs");

const feat = (name, id = name) => ({ id, type: "feat", name, system: {} });
const book = (id, grantedBy = null) => ({ id, type: "gear", name: "Spellbook", system: { spellbookContainer: true }, flags: grantedBy ? { "trg-prime": { grantedBy: { sourceId: grantedBy } } } : {} });

/* G — Q1, the grant */
{
  eq("G1 the Arcanist feat grants the Spellbook; others and non-feats nothing",
    [AS.archetypeGrantedGear(feat("Arcanist")), AS.archetypeGrantedGear(feat(" arcanist ")), AS.archetypeGrantedGear(feat("Priest")), AS.archetypeGrantedGear(feat("Animist")), AS.archetypeGrantedGear(feat("Arcane Knight")), AS.archetypeGrantedGear({ type: "ability", name: "Arcanist" })],
    ["Spellbook", "Spellbook", "", "", "", ""]);
  const gw = read("module", "grants-workflow.mjs");
  ok("G2 the feat entry grants gear from the gear pack, derived", /\{ field: "grantedGear", pack: "gear", derive: archetypeGrantedGear \}\s*\],\s*\/\/ Appendix 4's bonus spells/.test(gw));
  ok("G3 the derived name is passed as the grant's value", /const derived = typeof derive === "function" \? derive\(sourceItem\) : "";\s*const result = await applyGrant\(actor, sourceItem, field, pack, \{ levelled, \.\.\.\(derived \? \{ overrideValue: derived \} : \{\}\) \}\);/.test(gw));
  const G = await mod("grants.mjs");
  const fields = [{ field: "grantedGear", derive: AS.archetypeGrantedGear }];
  eq("G5 a derived grant counts as declared — for the Arcanist only", [G.declaresGrants({}, fields, feat("Arcanist")), G.declaresGrants({}, fields, feat("Priest")), G.declaresGrants({}, fields)], [true, false, false]);
  ok("G6 the grant pass and the watcher pass the item", (read("module", "grant-autorun.mjs").match(/declaresGrants\(item\.system, GRANT_FIELDS\[item\.type\], item\)/g) ?? []).length === 2);
  ok("G4 applyGrant reads the override before the item's own field", /const rawValue = overrideValue \?\? sourceItem\.system\?\.\[grantField\] \?\? "";/.test(gw));
}

/* K — Q1/Q4, the book stays with another keeper */
{
  const wizard = { id: "w", type: "class", name: "Wizard", system: { grantedGear: "Spellbook, Quill" } };
  const fighter = { id: "f", type: "class", name: "Fighter", system: { grantedGear: "" } };
  eq("K1 removing the Arcanist: a book class keeps it; a Fighter does not",
    [AS.bookKeeperAfter([wizard, feat("Arcanist", "a")], "a")?.id, AS.bookKeeperAfter([fighter, feat("Arcanist", "a")], "a")?.id ?? null],
    ["w", null]);
  eq("K2 removing the class: the Arcanist keeps it", AS.bookKeeperAfter([wizard, feat("Arcanist", "a")], "w")?.id, "a");
  eq("K3 the stamp names the keeper", AS.archetypeBookStamp({ id: "a", name: "Arcanist" }), { sourceId: "a", sourceName: "Arcanist", requested: "Spellbook" });
  const gc = read("module", "grant-cleanup.mjs");
  ok("K4 the cleanup hands the book over before deleting grants",
    /const keeper = bookKeeperAfter\(Array\.from\(actor\.items \?\? \[\]\), item\.id\);[\s\S]{0,400}updateEmbeddedDocuments\("Item", handedOver\.map[\s\S]{0,200}archetypeBookStamp\(keeper\)[\s\S]{0,200}&& !handedOver\.some\(\(b\) => b\.id === i\.id\)\)/.test(gc));
}

/* M — Q3, the migration */
{
  eq("M1 no Arcanist, nothing", AS.archetypeBookNeed([feat("Priest"), book("b")]), null);
  eq("M2 an Arcanist without a book is given one", AS.archetypeBookNeed([feat("Arcanist", "a")]), { action: "grant", featId: "a" });
  eq("M3 an unstamped book is adopted", AS.archetypeBookNeed([feat("Arcanist", "a"), book("b")]), { action: "adopt", featId: "a", bookId: "b" });
  eq("M4 a granted book needs nothing (a class's, or the Arcanist's)", [AS.archetypeBookNeed([feat("Arcanist", "a"), book("b", "w")])?.action, AS.archetypeBookNeed([feat("Arcanist", "a"), book("b", "a")])?.action], ["none", "none"]);
  const mg = read("module", "migration.mjs");
  ok("M5 gated at 3.721.51 over world and token actors, and reported", /runIf\("3\.721\.51", "the Arcanist given or adopting the Spellbook",\s*\(\) => migrateArcanistSpellbook\(\[\.\.\.actors, \.\.\.tokenActors\]\)\)/.test(mg) && /result\.arcanistBooks\?\.length/.test(mg));
  ok("M6 the schema version moved on", /export const TRG_SCHEMA_VERSION = "3\.721\.(?:51|52|85|95)";/.test(mg));
  ok("M7 adoption stamps; a grant copies the pack's Spellbook, stamped", /if \(need\.action === "adopt"\) \{\s*await actor\.updateEmbeddedDocuments\("Item", \[\{ _id: need\.bookId, \[`flags\.trg-prime\.grantedBy`\]: archetypeBookStamp\(feat\) \}\]\);/.test(mg)
    && /e\.name === ARCHETYPE_BOOK_GEAR/.test(mg) && /grantedBy: archetypeBookStamp\(feat\)[\s\S]{0,40}\} \};\s*await actor\.createEmbeddedDocuments\("Item", \[data\]\);/.test(mg));
}

/* T — Q2, one card on the Magic tab */
{
  const arcanist = { key: "arcanist", style: "book", tradition: "arcane" };
  const priest = { key: "priest", style: "repertoire", tradition: "divine" };
  const arcaneSlots = { tradition: "arcane", fromBook: true, slots: [{ id: "k" }] };
  const divineSlots = { tradition: "divine", fromBook: false, slots: [{ id: "d" }] };
  const out = AS.mergeArchetypeSlots([arcanist, priest], [arcaneSlots, divineSlots]);
  eq("T1 the Arcanist's card takes its book's slots; the rest stay", [out.archetypes[0].keepsBookItem, out.archetypes[0].slotGroup?.tradition, out.archetypes[1].keepsBookItem, out.archetypes[1].slotGroup, out.slotGroups.map((g) => g.tradition)],
    [true, "arcane", undefined, undefined, ["divine"]]);
  const notBook = AS.mergeArchetypeSlots([arcanist], [{ tradition: "arcane", fromBook: false, slots: [] }]);
  eq("T2 slots not filled from the book stay on their own card", [notBook.archetypes[0].slotGroup, notBook.slotGroups.length], [undefined, 1]);
  const as = read("module", "sheets", "actor-sheet.mjs");
  ok("T3 the actor sheet merges, and opens the Spellbook", /const merged = mergeArchetypeSlots\(context\.archetypeCasting, context\.featSpellSlots\);\s*context\.archetypeCasting = merged\.archetypes;\s*context\.featSpellSlots = merged\.slotGroups;/.test(as)
    && /openSpellbookItem: TRGActorSheet\.openSpellbookItem,/.test(as) && /static async openSpellbookItem\(\) \{\s*const book = this\.actor\.items\.find\(\(i\) => i\.type === "gear" && i\.system\?\.spellbookContainer\);/.test(as));
  const tpl = read("templates", "actor", "actor-sheet.hbs");
  const card = tpl.slice(tpl.indexOf("{{#if arch.keepsBookItem}}"), tpl.indexOf("{{else}}\n      <article class=\"ornate-card magic-card repertoire-card"));
  ok("T4 the card: Open Spellbook, today's cantrips, the slots — and no book-growing buttons",
    card.length > 0 && ["data-action=\"openSpellbookItem\"", "data-action=\"prepareArchetypeCantrip\"", "data-action=\"clearArchetypeCantrips\"", "data-action=\"pickFeatSlotSpell\"", "data-action=\"clearFeatSlotSpell\"", "grp.suppressed", "grp.orphaned"].every((w) => card.includes(w))
    && !card.includes("pickArchetypeCantrip") && !card.includes("addArchetypeBookSpell"));
}

/* B — Q1/Q4, the Spellbook item */
{
  const arch = { style: "book", key: "arcanist" };
  eq("B1 an Arcanist alone: its section, no class card, no note", AS.spellbookSections({ classBook: null, archetypeBooks: [arch] }), { showClassBook: false, archetypeBooks: [{ ...arch, permanent: [] }], showNoBookNote: false, showClassCard: false, twoBooks: false });
  eq("B1b each book cantrip says whether it is prepared today", AS.spellbookSections({ archetypeBooks: [{ style: "book", permanent: [{ name: "Mage Hand" }, { name: "Ghost Sound" }], daily: [{ name: "Mage Hand" }] }] }).archetypeBooks[0].permanent.map((c) => c.preparedToday), [true, false]);
  eq("B2 a Wizard Arcanist: two sections", AS.spellbookSections({ classBook: {}, archetypeBooks: [arch] }).twoBooks, true);
  eq("B3 neither: the note", [AS.spellbookSections({}).showNoBookNote, AS.spellbookSections({}).showClassCard, AS.spellbookSections({ archetypeBooks: [{ style: "repertoire" }] }).showNoBookNote], [true, true, true]);
  const is = read("module", "sheets", "item-sheet.mjs");
  ok("B4 the item sheet reads the owner's archetype books and grows them", /archetypeBooks: owner \? archetypeCastingContext\(owner\) : \[\]/.test(is)
    && /pickArchetypeCantrip: TRGItemSheet\.pickArchetypeCantrip,/.test(is) && /addArchetypeBookSpell: TRGItemSheet\.addArchetypeBookSpell,/.test(is)
    && /return openArchetypePermanentPick\(owner, target\?\.dataset\?\.source\);/.test(is) && /return addFreeBookSpell\(owner, target\?\.dataset\?\.source\);/.test(is));
  const it = read("templates", "item", "item-sheet.hbs");
  ok("B5 the template draws the class card only when needed, and the Arcanist's section", /\{\{#if showClassCard\}\}/.test(it) && /\{\{#each archetypeBooks as \|arch\|\}\}/.test(it)
    && /data-action="pickArchetypeCantrip"/.test(it) && /data-action="addArchetypeBookSpell"/.test(it) && !/currently the Wizard alone/.test(it));
  const boot = read("scripts", "trg-prime.mjs");
  ok("B6 open Spellbooks re-draw when spells change", /registerSpellbookRefresh\(\);/.test(boot) && /book\.sheet\?\.rendered\) book\.sheet\.render\(false\)/.test(read("module", "magic", "archetype-spellbook.mjs")));
  let rendered = 0;
  const hooks = {};
  globalThis.Hooks = { on: (n, f) => { hooks[n] = f; } };
  AS.registerSpellbookRefresh();
  const actor = { documentName: "Actor", items: [{ type: "gear", system: { spellbookContainer: true }, sheet: { rendered: true, render: () => { rendered += 1; } } }, { type: "gear", system: {}, sheet: { rendered: true, render: () => { rendered += 10; } } }] };
  hooks.createItem({ type: "spell", parent: actor });
  hooks.updateItem({ type: "feat", parent: actor });
  eq("B7 a spell change re-draws only the open Spellbook", rendered, 1);
}

/* R — records */
ok("R1 repair log", /## R-0112 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 notes", ["Spellbook", "Arcanist", "Open Spellbook", "migrat"].every((w) => read("Reports/release-notes-3.721.51.md").includes(w)));
ok("R3 the version", (() => { const [a, b, c] = JSON.parse(read("system.json")).version.split(".").map(Number); return a > 3 || b > 721 || c >= 51; })());

if (failures.length) { console.log(`verify-fixes-3721-51: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-51: OK — ${checks} checks.`);
