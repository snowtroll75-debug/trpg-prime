#!/usr/bin/env node
/** mutate-fixes-3721-121 — each break of R-0199 must fail verify-fixes-3721-121. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const CI = M("module", "charged-items.mjs");
const DOC = M("module", "documents", "item.mjs");
const ISH = M("templates", "item", "item-sheet.hbs");
const CHECK = M("tools", "verify-fixes-3721-121.mjs");
const MUTATIONS = [
  { file: CI, name: "a lost charge reads as 0", from: "  return whole(uses) ?? full;", to: "  return whole(uses) ?? 0;", breaks: "A2" },
  { file: CI, name: "the empty pair reads as 0", from: "return value || (value === 0 && whole(uses.max)) ? value : full;", to: "return value ?? 0;", breaks: "A2" },
  { file: CI, name: "a spent pair is refilled", from: "value || (value === 0 && whole(uses.max)) ?", to: "value ?", breaks: "A3" },
  { file: DOC, name: "the stored pair reaches the readers", from: "this.system.uses = storedCharge(this.system.uses, charged.maximumPP);", to: "", breaks: "B1" },
  { file: ISH, name: "THE DEFECT: the pair's boxes on a charged item", from: "{{#if chargedItem}}", to: "{{#if false}}", breaks: "B2" }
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
    process.stderr.write("mutate-fixes-3721-121: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-121: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-121: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
