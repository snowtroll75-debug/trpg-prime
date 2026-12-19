#!/usr/bin/env node
/**
 * mutate-fixes-3721-43 — each break of the sheet-drop rule (3.721.42, F1)
 * must fail verify-fixes-3721-43.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const MM = M("module", "magic", "metamagic.mjs");
const CAST = M("module", "magic", "cast-workflow.mjs");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const NOTES = M("Reports/release-notes-3.721.43.md");
const CHECK = M("tools", "verify-fixes-3721-43.mjs");

const MUTATIONS = [
  { file: MM, name: "THE OLD WAY: Empower once", from: "      ppCost: 1, max: METAMAGIC_DIE_MAX,\n      kind: \"empower\",", to: "      ppCost: 1, max: 1,\n      kind: \"empower\",", breaks: "E2" },
  { file: MM, name: "THE OLD WAY: Empower beside a damage warp", from: "if (has(\"empower spell\") && baseDamage && !hasDamageWarp(spellData)) {", to: "if (has(\"empower spell\") && baseDamage) {", breaks: "E5, E6" },
  { file: MM, name: "THE OLD WAY: Intensified once", from: "      ppCost: 4, max: METAMAGIC_DIE_MAX,", to: "      ppCost: 4, max: 1,", breaks: "I1, I3" },
  { file: MM, name: "THE OLD WAY: Intensified adds to the damage roll", from: "        if (firstDiceTerm(base)) agg.baseDiceBonus += times;", to: "        if (firstDiceTerm(base)) { agg.baseDiceBonus += times; agg.extraDamageDice = addDice(agg.extraDamageDice, `${times}d${firstDiceTerm(base).faces}`); }", breaks: "I2" },
  { file: MM, name: "Empower adds the printed base, not the grown one", from: "const grown = effectiveBaseDamage(base, agg.baseDiceBonus).split(\"/\")[0].trim();", to: "const grown = base.split(\"/\")[0].trim();", breaks: "B1" },
  { file: MM, name: "a rung-dice warp is not a damage warp", from: "    if (m.rungDice && Object.values(m.rungDice).some((d) => String(d ?? \"\").trim())) return true;\n", to: "", breaks: "E6" },
  { file: MM, name: "the printed text is not read", from: "    return /\\bdamage\\b/i.test(String(w?.text ?? \"\")) && /\\b(increase|\\+\\s*\\d*d\\d+|additional)/i.test(String(w?.text ?? \"\"));", to: "    return false;", breaks: "E7" },
  { file: MM, name: "the grown base drops the pair's secondary", from: "  return [grown, ...rest.map((r) => r.trim())].join(\"/\");", to: "  return grown;", breaks: "I5" },
  { file: MM, name: "Intensified adds two dice a purchase", from: "  const grown = `${Math.max(1, Number(m[1] || 1)) + n}d${m[2]}`;", to: "  const grown = `${Math.max(1, Number(m[1] || 1)) + 2 * n}d${m[2]}`;", breaks: "I4" },
  { file: CAST, name: "the cast drops Intensified's dice", from: "  if (mm.baseDiceBonus) warpMods.baseDiceBonus = (Number(warpMods.baseDiceBonus) || 0) + Number(mm.baseDiceBonus);", to: "", breaks: "W1" },
  { file: CAST, name: "THE OLD WAY: a spell attack's critical reads the bare base", from: "criticalBonusDamage(criticalBase(spell.system, warpMods), outcome.critical?.severity ?? null)", to: "criticalBonusDamage(spell.system, outcome.critical?.severity ?? null)", breaks: "W2, W4" },
  { file: CAST, name: "THE OLD WAY: a save's critical reads the bare base", from: "criticalBonusDamage(criticalBase(spell.system, warpMods), bs.criticalSeverity, bs.bonusBaseDamage)", to: "criticalBonusDamage(spell.system, bs.criticalSeverity, bs.bonusBaseDamage)", breaks: "W3, W4" },
  { file: LOG, name: "the repair log has no entry", from: "## R-0104 ", to: "## R-9104 ", breaks: "R1" },
  { file: NOTES, name: "the release notes are silent on Intensified", edit: (t) => t.replaceAll("Intensified", "Intensify"), breaks: "R2" }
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
    process.stderr.write("mutate-fixes-3721-43: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-43: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-43: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
