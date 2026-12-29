#!/usr/bin/env node
/**
 * verify-fixes-3721-49 — the seams Dreams & Shadows Block 4 needs (R-0110;
 * Graham's rulings of 13 December 2026):
 *   D3  Eclectic Magic: no High Magic, four a tradition, different traditions
 *       at 1st and for cantrips; "your tradition" per spell and per caster (Q1)
 *   D4  Jack of All Trades: "All" class skills, a declared reduction of the
 *       class-skill bonus (Q2, Q3), every Trained-only action open
 *   E4  declared precision dice (Shadow Attack; Q4, Q5)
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
const CM = await mod("magic", "class-magic.mjs");
const CS = await mod("class-skills.mjs");
const DP = await mod("combat", "declared-precision.mjs");
const CI = await mod("charged-items.mjs");
const MC = await mod("magic", "mind-component.mjs");
const CRW = await mod("magic", "casting-restriction-workflow.mjs");

/* E — Eclectic Magic */
const cls = (classMagic) => ({ flags: { "trg-prime": { classMagic } } });
const dil = CM.classMagicOf(cls({ traditions: "any", noHighMagic: true, perTradition: 4, distinctFirstPicks: true, distinctCantrips: true, traditionPerSpell: true }));
eq("E1 the declaration is read", [dil.traditions, dil.noHighMagic, dil.perTradition, dil.distinctFirstPicks, dil.distinctCantrips, dil.traditionPerSpell], ["any", true, 4, true, true, true]);
eq("E2 a class that declares none of it reads as before", (({ noHighMagic, perTradition, distinctFirstPicks, distinctCantrips, traditionPerSpell }) => [noHighMagic, perTradition, distinctFirstPicks, distinctCantrips, traditionPerSpell])(CM.classMagicOf(cls({ traditions: "any" }))), [false, null, false, false, false]);
eq("E3 different traditions, as sets", [CM.distinctTraditionsPossible([["arcane"], ["arcane"]]), CM.distinctTraditionsPossible([["arcane", "verdant"], ["arcane"]]), CM.distinctTraditionsPossible([["arcane"], []]), CM.distinctTraditionsPossible([])], [false, true, false, true]);
const R = (args) => CM.eclecticRefusal(dil, args);
eq("E4 no High Magic", [Boolean(R({ candidate: { tradition: "Arcane", traits: "Evocation, Highmagic" } })), Boolean(R({ candidate: { tradition: "Arcane", traits: "High Magic" } })), R({ candidate: { tradition: "Arcane", traits: "Evocation" } })], [true, true, ""]);
const four = Array(4).fill({ tradition: "Arcane" });
eq("E5 four from one tradition, cantrips not counted", [Boolean(R({ candidate: { tradition: "Arcane" }, known: four })), R({ candidate: { tradition: "Arcane" }, known: Array(3).fill({ tradition: "Arcane" }).concat([{ tradition: "Arcane", cantrip: true }]) }), R({ candidate: { tradition: "Ethereal" }, known: four })], [true, "", ""]);
eq("E6 a spell of two traditions fits under either", R({ candidate: { tradition: "Arcane, Verdant" }, known: four }), "");
eq("E7 the 1st-level picks from different traditions", [Boolean(R({ candidate: { tradition: "Arcane" }, known: [{ tradition: "Arcane", firstPick: true }], firstPick: true })), R({ candidate: { tradition: "Ethereal" }, known: [{ tradition: "Arcane", firstPick: true }], firstPick: true }), R({ candidate: { tradition: "Arcane" }, known: [{ tradition: "Arcane" }], firstPick: false })], [true, "", ""]);
eq("E8 the cantrips from different traditions", [Boolean(R({ candidate: { tradition: "Verdant" }, known: [{ tradition: "Verdant", cantrip: true }], cantrip: true })), R({ candidate: { tradition: "Divinity" }, known: [{ tradition: "Verdant", cantrip: true }, { tradition: "Verdant" }], cantrip: true })], [true, ""]);
eq("E9 nothing refused for a class that declares none", CM.eclecticRefusal(CM.classMagicOf(cls({ traditions: "any" })), { candidate: { tradition: "Arcane", traits: "Highmagic" }, known: four, firstPick: true }), "");

