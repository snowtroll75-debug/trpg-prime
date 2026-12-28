#!/usr/bin/env node
/**
 * mutate-fixes-3721-9 — can verify-fixes-3721-9 fail? NEW at 3.721.9: five seams for Echoes of Steel's Bravo (R-0062).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const DS = M("module", "dice", "degree-shift.mjs");
const AW = M("module", "combat", "action-workflow.mjs");
const CK = M("module", "dice", "check.mjs");
const CR = M("module", "combat", "critical-raise.mjs");
const AT = M("module", "combat", "attack-workflow.mjs");
const RW = M("module", "reactions", "reactions-workflow.mjs");
const SO = M("module", "combat", "strike-options.mjs");
const OR = M("module", "combat", "opportunity-rules.mjs");
const OP = M("module", "combat", "opportunity.mjs");
const API = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-9.mjs");

const MUTATIONS = [
  { file: DS, name: "the step skips a rung", from: "failure: \"partial\", partial: \"success\"", to: "failure: \"success\", partial: \"success\"", breaks: "A1" },
  { file: DS, name: "a Heroic wraps round", from: "success: \"critical\", critical: \"heroic\" })", to: "success: \"critical\", critical: \"heroic\", heroic: \"blunder\" })", breaks: "A1" },
  { file: DS, name: "a Blunder does not move", from: "stepUp: Object.freeze({ blunder: \"fumble\", ", to: "stepUp: Object.freeze({ ", breaks: "A1" },
  { file: DS, name: "an unknown shift is carried", from: "  return Object.hasOwn(DEGREE_SHIFTS, key) ? key : \"\";", to: "  return key;", breaks: "A5" },
  { file: DS, name: "an inherited name counts as a shift", from: "  return Object.hasOwn(DEGREE_SHIFTS, key) ? key : \"\";", to: "  return DEGREE_SHIFTS[key] ? key : \"\";", breaks: "A5" },
  { file: DS, name: "the first degree is forgotten", from: "bonusCheck: bonusCheckModifier(to), shiftedFrom: from };", to: "bonusCheck: bonusCheckModifier(to) };", breaks: "A3" },
  { file: DS, name: "Fateful Temptation steps up too", from: "fateful: Object.freeze({ success: \"critical\", failure: \"fumble\" }),", to: "fateful: Object.freeze({ success: \"critical\", failure: \"partial\" }),", breaks: "A4" },
  { file: AW, name: "resolveAction does not take the shift", from: "  degreeShift = \"\", degreeShiftBy = \"\"\n} = {}) {", to: "  degreeShiftBy = \"\"\n} = {}) {\n  const degreeShift = \"\";", breaks: "A7" },
  { file: AW, name: "any name reaches the check", from: "...(knownDegreeShift(degreeShift) ? { degreeShift: knownDegreeShift(degreeShift), degreeShiftBy: String(degreeShiftBy ?? \"\") } : {}),", to: "...(degreeShift ? { degreeShift, degreeShiftBy: String(degreeShiftBy ?? \"\") } : {}),", breaks: "A8" },
  { file: AW, name: "the shift never reaches the check", from: "...(knownDegreeShift(degreeShift) ? { degreeShift: knownDegreeShift(degreeShift), degreeShiftBy: String(degreeShiftBy ?? \"\") } : {}),", to: "", breaks: "A8" },
  { file: CK, name: "the check forgets who moved it", from: "    this.degreeShiftBy = String(config.degreeShiftBy ?? \"\");\n", to: "", breaks: "A9" },
  { file: CK, name: "every shift is called Fateful Temptation", from: "degreeShiftLine(check.degreeShift === \"fateful\" ? \"Fateful Temptation\" : (check.degreeShiftBy || \"A special rule\"), from,", to: "degreeShiftLine(\"Fateful Temptation\", from,", breaks: "A9" },
  { file: CR, name: "a hit stays a hit", from: "const LADDER = Object.freeze([\"\", \"minor\", \"serious\", \"deadly\"]);", to: "const LADDER = Object.freeze([\"minor\", \"serious\", \"deadly\"]);", breaks: "B1" },
  { file: CR, name: "a Serious stays Serious", from: "  const to = LADDER[Math.min(LADDER.length - 1, at + steps)];", to: "  const to = LADDER[Math.min(LADDER.length - 2, at + steps)];", breaks: "B2" },
  { file: CR, name: "the raise runs past Deadly", from: "  const to = LADDER[Math.min(LADDER.length - 1, at + steps)];", to: "  const to = LADDER[at + steps];", breaks: "B8" },
  { file: CR, name: "two steps are one", from: "  const to = LADDER[Math.min(LADDER.length - 1, at + steps)];", to: "  const to = LADDER[Math.min(LADDER.length - 1, at + 1)];", breaks: "B8" },
  { file: CR, name: "a miss becomes a critical", from: "  if (!steps || !outcome?.resolved || !outcome.hits) return none;", to: "  if (!steps || !outcome?.resolved) return none;", breaks: "B5" },
  { file: CR, name: "an unresolved attack is raised", from: "  if (!steps || !outcome?.resolved || !outcome.hits) return none;", to: "  if (!steps || !outcome?.hits) return none;", breaks: "B5" },
  { file: CR, name: "no steps still raises", from: "  const steps = Math.max(0, Math.trunc(Number(raise?.steps) || 0));", to: "  const steps = Math.max(1, Math.trunc(Number(raise?.steps) || 0));", breaks: "B7" },
  { file: CR, name: "a Deadly gets no bonus", from: "      ? { outcome, injuryModifier: bonus, from, to: from,", to: "      ? { outcome, injuryModifier: 0, from, to: from,", breaks: "B3" },
  { file: CR, name: "every critical gets the bonus", from: "  return { outcome: { ...outcome, critical, glancing: false, raisedFrom: from || \"hit\" }, injuryModifier: 0,", to: "  return { outcome: { ...outcome, critical, glancing: false, raisedFrom: from || \"hit\" }, injuryModifier: Math.trunc(Number(raise?.deadlyInjuryModifier) || 0),", breaks: "B3" },
  { file: CR, name: "immunity is lost on the raise", from: "injuryImmune: Boolean(outcome.critical ? outcome.critical.injuryImmune : criticalImmune) };", to: "injuryImmune: false };", breaks: "B6" },
  { file: CR, name: "a hit's immunity is not asked", from: "injuryImmune: Boolean(outcome.critical ? outcome.critical.injuryImmune : criticalImmune) };", to: "injuryImmune: Boolean(outcome.critical?.injuryImmune) };", breaks: "B6" },
  { file: CR, name: "a raised Minor keeps a hit's dice", from: "  minor: Object.freeze({ severity: \"minor\", diceBias: \"disadvantage\", bonusDice: 1 }),", to: "  minor: Object.freeze({ severity: \"minor\", diceBias: \"disadvantage\", bonusDice: 0 }),", breaks: "B4" },
  { file: CR, name: "a raised Deadly reads its dice as rolled", from: "  deadly: Object.freeze({ severity: \"deadly\", diceBias: \"advantage\", bonusDice: 3 })", to: "  deadly: Object.freeze({ severity: \"deadly\", diceBias: \"normal\", bonusDice: 3 })", breaks: "B4" },
  { file: CR, name: "a glancing critical", from: "critical, glancing: false, raisedFrom", to: "critical, raisedFrom", breaks: "B9" },
  { file: CR, name: "the input outcome is rewritten", from: "  return { outcome: { ...outcome, critical, glancing: false, raisedFrom: from || \"hit\" }, injuryModifier: 0,", to: "  outcome.critical = critical;\n  return { outcome: { ...outcome, critical, glancing: false, raisedFrom: from || \"hit\" }, injuryModifier: 0,", breaks: "B9" },
  { file: CR, name: "the line does not name the rule", from: "line: `${label}: ${name(from)} is treated as ${name(to)}.` };", to: "line: `${name(from)} is treated as ${name(to)}.` };", breaks: "B10" },
  { file: AT, name: "rollWeaponAttack does not take the raise", from: "\n  criticalRaise = null,\n  mapOverride = null,", to: "\n  mapOverride = null,", breaks: "B11" },
  { file: AT, name: "a miss is raised", from: "  if (criticalRaise && outcome.resolved && outcome.hits) {", to: "  if (criticalRaise && outcome.resolved) {", breaks: "B13" },
  { file: AT, name: "the raise's line is dropped", from: "    if (raised.line) reactionDetailLines.push(raised.line);\n", to: "", breaks: "B13" },
  { file: AT, name: "the Deadly's bonus never reaches the injury", from: "          ...(raisedInjuryModifier ? { modifier: raisedInjuryModifier } : {}),\n", to: "", breaks: "B14" },
  { file: AT, name: "the target's immunity is not passed", from: "raisedStrikeOutcome(outcome, criticalRaise, { criticalImmune: Boolean(critImmunity) });", to: "raisedStrikeOutcome(outcome, criticalRaise, {});", breaks: "B12" },
  { file: RW, name: "an after-bonus is ignored", from: "    const added = out?.reroll ? [] : reactionModifiersOf(out, spec.key);", to: "    const added = [];", breaks: "C1" },
  { file: RW, name: "a reroll answer's modifiers are added instead", from: "    const added = out?.reroll ? [] : reactionModifiersOf(out, spec.key);", to: "    const added = reactionModifiersOf(out, spec.key);", breaks: "C1" },
  { file: RW, name: "the bonus is pushed without rebuilding the outcome", from: "      for (const row of added) check.applyExtraModifier(row);", to: "      for (const row of added) check.modifiers.push(row);", breaks: "C1" },
  { file: RW, name: "the asking goes on after a bonus", from: "      return { check, rerolled: false, modified: true, lines };\n    }\n    if (!out?.reroll) continue;", to: "    }\n    if (!out?.reroll) continue;", breaks: "C2" },
  { file: RW, name: "a bonus is reported as a reroll", from: "      return { check, rerolled: false, modified: true, lines };\n    }\n    if (!out?.reroll) continue;", to: "      return { check, rerolled: true, modified: true, lines };\n    }\n    if (!out?.reroll) continue;", breaks: "C2" }, // re-anchored 23 December 2026: the degree-shift answer returns the same object
  { file: AT, name: "an attack keeps its old outcome", from: "    if (answered.rerolled || answered.modified) {", to: "    if (answered.rerolled) {", breaks: "C7" },
  { file: SO, name: "any creature is flat-footed to the bearer", from: "    if (uuids.includes(uuid)) return", to: "    if (uuids.length) return", breaks: "D2" },
  { file: SO, name: "a disabled effect still declares", from: "    if (!effect || effect.disabled) continue;\n    const spec = effect.flags?.[\"trg-prime\"]?.flatFootedTargets;", to: "    if (!effect) continue;\n    const spec = effect.flags?.[\"trg-prime\"]?.flatFootedTargets;", breaks: "D4" },
  { file: SO, name: "uuids are folded to lower case", from: "spec.targetUuids.map((u) => String(u ?? \"\").trim()) : [];", to: "spec.targetUuids.map((u) => String(u ?? \"\").trim().toLowerCase()) : [];", breaks: "D1" },
  { file: SO, name: "the effect's own label is ignored", from: "return String(spec.label ?? \"\").trim() || String(effect.name ?? \"\").trim() || \"a special rule\";", to: "return String(effect.name ?? \"\").trim() || \"a special rule\";", breaks: "D5" },
  { file: SO, name: "a blank target matches a blank row", from: "  if (!uuid) return \"\";\n  for (const effect of effects ?? []) {\n    if (!effect || effect.disabled) continue;\n    const spec = effect.flags?.[\"trg-prime\"]?.flatFootedTargets;", to: "  for (const effect of effects ?? []) {\n    if (!effect || effect.disabled) continue;\n    const spec = effect.flags?.[\"trg-prime\"]?.flatFootedTargets;", breaks: "D2" },
  { file: AT, name: "the Strike does not ask", from: "      treatAsFlatFooted = true;\n      flatFootedBy = declared;", to: "      flatFootedBy = declared;", breaks: "D7" },
  { file: AT, name: "the target's own effects are read", from: "declaredFlatFootedTo(Array.from(actor.appliedEffects ?? actor.effects ?? []), targetActor.uuid);", to: "declaredFlatFootedTo(Array.from(targetActor.appliedEffects ?? targetActor.effects ?? []), targetActor.uuid);", breaks: "D7" },
  { file: AT, name: "the row is not named for the rule", from: "label: flatFootedBy || optionLabel || \"this Strike\"", to: "label: optionLabel || \"this Strike\"", breaks: "D9" },
  { file: OR, name: "already adjacent counts", from: "  if (!known(pathFeet[0]) || near(pathFeet[0])) return false;", to: "  if (!known(pathFeet[0])) return false;", breaks: "E2" },
  { file: OR, name: "an unknown start counts", from: "  if (!known(pathFeet[0]) || near(pathFeet[0])) return false;", to: "  if (near(pathFeet[0])) return false;", breaks: "E4" },
  { file: OR, name: "only the last square is asked", from: "  return pathFeet.slice(1).some(near);", to: "  return near(pathFeet[pathFeet.length - 1]);", breaks: "E1" },
  { file: OR, name: "adjacent is 10 feet", from: "Number(d) <= (Number(adjacentFeet) || 5);", to: "Number(d) <= (Number(adjacentFeet) || 10);", breaks: "E5" },
  { file: OR, name: "the given distance is ignored", from: "Number(d) <= (Number(adjacentFeet) || 5);", to: "Number(d) <= 5;", breaks: "E5" },
  { file: OR, name: "a disabled effect still answers", from: "    if (!effect || effect.disabled) continue;\n    if (effect.flags?.[\"trg-prime\"]?.opportunityOnApproach === true)", to: "    if (!effect) continue;\n    if (effect.flags?.[\"trg-prime\"]?.opportunityOnApproach === true)", breaks: "E6" },
  { file: OR, name: "any truthy value answers", from: "opportunityOnApproach === true) return", to: "opportunityOnApproach) return", breaks: "E6" },
  { file: OP, name: "every enemy answers an approach", from: "    if (!declaresApproachOpportunity(Array.from(enemy.actor?.appliedEffects ?? enemy.actor?.effects ?? []))) continue;\n", to: "", breaks: "E7" },
  { file: OP, name: "the approach is not measured", from: "    if (!approachProvokes(centres.map((p) => feetFromPointToToken(p, enemy)))) continue;\n", to: "", breaks: "E7" },
  { file: OP, name: "a reactor is offered twice for one move", from: "excludeTokenIds: left.reactors.map((r) => r.token?.id) });", to: "excludeTokenIds: [] });", breaks: "E8" },
  { file: OP, name: "the approach offer is never made", from: "    if (near.reactors.length) await offerAttacksOfOpportunity(moverToken, near, \"approach\");\n", to: "", breaks: "E8" },
  { file: OP, name: "the approach replaces the departure offer", from: "    await offerAttacksOfOpportunity(moverToken, left, \"movement\");\n", to: "", breaks: "E8" },
  { file: OP, name: "the card gives no reason", from: "  approach: \"moving into a square adjacent to you\",\n", to: "", breaks: "E9" },
  { file: OP, name: "an ineligible reactor is offered", from: "    const elig = eligibleReactor(enemy);\n    if (elig) reactors.push(elig);\n  }\n  // Nobody is told", to: "    reactors.push({ token: enemy, actor: enemy.actor });\n  }\n  // Nobody is told", breaks: "E10" },
  { file: API, name: "the API reference is silent", from: "## Added in 3.721.9\n", to: "## Added later\n", breaks: "F1" }, // re-anchored 23 December 2026: 3.721.92 and 3.721.93 have headings that begin the same; F1 now wants this heading whole
  { file: LOG, name: "the repair is not logged", from: "## R-0062 \u2014 Five seams", to: "## Five seams", breaks: "F2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.106\"", to: "\"version\": \"3.721.8\"", breaks: "Z" },
  { file: PJ, name: "package.json is left behind", from: "\"version\": \"3.721.106\"", to: "\"version\": \"3.721.8\"", breaks: "Z" }
].filter((m) => !m.skip);


function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([DS, AW, CK, CR, AT, RW, SO, OR, OP, API, LOG, SJ, PJ, CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-9: verify already fails on an unmodified tree.\n");
    guard.release();
    process.exit(2);
  }
  for (const m of MUTATIONS) {
    const original = fs.readFileSync(m.file, "utf8");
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
    ? `\nmutate-fixes-3721-9: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-9: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
