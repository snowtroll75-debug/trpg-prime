#!/usr/bin/env node
/**
 * verify-fixes-3721-14 — nine openings for Echoes of Steel's class feats (R-0067).
 *
 * Graham, 4 December 2026: "All of them please" to the Block 7 audit's seams:
 *   A  D40  an extra Conviction point a round (Tactical Fortune);
 *   B  D41  an attack of opportunity on any movement in reach, its hit's
 *           damage withheld or kept (Hold the Line, Hampering Strike,
 *           Anchor the Advance);
 *   C  D42  a bonus to the injury roll you score, while raging (Critical Rager);
 *   D  D43, D44  a critical reaction's bleed bonus and reroll (Arterial Wound,
 *           Furious Resilience);
 *   E  D45  Revoke Rage's AP and rage's fatigue (Raging Will, Raging Recovery);
 *   F  D47  environmental resistance and the Exhaustion DC (Primal Endurance);
 *   G  D48, D49  a thrown weapon's range penalty and damage ability (Distance
 *           Thrower, Finesse Thrower).
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
function ok(label, condition, detail = "") {
  checks += 1;
  if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
}
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");
const load = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const carrier = (flags, disabled = false, name = "") => ({ disabled, name, flags: { "trg-prime": flags } });

/* ---- A. D40 ------------------------------------------------------------- */
const cv = await load("module", "conviction.mjs");
const fortune = carrier({ convictionPerRound: { extra: 1, label: "Tactical Fortune" } });
const here = { combatId: "c", round: 2 };
ok("A1 points a round: 1, +1 for a declaration, one per label, none for a disabled carrier", cv.convictionPerRound([]) === 1 && cv.convictionPerRound([fortune]) === 2 && cv.convictionPerRound([fortune, fortune]) === 2 && cv.convictionPerRound([carrier({ convictionPerRound: { extra: 1, label: "Tactical Fortune" } }, true)]) === 1 && cv.convictionPerRound([carrier({ convictionPerRound: { extra: 0 } })]) === 1);
ok("A2 the count this round: a record without a count is one; another round or no combat is none", cv.spentThisRound({ combatId: "c", round: 2 }, here) === 1 && cv.spentThisRound({ combatId: "c", round: 2, count: 2 }, here) === 2 && cv.spentThisRound({ combatId: "c", round: 1, count: 2 }, here) === 0 && cv.spentThisRound({ combatId: "c", round: 2 }, null) === 0);
ok("A3 the gate: one a round by default, two with the extra, never with an empty pool", cv.convictionEligibility({ pool: 3, spent: { ...here, count: 1 }, current: here }).ok === false && cv.convictionEligibility({ pool: 3, spent: { ...here, count: 1 }, current: here, perRound: 2 }).ok === true && cv.convictionEligibility({ pool: 3, spent: { ...here, count: 2 }, current: here, perRound: 2 }).ok === false && cv.convictionEligibility({ pool: 0, spent: null, current: here, perRound: 2 }).ok === false && /Only 2 conviction points/.test(cv.convictionEligibility({ pool: 3, spent: { ...here, count: 2 }, current: here, perRound: 2 }).reason));
const cvs = read("module", "conviction.mjs");
ok("A4 the state reads the declaration; the spend counts up; Conviction-trait actions read the same", /perRound: convictionPerRound\(declarationCarriers\(actor\)\)/.test(cvs) && /await actor\.setFlag\(SYSTEM_ID, SPENT_FLAG, current \? \{ \.\.\.current, count: before \+ 1 \} : null\);/.test(cvs) && /convictionSpentThisRound: Boolean\(spent && combat\) && convictionRoundSpent\(actor\),/.test(read("module", "traits-workflow.mjs")));

