#!/usr/bin/env node
/** mutate-fixes-3721-70 — each break of R-0132 (the GM's feat allowance adjustment) must fail verify-fixes-3721-70. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const FE = M("module", "feats.mjs");
const SH = M("module", "sheets", "actor-sheet.mjs");
const TP = M("template.json");
const HB = M("templates", "actor", "actor-sheet.hbs");
const CHECK = M("tools", "verify-fixes-3721-70.mjs");

const MUTATIONS = [
  { file: FE, name: "the GM's racial number ignored", from: "endeavour.racial + extra.racial + gm.racial)", to: "endeavour.racial + extra.racial)", breaks: "A1" },
  { file: FE, name: "the GM's class number ignored", from: "endeavour.class + extra.class + gm.class)", to: "endeavour.class + extra.class)", breaks: "A1" },
  { file: FE, name: "the GM's general number ignored", from: "endeavour.general + extra.general + gm.general)", to: "endeavour.general + extra.general)", breaks: "A1" },
  { file: FE, name: "an allowance can go negative", from: "      available: Math.max(0, available.general + bonuses.general", to: "      available: (0, available.general + bonuses.general", breaks: "A3" },
  { file: FE, name: "no note on the banner", from: "  if (gm.racial || gm.class || gm.general) {\n    out.gmAdjust = gm;", to: "  if (false) {\n    out.gmAdjust = gm;", breaks: "A5" },
  { file: FE, name: "fractions kept", from: "    racial: Math.trunc(Number(gmAdjust?.racial) || 0),", to: "    racial: Number(gmAdjust?.racial) || 0,", breaks: "A6" },
  { file: SH, name: "the sheet never passes it", from: "      gmAdjust: system.gm?.featAdjust\n", to: "      gmAdjust: null\n", breaks: "B2" },
  { file: TP, name: "the field has no default", from: "          \"featAdjust\": {\n            \"racial\": 0,\n            \"class\": 0,\n            \"general\": 0\n          },\n", to: "", breaks: "B1" },
  { file: HB, name: "the class box missing", from: "name=\"system.gm.featAdjust.class\"", to: "name=\"system.gm.featAdjustX.class\"", breaks: "B3" }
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
    process.stderr.write("mutate-fixes-3721-70: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-70: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-70: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
