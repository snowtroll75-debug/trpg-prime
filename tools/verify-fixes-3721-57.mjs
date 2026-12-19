#!/usr/bin/env node
/**
 * verify-fixes-3721-57 — the core seams for Dreams & Shadows Block 7b (R-0118).
 *
 * The Block 7 audit's S1–S4 and S9, on Graham's rulings ("Your recommendations
 * for all", 15 December 2026) and his four of 15 December 2026 for 7b:
 * Sense Weakness per attacker; Hidden kept as card lines; One with the Kill's
 * Fumble and Blunder both read row 100; any Deadly counts for Deadly 2.
 *
 *   R  S1, strike riders: the rules
 *   W  S1, the attack workflow's wiring
 *   P  S3, affliction modifiers
 *   N  S4, Sense Weakness against your attacks only
 *   Q  S9, a longer Swift Pursuit
 *   Z  records
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const mod = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, "module", ...p)).href);

const R = await mod("combat", "strike-riders.mjs");
const ATK = await mod("combat", "attack.mjs");
const CA = await mod("combat", "critical-adjust.mjs");
const CR = await mod("combat", "critical-raise.mjs");
const AF = await mod("afflictions.mjs");
const SW = await mod("sense-weakness.mjs");
const SO = await mod("combat", "strike-options.mjs");
const RG = await mod("ranger.mjs");
const API = await mod("module-api.mjs");

const W = read("module", "combat", "attack-workflow.mjs");
const strip = (o) => JSON.parse(JSON.stringify(o, (k, v) => (typeof v === "function" ? "fn" : v)));

/* R — the rules */
{
  const f = R.foldStrikeRiders([
    { label: "Perfect Killing Angle", baseDamage: 2, precisionDice: 1, deadly: true },
    [{ label: "Armour Gap", ignoreDR: 3, spend: () => true }, null],
    { label: "Killer's Patience", advantage: true, precisionDice: 2, line: "Killer's Patience is spent." },
    { label: "Ruthless Precision", criticalResultUp: 5 },
    { label: "Stalker's Ambush", keen: true, baseDamage: 2 },
    { label: "Blood Signature", precision: 2 }
  ], { deadly: false });
  eq("R1 the answers add: precision, base damage, DR, Advantage, Keen, the raise", [f.precisionDice, f.baseDamage, f.ignoreDR, f.advantage, f.keen, f.criticalResultUp, f.lines], [3, 4, 3, true, true, 5, ["Killer's Patience is spent."]]);
  eq("R2 a rider's Deadly is Deadly 1, and Deadly 2 on a Strike Deadly already (any source)", [f.deadlyLevel, R.foldStrikeRiders([{ deadly: true }], { deadly: true }).deadlyLevel, R.foldStrikeRiders([{ label: "x", line: "y" }], { deadly: true }).deadlyLevel], [1, 2, 1]);
  eq("R3 the spends and the precision lines are kept by name, flat precision too", [f.spends.map((s) => s.label), f.precisionLines, f.precisionFlat], [["Armour Gap"], [{ dice: 1, label: "Perfect Killing Angle" }, { dice: 2, label: "Killer's Patience" }], [{ flat: 2, label: "Blood Signature" }]]);
  ok("R4 an answer that adds nothing is no rider", R.normaliseStrikeRider({ label: "x" }) === null && R.normaliseStrikeRider(null) === null && R.foldStrikeRiders([]).riders.length === 0);
  eq("R5 the bands: none 10, Deadly 9, Deadly 2 8 with its Deadly band one higher", [R.deadlyBands(0), R.deadlyBands(1), R.deadlyBands(2), R.deadlyBands(5)], [{ increment: 10, deadlyShift: 0 }, { increment: 9, deadlyShift: 0 }, { increment: 8, deadlyShift: 1 }, { increment: 8, deadlyShift: 1 }]);
  eq("R6 DR is never ignored below 0", [R.drAfterIgnored(5, 3), R.drAfterIgnored(2, 3), R.drAfterIgnored(4, 0)], [2, 0, 4]);
  const sev = (av, deadly) => ATK.attackOutcome({ unmodified: 10, total: av + 20, db: 20, proficient: true, deadly })?.critical?.severity ?? null;
  eq("R7 Deadly 2 reads 5-12 Minor, 13-21 Serious, 22+ Deadly", [sev(12, 2), sev(13, 2), sev(21, 2), sev(22, 2)], ["minor", "serious", "serious", "deadly"]);
  eq("R8 Deadly 1 and none are as before", [sev(13, true), sev(14, true), sev(14, false), sev(15, false)], ["minor", "serious", "minor", "serious"]);
  const up = CA.raisedAdjustableRows("slashing", 40, 0, 5);
  ok("R9 Ruthless Precision alone: the roll raised by 5, measured from the roll", up.length === 1 && up[0].roll === 45 && up[0].shift === 5, JSON.stringify(up.map((r) => [r.roll, r.shift])));
  const both = CA.raisedAdjustableRows("slashing", 40, 2, 5);
  ok("R10 with Killer's Edge: its rows from the roll and from the raised roll, never the roll itself", both.some((r) => r.roll === 38) && both.some((r) => r.roll === 47) && both.some((r) => r.roll === 45) && !both.some((r) => r.roll === 40) && both.every((r, i, a) => i === 0 || a[i - 1].roll < r.roll));
  ok("R11 the raise stops at 100", CA.raisedAdjustableRows("slashing", 98, 0, 5).every((r) => r.roll <= 100) && CA.raisedAdjustableRows("slashing", 98, 0, 5).some((r) => r.roll === 100));
  const v = CR.criticalKnownVerdict([{ raise: 1, label: "One with the Kill" }, { injuryResult: 100, line: "read at 100" }, { injuryResult: 50 }], "minor");
  eq("R12 a known critical's set result: the first holds (One with the Kill's 100)", [v.injuryResult, v.steps, "injuryResult" in CR.criticalKnownVerdict([{ injuryResult: 0 }], "minor")], [100, 1, false]);
}

