#!/usr/bin/env node
/** mutate-cp1-level-rule — each break of CP-1 and CP-2 (R-0155, a level rule a module can supply) must fail verify-cp1-level-rule. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const API = M("module", "module-api.mjs");
const WF = M("module", "module-api-workflow.mjs");
const CFG = M("module", "config.mjs");
const CP = M("module", "class-progression.mjs");
const ACT = M("module", "documents", "actor.mjs");
const CHECK = M("tools", "verify-cp1-level-rule.mjs");

const MUTATIONS = [
  { file: API, name: "a module may make a level cost 5 XP", from: "if (Number.isFinite(xp) && xp >= 1000) xpPerLevel = Math.round(xp);", to: "if (Number.isFinite(xp)) xpPerLevel = Math.round(xp);", breaks: "B3" },
  { file: API, name: "a module may cap a campaign below 20", from: "if (Number.isFinite(top) && top >= CORE_LEVEL_RULE.maxLevel) maxLevel = Math.floor(top);", to: "if (Number.isFinite(top)) maxLevel = Math.floor(top);", breaks: "B3" },
  { file: API, name: "a rule with no function is accepted", from: "if (!k || !parts.length) { problem(`registerLevelRule", to: "if (!k) { problem(`registerLevelRule", breaks: "B1" },
  { file: API, name: "the rule is not asked about the character", from: "const xp = typeof spec.xpPerLevel === \"function\" ? Number(spec.xpPerLevel(actor)) : NaN;", to: "const xp = typeof spec.xpPerLevel === \"function\" ? Number(spec.xpPerLevel(null)) : NaN;", breaks: "C1" },
  { file: API, name: "a faulty extension stops the character", from: "    } catch (err) {\n      console.warn(\"TRG Prime | a module's progression extension failed\", err);\n    }", to: "    } catch (err) {\n      throw err;\n    }", breaks: "B2" },
  { file: CFG, name: "a level always costs 10,000 XP", from: "  const level = Math.floor(value / xpPerLevel);", to: "  const level = Math.floor(value / XP_PER_LEVEL);", breaks: "C2" },
  { file: CFG, name: "a level never passes 20", from: "  return Math.min(Math.max(level, 1), maxLevel);", to: "  return Math.min(Math.max(level, 1), MAX_CHARACTER_LEVEL);", breaks: "C2" },
  { file: CFG, name: "the XP for a level ignores the rule", from: "  return lvl * xpPerLevel;", to: "  return lvl * XP_PER_LEVEL;", breaks: "C4" },
  { file: CFG, name: "Class Bonus runs past 6 in every campaign", from: "  if (lvl >= 20) return epic ? 6 + Math.floor((lvl - 20) / 5) : 6;", to: "  if (lvl >= 20) return 6 + Math.floor((lvl - 20) / 5);", breaks: "A4" },
  { file: CFG, name: "Class Bonus stops at 6 even past 20", from: "  if (lvl >= 20) return epic ? 6 + Math.floor((lvl - 20) / 5) : 6;", to: "  if (lvl >= 20) return 6;", breaks: "C7" },
  { file: CFG, name: "Class Bonus rises every four levels", from: "6 + Math.floor((lvl - 20) / 5) : 6;", to: "6 + Math.floor((lvl - 20) / 4) : 6;", breaks: "C7" },
  { file: CFG, name: "a character's level ignores its rule", from: "  identity.level = levelForXP(identity.xp.value, rule);", to: "  identity.level = levelForXP(identity.xp.value);", breaks: "C5" },
  { file: CFG, name: "the next level's XP ignores the rule", from: "  identity.xp.max = xpForNextLevel(identity.level, rule);", to: "  identity.xp.max = xpForNextLevel(identity.level);", breaks: "C5" },
  { file: CFG, name: "an NPC's level is derived from XP", from: "  if (actorType !== \"character\" || !identity?.xp) return;\n  // A MODULE'S LEVEL RULE", to: "  if (!identity?.xp) return;\n  // A MODULE'S LEVEL RULE", breaks: "C6" },
  { file: CP, name: "a level past the table is never extended", from: "  if (capped) {\n    const more = extendedProgressionRow(", to: "  if (false) {\n    const more = extendedProgressionRow(", breaks: "C8" },
  { file: CP, name: "an extended row still says it is the last printed one", from: "if (more) { row = { ...row, ...more }; capped = false; extended = true; }", to: "if (more) { row = { ...row, ...more }; extended = true; }", breaks: "C8" },
  { file: CP, name: "the answer replaces the row instead of lying over it", from: "if (more) { row = { ...row, ...more }; capped = false; extended = true; }", to: "if (more) { row = { ...more }; capped = false; extended = true; }", breaks: "C8" },
  { file: ACT, name: "the actor does not hand itself to the rule", from: "  deriveLevelFromXP(identity, actor?.type, actor);", to: "  deriveLevelFromXP(identity, actor?.type);", breaks: "D1" },
  { file: ACT, name: "Class Bonus is never asked past 20", from: "classBonusForLevel(identity.level ?? 0, { epic: levelRuleFor(actor).maxLevel > 20 });", to: "classBonusForLevel(identity.level ?? 0);", breaks: "D2" },
  { file: ACT, name: "Conviction on levelling reads the level without the rule", from: "    const toLevel = levelForXP(incomingXP, levelRuleFor(this));", to: "    const toLevel = levelForXP(incomingXP);", breaks: "D3" },
  { file: WF, name: "the registration is not published", from: "    registerLevelRule: (key, spec, moduleId) => registerLevelRule(key, spec, moduleId),\n", to: "", breaks: "D4" }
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
    process.stderr.write("mutate-cp1-level-rule: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-cp1-level-rule: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-cp1-level-rule: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
