#!/usr/bin/env node
/** mutate-fixes-3721-137 — each break of R-0215 must fail verify-fixes-3721-137. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const CHECK = M("tools", "verify-fixes-3721-137.mjs");
const CB = M("module", "magic", "custom-spellbook.mjs");
const WF = M("module", "magic", "custom-spellbook-workflow.mjs");
const LS = M("module", "magic", "learn-spell-workflow.mjs");
const AW = M("module", "combat", "action-workflow.mjs");
const MUTATIONS = [
  { file: CB, name: "any tradition goes in any book", from: 'tradition === "high" ? "any" : [tradition]', to: '"any"', breaks: "A1" },
  { file: CB, name: "a High Magic book takes nothing", from: 'tradition === "high" ? "any" : [tradition]', to: '[tradition]', breaks: "A2" },
  { file: CB, name: "cantrips go in", from: "|| 0) < 1) return", to: "|| 0) < 0) return", breaks: "A1" },
  { file: CB, name: "specialist spells go in", from: "if (spell?.system?.specialist) return", to: "if (false) return", breaks: "A1" },
  { file: CB, name: "a feat's own spell goes in", from: "if (grantOnlySpell(spell)) return", to: "if (false) return", breaks: "A5" },
  { file: CB, name: "a spell goes in twice", from: "if (customBookSpells(item).some((s) => s.id === id)) return", to: "if (false) return", breaks: "A4" },
  { file: CB, name: "the tradition changes under its spells", from: "disabled: !spells.every(", to: "disabled: spells.length < 0 && !spells.every(", breaks: "A6" },
  { file: WF, name: "a player writes without asking", from: "if (!game.user?.isGM) {", to: "if (false) {", breaks: "B4" },
  { file: WF, name: "a whole stack is written in", from: "if (quantity > 1) {", to: "if (quantity > 99) {", breaks: "B3" },
  { file: LS, name: "the book offers what cannot be learned", from: "customBookSpells(book).filter((s) => eligible(asIndexEntry(s)))", to: "customBookSpells(book)", breaks: "D4" },
  { file: LS, name: "the book is not a spellbook", from: 'from ? "spellbook" : await promptSource()', to: 'from ? "teacher" : await promptSource()', breaks: "D5" },
  { file: LS, name: "a carried book is not offered", from: "} else if (books.length) {", to: "} else if (books.length > 99) {", breaks: "D7" },
  { file: CB, name: "any skill will do", from: "own.includes(t) && ", to: "", breaks: "D9" },
  { file: WF, name: "an open book goes stale", from: 'Hooks.on("createItem", refresh);', to: "", breaks: "D10" },
  { file: AW, name: "the choice is dropped", from: "promptLearnSpellSetup(actor, learnFrom)", to: "promptLearnSpellSetup(actor)", breaks: "E2" }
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
    process.stderr.write("mutate-fixes-3721-137: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-137: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-137: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
