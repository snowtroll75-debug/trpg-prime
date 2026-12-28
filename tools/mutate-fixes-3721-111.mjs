#!/usr/bin/env node
/** mutate-fixes-3721-111 — each break of R-0185 must fail verify-fixes-3721-111. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const AT = M("module", "combat", "attack.mjs");
const FLOW = M("module", "combat", "attack-workflow.mjs");
const RIDERS = M("module", "magic", "strike-riders.mjs");
const AREA = M("module", "creature-area.mjs");
const CHECK = M("tools", "verify-fixes-3721-111.mjs");
const MUTATIONS = [
  { file: AT, name: "THE DEFECT: BAB adds single dice", from: "  const dice = bonusDamageDice(bab) * perBase;\n  // `Number", to: "  const dice = bonusDamageDice(bab);\n  // `Number", breaks: "A1" },
  { file: AT, name: "THE DEFECT: a critical adds single dice", from: "    ? (CRITICAL_BONUS_DICE[critical] ?? 0) * perBase\n", to: "    ? (CRITICAL_BONUS_DICE[critical] ?? 0)\n", breaks: "A2" },
  { file: AT, name: "a printed creature Strike is multiplied", from: "statBlockWeapon === true) return 1;", to: "statBlockWeapon === 1) return 1;", breaks: "B1" },
  { file: AT, name: "the critical's precision dice ignore the base", from: "?? 0) * baseDice;", to: "?? 0);", breaks: "C1" },
  { file: AT, name: "a flat replacement is multiplied", from: "criticalDice, baseDice: 1 });", to: "criticalDice });", breaks: "C3" },
  { file: AT, name: "quality counts fewer dice than are rolled", from: "  const dice = bonusDamageDice(bab) * perBase;\n  // The same", to: "  const dice = bonusDamageDice(bab);\n  // The same", breaks: "C4" },
  { file: AREA, name: "an area's blow adds single dice", from: " * baseDamageDice(base, weapon)", to: "", breaks: "D1" },
  { file: FLOW, name: "an extra die joins the base", from: "let ownBase = !damageOverride || extraDiceOnly;", to: "let ownBase = !damageOverride;", breaks: "E1" },
  { file: FLOW, name: "the roll is not told", from: "    baseDice: diceInBase,\n    // QUICK DAMAGE", to: "    // QUICK DAMAGE", breaks: "E4" },
  { file: AT, name: "a creature's critical adds single dice", from: "statBlockWeapon !== true) return baseDamageDice(damage, weapon);", to: "statBlockWeapon !== 1) return baseDamageDice(damage, weapon);", breaks: "B5" },
  { file: RIDERS, name: "the spell's base damage is lost", from: "    if (raw.baseDamage !== undefined) out.baseDamage = text(raw.baseDamage);\n", to: "", breaks: "C6" },
  { file: FLOW, name: "a spell with no base damage adds dice", from: "baseDamageDice(replacing.baseDamage) : 0;", to: "baseDamageDice(replacing.baseDamage) : 1;", breaks: "E2" }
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
    process.stderr.write("mutate-fixes-3721-111: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-111: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-111: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
