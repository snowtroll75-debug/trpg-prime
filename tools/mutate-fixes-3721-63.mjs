#!/usr/bin/env node
/** mutate-fixes-3721-63 — each break of R-0124 (a stage condition's own duration and rolled value) must fail verify-fixes-3721-63. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const P = M("module", "poisons.mjs");
const W = M("module", "combat", "affliction-workflow.mjs");
const E = M("module", "combat", "effect-application-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-63.mjs");

const MUTATIONS = [
  { file: P, name: "own durations dropped", from: "duration: String(c.duration ?? \"\").trim(), rollValue", to: "duration: \"\", rollValue", breaks: "A1" },
  { file: P, name: "the die never passed on", from: "const die = typeof raw === \"string\" && ", to: "const die = false && ", breaks: "A2" },
  { file: P, name: "a die kept on an unvalued condition", from: "rollValue: def.valued ? die : \"\" });", to: "rollValue: die });", breaks: "A3" },
  { file: P, name: "unknown conditions kept", from: "    if (!def) continue;\n", to: "    if (!def) { out.push({ key: c?.key }); continue; }\n", breaks: "A4" },
  { file: W, name: "the die never rolled", from: "    if (c.rollValue) c.value = Math.max(1, Number((await new Roll(c.rollValue).evaluate()).total) || 1);\n", to: "", breaks: "B2" },
  { file: W, name: "every condition on the stage's clock", from: "const clock = c.duration || stageText;", to: "const clock = stageText;", breaks: "B3" },
  { file: W, name: "own clock never recorded", from: "if (plannedAs?.duration) entry.ownClock = true;", to: "", breaks: "C1" },
  { file: W, name: "own-clock conditions held after all", from: "filter((a) => a && !a.ownClock)", to: "filter((a) => a)", breaks: "C3" },
  { file: W, name: "the lock reads the whole record", from: ".filter((i) => heldEntries(recordOf(i).applied).some(", to: ".filter((i) => (recordOf(i).applied ?? []).some(", breaks: "C5" },
  { file: W, name: "the stage takes back own-clock conditions", from: "const applied = heldEntries(all);", to: "const applied = all;", breaks: "C6" },
  { file: E, name: "a sweep speaks before it knows", from: "      if (!endedForReal(effect, actor)) continue;\n      if (speaks) expired.push(said);", to: "      if (speaks) expired.push(said);", breaks: "C7" },
  { file: E, name: "endedForReal always yes", from: "  return !stillOn(effect, owner);", to: "  return true;", breaks: "C8" }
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
    process.stderr.write("mutate-fixes-3721-63: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-63: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-63: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
