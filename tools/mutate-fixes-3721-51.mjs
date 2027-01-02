#!/usr/bin/env node
/** mutate-fixes-3721-51 — each break of R-0112 (the Arcanist keeps the Spellbook) must fail verify-fixes-3721-51. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const AS = M("module", "magic", "archetype-spellbook.mjs");
const GW = M("module", "grants-workflow.mjs");
const GC = M("module", "grant-cleanup.mjs");
const MG = M("module", "migration.mjs");
const ASH = M("module", "sheets", "actor-sheet.mjs");
const ISH = M("module", "sheets", "item-sheet.mjs");
const ATPL = M("templates", "actor", "actor-sheet.hbs");
const ITPL = M("templates", "item", "item-sheet.hbs");
const BOOT = M("scripts", "trg-prime.mjs");
const SYS = M("system.json");
const GR = M("module", "grants.mjs");
const GA = M("module", "grant-autorun.mjs");
const CHECK = M("tools", "verify-fixes-3721-51.mjs");

const MUTATIONS = [
  { file: AS, name: "every archetype grants a book", from: "return archetypeCastingByName(item?.name)?.style === \"book\" ? ARCHETYPE_BOOK_GEAR : \"\";", to: "return archetypeCastingByName(item?.name) ? ARCHETYPE_BOOK_GEAR : \"\";", breaks: "G1" },
  { file: AS, name: "an ability grants a book too", from: "  if (item?.type !== \"feat\") return \"\";\n", to: "", breaks: "G1" },
  { file: GW, name: "the feat grants no gear", from: "    { field: \"grantedGear\", pack: \"gear\", derive: archetypeGrantedGear }\n", to: "", breaks: "G2" },
  { file: GW, name: "the derived name not passed", from: "...(derived ? { overrideValue: derived } : {})", to: "", breaks: "G3" },
  { file: AS, name: "a class book does not keep it", from: "(i?.type === \"class\" && names(i?.system?.grantedGear).includes(book))\n    || ", to: "", breaks: "K1" },
  { file: AS, name: "the leaving item counts as its own keeper", from: "i?.id !== removedId && (", to: "(", breaks: "K1" },
  { file: GC, name: "the book deleted with the Arcanist regardless", from: " && !handedOver.some((b) => b.id === i.id))", to: ")", breaks: "K4" },
  { file: AS, name: "a granted book adopted again", from: "  if (books.some((b) => grantedById(b))) return { action: \"none\", featId: feat.id ?? null };\n", to: "", breaks: "M4" },
  { file: AS, name: "a held book ignored: a second one given", from: "  if (!books.length) return { action: \"grant\", featId: feat.id ?? null };", to: "  return { action: \"grant\", featId: feat.id ?? null };", breaks: "M3" },
  { file: MG, name: "the migration never runs", from: "() => migrateArcanistSpellbook([...actors, ...tokenActors]))", to: "() => [])", breaks: "M5" },
  { file: MG, name: "the schema version left behind", from: "export const TRG_SCHEMA_VERSION = \"3.721.95\";", to: "export const TRG_SCHEMA_VERSION = \"3.721.39\";", breaks: "M6" },
  { file: MG, name: "an adopted book left unstamped", from: "await actor.updateEmbeddedDocuments(\"Item\", [{ _id: need.bookId, [`flags.trg-prime.grantedBy`]: archetypeBookStamp(feat) }]);", to: "void 0;", breaks: "M7" },
  { file: AS, name: "the slots stay on their own card", from: "    taken.add(index);\n", to: "", breaks: "T1" },
  { file: AS, name: "any group merged, book or not", from: "g?.fromBook && String(g.tradition)", to: "String(g.tradition)", breaks: "T2" },
  { file: ASH, name: "the actor sheet does not merge", from: "      context.featSpellSlots = merged.slotGroups;\n", to: "", breaks: "T3" },
  { file: ATPL, name: "no Open Spellbook on the card", from: "            <button type=\"button\" class=\"gold-button\" data-action=\"openSpellbookItem\"", to: "            <button type=\"button\" class=\"gold-button\" data-action=\"x\"", breaks: "T4" },
  { file: AS, name: "the class card drawn beside an Arcanist alone", from: "    showClassCard: Boolean(classBook) || !books.length,", to: "    showClassCard: true,", breaks: "B1" },
  { file: AS, name: "no two-book heading", from: "    twoBooks: Boolean(classBook) && books.length > 0", to: "    twoBooks: false", breaks: "B2" },
  { file: ISH, name: "the item sheet adds no cantrips", from: "      pickArchetypeCantrip: TRGItemSheet.pickArchetypeCantrip,\n", to: "", breaks: "B4" },
  { file: ITPL, name: "the Arcanist's section not drawn", from: "      {{#each archetypeBooks as |arch|}}", to: "      {{#each nothing as |arch|}}", breaks: "B5" },
  { file: BOOT, name: "no refresh registered", from: "  registerSpellbookRefresh();\n", to: "", breaks: "B6" },
  { file: AS, name: "any item change re-draws", from: "    if (item?.type !== \"spell\" || actor?.documentName !== \"Actor\") return;", to: "    if (actor?.documentName !== \"Actor\") return;", breaks: "B7" },
  { file: SYS, name: "the version is not raised", from: "\"version\": \"3.721.138\"", to: "\"version\": \"3.721.50\"", breaks: "R3" },
  { file: AS, name: "no cantrip marked as today's", from: "preparedToday: today.has(c.name)", to: "preparedToday: false", breaks: "B1b" },
  { file: GR, name: "a derived grant not counted", from: "|| (typeof derive === \"function\" && item ? Boolean(derive(item)) : false)", to: "|| false", breaks: "G5" },
  { file: GA, name: "the watcher does not pass the item", all: true, from: "declaresGrants(item.system, GRANT_FIELDS[item.type], item)", to: "declaresGrants(item.system, GRANT_FIELDS[item.type])", breaks: "G6" },
  { file: AS, name: "every gear sheet re-drawn", from: "if (book.type === \"gear\" && book.system?.spellbookContainer && book.sheet?.rendered)", to: "if (book.sheet?.rendered)", breaks: "B6" }
];

function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([...new Set(MUTATIONS.map((m) => m.file)), CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-51: verify already fails on an unmodified tree.\n");
    guard.release();
    process.exit(2);
  }
  for (const m of MUTATIONS) {
    const original = fs.readFileSync(m.file, "utf8");
    if (m.edit) {
      const changed = m.edit(original);
      if (changed === original) { results.push({ name: m.name, state: "ANCHOR MISSING" }); continue; }
      fs.writeFileSync(m.file, changed);
      const survivedEdit = run();
      fs.writeFileSync(m.file, original);
      results.push({ name: m.name, state: survivedEdit ? "SURVIVED" : "caught", breaks: m.breaks });
      continue;
    }
    const occurrences = original.split(m.from).length - 1;
    if (m.all && occurrences > 0) {
      fs.writeFileSync(m.file, original.split(m.from).join(m.to));
      const survivedAll = run();
      fs.writeFileSync(m.file, original);
      results.push({ name: m.name, state: survivedAll ? "SURVIVED" : "caught", breaks: m.breaks });
      continue;
    }
    if (occurrences !== 1) {
      results.push({ name: m.name, state: occurrences === 0 ? "ANCHOR MISSING" : `ANCHOR x${occurrences}` });
      continue;
    }
    fs.writeFileSync(m.file, original.replace(m.from, m.to));
    const survived = run();
    fs.writeFileSync(m.file, original);
    results.push({ name: m.name, state: survived ? "SURVIVED" : "caught", breaks: m.breaks });
  }
} finally {
  guard.restore();
  guard.release();
}

const bad = results.filter((r) => r.state !== "caught");
for (const r of results) {
  process.stdout.write(`  ${r.state === "caught" ? "caught  " : r.state.padEnd(8)}  ${r.name}\n`);
  if (r.state === "SURVIVED") process.stdout.write(`            should have broken: ${r.breaks}\n`);
}
process.stdout.write(
  bad.length
    ? `\nmutate-fixes-3721-51: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-51: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