/* W — the wiring */
{
  ok("W1 riders are asked once the Sneak Attack, Death Mark and flat-footed are known", /const targetWasFlatFooted = [^\n]+\n\n  \/\/ STRIKE RIDERS \(3\.721\.57, S1/.test(W) && /const \{ registeredStrikeRiders \} = await import\("\.\.\/module-api\.mjs"\);/.test(W));
  ok("W2 the ctx says Sneak Attack, Death Mark, Hidden and flat-footed", /sneakAttack: Number\(sneakDice\) > 0,/.test(W) && /deathMark: Boolean\(markedNow\) && markedNow === targetActor\.uuid,/.test(W) && /hidden: Boolean\(conditionTerms\?\.flatFootedBy\),/.test(W) && /flatFooted: Boolean\(targetWasFlatFooted\),/.test(W));
  ok("W3 a rider's Keen and Deadly reach the critical", /if \(riderFold\.keen\) keen = true;/.test(W) && /if \(riderFold\.deadlyLevel > 0\) deadly = riderFold\.deadlyLevel;/.test(W) && /let keen = /.test(W) && /let deadly = weaponIsDeadly \|\| mark\.grantsDeadly;/.test(W));
  ok("W4 a rider's Advantage is the roll's", /\.\.\.\(conditionTerms\?\.advantage \|\| riderFold\?\.advantage \? \{ bias: "advantage" \} : \{\}\),/.test(W) && /startingBias\(Boolean\(conditionTerms\?\.advantage\) \|\| Boolean\(riderFold\?\.advantage\), true\)/.test(W));
  ok("W5 precision dice, named, and base damage reach the damage", /declaredPrecisionDiceTotal \+ \(riderFold\?\.precisionDice \?\? 0\),/.test(W) && /\.\.\.\(riderFold\?\.precisionLines \?\? \[\]\)\.map/.test(W) && /declaredBonus: declaredDamage\.bonus \+ \(riderFold\?\.baseDamage \?\? 0\),/.test(W));
  ok("W6 DR ignored, the worn armour's first, never below 0", /drIgnored: riderFold\?\.ignoreDR \?\? 0,/.test(W) && /drIgnored = 0, drIgnoredLabel = "" \} = \{\}/.test(W) && /effectiveDrForHit = drAfterIgnored\(effectiveDrForHit, fromWorn\);/.test(W) && /effectiveNaturalArmourDr = drAfterIgnored\(effectiveNaturalArmourDr, ignoring - fromWorn\);/.test(W));
  ok("W7 the raise reaches the injury card, on a fresh roll only", /criticalResultUp: riderFold\?\.criticalResultUp \?\? 0,/.test(W) && /const raiseUp = forced === null \? Math\.max\(0, Math\.trunc\(Number\(criticalResultUp\) \|\| 0\)\) : 0;/.test(W) && /raisedAdjustableRows\(damageType, result, keAllowance, raiseUp\)/.test(W));
  ok("W8 a set result is read as the injury", /if \(verdict\.injuryResult\) forcedInjuryResult = verdict\.injuryResult;/.test(W) && /\.\.\.\(forcedInjuryResult \? \{ forcedResult: forcedInjuryResult \} : \{\}\),/.test(W));
  ok("W9 the riders' spends are awaited once the attack is resolved, before the hook", /for \(const \{ label, spend \} of riderFold\?\.spends \?\? \[\]\) \{\n    try \{\n      await spend\(/.test(W) && W.indexOf("of riderFold?.spends") < W.indexOf('Hooks.callAll("trgPrimeStrikeResolved"'));
  ok("W10 the resolved hook says Sneak Attack, Death Mark, Hidden and the riders", /sneakAttack: Boolean\(outcome\?\.hits\) && strikeLands && Number\(sneakDice\) > 0,/.test(W) && /attackerHidden: Boolean\(conditionTerms\?\.flatFootedBy\),/.test(W) && /riders: \(riderFold\?\.riders \?\? \[\]\)\.map/.test(W));
  ok("W11 a rider's words are on the card", /if \(riderFold\) reactionDetailLines\.push\(\.\.\.riderFold\.lines\);/.test(W));
  ok("W14 a rider's flat precision is met as the Knife Fighter's is", /damageRiders\.push\(\.\.\.enhancementPrecisionRiders\(\{ precision: riderFold\?\.precisionFlat \?\? \[\] \}\)/.test(W) && W.indexOf("riderFold?.precisionFlat") > W.indexOf("let riderFold = null;"));
  API.resetModuleRegistry?.();
  ok("W12 registered and read back; a bad registration is refused", API.registerStrikeRider("Test Rider", () => null, "x") && API.registeredStrikeRiders().length === 1 && !API.registerStrikeRider("Bad", null));
  const MW = read("module", "module-api-workflow.mjs");
  ok("W13 modules can register riders and affliction modifiers", /registerStrikeRider: \(key, fn, moduleId\) => registerStrikeRider\(key, fn, moduleId\),/.test(MW) && /registerAfflictionModifier: \(key, fn, moduleId\) => registerAfflictionModifier\(key, fn, moduleId\),/.test(MW));
}

/* P — affliction modifiers */
{
  const f = AF.foldAfflictionModifiers([{ label: "Toxin Marked", saveModifier: -2, damagePerDie: 1 }, { label: "Marked for Poison", startingStageUp: 1 }, null, { label: "nothing" }]);
  eq("P1 the answers add: the save, the starting stage, the damage a die", [f.saveModifier, f.saveRows, f.startingStageUp, f.damagePerDie, f.labels], [-2, [{ label: "Toxin Marked", value: -2, type: "untyped" }], 1, 1, ["Toxin Marked", "Marked for Poison"]]);
  eq("P2 dice counted in a formula", [AF.formulaDiceCount("2d6+1d4"), AF.formulaDiceCount("d8"), AF.formulaDiceCount("5")], [3, 1, 0]);
  eq("P3 who delivered it: the stamp, or a strike's older mark", [AF.afflictionSourceOf({ flags: { "trg-prime": { afflictionSource: { uuid: "A", delivery: "Weapon" } } } }), AF.afflictionSourceOf({ flags: { "trg-prime": { exposedBy: { uuid: "B" } } } }), AF.afflictionSourceOf({})], [{ uuid: "A", delivery: "weapon" }, { uuid: "B", delivery: "strike" }, { uuid: "", delivery: "" }]);
  const PW = read("module", "poison-workflow.mjs");
  ok("P4 a poison applied and a coated weapon say who delivered it", /exposeToAffliction\(target, withAfflictionSource\(data, actor, "applied"\)\)/.test(PW) && /exposeToAffliction\(targetActor, withAfflictionSource\(coat\.data, attacker, "weapon"\)\)/.test(PW));
  ok("P5 so do a strike's and an area's exposures", /afflictionSource: \{ uuid: actor\.uuid, delivery: spec\.area \? "area" : "strike" \}/.test(read("module", "combat", "declared-after-strikes-workflow.mjs")));
  const AW = read("module", "combat", "affliction-workflow.mjs");
  ok("P6 every save takes the modifiers' rows", /modifiers: \[\.\.\.modifiers, \.\.\.\(await afflictionModifiersFor\(actor, item, \{ initial \}\)\)\.saveRows\]/.test(AW));
  ok("P7 the starting stage is raised on a taking exposure, to the highest stage at most", /const raisedBy = rolled\.affected \? \(await afflictionModifiersFor\(actor, item, \{ initial: true, degree \}\)\) : null;/.test(AW) && /startingStage: exposureStartingStage\(rolled\.startingStage \+ \(raisedBy\?\.startingStageUp \?\? 0\), item\.system\.maxStage\)/.test(AW));
  ok("P8 stage damage takes +n a die", /const perDie = mods\.damagePerDie > 0 \? mods\.damagePerDie \* formulaDiceCount\(entry\.damage\) : 0;/.test(AW) && /const roll = await new Roll\(formula\)\.evaluate\(\);/.test(AW));
  eq("P9 the cap: Stage 2 raised on a 3-stage poison is 3, on a 2-stage one 2", [AF.exposureStartingStage(2 + 1, 3), AF.exposureStartingStage(2 + 1, 2)], [3, 2]);
}

/* N — Sense Weakness against your attacks only */
{
  const ra = [{ name: "Rapid Assessment", flags: { "trg-prime": { senseWeaknessObservation: { one: 2, two: 4, label: "Rapid Assessment" } } } }];
  eq("N1 observation: +0 and +2, or +2 and +4 declared", [SW.observationBonus(1).value, SW.observationBonus(2).value, SW.observationBonus(1, ra).value, SW.observationBonus(2, ra).value, SW.observationBonus(2, ra).label], [0, 2, 2, 4, "Rapid Assessment (2 AP)"]);
  eq("N2 a Success lasts to the start of your next turn, or the end when declared", [SW.successUntil([]), SW.successUntil([{ flags: { "trg-prime": { senseWeaknessSuccessUntil: "turnEnd" } } }])], ["turnStart", "turnEnd"]);
  const base = { targetUuid: "Scene.s.Token.t.Actor.a", targetName: "Orc", ownerUuid: "Actor.m", inCombat: true, round: 3, turnKey: "3:c1", holderUuid: "Actor.m", worldTime: 100 };
  const s1 = SW.senseWeaknessEffectData({ ...base, degree: "success" });
  const s2 = SW.senseWeaknessEffectData({ ...base, degree: "success", until: "turnEnd" });
  const c1 = SW.senseWeaknessEffectData({ ...base, degree: "critical" });
  const o1 = SW.senseWeaknessEffectData({ ...base, degree: "success", inCombat: false });
  eq("N3 its clocks: your next turn's start, its end, 1 minute, 6 seconds out of combat", [s1.flags["trg-prime"].endsAtTurnStartOf, s2.flags["trg-prime"].endsAtTurnEndOf, c1.flags["trg-prime"].conditionExpiresRound, o1.flags["trg-prime"].spellEffectEnd], ["Actor.m", { of: "Actor.m", castTurn: "3:c1" }, 13, 106]);
  eq("N4 it is flat-footed to the holder's attacks only, by name", [SO.declaredFlatFootedTo([s1], base.targetUuid), SO.declaredFlatFootedTo([s1], "Actor.other")], ["Sense Weakness", ""]);
  const shared = SW.senseWeaknessEffectData({ ...base, degree: "success", sharedBy: "Mira", endsAtTurnStartOf: "Actor.m", holderUuid: "Actor.ally" });
  eq("N5 shared with an ally: its own label, the Mastermind's clock", [SO.declaredFlatFootedTo([shared], base.targetUuid), shared.flags["trg-prime"].endsAtTurnStartOf, shared.flags["trg-prime"].senseWeakness.shared], ["Sense Weakness (Mira)", "Actor.m", true]);
  const t = SW.senseWeaknessTargetsOf([{ id: "e1", ...s1 }, { id: "e2", disabled: true, ...c1 }]);
  ok("N6 the creatures flat-footed through it are read back; a disabled one is not", t.size === 1 && t.get(base.targetUuid)?.effectId === "e1" && t.get(base.targetUuid)?.degree === "success");
  const F = read("module", "feats-workflow.mjs");
  const sense = F.slice(F.indexOf('"sense weakness": {'), F.indexOf("/* ---------------- General feats: S-Z batch"));
  const SWW = read("module", "sense-weakness-workflow.mjs");
  ok("N7 the feat's Use is the workflow, and applies no plain Flat-Footed", /await useSenseWeakness\(actor\);/.test(sense) && !/applyConditionTags/.test(sense) && !/flatFooted"/.test(SWW));
  ok("N8 the workflow places the effect on the user and replaces its last read of that creature", /const \[made\] = await actor\.createEmbeddedDocuments\("ActiveEffect", \[data\]\);/.test(SWW) && /if \(old\.length\) await actor\.deleteEmbeddedDocuments\("ActiveEffect", old\.map\(\(e\) => e\.id\)\);/.test(SWW));
  ok("N9 a Free Action spends no AP; the declared bonus and further rows are added", /if \(!free && game\.combat\?\.started\) \{/.test(SWW) && /const observed = observationBonus\(cost, carriersOf\(actor\)\);/.test(SWW) && /rows\.push\(\.\.\.\(extra \?\? \[\]\)\);/.test(SWW));
  ok("N10 it is announced once resolved", /Hooks\.callAll\("trgPrimeSenseWeakness", \{\n    actor, target: swTarget, token, degree, skill: skillKey, observationAP: cost, free: Boolean\(free\), effectId\n  \}\);/.test(SWW));
  ok("N11 modules can use it and read it", ["useSenseWeakness: async (actor, options) =>", "senseWeaknessTargets: async (actor) =>", "senseWeaknessEffectData: async (args) =>"].every((t) => read("module", "module-api-workflow.mjs").includes(t)));
}

/* Q — a longer Swift Pursuit */
{
  const sh = [{ name: "Silent Hunt", flags: { "trg-prime": { swiftPursuitReach: { halfAt: 8, fullAt: 13, label: "Silent Hunt", note: "Not Observed by it." } } } }];
  eq("Q1 the core's: none, Step, Stride half", [5, 6, 12, 13].map((l) => RG.swiftPursuitMode(l)), [null, "step", "step", "stride"]);
  eq("Q2 Silent Hunt's: half at 8th, full at 13th; nothing before 6th", [5, 6, 8, 12, 13].map((l) => RG.swiftPursuitMode(l, sh)), [null, "step", "stride", "stride", "strideFull"]);
  eq("Q3 the reach and its note", [RG.swiftPursuitReach(sh)?.halfAt, RG.swiftPursuitReach(sh)?.fullAt, RG.swiftPursuitReach(sh)?.notes, RG.swiftPursuitReach([])], [8, 13, ["Not Observed by it."], null]);
  ok("Q4 the card says full Speed", /full Speed/.test(RG.swiftPursuitMoveText("strideFull")) && /half your Speed/.test(RG.swiftPursuitMoveText("stride")) && /Step 5 feet/.test(RG.swiftPursuitMoveText("step")));
  const SP = read("module", "combat", "swift-pursuit.mjs");
  ok("Q5 the map's offer and its button read the declarations", /carriers: pursuitCarriers\(ranger\)/.test(SP) && /swiftPursuitMode\(Number\(ranger\.system\?\.identity\?\.level \?\? 0\), pursuitCarriers\(ranger\)\)/.test(SP) && /line\(swiftPursuitMoveText\(mode\)\)/.test(SP));
  ok("Q6 so does the manual Use", /swiftPursuitMode\(Number\(actor\.system\?\.identity\?\.level \?\? 0\), carriers\)/.test(read("module", "feats-workflow.mjs")));
}

/* Z — records */
ok("Z1 repair log", /## R-0118 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("Z2 notes", ["Strike riders", "Sense Weakness", "Swift Pursuit", "Afflictions"].every((w) => read("Reports/release-notes-3.721.57.md").includes(w)));
ok("Z3 the version", (() => { const [a, b, c] = JSON.parse(read("system.json")).version.split(".").map(Number); return a > 3 || b > 721 || c >= 57; })());

if (failures.length) { console.log(`verify-fixes-3721-57: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-57: OK — ${checks} checks.`);
