#!/usr/bin/env node
/**
 * mutate-fixes-3721-42 — each break of the sheet-drop rule (3.721.42, F1)
 * must fail verify-fixes-3721-42.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const ORIGIN = M("module", "creation-origin.mjs");
const ADD = M("module", "item-add-workflow.mjs");
const GRANT = M("module", "grant-autorun.mjs");
const FEW = M("module", "focus-extra-workflow.mjs");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const NOTES = M("Reports/release-notes-3.721.42.md");
const CHECK = M("tools", "verify-fixes-3721-42.mjs");

const MUTATIONS = [
  { file: ORIGIN, name: "THE OLD WAY: keepId alone is an import", from: "  return Boolean(options?.keepId) && options?.[SHEET_DROP] !== true;", to: "  return Boolean(options?.keepId);", breaks: "D3" },
  { file: ORIGIN, name: "every creation is an import", from: "  return Boolean(options?.keepId) && options?.[SHEET_DROP] !== true;", to: "  return options?.[SHEET_DROP] !== true;", breaks: "D1" },
  { file: ORIGIN, name: "any truthy mark counts", from: "options?.[SHEET_DROP] !== true;", to: "!options?.[SHEET_DROP];", breaks: "D4" },
  { file: ADD, name: "the drop does not mark itself", from: "{ keepId, [SHEET_DROP]: true }", to: "{ keepId }", breaks: "W1" },
  { file: GRANT, name: "THE OLD WAY: the grant pass stands down on keepId", from: "    if (isImportOrCopy(options)) return;", to: "    if (options?.keepId) return;", breaks: "W2, W4" },
  { file: FEW, name: "the top-up stands down on keepId", from: "    if (isImportOrCopy(options)) return;", to: "    if (options?.keepId) return;", breaks: "W3, W4" },
  { file: LOG, name: "the repair log has no entry", from: "## R-0103 ", to: "## R-9103 ", breaks: "R1" },
  { file: NOTES, name: "the release notes are silent", from: "sheet drop", to: "drop", breaks: "R2" }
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
    process.stderr.write("mutate-fixes-3721-42: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-42: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-42: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
