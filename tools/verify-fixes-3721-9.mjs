#!/usr/bin/env node
/**
 * verify-fixes-3721-9 — five seams for Echoes of Steel's Bravo (R-0062).
 *
 * Graham, 4 December 2026: "Yes to all", on the seams the module's Block 4
 * proposed (its D19, D20, D22, D23, D25):
 *   A  one check's degree read one step higher (Mocking Feint);
 *   B  a Strike's result raised a step, a Deadly adding to its injury roll
 *      (Deadly Reversal);
 *   C  a bonus added once the result is seen (Dramatic Flare);
 *   D  flat-footed to one attacker, declared (Showstopper);
 *   E  an attack of opportunity on a creature that moves adjacent (En Garde).
 * D21 needed no seam (the check reaction's `miss` answer) and D24 waits on a
 * ruling; neither is here.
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

/* ---- A. one step higher, for one check ---------------------------------- */
const ds = await load("module", "dice", "degree-shift.mjs");
const { DEGREE_BY_KEY, DEGREES, buildOutcome } = await load("module", "dice", "resolution.mjs");
const shifted = (key, shift) => ds.applyDegreeShift({ degree: DEGREE_BY_KEY[key], total: 12, margin: -3 }, shift);
const LADDER = ["blunder", "fumble", "failure", "partial", "success", "critical", "heroic"];
ok("A1 every degree but the top moves one step", same(LADDER.map((k) => shifted(k, "stepUp").degree.key), ["fumble", "failure", "partial", "success", "critical", "heroic", "heroic"]));
ok("A2 the ladder is the system's own, in order", same([...DEGREES].sort((a, b) => a.rank - b.rank).map((d) => d.key), LADDER));
ok("A3 the dice are left as rolled, and the first degree is remembered for the card", shifted("failure", "stepUp").total === 12 && shifted("failure", "stepUp").margin === -3 && shifted("failure", "stepUp").shiftedFrom === "failure" && shifted("heroic", "stepUp").shiftedFrom === undefined);
ok("A4 Fateful Temptation's shift is untouched", same(LADDER.map((k) => shifted(k, "fateful").degree.key), ["blunder", "fumble", "fumble", "partial", "critical", "critical", "heroic"]));
ok("A5 a name that is no shift moves nothing and is not carried", shifted("failure", "twoSteps").degree.key === "failure" && ds.knownDegreeShift("twoSteps") === "" && ds.knownDegreeShift("stepUp") === "stepUp" && ds.knownDegreeShift(null) === "" && ds.knownDegreeShift("constructor") === "" && ds.knownDegreeShift("fateful") === "fateful");
ok("A6 a real outcome moves", (() => { const o = ds.applyDegreeShift(buildOutcome({ dieTotal: 10, modifiers: [{ value: 5 }], dc: 18 }), "stepUp"); return o.shiftedFrom === "partial" && o.degree.key === "success" && o.total === 15; })());
const aw = read("module", "combat", "action-workflow.mjs");
const ck = read("module", "dice", "check.mjs");
ok("A7 resolveAction takes the shift and who gives it, for this use", /  degreeShift = "", degreeShiftBy = ""\n\} = \{\}\) \{/.test(aw));
ok("A8 only a known shift reaches the check", /\.\.\.\(knownDegreeShift\(degreeShift\) \? \{ degreeShift: knownDegreeShift\(degreeShift\), degreeShiftBy: String\(degreeShiftBy \?\? ""\) \} : \{\}\),/.test(aw) && /import \{ knownDegreeShift \} from "\.\.\/dice\/degree-shift\.mjs";/.test(aw));
ok("A9 the check carries who moved it, and the card names them", /this\.degreeShiftBy = String\(config\.degreeShiftBy \?\? ""\);/.test(ck) && /degreeShiftLine\(check\.degreeShift === "fateful" \? "Fateful Temptation" : \(check\.degreeShiftBy \|\| "A special rule"\), from, check\.outcome\.degree\.label\)/.test(ck));
ok("A10 the shift is still applied wherever the outcome is built", (ck.match(/\}\), this\.degreeShift\)\)/g) ?? []).length >= 4);

