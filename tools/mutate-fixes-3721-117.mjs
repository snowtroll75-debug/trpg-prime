#!/usr/bin/env node
/** mutate-fixes-3721-117 — each break of R-0195 must fail verify-fixes-3721-117. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const SP = M("module", "combat", "speed-pool.mjs");
const SHEET = M("module", "sheets", "actor-sheet.mjs");
const HBS = M("templates", "actor", "actor-sheet.hbs");
const CHECK = M("tools", "verify-fixes-3721-117.mjs");
const MUTATIONS = [
  { file: SP, name: "THE DEFECT: the row shows the base", from: "const total = speedValue(movement?.[key]);", to: "const total = speedBase(movement?.[key]);", breaks: "A1" },
  { file: SP, name: "armour is not said", from: "if (armourPenalty > 0) why.land.push(`Armour -${armourPenalty}`);", to: "", breaks: "A1" },
  { file: SP, name: "load is not said", from: "if (encumbrancePenalty > 0) why.land.push(`Encumbrance -${encumbrancePenalty}`);", to: "", breaks: "A1" },
  { file: SP, name: "a feat's half speed is not said", from: "why[key] = [`Half land speed ${halfLand}`];", to: "why[key] = [];", breaks: "A4" },
  { file: SP, name: "a grant is claimed for a better speed", from: "if (halfLand > Number(movement[key].total ?? 0))", to: "if (true)", breaks: "A4" },
  { file: SP, name: "a halving is not said", from: "why[key].push(\"Halved\");", to: "", breaks: "A6" },
  { file: SP, name: "slowed to nothing reads as no speed", from: "tooltip: total || base ?", to: "tooltip: total ?", breaks: "A7" },
  { file: HBS, name: "the base is typed on the open card", from: "{{#unless speedsOpen}} hidden{{/unless}}", to: "", breaks: "B2" },
  { file: SHEET, name: "the sheet hands nothing over", from: "context.speeds = speedRows(system.combat?.movement);", to: "context.speeds = [];", breaks: "B4" }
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
    process.stderr.write("mutate-fixes-3721-117: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-117: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-117: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
