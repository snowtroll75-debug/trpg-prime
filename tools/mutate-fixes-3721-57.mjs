#!/usr/bin/env node
/** mutate-fixes-3721-57 — each break of R-0118 (the seams for Dreams & Shadows Block 7b) must fail verify-fixes-3721-57. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const RID = M("module", "combat", "strike-riders.mjs");
const ATKW = M("module", "combat", "attack-workflow.mjs");
const ATK = M("module", "combat", "attack.mjs");
const CA = M("module", "combat", "critical-adjust.mjs");
const CR = M("module", "combat", "critical-raise.mjs");
const AF = M("module", "afflictions.mjs");
const AFW = M("module", "combat", "affliction-workflow.mjs");
const PW = M("module", "poison-workflow.mjs");
const SWR = M("module", "sense-weakness.mjs");
const SWW = M("module", "sense-weakness-workflow.mjs");
const FEATS = M("module", "feats-workflow.mjs");
const RG = M("module", "ranger.mjs");
const SP = M("module", "combat", "swift-pursuit.mjs");
const SYS = M("system.json");
const CHECK = M("tools", "verify-fixes-3721-57.mjs");

const MUTATIONS = [
  { file: RID, name: "a rider's Deadly on a Deadly Strike stays Deadly 1", from: "deadlyLevel: grantsDeadly ? (deadly ? 2 : 1) : (deadly ? 1 : 0),", to: "deadlyLevel: grantsDeadly ? 1 : (deadly ? 1 : 0),", breaks: "R2" },
  { file: RID, name: "Deadly 2's Deadly band not one higher", from: "if (level === 2) return { increment: 8, deadlyShift: 1 };", to: "if (level === 2) return { increment: 8, deadlyShift: 0 };", breaks: "R7" },
  { file: RID, name: "DR ignored below 0", from: "return Math.max(0, pool - whole(ignored));", to: "return pool - whole(ignored);", breaks: "R6" },
  { file: RID, name: "precision dice not summed", from: "precisionDice: sum(\"precisionDice\"),", to: "precisionDice: 0,", breaks: "R1" },
  { file: ATK, name: "criticalSeverity ignores the Deadly band shift", from: "if (effective >= base + increment * 2 + Math.trunc(Number(deadlyShift) || 0)) {", to: "if (effective >= base + increment * 2) {", breaks: "R7" },
  { file: CA, name: "the raised roll itself not offered", from: "    if (at) keep({ roll: raised, min: at.min, max: at.max, persistence: at.persistence, effect: at.effect }, raised);\n", to: "", breaks: "R9" },
  { file: CR, name: "a set injury result dropped", from: "    if (injuryResult === null && Number.isFinite(set) && set >= 1 && set <= 100) injuryResult = set;", to: "", breaks: "R12" },
  { file: RID, name: "flat precision dropped", from: "    precisionFlat: riders.filter((r) => r.precision).map((r) => ({ flat: r.precision, label: r.label })),", to: "    precisionFlat: [],", breaks: "R3" },
  { file: ATKW, name: "a rider's flat precision never dealt", from: "  damageRiders.push(...enhancementPrecisionRiders({ precision: riderFold?.precisionFlat ?? [] }).map((r, i) => ({ ...r, id: `strike-rider-precision-${i}` })));\n", to: "", breaks: "W14" },
  { file: ATKW, name: "riders' Keen ignored", from: "    if (riderFold.keen) keen = true;", to: "", breaks: "W3" },
  { file: ATKW, name: "riders' Advantage not rolled", from: "    ...(conditionTerms?.advantage || riderFold?.advantage ? { bias: \"advantage\" } : {}),", to: "    ...(conditionTerms?.advantage ? { bias: \"advantage\" } : {}),", breaks: "W4" },
  { file: ATKW, name: "riders' precision dice not dealt", from: "declaredPrecisionDiceTotal + (riderFold?.precisionDice ?? 0),", to: "declaredPrecisionDiceTotal,", breaks: "W5" },
  { file: ATKW, name: "DR ignored from the natural armour too early", from: "      effectiveDrForHit = drAfterIgnored(effectiveDrForHit, fromWorn);", to: "      effectiveDrForHit = drAfterIgnored(effectiveDrForHit, 0);", breaks: "W6" },
  { file: ATKW, name: "the raise never reaches the injury", from: "          criticalResultUp: riderFold?.criticalResultUp ?? 0,", to: "          criticalResultUp: 0,", breaks: "W7" },
  { file: ATKW, name: "a set result not read", from: "      if (verdict.injuryResult) forcedInjuryResult = verdict.injuryResult;", to: "", breaks: "W8" },
  { file: ATKW, name: "the hook does not say Sneak Attack", from: "      sneakAttack: Boolean(outcome?.hits) && strikeLands && Number(sneakDice) > 0,", to: "      sneakAttack: false,", breaks: "W10" },
  { file: ATKW, name: "riders' words left off the card", from: "  if (riderFold) reactionDetailLines.push(...riderFold.lines);", to: "", breaks: "W11" },
  { file: AF, name: "an affliction's save penalty dropped", from: "    if (save) { out.saveModifier += save; out.saveRows.push({ label, value: save, type: \"untyped\" }); }", to: "    if (save) { out.saveModifier += save; }", breaks: "P1" },
  { file: AF, name: "the older strike mark not read", from: "  const uuid = String(src?.uuid ?? flags.exposedBy?.uuid ?? \"\").trim();", to: "  const uuid = String(src?.uuid ?? \"\").trim();", breaks: "P3" },
  { file: PW, name: "a coated weapon's poison says nobody delivered it", from: "exposeToAffliction(targetActor, withAfflictionSource(coat.data, attacker, \"weapon\"))", to: "exposeToAffliction(targetActor, coat.data)", breaks: "P4" },
  { file: AFW, name: "the starting stage never raised", from: "startingStage: exposureStartingStage(rolled.startingStage + (raisedBy?.startingStageUp ?? 0), item.system.maxStage)", to: "startingStage: exposureStartingStage(rolled.startingStage, item.system.maxStage)", breaks: "P7" },
  { file: AFW, name: "stage damage adds nothing a die", from: "  const roll = await new Roll(formula).evaluate();", to: "  const roll = await new Roll(String(entry.damage)).evaluate();", breaks: "P8" },
  { file: SWR, name: "the declared observation bonus ignored", from: "    if (declared > value) {", to: "    if (false) {", breaks: "N1" },
  { file: SWR, name: "a Success never lasts to the turn's end", from: "    if (String(c.flags?.[FLAG]?.senseWeaknessSuccessUntil ?? \"\").trim() === \"turnEnd\") return \"turnEnd\";", to: "", breaks: "N2" },
  { file: SWR, name: "flat-footed to everyone's attacks: no named target", from: "    flatFootedTargets: { targetUuids: [String(targetUuid)], label },", to: "    flatFootedTargets: { targetUuids: [], label },", breaks: "N4" },
  { file: SWR, name: "a shared one keeps the holder's clock", from: "  if (endsAtTurnStartOf) {", to: "  if (false) {", breaks: "N5" },
  { file: SWW, name: "a Free Action still costs AP", from: "  if (!free && game.combat?.started) {", to: "  if (game.combat?.started) {", breaks: "N9" },
  { file: SWW, name: "not announced", from: "  Hooks.callAll(\"trgPrimeSenseWeakness\", {", to: "  void ({", breaks: "N10" },
  { file: FEATS, name: "the feat goes back to the plain condition", from: "      await useSenseWeakness(actor);", to: "      await applyConditionTags(null, [{ key: \"flatFooted\" }]);", breaks: "N7" },
  { file: RG, name: "Silent Hunt's full Speed never reached", from: "  if (reach && reach.fullAt && value >= reach.fullAt) return \"strideFull\";", to: "", breaks: "Q2" },
  { file: RG, name: "Silent Hunt's half Speed never reached", from: "  if (reach && reach.halfAt && value >= reach.halfAt) return \"stride\";", to: "", breaks: "Q2" },
  { file: SP, name: "the map's offer reads no declarations", from: "      carriers: pursuitCarriers(ranger)\n", to: "      carriers: []\n", breaks: "Q5" },
  { file: SYS, name: "the version is not raised", from: "\"version\": \"3.721.135\"", to: "\"version\": \"3.721.56\"", breaks: "Z3" }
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
    process.stderr.write("mutate-fixes-3721-57: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-57: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-57: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
