#!/usr/bin/env node
/** mutate-fixes-3721-106 — each break of R-0179 must fail verify-fixes-3721-106. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const PW = M("module", "peril-workflow.mjs"); const DW = M("module", "combat", "declared-after-strikes-workflow.mjs"); const TR = M("module", "combat", "target-relay.mjs");
const CHECK = M("tools", "verify-fixes-3721-106.mjs");
const MUTATIONS = [
  { file: PW, name: "the area immunity is written directly again", from: "await setTargetFlag(actor, \"areaImmunities\", {", to: "await actor.setFlag(SYSTEM_ID, \"areaImmunities\", {", breaks: "A1" },
  { file: DW, name: "the rider's immunity is written directly again", from: "await setTargetFlag(targetActor, IMMUNE_FLAG, {", to: "await targetActor.setFlag(SYSTEM_ID, IMMUNE_FLAG, {", breaks: "A2" },
  { file: DW, name: "the drain's tally is written directly again", from: "await setTargetFlag(targetActor, \"drainedBy\", {", to: "await targetActor.setFlag(SYSTEM_ID, \"drainedBy\", {", breaks: "A3" },
  { file: TR, name: "the GM refuses the three records", from: "  \"areaImmunities\", \"afterStrikeImmunity\", \"drainedBy\"\n", to: "", breaks: "B1" }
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
    process.stderr.write("mutate-fixes-3721-106: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-106: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-106: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