/* ---- B. a Strike's result raised a step --------------------------------- */
const cr = await load("module", "combat", "critical-raise.mjs");
const { criticalSeverity } = await load("module", "combat", "attack.mjs");
const hit = (critical = null, extra = {}) => ({ resolved: true, hits: true, av: 3, critical, glancing: false, ...extra });
const crit = (severity, injuryImmune = false) => ({ ...criticalSeverity({ minor: 5, serious: 15, deadly: 25 }[severity]), injuryImmune });
const RAISE = { steps: 1, deadlyInjuryModifier: 10, label: "Deadly Reversal" };
const R = (o, r = RAISE, f) => cr.raisedStrikeOutcome(o, r, f);
ok("B1 a hit is a Minor critical", R(hit()).outcome.critical.severity === "minor" && R(hit()).to === "minor" && R(hit()).injuryModifier === 0);
ok("B2 a Minor is a Serious, a Serious a Deadly", R(hit(crit("minor"))).outcome.critical.severity === "serious" && R(hit(crit("serious"))).outcome.critical.severity === "deadly");
ok("B3 a Deadly stays Deadly and adds to its injury roll", R(hit(crit("deadly"))).outcome.critical.severity === "deadly" && R(hit(crit("deadly"))).injuryModifier === 10 && R(hit(crit("serious"))).injuryModifier === 0 && R(hit(crit("deadly")), { steps: 1 }).injuryModifier === 0);
ok("B4 the raised critical is the system's own row for that severity", ["minor", "serious", "deadly"].every((s, i) => { const from = [null, "minor", "serious"][i]; const got = R(hit(from ? crit(from) : null)).outcome.critical; const want = crit(s); return got.diceBias === want.diceBias && got.bonusDice === want.bonusDice; }));
ok("B5 a miss stays a miss; an unresolved attack is left alone", R({ resolved: true, hits: false, critical: null }).outcome.critical === null && R({ resolved: true, hits: false, critical: null }).line === "" && R({ resolved: false, hits: true, critical: null }).outcome.critical === null);
ok("B6 immunity to critical injuries is kept", R(hit(crit("minor", true))).outcome.critical.injuryImmune === true && R(hit(), RAISE, { criticalImmune: true }).outcome.critical.injuryImmune === true && R(hit()).outcome.critical.injuryImmune === false);
ok("B7 no raise, nothing changes", R(hit(), null).outcome.critical === null && R(hit(), { steps: 0 }).outcome.critical === null && R(hit(crit("minor")), {}).outcome.critical.severity === "minor");
ok("B8 two steps are two, never past Deadly", R(hit(), { steps: 2 }).outcome.critical.severity === "serious" && R(hit(crit("minor")), { steps: 5 }).outcome.critical.severity === "deadly");
ok("B9 a glancing blow raised is no longer glancing; the input is not changed", (() => { const o = hit(null, { glancing: true }); const r = R(o); return r.outcome.glancing === false && o.glancing === true && o.critical === null && r.outcome.raisedFrom === "hit"; })());
ok("B10 the card's line names the rule and both ends", R(hit()).line === "Deadly Reversal: a hit is treated as a Minor critical." && R(hit(crit("serious"))).line === "Deadly Reversal: a Serious critical is treated as a Deadly critical." && /\+10 on the injury roll/.test(R(hit(crit("deadly"))).line));
const at = read("module", "combat", "attack-workflow.mjs");
ok("B11 rollWeaponAttack takes it", /\n  criticalRaise = null,\n  mapOverride = null,/.test(at));
ok("B12 applied once the hit is final and before the pair's downgrade, the card and the injury", (() => { const a = at.indexOf("const raised = raisedStrikeOutcome(outcome, criticalRaise, { criticalImmune: Boolean(critImmunity) });"); return a > at.indexOf("if (answered.missed) {") && a < at.indexOf("const criticalDowngraded = Boolean(noCritical) && Boolean(outcome.critical);") && a < at.indexOf("const injuryResult = await rollCriticalInjury(actor, {") && a > 0; })());
ok("B13 only on a hit, and its line reaches the card", /if \(criticalRaise && outcome\.resolved && outcome\.hits\) \{/.test(at) && /if \(raised\.line\) reactionDetailLines\.push\(raised\.line\);/.test(at));
ok("B14 the Deadly's bonus reaches the injury roll, which adds it", /\.\.\.\(raisedInjuryModifier \? \{ modifier: raisedInjuryModifier \} : \{\}\),/.test(at) && /let result = percentile\.value \+ Number\(modifier \|\| 0\);/.test(at));

/* ---- C. a bonus once the result is seen --------------------------------- */
const rw = read("module", "reactions", "reactions-workflow.mjs");
ok("C1 an after-answer's modifiers are added to the check as rolled and the outcome rebuilt", /const added = out\?\.reroll \? \[\] : reactionModifiersOf\(out, spec\.key\);\n    if \(added\.length\) \{\n      const was = check\.outcome;\n      for \(const row of added\) check\.applyExtraModifier\(row\);/.test(rw));
ok("C2 the first such answer ends the asking and rerolls nothing", /return \{ check, rerolled: false, modified: true, lines \};\n    \}\n    if \(!out\?\.reroll\) continue;/.test(rw));
ok("C3 a reroll answer is still a reroll", rw.indexOf("const added = out?.reroll ? [] :") < rw.indexOf("await rerollForReaction(check, spec.key);") && rw.indexOf("if (out?.miss === true && type === \"attack\" && succeeded) {") < rw.indexOf("const added = out?.reroll ? [] :"));
ok("C4 the line says what moved", /after the roll — \$\{was\?\.total \?\? "\?"\} becomes <strong>\$\{check\.outcome\?\.total \?\? "\?"\}<\/strong>/.test(rw));
ok("C5 applyExtraModifier rebuilds the outcome under the same shift and forced results", /applyExtraModifier\(modifier\) \{\n    this\.modifiers\.push\(modifier\);/.test(ck) && /this\.outcome = this\.#conditionForced\(applyDegreeShift\(buildOutcome\(\{\n      dieTotal: this\.dice\.total,\n      modifiers: this\.modifiers,/.test(ck));
const { reactionModifiersOf } = await load("module", "reactions", "reactions.mjs").catch(() => ({}));
const rmo = reactionModifiersOf ?? (await load("module", "reactions", "reactions-workflow.mjs").catch(() => ({}))).reactionModifiersOf;
ok("C6 the answer's rows are read as a before-answer's are: a number, a label, a type", typeof rmo === "function" && same(rmo({ modifiers: [{ label: "Dramatic Flare", value: 7 }, { value: 0 }, { value: "x" }] }, "k"), [{ label: "Dramatic Flare", value: 7, type: "untyped" }]));
ok("C7 an attack reads its new total", /if \(answered\.rerolled \|\| answered\.modified\) \{\n      check = answered\.check;\n      outcome = outcomeOf\(check\);/.test(at));
ok("C8 a save or a skill check is asked before anything reads its degree", ck.indexOf("const answered = await checkReactionsAfter(check);") < ck.indexOf("globalThis.Hooks?.callAll?.(\"trgPrimeCheckResolved\"") && ck.indexOf("const answered = await checkReactionsAfter(check);") > 0);

/* ---- D. flat-footed to one attacker, declared --------------------------- */
const so = await load("module", "combat", "strike-options.mjs");
const fx = (targetUuids, extra = {}) => ({ name: "Showstopper", flags: { "trg-prime": { flatFootedTargets: { targetUuids, ...extra } } } });
ok("D1 an effect on the attacker names the creature", so.declaredFlatFootedTo([fx(["Actor.a", "Scene.s.Token.t.Actor.b"])], "Scene.s.Token.t.Actor.b") === "Showstopper");
ok("D2 nobody else", so.declaredFlatFootedTo([fx(["Actor.a"])], "Actor.b") === "" && so.declaredFlatFootedTo([fx([])], "Actor.a") === "" && so.declaredFlatFootedTo([], "Actor.a") === "" && so.declaredFlatFootedTo([fx(["Actor.a"])], "") === "" && so.declaredFlatFootedTo([fx(["", "Actor.a"])], "") === "" && so.declaredFlatFootedTo([fx([null])], null) === "");
ok("D3 a uuid is case-sensitive", so.declaredFlatFootedTo([fx(["Actor.AbC"])], "Actor.abc") === "");
ok("D4 a disabled effect declares nothing", so.declaredFlatFootedTo([{ ...fx(["Actor.a"]), disabled: true }], "Actor.a") === "");
ok("D5 its own label is used when it gives one", so.declaredFlatFootedTo([fx(["Actor.a"], { label: "the show" })], "Actor.a") === "the show");
ok("D6 a malformed row declares nothing", so.declaredFlatFootedTo([{ flags: { "trg-prime": { flatFootedTargets: "Actor.a" } } }, { flags: {} }, null], "Actor.a") === "");
ok("D7 the Strike asks, and a declaration is the per-Strike option", /if \(!treatAsFlatFooted && targetActor\) \{\n    const \{ declaredFlatFootedTo \} = await import\("\.\/strike-options\.mjs"\);\n    const declared = declaredFlatFootedTo\(Array\.from\(actor\.appliedEffects \?\? actor\.effects \?\? \[\]\), targetActor\.uuid\);\n    if \(declared\) \{\n      treatAsFlatFooted = true;\n      flatFootedBy = declared;/.test(at));
ok("D8 asked before the option's bonus is paid, and before anything asks whether the target is flat-footed", (() => { const a = at.indexOf("const declared = declaredFlatFootedTo("); return a > 0 && a < at.indexOf("const row = treatedFlatFootedRow({") && a < at.indexOf("|| Boolean(conditionTerms?.flatFootedBy) || Boolean(treatAsFlatFooted),") && a < at.indexOf("otherwiseFlatFooted: Boolean(surpriseAttackOn) || Boolean(treatAsFlatFooted)"); })());
ok("D9 it pays what flat-footed loses, and nothing when the target already is", so.treatedFlatFootedRow({ alreadyFlatFooted: false, loses: so.flatFootedLoss({ ability: 3, breakdown: { byType: { dodge: 2 } } }), targetName: "X", label: "Showstopper" })?.value === 5 && so.treatedFlatFootedRow({ alreadyFlatFooted: true, loses: 5, targetName: "X", label: "Showstopper" }) === null && /label: flatFootedBy \|\| optionLabel \|\| "this Strike"/.test(at));

/* ---- E. an attack of opportunity on a creature that moves adjacent ------ */
const or = await load("module", "combat", "opportunity-rules.mjs");
ok("E1 from outside to adjacent provokes", or.approachProvokes([15, 10, 5]) && or.approachProvokes([10, 5, 10]) && or.approachProvokes([30, 0]));
ok("E2 already adjacent, it does not move INTO adjacency", !or.approachProvokes([5, 5, 5]) && !or.approachProvokes([5, 10, 5]) && !or.approachProvokes([0, 5]));
ok("E3 never coming adjacent provokes nothing", !or.approachProvokes([20, 15, 10]) && !or.approachProvokes([10]) && !or.approachProvokes([]) && !or.approachProvokes(null));
ok("E4 an unknown start or square provokes nothing by itself", !or.approachProvokes([null, 5]) && !or.approachProvokes([10, null, undefined]) && or.approachProvokes([10, null, 5]));
ok("E5 adjacent is 5 feet unless told", !or.approachProvokes([15, 10]) && or.approachProvokes([15, 10], 10) && !or.approachProvokes([15, 10], 0) && !or.approachProvokes([15, 10], NaN));
ok("E6 who answers: an effect that says so and is not disabled", or.declaresApproachOpportunity([{ name: "En Garde", flags: { "trg-prime": { opportunityOnApproach: true } } }]) === "En Garde" && or.declaresApproachOpportunity([{ name: "En Garde", disabled: true, flags: { "trg-prime": { opportunityOnApproach: true } } }]) === "" && or.declaresApproachOpportunity([{ flags: { "trg-prime": { opportunityOnApproach: "yes" } } }, { flags: {} }, null]) === "" && or.declaresApproachOpportunity([]) === "");
const op = read("module", "combat", "opportunity.mjs");
ok("E7 asked of each enemy that declares it, by the same path the departure rule walks", /if \(!declaresApproachOpportunity\(Array\.from\(enemy\.actor\?\.appliedEffects \?\? enemy\.actor\?\.effects \?\? \[\]\)\)\) continue;\n    if \(!approachProvokes\(centres\.map\(\(p\) => feetFromPointToToken\(p, enemy\)\)\)\) continue;\n    const elig = eligibleReactor\(enemy\);/.test(op) && /\nfunction approachReactors\(moverToken, movement, \{ exemptTokenIds = \[\], excludeTokenIds = \[\] \} = \{\}\) \{\n  const centres = pathSquareCentres\(moverToken, movement\);/.test(op));
ok("E8 beside the departure offer, never twice to one reactor, and only on a move that provokes", /const left = movementReactors\(moverToken, movement, \{ exemptTokenIds \}\);\n(?:    (?:\/\/|left\.answers|for \(const \{ actor \} of left\.reactors\)|  const answers|  if \(answers|\})[^\n]*\n)*    await offerAttacksOfOpportunity\(moverToken, left, "movement"\);/.test(op) && /const near = approachReactors\(moverToken, movement, \{ exemptTokenIds, excludeTokenIds: left\.reactors\.map\(\(r\) => r\.token\?\.id\) \}\);\n    if \(near\.reactors\.length\) await offerAttacksOfOpportunity\(moverToken, near, "approach"\);/.test(op) && /const skip = new Set\(\[\.\.\.\(exemptTokenIds \?\? \[\]\), \.\.\.\(excludeTokenIds \?\? \[\]\)\]\.map\(String\)\);/.test(op));
ok("E9 the card says why", /approach: "moving into a square adjacent to you",/.test(op));
ok("E10 it is an ordinary attack of opportunity: the reaction, the eligibility, the Strike", /const elig = eligibleReactor\(enemy\);\n    if \(elig\) reactors\.push\(elig\);\n  \}\n  \/\/ Nobody is told/.test(op) && !/triggerKind === "approach"/.test(op));

/* ---- F. the seams are written down -------------------------------------- */
const api = read("TRG_CORE_API_REFERENCE.md");
ok("F1 the API reference names all five", ["degreeShift", "criticalRaise", "flatFootedTargets", "opportunityOnApproach", "after the roll"].every((w) => api.includes(w)) && /^## Added in 3\.721\.9$/m.test(api) /* the heading whole: "3.721.9" alone is also in 3.721.92 and 3.721.93 */);
const log = read("TRG_PRIME_REPAIR_LOG.md");
ok("F2 the repair log records R-0062", /R-0062/.test(log) && /3\.721\.9/.test(log));

/* ---- Z ------------------------------------------------------------------ */
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.9 or later, in both files", atLeast(system.version, "3.721.9") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-9: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-9: OK — ${checks} checks.\n`);
