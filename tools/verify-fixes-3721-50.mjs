#!/usr/bin/env node
/**
 * verify-fixes-3721-50 — the seams Dreams & Shadows Block 5 needs (R-0111;
 * Graham's rulings of 13 December 2026):
 *   D7   a feature replaces its class's columns (the Undying table; Q1, Q2)
 *   D9   a paid tickbox: a conditional's `cost: { pp }` (Undying's Charisma; Q3)
 *   D10  a feature grants proficiency (Undying's martial weapons)
 *   D11  a weapon's own damage ability (Metamorphosis' Charisma)
 *   E5   the Resonance suppressor is told the trigger and the cast (Wild Psion; Q6)
 *   D12  a physical ability score chosen at the cast (Body)
 *   D13  a spell bonus sized by the caster's ability score (Precognition)
 *   D14  a cast cost modifier may add PP (Psychic Surge 18)
 *   D15  two modules' Use buttons of the same name, picked by class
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
const PO = await mod("progression-override.mjs");
const CP = await mod("class-progression.mjs");
const COND = await mod("conditionals.mjs");
const CC = await mod("dice", "conditional-costs.mjs");
const PR = await mod("proficiency-rules.mjs");
const MA = await mod("combat", "melee-ability.mjs");

/* P — D7, the progression override */
{
  const rows = Array.from({ length: 20 }, (_, i) => ({ level: i + 1, bab: Math.floor((i + 1) / 2), bdb: Math.floor((i + 1) / 2), fortitude: i + 3, reflex: i, will: i + 6, casterLevel: i + 1, pp: 4 * (i + 1), bsb: i + 1 }));
  const mindweaver = { name: "Mindweaver", system: { progression: rows, hitPoints: 6, skillPoints: 4 } };
  const undying = { type: "ability", name: "Undying", system: {}, flags: { "trg-prime": { progressionOverride: { class: "Mindweaver", label: "Undying", rows: [{ level: 1, bab: 0, bdb: 0, pp: 3, bsb: 0 }, { level: 3, bab: 2, bdb: 2, pp: 9, bsb: 2 }] } } } };
  const o = PO.declaredProgressionOverride([undying], "Mindweaver");
  eq("P1 the override is read for its class only", [o?.label, PO.declaredProgressionOverride([undying], "Nightblade"), PO.declaredProgressionOverride([{ ...undying, system: { active: false } }], "Mindweaver")], ["Undying", null, null]);
  const at3 = PO.applyProgressionOverride(CP.resolveClassProgression(mindweaver, 3), o, 3);
  eq("P2 the columns it names replace the class's; the rest are the class's (Q1: Caster Level stays)", [at3.bab, at3.bdb, at3.pp, at3.bsb, at3.casterLevel, at3.fortitude, at3.will, at3.overriddenBy], [2, 2, 9, 2, 3, 5, 8, { label: "Undying", columns: ["bab", "bdb", "pp", "bsb"] }]);
  eq("P3 past the last row, the highest below", PO.overrideRow(o.rows, 5).level, 3);
  eq("P4 nothing declared reads as before", PO.applyProgressionOverride(CP.resolveClassProgression(mindweaver, 3), null, 3).bab, 1);
  const cd = read("module", "class-derive.mjs");
  ok("P5 applied where the class's row is resolved, before class magic", /system\.progression = resolveClassProgression\([\s\S]{0,120}\);\s*\/\/ A FEATURE THAT REPLACES[\s\S]{0,200}const override = declaredProgressionOverride\(actor\?\.items \?\? \[\], classItem\?\.name \?\? ""\);\s*if \(override && system\.progression\) system\.progression = applyProgressionOverride\(system\.progression, override, system\.identity\?\.level \?\? 1\);\s*\}[\s\S]{0,600}applyClassMagic\(/.test(cd));
}

