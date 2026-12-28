#!/usr/bin/env node
/**
 * verify-fixes-3721-111 — R-0185: "+1 base" is the weapon's whole base damage,
 * for BAB and for a critical. Graham, 28 December 2026 (the greatsword). A
 * creature's critical too; a spell's own damage by its Base Damage.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const at = await import("../module/combat/attack.mjs");
const { weaponDamageFormula } = await import("../module/creature-area.mjs");
const f = at.buildWeaponDamageFormula;

eq("A1 a greatsword by BAB: 2d6, 4d6 from 6, 6d6 from 12, 8d6 from 18, 10d6 from 24", [0, 5, 6, 11, 12, 18, 24].map((bab) => f("2d6", { bab })), ["2d6", "2d6", "4d6", "4d6", "6d6", "8d6", "10d6"]);
eq("A2 at BAB +6 a minor critical adds 2d6, a serious 4d6, a deadly 6d6", ["minor", "serious", "deadly"].map((critical) => f("2d6", { bab: 6, critical })), ["6d6", "8d6", "10d6"]);
eq("A3 the book's Tharngar: 1d8, 2d8 in all, and 2d8 more for a serious critical", [f("1d8", { bab: 6 }), f("1d8", { bab: 6, critical: "serious" })], ["2d8", "4d8"]);
eq("A4 a flat part of the weapon's damage is not multiplied", f("2d6+1", { bab: 6, critical: "minor" }), "6d6+1");
eq("B1 a creature's printed Strike keeps one die for each step", [at.baseDamageDice("4d6", { flags: { "trg-prime": { statBlockWeapon: true } } }), f("4d6+3", { bab: 14, baseDice: 1 }), f("4d6+3", { bab: 14, critical: "minor", baseDice: 1 })], [1, "6d6+3", "7d6+3"]);
eq("B2 any other weapon's base is its own dice", [at.baseDamageDice("2d6", { flags: {} }), at.baseDamageDice("3d10"), at.baseDamageDice("d8"), at.baseDamageDice("")], [2, 3, 1, 1]);
eq("B3 an extra die is one die: a greatsword with one, at BAB +6", f("3d6", { bab: 6, baseDice: 2 }), "5d6");
eq("B4 an adamantine greatsword's too", f("2d6", { bab: 6, material: "adamantine" }), "5d6");
eq("C1 the critical's dice are precision still: none, and half", [at.criticalPrecisionDice("serious", { baseDice: 2 }), at.criticalPrecisionDice("serious", { baseDice: 2, immune: true }), at.criticalPrecisionDice("minor", { baseDice: 2, resisted: true }), at.criticalPrecisionDice("minor")], [4, 0, 1, 1]);
eq("C2 dice already counted are taken as given", f("2d6", { bab: 6, critical: "serious", criticalDice: 0 }), "4d6");
eq("C3 a flat replacement takes the critical dice it is given, singly by default", at.flatReplacementFormula("6d6", { critical: "minor" }), "7d6");
eq("C4 quality counts the dice that are rolled", [at.weaponQualityDamageBonus("2d6", { bab: 6, critical: "minor", quality: "expert" }), Number(f("2d6", { bab: 6, critical: "minor", quality: "expert" }).split("+")[1] ?? 0)].map((n, _, all) => n === all[0] && n > 0 && n % 6 === 0), [true, true]);
eq("C5 Quick Damage: 2d6 and two more dice's worth of the table", f("2d6", { bab: 6, quickDamage: true }), "2d6+8");
eq("D1 the blow an area or a fumble deals is reckoned alike", [weaponDamageFormula({ system: { damage: "2d6" } }, { bab: 6, strength: 3 }), weaponDamageFormula({ system: { damage: "4d6+3" }, flags: { "trg-prime": { statBlockWeapon: true } } }, { bab: 14 }), weaponDamageFormula({ system: { damage: "1d8" } }, { bab: 6, extraDice: 1 })], ["4d6+3", "6d6+3", "3d8"]);

const printed = (damage, bab) => at.criticalBaseDice(damage, { flags: { "trg-prime": { statBlockWeapon: true } } }, bab);
eq("B5 a printed Strike's critical adds its base: Fire Giant 2, Reaver 2, Bugbear 2, Werebear's bite 2, a 1d8 Strike 1 at any BAB", [printed("4d6+3", 14), printed("5d8+10", 20), printed("2d6", 2), printed("2d10", 4), printed("1d8", 0), printed("1d8", 20)], [2, 2, 2, 2, 1, 1]);
eq("B6 a total that does not divide is rounded down: Titan 4d20, Athach 3d10", [printed("2d20", 15), printed("2d10", 9)], [1, 1]);
eq("B7 any other weapon's critical adds its own dice", at.criticalBaseDice("2d6", { flags: {} }, 14), 2);
const SR = await import("../module/magic/strike-riders.mjs");
const arrow = (extra) => SR.damageReplacement([SR.normaliseStrikeRider({ label: "Spirit Arrow", dice: "6d6", damageType: "piercing", scope: "ranged", replacesDamage: true, flat: true, ...extra })], { attackMode: "missile", name: "Longbow" })?.baseDamage;
eq("C6 a spell's damage in the weapon's place carries its Base Damage, or that it has none", [arrow({ baseDamage: "1d6" }), arrow({ baseDamage: "" }), arrow({}) ?? "unsaid"], ["1d6", "", "unsaid"]);
ok("C7 the cast hands it over", read("module", "magic", "spell-effects.mjs").includes('...(effect.replacesDamage ? { baseDamage: String(spell.system?.baseDamage ?? "") } : {}),'));

const w = read("module", "combat", "attack-workflow.mjs");
ok("E1 the Strike asks whose base it is", w.includes("const diceInBase = replacedBase ?? (ownBase ? baseDamageDice(weaponData.damage, weapon) : baseDamageDice(damageOverride));") && w.includes("let ownBase = !damageOverride || extraDiceOnly;"));
ok("E2 damage put in the weapon's place is its own base: a rider's, trained fists'", /damageOverride = replacing\.dice;\n\s*ownBase = false;/.test(w) && w.includes("replacedBase = replacing.baseDamage === undefined ? 1 : replacing.baseDamage ? baseDamageDice(replacing.baseDamage) : 0;") && /damageOverride = unarmed\.damage;\n\s*ownBase = false;/.test(w));
ok("E3 an extra die leaves the base alone", w.includes("extraDiceOnly: !stoneFist?.damage,"));
ok("E4 the critical, the roll and the quality bonus are all told", w.includes("resisted: precisionResisted, baseDice: diceInCritical") && w.includes("? criticalBaseDice(weaponData.damage, weapon, Number(actor?.system?.combat?.bab?.total ?? 0))") && w.includes("    baseDice: diceInBase,\n    // QUICK DAMAGE") && w.includes("criticalDice: critDiceKept, baseDice: diceInBase,"));
ok("E5 the card counts the same dice", w.includes("bonusDamageDice(Number(system.combat?.bab?.total ?? 0)) * diceInBase;") && w.includes('?? 0) * diceInCritical;\n    if (critDiceFull'));

ok("E6 the attack card says the base damage, not a number of dice", w.split("criticalBaseWord(outcome.critical.bonusDice)").length === 3 && !w.includes("bonusDice} bonus damage dice"));

{
  const v = (s) => { const [a, b, c] = String(s).split(".").map(Number); return a * 1e6 + b * 1e3 + c; };
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.111 or later, in both places", v(sys.version) >= v("3.721.111") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.111/.test(read("CHANGELOG.md")) && /R-0185/.test(read("Reports", "release-notes-3.721.111.md")) && /## R-0185/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}
if (failures.length) { console.log(`verify-fixes-3721-111: ${checks} checks — ${failures.length} FAILED`); for (const x of failures) console.log(`  ✗ ${x}`); process.exit(1); }
console.log(`verify-fixes-3721-111: ${checks} checks — all green.`);
process.exit(0);
