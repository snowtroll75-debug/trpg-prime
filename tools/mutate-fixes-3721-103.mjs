#!/usr/bin/env node
/** mutate-fixes-3721-103 — each break of R-0174 (a Partial stage save) and R-0175 (the duration from the first stage) must fail verify-fixes-3721-103. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const AF = M("module", "afflictions.mjs");
const WF = M("module", "combat", "affliction-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-103.mjs");
const MUTATIONS = [
  { file: AF, name: "a Partial changes nothing", from: "  partial: 1,\n", to: "  partial: 0,\n", breaks: "A1" },
  { file: AF, name: "a Partial improves it", from: "  partial: 1,\n", to: "  partial: -1,\n", breaks: "A1" },
  { file: WF, name: "the end is counted from the exposure", from: "endsAt: incubates ? null : await stampDuration(item),", to: "endsAt: await stampDuration(item),", breaks: "B1" },
  { file: WF, name: "an affliction without incubation has no end", from: "endsAt: incubates ? null : await stampDuration(item),", to: "endsAt: null,", breaks: "B1" },
  { file: WF, name: "the first stage does not set the end", from: "{ incubationEndsAt: null, endsAt: await stampDuration(item) }", to: "{ incubationEndsAt: null }", breaks: "B2" },
  { file: WF, name: "an old record ends it while it incubates", from: "item.system.incubating ? { ...recordOf(item), endsAt: null } : recordOf(item);", to: "recordOf(item);", breaks: "B3" }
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
    process.stderr.write("mutate-fixes-3721-103: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-103: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-103: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