/* T — "your tradition" (Q1) */
eq("T1 a rule about one spell: the spell's own", [CM.castTraditionFor(dil, "", "Ethereal"), CM.castTraditionFor(dil, "", ""), CM.castTraditionFor({}, "verdant", "Ethereal")], ["ethereal", "", "verdant"]);
eq("T2 a rule about the caster: its non-cantrip picks' traditions", [CM.casterTraditionsFor(dil, "", [{ tradition: "Arcane" }, { tradition: "Arcane, Verdant" }, { tradition: "Ethereal", cantrip: true }]), CM.casterTraditionsFor({}, "Divine", [])], [["arcane", "verdant"], ["divinity"]]);
{
  const actor = { system: { magic: { tradition: "" }, progression: { classMagic: dil } }, items: [
    { type: "spell", system: { tradition: "Arcane" }, flags: { "trg-prime": { repertoirePick: true } } },
    { type: "spell", system: { tradition: "Ethereal" }, flags: { "trg-prime": { cantripPick: true } } },
    { type: "spell", system: { tradition: "Verdant" }, flags: {} }] };
  eq("T3 read off an actor", [CM.actorCasterTraditions(actor), CM.actorCastTradition(actor, "Divinity"), CM.actorCasterTraditions({ system: { magic: { tradition: "Verdant" } }, items: [] })], ["arcane", "divinity", "Verdant"]);
}
const opt = (casterTradition) => CI.castFromItemOptions({ spellPPCost: 1, spellTradition: "Arcane, Verdant", casterLevel: 3, casterTradition, skillRanks: {}, hasUseMagicDevice: true }).find((o) => o.key === "spellcraft");
eq("T4 an item's Spellcraft path reads a list of the caster's traditions", [opt("ethereal, verdant").available, opt("ethereal, divinity").available, opt("arcane").available, opt("").available], [true, false, true, false]);
{
  const cw = read("module", "magic", "cast-workflow.mjs"); const cg = read("module", "magic", "component-gate.mjs"); const ciw = read("module", "charged-items-workflow.mjs");
  ok("T5 a warp of one tradition reads the cast's tradition", /warpTraditionRefusals\(warpMods\?\.onlyTradition \?\? \[\], actorCastTradition\(actor, spellData\.tradition\)\)/.test(cw));
  ok("T6 so does a tradition's component waiver, in both places", /traditionComponentWaiver\(declaredTraditionComponents\(actor\), spellData, actorCastTradition\(actor, spellData\.tradition\)\)/.test(cw) && /traditionComponentWaiver\(declaredTraditionComponents\(actor\), spellData, actorCastTradition\(actor, spellData\?\.tradition\)\)/.test(cg));
  ok("T7 an item's caster context reads the caster's traditions", /casterTradition: actorCasterTraditions\(actor\),/.test(ciw));
}

/* P — the picker */
{
  const rw = read("module", "magic", "repertoire-workflow.mjs");
  ok("P1 picks and swaps ask Eclectic Magic", /!eclecticRefusal\(magic, \{ candidate: \{ tradition: entry\.system\?\.tradition, traits: entry\.system\?\.traits \}, known: held, firstPick \}\) &&/.test(rw));
  ok("P2 a swap leaves the outgoing spell out of the count", /eligibilityFor\(actor, classItem, \{ firstPick: false, excludeId: outgoing\.id \}\)/.test(rw) && /repertoireSpells\(actor\)\.filter\(\(s\) => s\.id !== excludeId\)/.test(rw));
  ok("P3 while the 1st-level picks are made, every pick held is one", /cantrip: false, firstPick: Boolean\(firstPick\)/.test(rw));
  ok("P4 a cantrip asks it too, with its traits", /&& !eclecticRefusal\(magic, \{ candidate: \{ tradition: entry\.system\?\.tradition, traits: entry\.system\?\.traits \}, known: held, cantrip: true \}\)/.test(rw) && /fields: \["system\.tradition", "system\.ppCost", "system\.specialist", "system\.traits"\]/.test(rw));
  ok("P5 the title says the limits", /magic\?\.perTradition \? `at most \$\{magic\.perTradition\} from one tradition` : ""/.test(rw));
}

