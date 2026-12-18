#!/usr/bin/env node
/** mutate-fixes-3721-75 — each break of R-0137 ("Applied by hand" lists only what is) must fail verify-fixes-3721-75. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const WE = M("module", "wondrous-effects.mjs");
const CHECK = M("tools", "verify-fixes-3721-75.mjs");

const MUTATIONS = [
  { file: WE, name: "the adder goes back under Applied by hand", from: "        out.summary.push(describe(ability));\n      } else if (value > 0) {", to: "        out.reported.push(ability.note ?? describe(ability));\n      } else if (value > 0) {", breaks: "A2/A3" },
  { file: WE, name: "the adder is reported as well as shown", from: "        out.summary.push(describe(ability));\n      } else if (value > 0) {", to: "        out.summary.push(describe(ability)); out.reported.push(ability.note ?? describe(ability));\n      } else if (value > 0) {", breaks: "A3" },
  { file: WE, name: "a restricted adder is silently dropped", from: "      } else if (value > 0) {\n        out.reported.push(", to: "      } else if (false) {\n        out.reported.push(", breaks: "A6" },
  { file: WE, name: "a restricted adder is still rated", from: "      if (value > 0 && abilityApplies(ability, context)) {\n        // FOR SOME SPELLS ONLY", to: "      if (value > 0) {\n        // FOR SOME SPELLS ONLY", breaks: "A6" },
  { file: WE, name: "the container branch is gone", from: "    if (ability.kind === \"container\") {", to: "    if (ability.kind === \"containerX\") {", breaks: "B1" },
  { file: WE, name: "the capacity reads as the sentence again", from: "capacity ? `Holds ${capacity.toLocaleString(\"en-GB\")} lbs, weight unchanged`", to: "capacity ? ability.note", breaks: "B1" },
  { file: WE, name: "the capacity loses its thousands separator", from: "`Holds ${capacity.toLocaleString(\"en-GB\")} lbs, weight unchanged`", to: "`Holds ${capacity} lbs, weight unchanged`", breaks: "B1" },
  { file: WE, name: "every reported note is moved to the line", from: "    if (ability.reported) {\n      out.reported.push(ability.note ?? \"\");", to: "    if (ability.reported) {\n      out.summary.push(ability.note ?? \"\");", breaks: "C1" }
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
    process.stderr.write("mutate-fixes-3721-75: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-75: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-75: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
