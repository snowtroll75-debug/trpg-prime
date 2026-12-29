#!/usr/bin/env node
/** mutate-fixes-3721-115 — each break of R-0193 must fail verify-fixes-3721-115. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const FOLDS = M("module", "sheets", "magic-folds.mjs");
const SHEET = M("module", "sheets", "actor-sheet.mjs");
const HBS = M("templates", "actor", "actor-sheet.hbs");
const CHECK = M("tools", "verify-fixes-3721-115.mjs");
const MUTATIONS = [
  { file: FOLDS, name: "a pick owed is not said", from: "owed: n(r.remaining) ? `${many(n(r.remaining), \"spell\")} to choose` : \"\"", to: "owed: \"\"", breaks: "A2" },
  { file: FOLDS, name: "a granted tradition's empty slots are lost", from: "n(m.leveledRemaining) + open", to: "n(m.leveledRemaining)", breaks: "A5" },
  { file: FOLDS, name: "every card opens", from: "open: open.has(key)", to: "open: true", breaks: "B1" },
  { file: HBS, name: "the summary's body is not hidden", from: "<div class=\"magic-card-body\"{{#unless magicFolds.power.open}} hidden{{/unless}}>", to: "<div class=\"magic-card-body\">", breaks: "C1" },
  { file: HBS, name: "a field is lost", from: "name=\"system.magic.controlLevelsUsed\"", to: "", breaks: "C3" },
  { file: SHEET, name: "an open card is not remembered", from: "if (open) this.#openMagicCards.add(key);", to: "if (open) {}", breaks: "D1" }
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
    process.stderr.write("mutate-fixes-3721-115: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-115: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-115: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