/* S — Jack of All Trades */
{
  const skills = { stealth: {}, survival: {}, athletics: {} };
  const src = CS.classSkillSources({ skills, classItem: { id: "c1", name: "Dilettante", system: { classSkills: "All" } } });
  eq("S1 \"All\" is every skill", [...src.keys()].sort(), ["athletics", "stealth", "survival"]);
  eq("S2 and \"All skills\" too; a list still a list", [[...CS.classSkillSources({ skills, classItem: { id: "c", name: "D", system: { classSkills: "All skills" } } }).keys()].length, [...CS.classSkillSources({ skills, classItem: { id: "c", name: "D", system: { classSkills: "Stealth, Survival" } } }).keys()].sort()], [3, ["stealth", "survival"]]);
  const adj = CS.declaredClassBonusAdjustments([
    { type: "ability", name: "Jack of All Trades", system: {}, flags: { "trg-prime": { classSkillBonusAdjust: { value: -1, min: 0, exempt: ["Survival"], label: "Jack of All Trades" } } } },
    { type: "ability", name: "Off", system: { active: false }, flags: { "trg-prime": { classSkillBonusAdjust: { value: -5 } } } }]);
  eq("S3 declared, an inactive ability ignored", adj.map((a) => [a.value, a.min, a.exempt, a.label]), [[-1, 0, ["survival"], "Jack of All Trades"]]);
  eq("S4 −1, never below +0, not on an exempt skill", [CS.adjustedClassBonus(3, adj, "stealth"), CS.adjustedClassBonus(3, adj, "survival").value, CS.adjustedClassBonus(0, adj, "stealth").value], [{ value: 2, labels: ["Jack of All Trades -1"] }, 3, 0]);
  const bonuses = CS.classSkillBonuses([{ id: "class:c1", label: "Dilettante" }, { id: "feat:x", label: "A feat" }], 3, CS.adjustedClassBonus(3, adj, "stealth"));
  eq("S5 the class's own source reduced, another source in full", bonuses.map((b) => [b.label, b.value]), [["Class skill (Dilettante; Jack of All Trades -1)", 2], ["Class skill (A feat)", 3]]);
  eq("S6 unchanged without a reduction", CS.classSkillBonuses([{ id: "class:c1", label: "Bard" }], 2).map((b) => b.value), [2]);
  const cd = read("module", "class-derive.mjs");
  ok("S7 applied where class-skill bonuses are added", /const adjustments = declaredClassBonusAdjustments\(actor\?\.items \?\? \[\]\);[\s\S]{0,200}const adjusted = adjustments\.length \? adjustedClassBonus\(classBonus, adjustments, key\) : null;\s*for \(const bonus of classSkillBonuses\(sources, classBonus, adjusted\)\)/.test(cd));
  ok("S8 and to specialist skills' Class Bonus (Q3)", /if \(classAdjustments\.length\) skill\.class = adjustedClassBonus\(skill\.class, classAdjustments, key\)\.value;/.test(read("module", "documents", "actor.mjs")));
  ok("S9 \"*\" opens every Trained-only skill action", /return list\.includes\("\*"\) \|\| list\.includes\(String\(action\.key \?\? ""\)\.trim\(\)\.toLowerCase\(\)\);/.test(read("module", "combat", "action-workflow.mjs")));
}