/* C — D9, a paid tickbox */
{
  const raw = { kind: "modifier", valueFrom: "charisma-strength", type: "untyped", label: "Undying Training: Charisma in place of Strength (1 PP)", auto: true, cost: { pp: 1 }, when: { checkTypes: ["skill"], subjects: ["athletics"] } };
  const entry = COND.normaliseConditional(raw, { name: "Undying" }, 0, { strength: 0, charisma: 3 });
  eq("C1 a paid row is read, valued and never automatic", [entry.cost, entry.value, entry.auto], [{ pp: 1 }, 3, false]);
  eq("C2 no cost, no change", [COND.conditionalCost({}), COND.conditionalCost({ cost: { pp: 0 } }), COND.normaliseConditional({ kind: "modifier", value: 1, type: "circumstance", label: "Plain", auto: true, when: { checkTypes: ["skill"] } }, { name: "X" }, 0, {})?.auto], [null, null, true]);
  const rows = [{ id: "a", kind: "modifier", label: "A", value: 3, type: "untyped", cost: { pp: 1 } }, { id: "b", kind: "modifier", label: "B", value: 2, type: "untyped", cost: { pp: 1 } }, { id: "c", kind: "modifier", label: "C", value: 1, type: "circumstance" }];
  const one = COND.applyConditionalSelections(rows, ["a", "b", "c"], { pp: 1 });
  eq("C3 taken while the PP last, the rest refused, unpaid rows unaffected", [one.modifiers.map((m) => m.label), one.paid, one.refused], [["A", "C"], 1, [{ label: "B", pp: 1 }]]);
  eq("C4 a caller that passes no budget takes them all", COND.applyConditionalSelections(rows, ["a", "b"]).paid, 2);
  let updated = null;
  const actor = { system: { resources: { pp: { value: 4 } } }, update: async (u) => { updated = u; } };
  await CC.payConditionalCosts(actor, { paid: 1, refused: [] });
  eq("C5 paid from the pool", [CC.ppAvailable(actor), updated], [4, { "system.resources.pp.value": 3 }]);
  const dlg = read("module", "apps", "check-dialog.mjs");
  const off = read("module", "dice", "offered-conditionals.mjs");
  ok("C6 the check dialog pays before the roll", /const selection = applyConditionalSelections\(conditionals, tickedConditionals, \{ pp: ppAvailable\(actor\) \}\);\s*await payConditionalCosts\(actor, selection\);\s*modifiers\.push\(\.\.\.selection\.modifiers\);/.test(dlg));
  ok("C7 and so does the pre-roll prompt", /const taken = applyConditionalSelections\(rows, ids, \{ pp: ppAvailable\(check\.actor\) \}\);\s*await payConditionalCosts\(check\.actor, taken\);\s*check\.modifiers\.push\(\.\.\.taken\.modifiers\);/.test(off));
}

/* F — D10, a feature's proficiency */
{
  const g = PR.declaredProficiencyGrants([
    { type: "ability", name: "Undying Training", system: {}, flags: { "trg-prime": { proficiencyGrant: { weaponCategories: ["Martial"] } } } },
    { type: "ability", name: "Off", system: { active: false }, flags: { "trg-prime": { proficiencyGrant: { weaponCategories: ["Exotic"] } } } },
    { name: "Gone", disabled: true, flags: { "trg-prime": { proficiencyGrant: { armourCategories: ["Heavy"] } } } }
  ]);
  eq("F1 declared on a live feature; inactive and disabled ones ignored", g.map((x) => [x.label, x.weaponCategories]), [["Undying Training", ["Martial"]]]);
  const mk = (items) => ({ items, appliedEffects: [], effects: [], system: {} });
  const base = PR.proficiencyProfile(mk([]));
  const withIt = PR.proficiencyProfile(mk([{ type: "ability", name: "Undying Training", system: {}, flags: { "trg-prime": { proficiencyGrant: { weaponCategories: ["Martial"] } } } }]));
  eq("F2 it reaches the profile", [base.weaponCategories.has("Martial"), withIt.weaponCategories.has("Martial"), withIt.sources.some((s) => s.label === "Undying Training")], [false, true, true]);
}

