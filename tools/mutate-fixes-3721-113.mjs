#!/usr/bin/env node
/** mutate-fixes-3721-113 — each break of R-0190 must fail verify-fixes-3721-113. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const DC = M("module", "magic", "casting-dc.mjs");
const OPT = M("module", "magic", "cast-options.mjs");
const CW = M("module", "magic", "cast-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-113.mjs");
const MUTATIONS = [
  { file: DC, name: "the Specialist step is not said", from: "int(difficulty?.modifier)", to: "0", breaks: "A3" },
  { file: DC, name: "the assembly's parts are written to", from: "const parts = [...(result?.parts ?? [])];", to: "const parts = result?.parts ?? [];", breaks: "A5" },
  { file: DC, name: "the parts are not named", from: "const moved = parts.filter((p) => p.value);", to: "const moved = [];", breaks: "B1" },
  { file: OPT, name: "an unticked option counts", from: "taken.has(o.key) && o.castingDC", to: "o.castingDC", breaks: "C1" },
  { file: CW, name: "the roll does its own sum", from: "const castingDCResult = castingDCAt({", to: "const castingDCResult = assembledCastingDC({", breaks: "D1" },
  { file: CW, name: "a ritual is told a DC", from: "const promptDC = ritual ? null :", to: "const promptDC = false ? null :", breaks: "D3" },
  { file: CW, name: "the ticks do not move it", from: "fields.addEventListener(\"change\", () => { shown", to: "fields.addEventListener(\"never\", () => { shown", breaks: "D5" },
  { file: CW, name: "the card names the DC before the step", from: "metamagic` : \"\"})` : \"\"}, Casting DC ${readDC}`", to: "metamagic` : \"\"})` : \"\"}, Casting DC ${dc}`", breaks: "E1" }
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
    process.stderr.write("mutate-fixes-3721-113: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-113: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-113: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
