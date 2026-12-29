#!/usr/bin/env node
/** mutate-fixes-3721-118 — each break of R-0196 must fail verify-fixes-3721-118. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const EN = M("module", "encumbrance.mjs");
const CSS = M("styles", "trg-prime.css");
const SHEET = M("module", "sheets", "actor-sheet.mjs");
const HBS = M("templates", "actor", "actor-sheet.hbs");
const CHECK = M("tools", "verify-fixes-3721-118.mjs");
const MUTATIONS = [
  { file: EN, name: "the Speed steps round up too", from: "encumbranceSpeedPenalty(encumbranceSpeedSteps(carried, allowance))", to: "encumbranceSpeedPenalty(encumbranceSteps(carried, allowance))", breaks: "A2" },
  { file: EN, name: "immobilised is not said", from: "immobilised ? \" Immobilised until some of it is put down.\" : \"\"", to: "\"\"", breaks: "A4" },
  { file: HBS, name: "the details are always open", from: "{{#unless detailsOpen}} hidden{{/unless}}", to: "", breaks: "B1" },
  { file: HBS, name: "no warning", from: "{{#if loadWarning}}", to: "{{#if false}}", breaks: "C1" },
  { file: SHEET, name: "the sheet hands no allowance over", from: "allowance: system.encumbrance?.max,", to: "", breaks: "D1" },
  { file: CSS, name: "THE DEFECT: the name beside the icon", from: "    order: 1;\n    width: 100%;\n", to: "", breaks: "E1" }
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
    process.stderr.write("mutate-fixes-3721-118: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-118: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-118: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