/* D — D11, a weapon's damage ability */
{
  const attrs = { strength: { total: 2 }, charisma: { total: 4 }, dexterity: { total: 1 } };
  eq("D1 the weapon's own ability, higher or lower", [MA.weaponDamageAbility({ name: "Claw", flags: { "trg-prime": { damageAbility: "charisma" } } }, attrs)?.value, MA.weaponDamageAbility({ name: "Claw", flags: { "trg-prime": { damageAbility: "dexterity" } } }, attrs)?.value, MA.weaponDamageAbility({ name: "Sword" }, attrs), MA.weaponDamageAbility({ flags: { "trg-prime": { damageAbility: "luck" } } }, attrs)], [4, 1, null, null]);
  const aw = read("module", "combat", "attack-workflow.mjs");
  ok("D2 the damage step reads it first, before the declared \"may\" abilities", /declaredDamageAbility = weaponDamageAbility\(weapon, system\.attributes \?\? \{\}\);\s*const declared = declaredDamageAbility \? \[\] : declaredMeleeAbilities\(/.test(aw));
}

/* E — E5, the suppressor's context */
{
  const cw = read("module", "magic", "cast-workflow.mjs");
  ok("E1 the suppressor is told the trigger, the PP and the cast", /const suppressed = await resonanceSuppressedBy\(\{\s*actor, reason, trigger: String\(trigger \?\? ""\),\s*pp: Math\.trunc\(Number\(modifiers\?\.pp \?\? 0\)\) \|\| 0,\s*cast: modifiers\?\.cast \?\? null,\s*highMagic: Boolean\(modifiers\?\.highMagic\)\s*\}\);/.test(cw));
  eq("E2 both Chaos results say so", (cw.match(/rollResonanceEvent\(actor, \{ reason: "Chaos on the casting check", modifiers: resonanceContext, trigger: "chaos" \}\)/g) ?? []).length, 2);
  ok("E3 and the context still carries the PP and the cast", /const resonanceContext = \{[\s\S]{0,300}pp: totalPP,[\s\S]{0,900}cast: castFactsOf\(\{/.test(cw));
}

/* A — D12 and D13, the ability-score bonuses */
{
  const SC = await mod("magic", "slot-choice.mjs");
  const SB = await mod("magic", "scaled-bonus.mjs");
  eq("A1b Body's prompt asks for an ability score, not a save (live, 14 Dec)", SC.slotChoiceWords("physical"), { question: "Which ability score?", noun: "the target's physical ability scores", confirm: "Enhance", single: "ability score" });
  eq("A1 Body's list: Strength, Dexterity, Constitution; Mind's stays Wits'", [SC.normaliseSlotChoice({ kind: "bonus", chooseFrom: "physical", value: 1 })?.options, SC.normaliseSlotChoice({ kind: "bonus", chooseFrom: "mental", value: 1 })?.options],
    [["strength", "dexterity", "constitution"], ["intelligence", "wisdom", "charisma"]]);
  eq("A2 Charisma × 5; a row without valueFrom keeps its value; an unknown ability refused", [SB.scaledBonusValue({ valueFrom: { ability: "charisma", times: 5 } }, { charisma: { total: 3 } }), SB.scaledBonusValue({ value: 2 }, { charisma: { total: 3 } }), SB.bonusScaling({ valueFrom: { ability: "luck", times: 5 } }), SB.scaledBonusValue({ valueFrom: { ability: "charisma" } }, { charisma: { total: -1 } })],
    [15, 2, null, -1]);
  const se = read("module", "magic", "spell-effects.mjs");
  ok("A3 the bonus applier reads it, warped as any bonus", /const value = warpedBonusValue\(scaledBonusValue\(effect, caster\?\.system\?\.attributes \?\? \{\}\), warpBonus, warpBonusMax\);/.test(se));
}

/* B — D14, a surcharge */
{
  const MM = await mod("magic", "module-metamagic-workflow.mjs");
  eq("B1 a surcharge adds to the discounted price and names itself", MM.withSurcharge({ payable: 2, reduction: 1, labels: ["Hex Mastery"] }, 3, ["Psychic Surge +3 PP"], ["x"]),
    { payable: 5, reduction: 1, labels: ["Hex Mastery", "Psychic Surge +3 PP"], surcharge: 3, lines: ["x"] });
  eq("B2 none, or a negative, adds nothing", [MM.withSurcharge({ payable: 2, reduction: 0, labels: [] }, 0).payable, MM.withSurcharge({ payable: 2, reduction: 0, labels: [] }, -4).payable], [2, 2]);
  const src = read("module", "magic", "module-metamagic-workflow.mjs");
  ok("B3 the cost modifiers' positive deltas are collected and added", /if \(delta > 0\) \{ surcharge \+= delta;/.test(src) && /return withSurcharge\(base, surcharge, surchargeLabels, lines\);/.test(src));
}

/* C — D15, two modules, one name */
{
  const API = await mod("module-api.mjs");
  const warmage = { hint: "W", use: () => "warmage", sourceClass: "" };
  const night = { hint: "N", use: () => "nightblade", sourceClass: "Nightblade" };
  const merged = API.mergeFeatAutomation(warmage, night);
  eq("C1 the Nightblade's item gets the Nightblade's entry; any other the undeclared one", [merged.use(null, { system: { sourceClass: "Nightblade" } }), merged.use(null, { system: { sourceClass: "Warmage" } }), merged.use(null, null)], ["nightblade", "warmage", "warmage"]);
  eq("C2 both hints kept; a third merged in", [merged.hint, API.mergeFeatAutomation(merged, { hint: "X", use: () => "x", sourceClass: "Mindweaver" }).variants.length], ["W / N", 3]);
  eq("C3 none undeclared: the last registered", API.pickFeatAutomationVariant([{ sourceClass: "A", use: 1 }, { sourceClass: "B", use: 2 }], { system: { sourceClass: "C" } }).use, 2);
  const src = read("module", "module-api.mjs");
  const wf = read("module", "module-api-workflow.mjs");
  ok("C4 a second registration merges instead of replacing, and a merged entry replaces a flushed one", /registry\.featAutomation\.set\(key, existing \? mergeFeatAutomation\(existing, incoming\) : (incoming|\(incoming\.passive \? \{ \.\.\.incoming, variants: \[incoming\] \} : incoming\))\);/.test(src) /* re-scoped at 3.721.74: a lone passive entry keeps its variant (R-0127) */ && /if \(FEAT_AUTOMATION\[key\]\?\.module && entry\.variants\) FEAT_AUTOMATION\[key\] =/.test(wf));
}

/* R — records */
ok("R1 repair log", /## R-0111 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 notes", ["progressionOverride", "cost: { pp", "proficiencyGrant", "damageAbility", "trigger", "chooseFrom: \"physical\"", "valueFrom", "surcharge", "sourceClass"].every((w) => read("Reports/release-notes-3.721.50.md").includes(w)));
ok("R3 API reference", ["progressionOverride", "proficiencyGrant", "damageAbility", "cost: { pp", "chooseFrom: \"physical\"", "valueFrom", "surcharge", "sourceClass"].every((w) => read("TRG_CORE_API_REFERENCE.md").includes(w)));
ok("R4 the version", (() => { const [a, b, c] = JSON.parse(read("system.json")).version.split(".").map(Number); return a > 3 || b > 721 || c >= 50; })());

if (failures.length) { console.log(`verify-fixes-3721-50: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-50: OK — ${checks} checks.`);
