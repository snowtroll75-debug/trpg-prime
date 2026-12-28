#!/usr/bin/env node
/**
 * mutate-fixes-3721-14 — can verify-fixes-3721-14 fail? NEW at 3.721.14: nine openings for Echoes of Steel's class feats (R-0067).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const CV = M("module", "conviction.mjs");
const TW = M("module", "traits-workflow.mjs");
const ORL = M("module", "combat", "opportunity-rules.mjs");
const OPP = M("module", "combat", "opportunity.mjs");
const MOV = M("module", "combat", "movement-workflow.mjs");
const ATK = M("module", "combat", "attack-workflow.mjs");
const IRB = M("module", "combat", "injury-roll-bonus.mjs");
const RW = M("module", "reactions", "reactions-workflow.mjs");
const RG = M("module", "combat", "rage.mjs");
const RGW = M("module", "combat", "rage-workflow.mjs");
const AW = M("module", "combat", "action-workflow.mjs");
const MAW = M("module", "module-api-workflow.mjs");
const ENV = M("module", "environment-declarations.mjs");
const ENVW = M("module", "environment-workflow.mjs");
const EXH = M("module", "combat", "exhaustion-workflow.mjs");
const RN = M("module", "combat", "ranged.mjs");
const WE = M("module", "weapon-enhancements.mjs");
const API = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-14.mjs");

const MUTATIONS = [
  { file: CV, name: "extras never add", from: "    extra += n;", to: "", breaks: "A1" },
  { file: CV, name: "one label counts twice", from: "    if (seen.has(label)) continue;\n    seen.add(label);", to: "    seen.add(label);", breaks: "A1" },
  { file: CV, name: "an old record counts nothing", from: "  return Math.max(1, Math.trunc(Number(spent.count) || 1));", to: "  return Math.trunc(Number(spent.count) || 0);", breaks: "A2" },
  { file: CV, name: "another round still counts", from: "  if (spent.combatId !== current.combatId || spent.round !== current.round) return 0;", to: "", breaks: "A2" },
  { file: CV, name: "the gate allows one more", from: "  if (spentThisRound(spent, current) >= allowed) {", to: "  if (spentThisRound(spent, current) > allowed) {", breaks: "A3" },
  { file: CV, name: "the state ignores the declaration", from: "    perRound: convictionPerRound(declarationCarriers(actor))", to: "    perRound: 1", breaks: "A4" },
  { file: CV, name: "the spend never counts up", from: "{ ...current, count: before + 1 }", to: "{ ...current, count: 1 }", breaks: "A4" },
  { file: TW, name: "Conviction-trait actions read one a round", from: "    convictionSpentThisRound: Boolean(spent && combat) && convictionRoundSpent(actor),", to: "    convictionSpentThisRound: Boolean(spent && combat && spent.combatId === combat.id && spent.round === combat.round),", breaks: "A4" },
  { file: ORL, name: "the meanest mode holds", from: "    if (DAMAGE_MODES.indexOf(mode) > DAMAGE_MODES.indexOf(best.damageMode)) best = { label: best.label, damageMode: mode };", to: "", breaks: "B1" },
  { file: ORL, name: "a critical never deals damage", from: "  if (mode === \"critical\") return !critical;", to: "  if (mode === \"critical\") return true;", breaks: "B2" },
  { file: ORL, name: "normal withholds", from: "  if (mode === \"normal\") return false;", to: "", breaks: "B2" },
  { file: ORL, name: "reach is not asked", from: "  return Number(first) <= Number(reachFeet);", to: "  return true;", breaks: "B3" },
  { file: MOV, name: "only provoking moves ask", from: "    if (!moverImmune) {\n      import(\"./opportunity.mjs\")\n        .then((m) => m.detectMovementRuleAoO(tokenDocument, movement))", to: "    if (false) {\n      import(\"./opportunity.mjs\")\n        .then((m) => m.detectMovementRuleAoO(tokenDocument, movement))", breaks: "B4" },
  { file: OPP, name: "the rule is not carried to the Strike", from: "    opportunityRule: entry.rule ?? null", to: "    opportunityRule: null", breaks: "B5" },
  { file: OPP, name: "no rule needed", from: "    if (!rule) continue;\n    if (!movementStartsInReach(", to: "    if (!movementStartsInReach(", breaks: "B5" },
  { file: ATK, name: "the injury is rolled anyway", from: "  if (!held && !damageWithheld) {", to: "  if (!held) {", breaks: "B6" },
  { file: ATK, name: "the damage is dealt anyway", from: "  if (outcome.hits && strikeLands && !held && !damageWithheld && !damageVoided) {", to: "  if (outcome.hits && strikeLands && !held && !damageVoided) {", breaks: "B6" }, // re-anchored at 3.721.22 (R-0075)
  { file: IRB, name: "calm rages", from: "      if (requires.includes(\"raging\") && !raging) continue;", to: "", breaks: "C1" },
  { file: IRB, name: "BAB not asked", from: "      if (Number(row.minBab) > 0 && !(Number(bab) >= Number(row.minBab))) continue;", to: "", breaks: "C1" },
  { file: IRB, name: "one label adds", from: "      if (!best.has(label) || best.get(label) < value) best.set(label, value);", to: "      best.set(label + Math.random(), value);", breaks: "C1" },
  { file: IRB, name: "unknown requirements pass", from: "      if (requires.some((r) => !STATES.includes(r))) continue;", to: "", breaks: "C2" },
  { file: ATK, name: "the bonus never reaches the roll", from: "      modifier = Number(modifier || 0) + bonus.value;", to: "", breaks: "C3" },
  { file: RW, name: "bleed not gathered", from: "      if (n > 0) { extra.bleedBonus += n; extra.bleedLabels.push(String(out?.label ?? \"Bleed\")); }", to: "", breaks: "D1" },
  { file: RW, name: "reroll not gathered", from: "      if (out?.reroll === true && !extra.reroll) { extra.reroll = true; extra.rerollBy = String(out?.label ?? \"A reaction\"); }", to: "", breaks: "D1" },
  { file: ATK, name: "the reaction's bleed is dropped", from: "    if (lowered.bleedBonus > 0) reactionBleed = { value: lowered.bleedBonus, labels: lowered.bleedLabels };", to: "", breaks: "D2" },
  { file: RG, name: "reductions not read", from: "    if (cut > 0 && !seen.has(`ap:${key}`)) { seen.add(`ap:${key}`); revokeApReduction += cut; if (label) labels.push(label); }", to: "", breaks: "E1" },
  { file: RG, name: "the longest fatigue holds", from: "    if (secs > 0 && (fatigueSeconds === null || secs < fatigueSeconds)) {", to: "    if (secs > 0 && (fatigueSeconds === null || secs > fatigueSeconds)) {", breaks: "E1" },
  { file: RG, name: "a failed Revoke is cheaper", from: "  if (!result?.ended) return cost;", to: "", breaks: "E2" },
  { file: RG, name: "the cost goes negative", from: "  return Math.max(0, cost - Math.max(0, Math.trunc(Number(reduction) || 0)));", to: "  return cost - Math.trunc(Number(reduction) || 0);", breaks: "E2" },
  { file: AW, name: "Revoke spends the printed cost", from: "        await spendActionCost(actor, String(apCost), action.name);", to: "        await spendActionCost(actor, String(result.apCost), action.name);", breaks: "E3" },
  { file: MAW, name: "no endRage helper", from: "      endRage: async (actor, opts = {}) => (await import(\"./combat/rage-workflow.mjs\")).endRage(actor, opts ?? {}),", to: "", breaks: "E3" },
  { file: ENV, name: "resistance not halving", from: "  return resisted ? Math.floor(n / 2) : n;", to: "  return n;", breaks: "F1" },
  { file: ENV, name: "DC labels count twice", from: "      if (labels.includes(label)) continue;", to: "", breaks: "F2" },
  { file: ENVW, name: "the hazard deals the whole roll", from: "  const dealt = await applyTypedDamage(actor, { amount, type: damage.type });", to: "  const dealt = await applyTypedDamage(actor, { amount: roll.total, type: damage.type });", breaks: "F3" },
  { file: EXH, name: "the DC is not moved", from: "    dc: (gmDC ?? levelDC(Number(actor.system?.identity?.level ?? 0))) + dcChange.value,", to: "    dc: gmDC ?? levelDC(Number(actor.system?.identity?.level ?? 0)),", breaks: "F3" },
  { file: RN, name: "the declared penalty ignored", from: "  const penalty = outOfRange ? null : (increments > 1 ? per * (increments - 1) : 0);", to: "  const penalty = outOfRange ? null : (increments > 1 ? -4 * (increments - 1) : 0);", breaks: "G1" },
  { file: RN, name: "a bonus allowed", from: "  const per = Math.min(0, Math.max(-4, Math.trunc(Number(penaltyPerIncrement)) || 0));", to: "  const per = Math.max(-4, Math.trunc(Number(penaltyPerIncrement)) || 0);", breaks: "G1" },
  { file: WE, name: "any penalty accepted", from: "        if (Number.isFinite(per) && per <= 0 && per >= -4 && (out.thrownRangePenalty === null || per > out.thrownRangePenalty)) {", to: "        if (Number.isFinite(per)) {", breaks: "G2" },
  { file: WE, name: "any ability accepted", from: "      if (String(e.thrownDamageAbility ?? \"\").trim().toLowerCase() === \"dexterity\" && !out.thrownDamageAbility) {", to: "      if (e.thrownDamageAbility && !out.thrownDamageAbility) {", breaks: "G2" },
  { file: ATK, name: "melee Strikes take the gentler penalty", from: "    const perIncrement = thrownAttack && strikeEnhancement.thrownRangePenalty !== null", to: "    const perIncrement = strikeEnhancement.thrownRangePenalty !== null", breaks: "G3" },
  { file: ATK, name: "Dexterity even when lower", from: "  if (thrownDamageAbility === \"dexterity\" && !declaredDamageAbility && dexterityMod > strengthMod) {", to: "  if (thrownDamageAbility === \"dexterity\" && !declaredDamageAbility) {", breaks: "G3" },
  { file: API, name: "the API reference is silent", from: "## Added in 3.721.14", to: "## Added later", breaks: "R1" },
  { file: LOG, name: "the repair log is silent", from: "## R-0067", to: "## R-XXXX", breaks: "R2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.107\"", to: "\"version\": \"3.721.13\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.107\"", to: "\"version\": \"3.721.13\"", breaks: "Z" }
].filter((m) => !m.skip);

function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([CV, TW, ORL, OPP, MOV, ATK, IRB, RW, RG, RGW, AW, MAW, ENV, ENVW, EXH, RN, WE, API, LOG, SJ, PJ, CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-14: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-14: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-14: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
