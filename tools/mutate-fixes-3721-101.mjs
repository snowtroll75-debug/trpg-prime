#!/usr/bin/env node
/** mutate-fixes-3721-101 — each break of R-0170 (a weapon group as a defence; "mundane" as an Immunity and a Weakness), R-0171 (complete critical immunity) and R-0172 (cannot be Flat-Footed) must fail verify-fixes-3721-101. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const DF = M("module", "defences.mjs");
const CT = M("module", "creature-traits.mjs");
const DM = M("module", "combat", "damage.mjs");
const AW = M("module", "combat", "attack-workflow.mjs");
const DW = M("module", "combat", "damage-workflow.mjs");
const AT = M("module", "combat", "attack.mjs");
const BM = M("module", "bombs.mjs");
const CW = M("module", "magic", "cast-workflow.mjs");
const SW = M("module", "magic", "spiritual-weapon-workflow.mjs");
const AL = M("module", "alchemical-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-101.mjs");
const MUTATIONS = [
  { file: DF, name: "\"critical damage\" is the narrower immunity", from: "  \"critical damage\": IMMUNITY_TOKENS.criticalDamage,", to: "  \"critical damage\": IMMUNITY_TOKENS.critical,", breaks: "E1" },
  { file: DF, name: "\"critical results\" is not read", from: "  \"critical results\": IMMUNITY_TOKENS.criticalDamage,\n", to: "", breaks: "E1" },
  { file: DF, name: "every creature is immune to critical results", from: "  return Boolean(immunities?.has?.(IMMUNITY_TOKENS.criticalDamage));", to: "  return Boolean(immunities?.has?.(IMMUNITY_TOKENS.critical));", breaks: "E2" },
  { file: DF, name: "the complete immunity does not contain the narrower", from: "  if (resolved.damageTypes.has(IMMUNITY_TOKENS.criticalDamage)) resolved.damageTypes.add(IMMUNITY_TOKENS.critical);\n", to: "", breaks: "E3" },
  { file: AT, name: "the critical is read anyway", from: "    critical: criticalNone ? null : critical,", to: "    critical,", breaks: "E7" },
  { file: BM, name: "a bomb forgets", from: "criticalResistance, criticalImmune, criticalNone });", to: "criticalResistance, criticalImmune });", breaks: "E9" },
  { file: AW, name: "the Strike does not pass it", from: "    criticalImmune: Boolean(critImmunity),\n    criticalNone,\n", to: "    criticalImmune: Boolean(critImmunity),\n", breaks: "E10" },
  { file: AW, name: "a raise makes a critical of the hit", from: "  if (criticalRaise && outcome.resolved && outcome.hits && !criticalNone) {", to: "  if (criticalRaise && outcome.resolved && outcome.hits) {", breaks: "E10" },
  { file: AW, name: "the card says the dice are added", from: "  if (critImmunity && !criticalNone) {", to: "  if (critImmunity) {", breaks: "E11" },
  { file: CW, name: "a spell attack does not ask", from: "    criticalNone: immuneToCriticalResults(actorDefences(targetSystem).immunities)\n", to: "", breaks: "E12" },
  { file: SW, name: "a Spiritual Weapon does not ask", from: "    criticalNone: immuneToCriticalResults(actorDefences(targetActor.system).immunities)\n", to: "", breaks: "E12" },
  { file: AL, name: "a bomb does not ask", from: "    criticalNone: Boolean(defences?.immunities?.has(\"critical-damage\"))", to: "    criticalNone: false", breaks: "E12" },
  { file: AW, name: "Surprise Attack catches it", from: "  const surpriseAttackOn = !targetNeverFlatFooted && surpriseAttackApplies(", to: "  const surpriseAttackOn = surpriseAttackApplies(", breaks: "F2" },
  { file: AW, name: "a hidden attacker takes its Dexterity", from: "    if ((surpriseAttackOn || targetNeverFlatFooted) && /flat-footed to you/.test(row.label)) continue;", to: "    if (surpriseAttackOn && /flat-footed to you/.test(row.label)) continue;", breaks: "F3" },
  { file: AW, name: "hidden makes it Flat-Footed", from: "  const flatFootedToAttacker = targetNeverFlatFooted ? null : (conditionTerms?.flatFootedBy ?? null);", to: "  const flatFootedToAttacker = (conditionTerms?.flatFootedBy ?? null);", breaks: "F3" },
  { file: AW, name: "a feat treats it as Flat-Footed", from: "  if (targetNeverFlatFooted) treatAsFlatFooted = false;\n", to: "", breaks: "F4" },
  { file: AW, name: "nobody asks", from: "  const targetNeverFlatFooted = Boolean(targetActor?.isImmuneToCondition?.(\"flatFooted\"));", to: "  const targetNeverFlatFooted = false;", breaks: "F1" },
  { file: AW, name: "the ambush dice are told it is Flat-Footed", from: "      flatFootedBy: flatFootedToAttacker,\n", to: "      flatFootedBy: conditionTerms?.flatFootedBy ?? null,\n", breaks: "F5" },
  { file: DF, name: "no weapon group is read", from: "  if (group) weaponGroups.push(group);\n", to: "", breaks: "A1" },
  { file: DF, name: "the plural is not the group", from: "  if (word.endsWith(\"s\") && WEAPON_GROUP_KEYS.includes(word.slice(0, -1))) return word.slice(0, -1);\n", to: "", breaks: "A2" },
  { file: DF, name: "\"weapons\" is not stripped", from: ".replace(/\\s+weapons?$/, \"\")", to: "", breaks: "A2" },
  { file: DF, name: "any word is a group", from: "  if (WEAPON_GROUP_KEYS.includes(word)) return word;", to: "  if (word) return word;", breaks: "A3" },
  { file: DF, name: "a group does not resolve", from: "      || sources.length || printed.length || weaponGroups.length)", to: "      || sources.length || printed.length)", breaks: "A1, A5" },
  { file: DF, name: "a group in a Resistance line is a mistake", from: "    || (entry.traits ?? []).length || (entry.weaponGroups ?? []).length;", to: "    || (entry.traits ?? []).length;", breaks: "A5" },
  { file: DF, name: "the field forgets its groups", from: "    (classified.weaponGroups ?? []).forEach((key) => weaponGroups.add(key));\n", to: "", breaks: "A6" },
  { file: DF, name: "mundane Immunity does nothing", from: "  if ((resolved.categories ?? new Set()).has(\"mundane\")) resolved.damageTypes.add(IMMUNITY_TOKENS.nonMagical);\n", to: "", breaks: "C1" },
  { file: CT, name: "the Resistance groups are dropped", from: "    resistanceWeaponGroups: resistanceField.weaponGroups ?? new Set(),", to: "    resistanceWeaponGroups: new Set(),", breaks: "A6, B1" },
  { file: CT, name: "the Weakness groups are dropped", from: "    weaknessWeaponGroups: weaknessField.weaponGroups ?? new Set(),", to: "    weaknessWeaponGroups: new Set(),", breaks: "A6, B5" },
  { file: CT, name: "the Immunity groups are dropped", from: "    immuneWeaponGroups: immune.weaponGroups ?? new Set(),", to: "    immuneWeaponGroups: new Set(),", breaks: "A6, B4" },
  { file: CT, name: "the Weakness to a source is dropped", from: "    weaknessCategories: weaknessField.categories ?? new Set(),", to: "    weaknessCategories: new Set(),", breaks: "C3" },
  { file: DM, name: "a group Resistance does not halve", from: "    || sourceResisted || Boolean(traitResisted) || Boolean(resistedGroup);", to: "    || sourceResisted || Boolean(traitResisted);", breaks: "B1" },
  { file: DM, name: "a group Resistance ignores the overcoming material", from: "  const resistedGroup = !bypassed ? groupOf(resistanceWeaponGroups) : null;", to: "  const resistedGroup = groupOf(resistanceWeaponGroups);", breaks: "B8" },
  { file: DM, name: "a group Immunity does not prevent", from: "  if (immuneGroup) {", to: "  if (false) {", breaks: "B4" },
  { file: DM, name: "a group Weakness adds nothing", from: "    || categoryWeak || Boolean(weakGroup);", to: "    || categoryWeak;", breaks: "B5" },
  { file: DM, name: "a Weakness to a source adds nothing", from: "    || categoryWeak || Boolean(weakGroup);", to: "    || Boolean(weakGroup);", breaks: "C3" },
  { file: DM, name: "mundane Weakness fires on magic", from: "  const categoryWeak = (has(weaknessCategories, \"mundane\") && !magical)", to: "  const categoryWeak = (has(weaknessCategories, \"mundane\"))", breaks: "C4" },
  { file: DM, name: "magic Weakness never fires", from: "    || (has(weaknessCategories, \"magic\") && Boolean(magical));", to: "    ;", breaks: "C5" },
  { file: DM, name: "any group matches", from: ".find((g) => g && has(set, g)) ?? null;", to: ".find((g) => g) ?? null;", breaks: "B2, C7" },
  { file: DM, name: "the card does not name the group", from: "        ? `resistance to ${resistedGroup} weapons halves -> ${value}`", to: "        ? `resistance halves -> ${value}`", breaks: "B1" },
  { file: AW, name: "the Strike does not say its groups", from: "      weaponGroups: weaponGroupsOf(weaponData.group),\n", to: "", breaks: "D1" },
  { file: AW, name: "the Strike drops the target's group Resistance", from: "      resistanceWeaponGroups: unstoppable ? new Set() : targetDefences.resistanceWeaponGroups,\n", to: "", breaks: "D2" },
  { file: AW, name: "the Strike drops the Weakness to a source", from: "      weaknessCategories: targetDefences.weaknessCategories,\n", to: "", breaks: "D2" },
  { file: DW, name: "the other routes drop the Weakness to a source", from: "    weaknessCategories: defences.weaknessCategories,\n", to: "", breaks: "D3" }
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
    process.stderr.write("mutate-fixes-3721-101: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-101: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-101: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
