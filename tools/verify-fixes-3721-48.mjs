#!/usr/bin/env node
/**
 * verify-fixes-3721-48 — the seams Dreams & Shadows Block 3 needs (R-0109;
 * Graham's rulings of 12 December 2026):
 *   D5  bonus AP for the surprise round that buys no Attack (Danger Sense)
 *   E2  a release path asked for every charged item (Artifact Expert)
 *   E3  Flat-Footed after a Stride (Mobile Strike); a flat precision rider
 *       against a Flat-Footed creature (Veiled Strike); the Strike hook says
 *       whether its target was Flat-Footed.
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
const R = await mod("combat", "restricted-ap.mjs");
const S = await mod("combat", "surprise.mjs");
const MV = await mod("combat", "movement.mjs");
const SO = await mod("combat", "strike-options.mjs");
const DR = await mod("combat", "damage-riders.mjs");
const API = await mod("module-api.mjs");
const carrier = (flags, extra = {}) => ({ name: "Carrier", flags: { "trg-prime": flags }, ...extra });

/* P — a point that buys no Attack */
ok("P1 an action without the Attack trait is a nonattack", R.useKindsOf("Hide", { traits: "Secret" }).includes("nonattack") && R.useKindsOf("Recall Knowledge").includes("nonattack"));
ok("P2 a Strike is not, by its name", !R.useKindsOf("Longsword — Strike").includes("nonattack") && !R.useKindsOf("Anything", { use: "strike" }).includes("nonattack"));
ok("P3 nor is an action with the Attack trait", !R.useKindsOf("Grapple", { traits: "Attack, Manipulate" }).includes("nonattack") && !R.useKindsOf("Trip", { traits: ["Attack"] }).includes("nonattack"));
eq("P4 a Stride is a stride, a move and a nonattack", R.useKindsOf("Stride"), ["stride", "move", "nonattack"]);
{
  const entries = [{ key: "surpriseBonus", label: "Danger Sense", actions: ["nonattack"], value: 1 }];
  eq("P5 the point is there for a Hide and not for a Strike", [R.availableFor(3, entries, R.useKindsOf("Hide")), R.availableFor(3, entries, R.useKindsOf("Dagger — Strike"))], [3, 2]);
  const plan = R.spendPlan(3, entries, 1, R.useKindsOf("Hide"));
  eq("P6 and a Hide spends it first", [plan.newValue, plan.fromRestricted, plan.entries.length], [2, 1, 0]);
  ok("P7 the sheet can say what it buys", /without the Attack trait/.test(R.actionsText(["nonattack"])));
}