/* D — declared precision dice */
{
  const carrier = { type: "ability", name: "Shadow Attack", system: {}, flags: { "trg-prime": { precisionDice: { label: "Shadow Attack", base: 1, perRanks: { skill: "stealth", from: 4, every: 4, max: 5 }, melee: true, ranged: "first", oncePerRound: true } } } };
  const [d] = DP.declaredPrecisionDice([carrier, { type: "ability", system: { active: false }, flags: carrier.flags }, { disabled: true, flags: carrier.flags }]);
  eq("D1 declared once, inactive carriers ignored", [DP.declaredPrecisionDice([carrier, { type: "ability", system: { active: false }, flags: carrier.flags }]).length, d.key, d.ranged, d.oncePerRound], [1, "shadow-attack", "first", true]);
  eq("D2 1d6, +1d6 at 4, 8, 12, 16 and 20 Stealth ranks", [0, 3, 4, 7, 8, 12, 16, 19, 20, 25].map((r) => DP.precisionDiceCount(d, { stealth: r })), [1, 1, 2, 2, 3, 4, 5, 5, 6, 6]);
  eq("D3 a melee Strike; a ranged one in its first range category only", [DP.precisionWeaponEligible(d, {}), DP.precisionWeaponEligible(d, { isRanged: true, rangeBand: "first" }), DP.precisionWeaponEligible(d, { isRanged: true, rangeBand: "second" })], [true, true, false]);
  const base = { targetQualifies: true, skillRanks: { stealth: 8 }, roundKey: "c:2", used: {} };
  eq("D4 the dice, against a qualifying target", DP.precisionDiceFor([d], base), [{ key: "shadow-attack", label: "Shadow Attack", dice: 3, roundKey: "c:2" }]);
  eq("D5 not against one that is neither flanked nor Flat-Footed", DP.precisionDiceFor([d], { ...base, targetQualifies: false }), []);
  eq("D6 once a round; out of combat, every time", [DP.precisionDiceFor([d], { ...base, used: { "shadow-attack": "c:2" } }).length, DP.precisionDiceFor([d], { ...base, used: { "shadow-attack": "c:1" } }).length, DP.precisionDiceFor([d], { ...base, roundKey: null, used: { "shadow-attack": "c:2" } }).length], [0, 1, 1]);
  eq("D7 the round key", [DP.precisionRoundKey("c", 2), DP.precisionRoundKey("", 2), DP.precisionRoundKey("c", 0)], ["c:2", null, null]);
  const aw = read("module", "combat", "attack-workflow.mjs");
  ok("D8 the flank question is asked for it", /const rogueAsks = hasSneakDice\(actor\) \|\| declaredPrecisionList\.length > 0 \|\|/.test(aw));
  ok("D9 Sneak Attack's own target test", /const declaredPrecision = declaredPrecisionList\.length \? precisionDiceFor\(declaredPrecisionList, \{\s*targetQualifies: sneakTargetQualifies,/.test(aw));
  ok("D10 added to the precision dice and named on the card, beside Sneak Attack's (Q4)", /precisionDice: precisionDice \+ compoundPrecision \+ ambushDice \+ declaredPrecisionDiceTotal( \+ \(riderFold\?\.precisionDice \?\? 0\))?,/.test(aw) /* re-anchored at 3.721.57 */ && /\.\.\.declaredPrecision\.map\(\(p\) => \(\{ dice: p\.dice, label: p\.label, why: "target flanked or flat-footed; once per round" \}\)\),/.test(aw) && /\n\s+sneakDice,\n/.test(aw));
  ok("D11 the round burnt on a hit that rolls damage", /const flatLines = flatExtra \?[^\n]*\n\s*\/\/ ONCE A ROUND \(3\.721\.49, E4\): burnt on a hit that rolls damage\.\s*const burnt = declaredPrecision\.filter\(\(p\) => p\.roundKey\);\s*if \(burnt\.length\) \{\s*await actor\.setFlag\(SYSTEM_ID, "declaredPrecisionRound",/.test(aw));
}

/* M — a Mind component (D6, Silent Caster) */
{
  const sc = { type: "ability", name: "Silent Caster", system: {}, flags: { "trg-prime": { mindComponent: { label: "Silent Caster", traditions: ["ethereal"] } } } };
  const declared = MC.declaredMindComponents([sc, { type: "ability", system: { active: false }, flags: sc.flags }, { disabled: true, flags: sc.flags }]);
  eq("M1 declared, inactive and disabled carriers ignored", declared, [{ label: "Silent Caster", traditions: ["ethereal"] }]);
  const ask = (o) => MC.mindComponentFor(declared, { spellTradition: "Ethereal", hasVerbal: true, ...o })?.label ?? null;
  eq("M2 an Ethereal spell with a verbal component", [ask({}), ask({ spellTradition: "Arcane, Ethereal" }), ask({ spellTradition: "Arcane" }), ask({ hasVerbal: false }), ask({ innate: true }), ask({ barred: true })], ["Silent Caster", "Silent Caster", null, null, null, null]);
  const actor = (over = {}) => ({ name: "Vael", items: [sc], effects: [{ disabled: false, getFlag: (s, k) => (k === "castingRestriction" ? "verbal" : undefined) }], hasCondition: (c) => Boolean(over[c]) });
  const eth = { tradition: "Ethereal", components: { verbal: true } };
  eq("M3 the verbal lockout lets a Mind component through, and only that", [CRW.castingRefusal(actor(), eth).blocked, CRW.castingRefusal(actor(), { tradition: "Arcane", components: { verbal: true } }).blocked, CRW.castingRefusal(actor({ fixated: true }), eth).blocked, CRW.castingRefusal({ ...actor(), items: [] }, eth).blocked], [false, true, true, true]);
  const cw = read("module", "magic", "cast-workflow.mjs");
  ok("M4 held breath is not lost to a Mind component", /const \{ actorMindComponent \} = await import\("\.\/casting-restriction-workflow\.mjs"\);\s*if \(spellData\?\.components\?\.verbal && !isInnate && !actorMindComponent\(actor, spellData, isInnate\)\) \{\s*const \{ loseAirToEvent \}/.test(cw));
  ok("M5 Fixated or raging bars it", /const barred = Boolean\(actor\?\.hasCondition\?\.\("fixated"\)\) \|\| isRaging\(actor\);/.test(read("module", "magic", "casting-restriction-workflow.mjs")));
}

/* K — the sheet's tooltip says the reduced bonus (found live) */
{
  const src = [{ id: "class:c", label: "Dilettante" }];
  const adj = [{ value: -1, min: 0, exempt: ["survival"], label: "Jack of All Trades" }];
  eq("K1 the tooltip matches the total; an exempt skill and no adjustment read as before", [
    CS.classSkillTooltip(src, 2, CS.adjustedClassBonus(2, adj, "stealth")),
    CS.classSkillTooltip(src, 2, CS.adjustedClassBonus(2, adj, "survival")),
    CS.classSkillTooltip(src, 2)
  ], ["Class skill from Dilettante +1 (Jack of All Trades -1).", "Class skill from Dilettante +2.", "Class skill from Dilettante — +2."]);
  ok("K2 the sheet passes the adjustment", /const classAdjusted = tipAdjustments\.length \? adjustedClassBonus\(classBonus, tipAdjustments, key\) : null;\s*skill\.classSkillTooltip = classSkillTooltip\(sources, classBonus, classAdjusted\);/.test(read("module", "documents", "actor.mjs")));
}

/* R — records */
ok("R1 repair log", /## R-0110 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 notes", ["perTradition", "traditionPerSpell", "classSkillBonusAdjust", "untrainedActions", "precisionDice", "mindComponent"].every((w) => read("Reports/release-notes-3.721.49.md").includes(w)));
ok("R3 API reference", ["perTradition", "traditionPerSpell", "classSkillBonusAdjust", "precisionDice", "mindComponent"].every((w) => read("TRG_CORE_API_REFERENCE.md").includes(w)));
ok("R4 the version", (() => { const [a, b, c] = JSON.parse(read("system.json")).version.split(".").map(Number); return a > 3 || b > 721 || c >= 49; })());

if (failures.length) { console.log(`verify-fixes-3721-49: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-49: OK — ${checks} checks.`);
