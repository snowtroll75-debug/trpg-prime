#!/usr/bin/env node
/** mutate-fixes-3721-80 — each break of R-0142 (Press the Advantage does what it says) must fail verify-fixes-3721-80. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const AW = M("module", "combat", "attack-workflow.mjs");
const FI = M("module", "fighter.mjs");
const CHECK = M("tools", "verify-fixes-3721-80.mjs");

const MUTATIONS = [
  { file: AW, name: "only the card again", from: "  if (actor.isOwner) {\n    const chosen", to: "  if (false) {\n    const chosen", breaks: "B1" },
  { file: AW, name: "the Step is not armed", from: '  await armCompoundLeg(actor, leg, "Press the Advantage");', to: "", breaks: "B4" },
  { file: AW, name: "the Interact costs its AP", from: '{ ...interact, apCost: "0", name: "Interact (Press the Advantage)" }', to: '{ ...interact, name: "Interact (Press the Advantage)" }', breaks: "B5" },
  { file: AW, name: "the Stride offered below 13th", from: '  const strideLeg = stride ? pressTheAdvantageLeg("stride", speed) : null;', to: '  const strideLeg = pressTheAdvantageLeg("stride", speed);', breaks: "B3" },
  { file: AW, name: "declining arms the Step anyway", from: '    return "no";\n  }', to: '  }', breaks: "B6" },
  { file: FI, name: "the Step provokes", from: 'return { speedKey: "land", maxFeet: 5, provokes: false, countsAs: "step"', to: 'return { speedKey: "land", maxFeet: 5, provokes: true, countsAs: "step"', breaks: "A1" },
  { file: FI, name: "the Stride is full Speed", from: "Math.floor(Math.max(0, Number(landSpeed) || 0) / 2 / 5) * 5", to: "Math.floor(Math.max(0, Number(landSpeed) || 0) / 5) * 5", breaks: "A2" },
  { file: FI, name: "the free move may wait", from: 'note: "Press the Advantage\'s Step", nextAction: true', to: 'note: "Press the Advantage\'s Step", nextAction: false', breaks: "A1" }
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
    process.stderr.write("mutate-fixes-3721-80: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-80: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-80: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