/* B — a Strike, where only points that cannot buy it are left (found live, 13 December 2026) */
eq("B1 barred only by a restriction", [R.barredByRestriction(1, 0), R.barredByRestriction(3, 0), R.barredByRestriction(2, 1), R.barredByRestriction(0, 0), R.barredByRestriction(1, 1), R.barredByRestriction(1, 0, 0)], [true, true, false, false, false, false]);
{
  const apw = read("module", "combat", "action-points-workflow.mjs");
  ok("B2 the Strike's gate asks only then, with the same refusal as any action", /export async function ensureStrikeAP\(actor, actionName\) \{\s*if \(!actorInCombat\(actor\)\) return true;\s*const kinds = useKindsOf\(actionName, \{ use: "strike" \}\);\s*const pool = Number\(actor\.system\?\.resources\?\.ap\?\.value \?\? 0\);\s*if \(!barredByRestriction\(pool, apAvailable\(actor, kinds\), 1\)\) return true;\s*return ensureActionPoints\(actor, "1", actionName, \{ use: "strike" \}\);/.test(apw));
  ok("B3 and the Strike asks it before it spends", /if \(!\(await ensureStrikeAP\(actor, `\$\{weapon\.name\} — Strike`\)\)\) return null;\s*await spendActionPoints\(actor, "1", `\$\{weapon\.name\} — Strike`, \{ use: "strike", deferNextAction: true \}\);/.test(read("module", "combat", "attack-workflow.mjs")));
}

/* S — the declaration */
eq("S1 declared as an object", S.declaredSurpriseBonusAP([carrier({ surpriseRoundBonusAP: { value: 1, label: "Danger Sense", notAttack: true } })]), { value: 1, label: "Danger Sense", notAttack: true });
eq("S2 a bare number, named for its carrier, buys anything", S.declaredSurpriseBonusAP([carrier({ surpriseRoundBonusAP: 2 })]), { value: 2, label: "Carrier", notAttack: false });
eq("S3 the largest holds; a disabled carrier and none declare nothing", [
  S.declaredSurpriseBonusAP([carrier({ surpriseRoundBonusAP: { value: 2, label: "Two" } }), carrier({ surpriseRoundBonusAP: 1 }), carrier({ surpriseRoundBonusAP: { value: 2, label: "Late" } })]).label,
  S.declaredSurpriseBonusAP([carrier({ surpriseRoundBonusAP: 1 }, { disabled: true })]).value,
  S.declaredSurpriseBonusAP([]).value, S.declaredSurpriseBonusAP([carrier({ surpriseRoundBonusAP: -1 })]).value], ["Two", 0, 0, 0]);
eq("S4 added in the surprise round, to what the round gives", S.withSurpriseBonusAP(2, 1, { surpriseRoundActive: true, regained: 3 }), { ap: 3, added: 1 });
eq("S5 a surprised creature acts with it alone", S.withSurpriseBonusAP(0, 1, { surpriseRoundActive: true, regained: 3 }), { ap: 1, added: 1 });
eq("S6 not after the surprise round", S.withSurpriseBonusAP(3, 1, { surpriseRoundActive: false, regained: 3 }), { ap: 3, added: 0 });
eq("S7 not for a creature that regains nothing", S.withSurpriseBonusAP(0, 1, { surpriseRoundActive: true, regained: 0 }), { ap: 0, added: 0 });

/* C — the combat grants it */
{
  const c = read("module", "documents", "combat.mjs");
  ok("C1 a surprised creature's turn is kept by either declaration", /static #surprisedActsWith\(actor\) \{\s*return Math\.max\(TRGCombat\.#surpriseRoundAP\(actor\), TRGCombat\.#surpriseBonusAP\(actor\)\.value\);/.test(c)
    && (c.match(/TRGCombat\.#surprisedActsWith\(/g) ?? []).length === 3);
  ok("C2 the bonus is added after the round's own AP", /const bonused = withSurpriseBonusAP\(roundAP, surpriseBonus\.value, \{ surpriseRoundActive, regained: acting\.canAct \? regain\.ap : 0 \}\);\s*const finalAP = bonused\.ap;/.test(c));
  ok("C3 the round's cap never eats it", /loseFromRestricted\(grant\.entries, Math\.max\(0, grossPool - roundAP\)\)/.test(c));
  ok("C4 it is a restricted entry that buys no Attack", /if \(bonused\.added && surpriseBonus\.notAttack\) grantEntries\.push\(\{ key: "surpriseBonus", label: surpriseBonus\.label \|\| "Surprise Round", actions: \["nonattack"\], value: bonused\.added \}\);/.test(c));
  ok("C5 and counted in the turn's bonus", /bonus: acting\.canAct \? grant\.bonus \+ bonused\.added : 0, entries: grantEntries/.test(c));
}

/* M — the feet Stridden */
eq("M1 the Stride pools alone, at any Speed", MV.strideFeetThisTurnFrom({ "stride:land": { movedFeet: 10 }, "stride:swim": { movedFeet: 5 }, step: { movedFeet: 5 }, "armed:charge": { movedFeet: 30 } }), 15);
eq("M2 nothing moved", [MV.strideFeetThisTurnFrom({}), MV.strideFeetThisTurnFrom(null)], [0, 0]);
ok("M3 read off the actor", /export function strideFeetThisTurn\(actor\) \{[\s\S]{0,200}return strideFeetThisTurnFrom\(movementState\(actor\)\.pools\);/.test(read("module", "combat", "movement-workflow.mjs")));

/* F — Flat-Footed after a Stride */
{
  const ms = [carrier({ flatFootedAfterStride: { feet: 10, label: "Mobile Strike" } })];
  eq("F1 a melee Strike after the declared distance", SO.flatFootedAfterStride(ms, { melee: true, strideFeet: 10 }), "Mobile Strike");
  eq("F2 not short of it, not at range, not twice in a turn", [
    SO.flatFootedAfterStride(ms, { melee: true, strideFeet: 5 }), SO.flatFootedAfterStride(ms, { melee: false, strideFeet: 30 }),
    SO.flatFootedAfterStride(ms, { melee: true, strideFeet: 30, usedThisTurn: true })], ["", "", ""]);
  eq("F3 a disabled carrier declares nothing", [SO.flatFootedAfterStride([carrier({ flatFootedAfterStride: { feet: 10 } }, { disabled: true })], { melee: true, strideFeet: 30 }), SO.declaresFlatFootedAfterStride([carrier({ flatFootedAfterStride: { feet: 10 } }, { disabled: true })]), SO.declaresFlatFootedAfterStride(ms), SO.declaresFlatFootedAfterStride([carrier({})])], ["", false, true, false]);
  const t = { combatId: "c", round: 2, turn: 1 };
  eq("F4 the marker is one turn's", [SO.sameTurn(t, { ...t }), SO.sameTurn(t, { ...t, turn: 2 }), SO.sameTurn(t, { ...t, round: 3 }), SO.sameTurn(null, t)], [true, false, false, false]);
  const aw = read("module", "combat", "attack-workflow.mjs");
  ok("F5 the attack asks, for a melee Strike in a running combat", /const meleeStrikeHere = !thrownAttack && String\(weaponData\.attackMode \?\? "melee"\) !== "missile";[\s\S]{0,900}flatFootedAfterStride\(strideCarriers, \{ melee: true, strideFeet: strideFeetThisTurn\(actor\), usedThisTurn \}\)/.test(aw));
  ok("F6 the turn's first melee Strike burns the marker", /if \(strideMarkerTurn\) await actor\.setFlag\?\.\(SYSTEM_ID, "strideFlatFootedUsed", strideMarkerTurn\);/.test(aw) && /if \(!usedThisTurn\) strideMarkerTurn = turnNow;/.test(aw));
  ok("F7 the hook says the target was Flat-Footed", /targetFlatFooted: Boolean\(targetWasFlatFooted\),/.test(aw)
    && /const targetWasFlatFooted = Boolean\(targetActor\?\.hasCondition\?\.\("flatFooted"\)\) \|\| Boolean\(conditionTerms\?\.flatFootedBy\) \|\| Boolean\(surpriseAttackOn\) \|\| Boolean\(treatAsFlatFooted\);/.test(aw));
}

/* D — a flat precision rider */
{
  const eff = (rider, extra = {}) => ({ id: "e1", name: "Effect", flags: { "trg-prime": { strikeDamageRider: rider } }, ...extra });
  const veiled = { flatFrom: "dexterity+classBonus", precision: true, targetFlatFooted: true, oncePerRound: true, label: "Veiled Strike" };
  const [r] = DR.declaredDamageRiders([eff(veiled)], (from) => (from === "dexterity+classBonus" ? 5 : 0));
  eq("D1 resolved by the caller, kept as an amount", [r?.flat, r?.dice, r?.precision, r?.targetFlatFooted, r?.oncePerRound, r?.label], [5, "5", true, true, true, "Veiled Strike"]);
  eq("D2 a stated amount needs no resolver; nothing is no rider", [DR.declaredDamageRiders([eff({ flat: 3 })])[0]?.flat, DR.declaredDamageRiders([eff(veiled)]).length, DR.declaredDamageRiders([eff({ flat: 0 })]).length], [3, 0, 0]);
  eq("D3 dice riders are read as before", DR.declaredDamageRiders([eff({ dice: "1d6" })]).map((x) => [x.dice, x.count, x.faces]), [["1d6", 1, 6]]);
  eq("D4 only against a Flat-Footed creature", [DR.damageRidersFor([r], { targetUuid: "a", targetFlatFooted: true }).length, DR.damageRidersFor([r], { targetUuid: "a" }).length], [1, 0]);
  eq("D5 once a round", DR.damageRidersFor([r], { targetUuid: "a", targetFlatFooted: true, used: { e1: true } }).length, 0);
  eq("D6 precision: whole, halved against resistance, none against immunity", [DR.riderPrecisionFormula([r]), DR.riderPrecisionFormula([r], { precisionResisted: true }), DR.riderPrecisionFormula([r], { precisionImmune: true }), DR.riderFormula([r])], [" + 5", " + 2", "", ""]);
  eq("D7 a flat rider that is not precision is never reduced", [DR.riderFormula([DR.declaredDamageRiders([eff({ flat: 3 })])[0]]), DR.riderPrecisionFormula([DR.declaredDamageRiders([eff({ flat: 3 })])[0]], { precisionImmune: true })], [" + 3", ""]);
  eq("D8 the amount, for the card", [DR.riderPrecisionAmount(r), DR.riderPrecisionAmount(r, { precisionResisted: true }), DR.riderPrecisionAmount(r, { precisionImmune: true }), DR.riderPrecisionAmount({ flat: 4 })], [5, 2, 0, 0]);
  const aw = read("module", "combat", "attack-workflow.mjs");
  ok("D9 the attack resolves the amount from the attacker", /const flatRiderAmount = \(from\) => String\(from \?\? ""\)\.split\("\+"\)[\s\S]{0,260}key === "classBonus" \? system\.identity\?\.classBonus \?\? 0 : system\.attributes\?\.\[key\]\?\.total \?\? 0/.test(aw)
    && /declaredDamageRiders\(Array\.from\(actor\.appliedEffects \?\? actor\.effects \?\? \[\]\), flatRiderAmount\)/.test(aw));
  ok("D10 and tells the riders the target is Flat-Footed", /targetFlatFooted: targetWasFlatFooted,/.test(aw));
  ok("D11 the formula and the card take the target's precision defences", /formula \+= riderFormula\(damageRiders\);\s*formula \+= riderPrecisionFormula\(damageRiders, \{ precisionImmune, precisionResisted \}\);/.test(aw) && /if \(rider\.precision\) \{\s*const amount = riderPrecisionAmount\(rider, \{ precisionImmune, precisionResisted \}\);/.test(aw));
}

/* I — a release path for every charged item */
{
  API.resetModuleRegistry();
  const warn = console.warn; console.warn = () => {};
  const path1 = () => ({ key: "k", label: "L" });
  eq("I1 registered, and a non-function refused", [API.registerItemReleasePath("artifact", path1, "m"), API.registerItemReleasePath("bad", "no", "m"), API.registerItemReleasePath("", path1, "m"), API.registeredItemReleasePaths().length], [true, false, false, 1]);
  console.warn = warn;
  ok("I2 kept apart from a scroll's paths", API.registeredReleasePaths().length === 0);
  API.resetModuleRegistry();
  ok("I3 gone with the registry", API.registeredItemReleasePaths().length === 0);
  const ciw = read("module", "charged-items-workflow.mjs");
  ok("I4 asked for every kind; a scroll's paths for a scroll only", /const paths = \[\.\.\.\(String\(kind \?\? ""\) === "scroll" \? registeredReleasePaths\(\) : \[\]\), \.\.\.registeredItemReleasePaths\(\)\];/.test(ciw));
  ok("I5 with the reader and the kind of item", /moduleReleaseOptions\(kind, \{ spellPPCost: cost, spellTradition, spellName, \.\.\.context, actor, chargedKind \}\)/.test(ciw));
  ok("I6 offered to modules", /registerItemReleasePath: \(key, path, moduleId\) => registerItemReleasePath\(key, path, moduleId\)/.test(read("module", "module-api-workflow.mjs")));
}

/* R — records */
ok("R1 repair log", /## R-0109 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 notes", ["surpriseRoundBonusAP", "registerItemReleasePath", "flatFootedAfterStride", "targetFlatFooted"].every((w) => read("Reports/release-notes-3.721.48.md").includes(w)));
ok("R3 API reference", ["surpriseRoundBonusAP", "registerItemReleasePath", "flatFootedAfterStride", "flatFrom", "targetFlatFooted"].every((w) => read("TRG_CORE_API_REFERENCE.md").includes(w)));
ok("R4 the version", JSON.parse(read("system.json")).version === "3.721.48" || Number(JSON.parse(read("system.json")).version.split(".")[2]) > 48 || Number(JSON.parse(read("system.json")).version.split(".")[1]) > 721);

if (failures.length) { console.log(`verify-fixes-3721-48: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-48: OK — ${checks} checks.`);
