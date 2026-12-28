#!/usr/bin/env node
/** mutate-fixes-3721-110 — each break of R-0183 or R-0184 must fail verify-fixes-3721-110. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const CC = M("module", "magic", "class-casting.mjs");
const AT = M("module", "magic", "armour-tradition.mjs");
const CAST = M("module", "magic", "casting.mjs");
const FLOW = M("module", "magic", "cast-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-110.mjs");
const MUTATIONS = [
  { file: CC, name: "THE DEFECT: only a recorded pick counts", from: "return Boolean(classItem) && handAddedClassSpell(spell, classItem);", to: "return false;", breaks: "A1" },
  { file: CC, name: "any school counts", from: "return !schools || String", to: "return true || String", breaks: "A2" },
  { file: CC, name: "any tradition counts", from: "if (!tradition || !String(system.tradition ?? \"\").split(\",\").map(lower).includes(tradition)) return false;", to: "", breaks: "A3" },
  { file: CC, name: "a granted spell counts", from: "flags.storedForeign || spellAvailability(spell).key !== \"added\"", to: "false", breaks: "A5" },
  { file: CC, name: "a chooser's spell counts", from: "if (Object.keys(flags).some(", to: "if (false && Object.keys(flags).some(", breaks: "A6" },
  { file: FLOW, name: "THE DEFECT: the cast hands over the spell's whole line", from: "armourCastingPenalty(armourTraditionOf(actor, spell, spellData), penalisingArmour)", to: "armourCastingPenalty(tradition, penalisingArmour)", breaks: "D7" },
  { file: AT, name: "never narrowed to the caster's", from: "if (matched.length) return matched.join(\", \");", to: "", breaks: "D1" },
  { file: AT, name: "the feat slot is not read", from: "    featSlotMark(spell)?.tradition,\n", to: "", breaks: "D4" },
  { file: AT, name: "the archetype is not read", from: "archetypeCastingByName(archetype.source)?.tradition", to: "\"\"", breaks: "D5" },
  { file: CAST, name: "the hardest of several is charged", from: "return Math.min(...listed.map(charge));", to: "return Math.max(...listed.map(charge));", breaks: "D6" }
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
    process.stderr.write("mutate-fixes-3721-110: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-110: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-110: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