/* ---- B. D41 ------------------------------------------------------------- */
const orl = await load("module", "combat", "opportunity-rules.mjs");
const htl = carrier({ opportunityOnMovement: { label: "Hold the Line", damageMode: "none" } });
ok("B1 the declaration: the most generous mode holds, the first label names it; disabled and malformed read nothing", same(orl.declaredMovementOpportunity([htl]), { label: "Hold the Line", damageMode: "none" }) && same(orl.declaredMovementOpportunity([htl, carrier({ opportunityOnMovement: { label: "Anchor", damageMode: "normal" } }), carrier({ opportunityOnMovement: { label: "Hampering", damageMode: "critical" } })]), { label: "Hold the Line", damageMode: "normal" }) && orl.declaredMovementOpportunity([carrier({ opportunityOnMovement: { label: "x" } }, true), carrier({ opportunityOnMovement: true })]) === null && orl.declaredMovementOpportunity([carrier({ opportunityOnMovement: { label: "y", damageMode: "lots" } })]).damageMode === "none");
ok("B2 damage withheld: always for none, unless critical for critical, never for normal or no rule", orl.opportunityRuleWithholds({ damageMode: "none" }, true) && orl.opportunityRuleWithholds({ damageMode: "critical" }, false) && !orl.opportunityRuleWithholds({ damageMode: "critical" }, true) && !orl.opportunityRuleWithholds({ damageMode: "normal" }, false) && !orl.opportunityRuleWithholds(null, false));
ok("B3 the mover must begin within reach", orl.movementStartsInReach([5, 10], 5) && !orl.movementStartsInReach([10, 5], 5) && !orl.movementStartsInReach([5], 5) && !orl.movementStartsInReach([null, 5], 5));
const opp = read("module", "combat", "opportunity.mjs");
const mov = read("module", "combat", "movement-workflow.mjs");
ok("B4 every permitted move asks it, provoking or not, unless the mover is immune", mov.indexOf("m.detectMovementRuleAoO(tokenDocument, movement)") > 0 && mov.indexOf("m.detectMovementRuleAoO(tokenDocument, movement)") < mov.indexOf("    if (!provokes) return;") && /if \(!moverImmune\) \{\n      import\("\.\/opportunity\.mjs"\)\n        \.then\(\(m\) => m\.detectMovementRuleAoO/.test(mov));
ok("B5 the offer names the rule and carries it to the Strike", /movementRule: "moving within your reach"/.test(opp) && /\.\.\.\(found\?\.rules\?\.\[actor\.id\] \? \{ rule: found\.rules\[actor\.id\] \} : \{\}\)/.test(opp) && /opportunityRule: entry\.rule \?\? null/.test(opp) && /opportunityRule: opportunityRule && typeof opportunityRule === "object" \? opportunityRule : null,/.test(opp) && /if \(!rule\) continue;\n    if \(!movementStartsInReach\(/.test(opp));
const atk = read("module", "combat", "attack-workflow.mjs");
// RE-ANCHORED at 3.721.22 (R-0075, T6): the damage step also stands aside for a known critical that voided the damage (`!damageVoided`).
ok("B6 the Strike withholds damage and injury, says so, and reports the rule", /const damageWithheld = strikeLands && Boolean\(outcome\.hits\) && opportunityRuleWithholds\(opportunityRule, Boolean\(outcome\.critical\)\);/.test(atk) && /if \(!held && !damageWithheld\) \{/.test(atk) && /if \(outcome\.hits && strikeLands && !held && !damageWithheld(?: && !damageVoided)?\) \{/.test(atk) && /opportunityRule: String\(opportunityRule\?\.label \?\? ""\), damageWithheld: Boolean\(damageWithheld\),/.test(atk));

/* ---- C. D42 ------------------------------------------------------------- */
const irb = await load("module", "combat", "injury-roll-bonus.mjs");
const rager = carrier({ injuryRollBonus: [{ value: 5, label: "Critical Rager", requires: ["raging"] }, { value: 10, label: "Critical Rager", requires: ["raging"], minBab: 20 }] });
ok("C1 +5 raging, +10 at BAB 20, nothing calm; the largest of one label", same(irb.declaredInjuryRollBonus([rager], { raging: true, bab: 12 }), { value: 5, labels: ["Critical Rager"] }) && irb.declaredInjuryRollBonus([rager], { raging: true, bab: 20 }).value === 10 && irb.declaredInjuryRollBonus([rager], { raging: false, bab: 20 }).value === 0);
ok("C2 labels add; an unknown requirement or a disabled carrier reads nothing", irb.declaredInjuryRollBonus([rager, carrier({ injuryRollBonus: { value: 3, label: "Other" } })], { raging: true, bab: 1 }).value === 8 && irb.declaredInjuryRollBonus([carrier({ injuryRollBonus: { value: 3, requires: ["flying"] } })], { raging: true }).value === 0 && irb.declaredInjuryRollBonus([carrier({ injuryRollBonus: { value: 3 } }, true)]).value === 0);
ok("C3 the injury roll adds it, on a rolled injury against another", /if \(forced === null && targetActor && targetActor !== actor\) \{\n    const \{ declaredInjuryRollBonus \} = await import\("\.\/injury-roll-bonus\.mjs"\);/.test(atk) && /modifier = Number\(modifier \|\| 0\) \+ bonus\.value;/.test(atk) && atk.indexOf("modifier = Number(modifier || 0) + bonus.value;") < atk.indexOf("  let result = percentile.value + Number(modifier || 0);"));

/* ---- D. D43, D44 -------------------------------------------------------- */
const api = await load("module", "module-api.mjs");
const rw = await load("module", "reactions", "reactions-workflow.mjs");
api.registerCriticalReaction("verify-3721-14-after", { after: async (ctx) => (ctx.attacker === "A" ? { bleedBonus: 2, label: "Arterial Wound", line: "said" } : ctx.attacker === "R" ? { reroll: true, label: "Furious Resilience" } : null) });
const a1 = await rw.criticalAfterReactionsFor({ attacker: "A", target: "T" });
const a2 = await rw.criticalAfterReactionsFor({ attacker: "R", target: "T" });
const a3 = await rw.criticalAfterReactionsFor({ attacker: "Z", target: "T" });
ok("D1 the answers carry bleed and reroll; nothing asked, nothing given", a1.bleedBonus === 2 && same(a1.bleedLabels, ["Arterial Wound"]) && a1.reroll === false && a2.reroll === true && a2.rerollBy === "Furious Resilience" && a3.bleedBonus === 0 && !a3.reroll && a3.steps === 0);
ok("D2 the injury rerolls before any lowering and the second stands; the bleed joins the declared", atk.indexOf("if (lowered.reroll) {") > 0 && atk.indexOf("if (lowered.reroll) {") < atk.indexOf("    if (lowered.steps < 0) {") && /lines\.push\(line\(`<strong>\$\{lowered\.rerollBy\}<\/strong>: the injury roll is made again/.test(atk) && /if \(lowered\.bleedBonus > 0\) reactionBleed = \{ value: lowered\.bleedBonus, labels: lowered\.bleedLabels \};/.test(atk) && /const bleed = \{ value: declared\.value \+ reactionBleed\.value, labels: \[\.\.\.declared\.labels, \.\.\.reactionBleed\.labels\] \};/.test(atk));

/* ---- E. D45 ------------------------------------------------------------- */
const rg = await load("module", "combat", "rage.mjs");
const rules = rg.declaredRageRules([carrier({ rageRules: { revokeApReduction: 1, label: "Raging Will" } }), carrier({ rageRules: { fatigueSeconds: 600, label: "Raging Recovery" } }), carrier({ rageRules: { fatigueSeconds: 60, label: "Raging Recovery (Berserker)" } })]);
ok("E1 rules: reductions add, the shortest fatigue holds, none is the hour", rules.revokeApReduction === 1 && rules.fatigueSeconds === 60 && rg.declaredRageRules([]).fatigueSeconds === rg.RAGE_FATIGUE_SECONDS && rg.declaredRageRules([carrier({ rageRules: { revokeApReduction: 1, label: "x" } }, true)]).revokeApReduction === 0);
ok("E2 the cost: lowered only when the rage ends, never below 0", rg.revokeRageApCost({ apCost: 2, ended: true }, 1) === 1 && rg.revokeRageApCost({ apCost: 1, ended: true }, 1) === 0 && rg.revokeRageApCost({ apCost: 1, ended: true }, 3) === 0 && rg.revokeRageApCost({ apCost: 3, ended: false }, 1) === 3);
const aw = read("module", "combat", "action-workflow.mjs");
const rwf = read("module", "combat", "rage-workflow.mjs");
ok("E3 Revoke Rage spends the reduced cost; the fatigue lasts the declared time; the helpers end a rage", /const apCost = revokeRageApCost\(result, rules\.revokeApReduction\);\n        await spendActionCost\(actor, String\(apCost\), action\.name\);/.test(aw) && (rwf.match(/duration: \{ seconds: rageFatigueSeconds\(actor\) \}/g) ?? []).length === 2 && !/duration: \{ seconds: RAGE_FATIGUE_SECONDS \}/.test(rwf) && /endRage: async \(actor, opts = \{\}\) => \(await import\("\.\/combat\/rage-workflow\.mjs"\)\)\.endRage\(actor, opts \?\? \{\}\),/.test(read("module", "module-api-workflow.mjs")));

/* ---- F. D47 ------------------------------------------------------------- */
const env = await load("module", "environment-declarations.mjs");
ok("F1 resistance: declared or not; half, rounded down", env.declaredEnvironmentalResistance([carrier({ environmentalResistance: { label: "Primal Endurance" } })]) === "Primal Endurance" && env.declaredEnvironmentalResistance([carrier({ environmentalResistance: { label: "x" } }, true)]) === "" && env.resistedEnvironmentalDamage(7, true) === 3 && env.resistedEnvironmentalDamage(7, false) === 7);
ok("F2 the Exhaustion DC change: added, one per label", same(env.declaredExhaustionDC([carrier({ exhaustionDC: { value: -2, label: "Primal Endurance" } }), carrier({ exhaustionDC: { value: -2, label: "Primal Endurance" } })]), { value: -2, labels: ["Primal Endurance"] }) && env.declaredExhaustionDC([]).value === 0);
ok("F3 the hazard halves its damage and says so; the check moves its DC", /const amount = resistedEnvironmentalDamage\(roll\.total, Boolean\(resistedBy\)\);\n  const dealt = await applyTypedDamage\(actor, \{ amount, type: damage\.type \}\);/.test(read("module", "environment-workflow.mjs")) && /dc: \(gmDC \?\? levelDC\(Number\(actor\.system\?\.identity\?\.level \?\? 0\)\)\) \+ dcChange\.value,/.test(read("module", "combat", "exhaustion-workflow.mjs")));

/* ---- G. D48, D49 -------------------------------------------------------- */
const rn = await load("module", "combat", "ranged.mjs");
ok("G1 the penalty per increment: −4 as printed, a gentler one declared, never a bonus", rn.rangeIncrementPenalty(70, 30).penalty === -8 && rn.rangeIncrementPenalty(70, 30, { penaltyPerIncrement: -2 }).penalty === -4 && rn.rangeIncrementPenalty(70, 30, { penaltyPerIncrement: 3 }).penalty === 0 && rn.rangeIncrementPenalty(70, 30, { penaltyPerIncrement: -9 }).penalty === -8 && rn.rangeIncrementPenalty(20, 30).penalty === 0);
const we = await load("module", "weapon-enhancements.mjs");
const ans = (a) => we.weaponEnhancementsFor({ id: "w" }, {}, [{ key: "k", fn: () => ({ label: "Rule", ...a }) }]);
ok("G2 a weapon rule's answers: the gentlest penalty from −4 to 0, Dexterity only", ans({ thrownRangePenalty: -2 }).thrownRangePenalty === -2 && ans({ thrownRangePenalty: -6 }).thrownRangePenalty === null && ans({ thrownRangePenalty: 1 }).thrownRangePenalty === null && ans({}).thrownRangePenalty === null && ans({ thrownDamageAbility: "Dexterity" }).thrownDamageAbility === "dexterity" && ans({ thrownDamageAbility: "wisdom" }).thrownDamageAbility === "");
ok("G3 the Strike reads them for a thrown attack only; Dexterity when higher, Rage and Weakened then leave it", /const perIncrement = thrownAttack && strikeEnhancement\.thrownRangePenalty !== null \? strikeEnhancement\.thrownRangePenalty : -4;/.test(atk) && /thrownDamageAbility: thrownAttack \? strikeEnhancement\.thrownDamageAbility : "",/.test(atk) && /if \(thrownDamageAbility === "dexterity" && !declaredDamageAbility && dexterityMod > strengthMod\) \{/.test(atk) && /!declaredDamageAbility && !thrownDexterityUsed\) \{\n    formula \+= ` \+ \$\{RAGE_BONUS\}`;/.test(atk));

/* ---- R. the record ------------------------------------------------------ */
const ref = read("TRG_CORE_API_REFERENCE.md");
ok("R1 the API reference says all nine", /## Added in 3\.721\.14/.test(ref) && ["convictionPerRound", "opportunityOnMovement", "injuryRollBonus", "bleedBonus", "reroll: true", "rageRules", "environmentalResistance", "exhaustionDC", "thrownRangePenalty", "thrownDamageAbility"].every((k) => ref.includes(k)));
const log = read("TRG_PRIME_REPAIR_LOG.md");
ok("R2 the repair log records R-0067", /## R-0067/.test(log) && /3\.721\.14/.test(log));

/* ---- Z ------------------------------------------------------------------- */
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.14 or later, in both files", atLeast(system.version, "3.721.14") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-14: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-14: OK — ${checks} checks.\n`);
