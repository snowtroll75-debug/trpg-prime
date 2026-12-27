#!/usr/bin/env node
/** mutate-fixes-3721-102 — each break of R-0173 (no critical injury from damage a creature is immune to) must fail verify-fixes-3721-102. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const DF = M("module", "defences.mjs");
const AW = M("module", "combat", "attack-workflow.mjs");
const HS = M("module", "combat", "held-strike.mjs");
const TB = M("module", "modifier", "tables.mjs");
const AL = M("module", "alchemical-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-102.mjs");
const MUTATIONS = [
  { file: DF, name: "critical immunity is not asked", from: "  if (has(defences?.immunities, IMMUNITY_TOKENS.critical)) return \"critical hits (Critical Immunity)\";\n", to: "", breaks: "A1" },
  { file: DF, name: "the damage type is not asked", from: "  if (has(defences?.immunities, word)) return DAMAGE_TYPES[word]?.label ?? word;\n", to: "", breaks: "A2" },
  { file: DF, name: "all damage is not asked", from: "  if (has(defences?.immunities, ALL_DAMAGE)) return \"all damage\";\n", to: "", breaks: "A8" },
  { file: DF, name: "a magical blow is stopped", from: "  if (magical === false && !incorporealTouch && has(", to: "  if (!incorporealTouch && has(", breaks: "A4, A5" },
  { file: DF, name: "Ghost Touch is stopped", from: "  if (magical === false && !incorporealTouch && has(", to: "  if (magical === false && has(", breaks: "A4" },
  { file: DF, name: "the weapon group is not asked", from: "  return group ? `${group} weapons` : \"\";", to: "  return \"\";", breaks: "A6" },
  { file: AW, name: "the Strike does not say its source", from: "        ...strikeSourceFacts({ actor, weapon, weaponData, ammo, targetActor, damageType: versatileDamageType || weaponData.damageType || \"\" }),\n", to: "", breaks: "B1" },
  { file: AW, name: "the Strike does not pass it on", from: "weapon?.system?.damageType || \"\", ...source });", to: "weapon?.system?.damageType || \"\" });", breaks: "B1" },
  { file: AW, name: "the injury does not ask", from: "    const immune = evenIfImmune || !injured ? \"\" : injuryImmunity(", to: "    const immune = true ? \"\" : injuryImmunity(", breaks: "B5" },
  { file: AW, name: "a held blow is not believed", from: "    if (immune || (injuryImmune && !evenIfImmune)) {", to: "    if (immune) {", breaks: "B7" },
  { file: AW, name: "a held blow forgets", from: "      injuryImmune: Boolean(outcome.critical?.injuryImmune),\n", to: "", breaks: "B7" },
  { file: HS, name: "the record forgets", from: "    ...(injuryImmune ? { injuryImmune: true } : {}),\n", to: "", breaks: "B7" },
  { file: TB, name: "the console is refused", from: ",\n      evenIfImmune: true", to: "", breaks: "B5" },
  { file: AL, name: "a bomb is taken for magical", from: "{ type: damageType, magical: false }", to: "{ type: damageType }", breaks: "B6" }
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
    process.stderr.write("mutate-fixes-3721-102: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-102: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-102: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
