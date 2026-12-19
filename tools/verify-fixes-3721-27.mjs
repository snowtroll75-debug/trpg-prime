#!/usr/bin/env node
/**
 * verify-fixes-3721-27 — two repairs asked for by Graham on 7 December 2026:
 *   G a weapon in more than one group (R-0080; Echoes of Steel's Iron Fang, "Polearm/Spear": "Both")
 *   W a material's weight change reaches weapons (R-0081: "Yes please")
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

const G = await load("module", "weapon-groups.mjs");
const C = await load("module", "conditionals.mjs");
const P = await load("module", "proficiency-rules.mjs");
const F = await load("module", "fighter.mjs");
const feats = await load("module", "feats.mjs");
const aspect = await load("module", "divine-aspect.mjs");
const bow = await load("module", "bow-casting.mjs");
const melee = await load("module", "combat", "melee-ability.mjs");
const sheath = await load("module", "combat", "sheathed.mjs");
const unarmed = await load("module", "combat", "unarmed-profile.mjs");
const attack = await load("module", "combat", "attack.mjs");
const Q = await load("module", "item-quality.mjs");

/* G — the helper */
ok("G1 one group reads as it did; two, split on the stroke, lower-case, in the order printed", same(G.weaponGroupsOf("Sword"), ["sword"]) && same(G.weaponGroupsOf("Polearm/Spear"), ["polearm", "spear"]) && same(G.weaponGroupsOf(" Polearm / Spear "), ["polearm", "spear"]));
ok("G2 nothing, or only strokes, is no group; a group named twice is one", same(G.weaponGroupsOf(""), []) && same(G.weaponGroupsOf(null), []) && same(G.weaponGroupsOf(undefined), []) && same(G.weaponGroupsOf(" / "), []) && same(G.weaponGroupsOf("Spear/spear"), ["spear"]));
ok("G3 in a group, whatever its case; not in one it does not name; never in the empty group", G.inWeaponGroup("Polearm/Spear", "spear") && G.inWeaponGroup("Polearm/Spear", "POLEARM") && !G.inWeaponGroup("Polearm/Spear", "sword") && !G.inWeaponGroup("Polearm/Spear", "") && !G.inWeaponGroup("", "") && !G.inWeaponGroup("Sword", "word"));
ok("G4 in any of several", G.inAnyWeaponGroup("Polearm/Spear", ["sword", "spear"]) && !G.inAnyWeaponGroup("Polearm/Spear", ["sword", "axe"]) && !G.inAnyWeaponGroup("Polearm/Spear", []) && !G.inAnyWeaponGroup("", ["sword"]) && G.inAnyWeaponGroup("Sword", ["Sword"]));

/* G — conditionals: the attackGroups axis */
const cond = (groups) => C.normaliseConditional({ kind: "modifier", value: 1, type: "class", label: "t", scope: "t", auto: true, when: { checkTypes: ["attack"], attackGroups: groups } }, { id: "s", name: "s" }, 0, {});
ok("G5 a conditional for a group reaches a weapon in that group and another", C.matchesCheck(cond(["spear"]), { checkType: "attack", attackGroup: "polearm/spear" }) && C.matchesCheck(cond(["polearm"]), { checkType: "attack", attackGroup: "polearm/spear" }) && !C.matchesCheck(cond(["sword"]), { checkType: "attack", attackGroup: "polearm/spear" }) && C.matchesCheck(cond(["sword"]), { checkType: "attack", attackGroup: "sword" }) && !C.matchesCheck(cond(["spear"]), { checkType: "attack", attackGroup: "" }));
const notCond = C.normaliseConditional({ kind: "modifier", value: 1, type: "class", label: "t", scope: "t", auto: true, when: { checkTypes: ["attack"], not: { attackGroups: ["spear"] } } }, { id: "s", name: "s" }, 0, {});
ok("G6 and one that excludes a group excludes it", !C.matchesCheck(notCond, { checkType: "attack", attackGroup: "polearm/spear" }) && C.matchesCheck(notCond, { checkType: "attack", attackGroup: "polearm" }));

/* G — proficiency */
const profile = (extra = {}) => ({ weaponCategories: new Set(), weaponNames: new Set(), weaponGroups: new Set(), weaponCategoryAs: new Map(), weaponRules: [], classTypes: [], race: "", heritage: "", ...extra });
const fang = { type: "weapon", name: "Iron Fang", system: { group: "Polearm/Spear", category: "Martial", size: "large", traits: "AR 4, Brace" } };
const glaive = { type: "weapon", name: "Glaive", system: { group: "Polearm", category: "Martial", size: "large", traits: "Reach" } };
ok("G7 proficiency with either group covers a weapon in both, and says which", P.proficiencyOf(profile({ weaponGroups: new Set(["spear"]) }), fang).proficient === true && /spear group/.test(P.proficiencyOf(profile({ weaponGroups: new Set(["spear"]) }), fang).why) && P.proficiencyOf(profile({ weaponGroups: new Set(["polearm"]) }), fang).proficient === true && P.proficiencyOf(profile({ weaponGroups: new Set(["sword"]) }), fang).proficient !== true);
ok("G8 a weapon of one group is as it was, and is named as its item names it", P.proficiencyOf(profile({ weaponGroups: new Set(["polearm"]) }), glaive).proficient === true && /the Polearm group/.test(P.proficiencyOf(profile({ weaponGroups: new Set(["polearm"]) }), glaive).why) && P.proficiencyOf(profile({ weaponGroups: new Set(["spear"]) }), glaive).proficient !== true);
ok("G9 a group rule, and a group-and-size rule, reach it by either group", P.proficiencyOf(profile({ weaponRules: [{ kind: "group", value: "Spear" }] }), fang).proficient === true && P.proficiencyOf(profile({ weaponRules: [{ kind: "group", value: "Polearm" }] }), fang).proficient === true && P.proficiencyOf(profile({ weaponRules: [{ kind: "group", value: "Sword" }] }), fang).proficient !== true && P.proficiencyOf(profile({ weaponRules: [{ kind: "groupSize", groups: ["Spear"], maxSize: "large" }] }), fang).proficient === true && P.proficiencyOf(profile({ weaponRules: [{ kind: "groupSize", groups: ["Spear"], maxSize: "medium" }] }), fang).proficient !== true && P.proficiencyOf(profile({ weaponRules: [{ kind: "groupSize", groups: ["Knife", "Sword"], maxSize: "large" }] }), fang).proficient !== true);
ok("G10 a favoured-weapon rule that names a group reaches it by either", P.proficiencyOf(profile({ weaponRules: [{ kind: "favouredWeapon", value: "Spear" }] }), fang).proficient === true && P.proficiencyOf(profile({ weaponRules: [{ kind: "favouredWeapon", value: "Polearm" }] }), fang).proficient === true && P.proficiencyOf(profile({ weaponRules: [{ kind: "favouredWeapon", value: "Hammer" }] }), fang).proficient !== true);

/* G — the feats and features keyed to a group */
ok("G11 Weapon Exemplar: a weapon in two groups takes the better pick", F.weaponExemplarBonusFor(["Sword", "Spear"], 2, "Polearm/Spear") === 1 && F.weaponExemplarBonusFor(["Polearm", "Spear"], 2, "Polearm/Spear") === 2 && F.weaponExemplarBonusFor(["Sword"], 2, "Polearm/Spear") === 0 && F.weaponExemplarBonusFor(["Sword"], 2, "Sword") === 2 && F.weaponExemplarBonusFor(["Sword"], 2, "") === 0);
const favoured = [{ name: "A", system: { favouredWeapon: "Spear" } }];
ok("G12 a favoured group: the aspect's bonus and proficiency by either group", aspect.favouredWeaponSources(favoured, "Iron Fang", "Polearm/Spear").length === 1 && aspect.grantsProficiency(favoured, "Iron Fang", "Polearm/Spear") && aspect.favouredWeaponSources([{ name: "A", system: { favouredWeapon: "Polearm" } }], "Iron Fang", "Polearm/Spear").length === 1 && aspect.favouredWeaponSources([{ name: "A", system: { favouredWeapon: "Sword" } }], "Iron Fang", "Polearm/Spear").length === 0 && aspect.favouredWeaponSources(favoured, "Glaive", "Polearm").length === 0);
const bowItem = { name: "Bow Casting", flags: { "trg-prime": { creatureAbility: { derives: { bowCasting: { groups: ["bow"] } } } } } };
ok("G13 a declared bow-casting reaches a weapon whose groups include a bow", bow.bowCastingFor([bowItem], { system: { group: "Bow/Sling" } })?.source === "Bow Casting" && bow.bowCastingFor([bowItem], { system: { group: "Bow" } })?.source === "Bow Casting" && bow.bowCastingFor([bowItem], { system: { group: "Sling" } }) === null && bow.bowCastingFor([bowItem], { system: { group: "" } }) === null);
const ranged = { type: "feat", name: "R", flags: { "trg-prime": { rangedAbility: { attack: ["wisdom"], groups: ["sling"] } } } };
ok("G14 a declared ranged ability keyed to a group", melee.declaredRangedAbilities([ranged], { group: "Bow/Sling", traits: "" }).length === 1 && melee.declaredRangedAbilities([ranged], { group: "Sling", traits: "" }).length === 1 && melee.declaredRangedAbilities([ranged], { group: "Bow", traits: "" }).length === 0);
const sheathed = [{ type: "weapon", name: "Iron Fang", system: { group: "Polearm/Spear", equipped: false, quantity: 1 } }, { type: "weapon", name: "Dagger", system: { group: "Knife", equipped: false, quantity: 1 } }];
ok("G15 sheathed weapons of a group, and the groups that have one", same(sheath.sheathedWeapons(sheathed, "spear").map((w) => w.name), ["Iron Fang"]) && same(sheath.sheathedWeapons(sheathed, "Polearm").map((w) => w.name), ["Iron Fang"]) && same(sheath.sheathedWeapons(sheathed, "knife").map((w) => w.name), ["Dagger"]) && sheath.sheathedWeapons(sheathed, "sword").length === 0 && sheath.sheathedWeapons(sheathed).length === 2 && same(sheath.sheathedGroups(sheathed).sort(), ["knife", "polearm", "spear"]));
const carrier = [{ flags: { "trg-prime": { unarmedAbilityWeapons: { groups: ["Spear"] } } } }];
ok("G16 weapons that carry unarmed abilities, by group", unarmed.declaresUnarmedAbilities(carrier, { id: "x", name: "Iron Fang", system: { group: "Polearm/Spear" } }) && unarmed.declaresUnarmedAbilities(carrier, { id: "x", name: "Spear", system: { group: "Spear" } }) && !unarmed.declaresUnarmedAbilities(carrier, { id: "x", name: "Glaive", system: { group: "Polearm" } }));
ok("G17 The Bigger They Are, a sling's", attack.biggerTheyAreDamageBonus({ featNames: ["The Bigger They Are"], weaponGroup: "Sling/Club", targetSize: "huge" }) === attack.biggerTheyAreDamageBonus({ featNames: ["The Bigger They Are"], weaponGroup: "Sling", targetSize: "huge" }) && attack.biggerTheyAreDamageBonus({ featNames: ["The Bigger They Are"], weaponGroup: "Sling", targetSize: "huge" }) > 0 && attack.biggerTheyAreDamageBonus({ featNames: ["The Bigger They Are"], weaponGroup: "Club", targetSize: "huge" }) === 0);
const racial = feats.racialAttackBonuses;
const racialSrc = read("module", "feats.mjs");
ok("G18 a racial attack bonus keyed to groups reads each of the weapon's", /const groups = weaponGroupsOf\(weapon\.group\);/.test(racialSrc) && /if \(bonus\.groups && !bonus\.groups\.some\(\(g\) => groups\.includes\(g\)\)\) continue;/.test(racialSrc) && typeof racial === "function" && Array.isArray(racial([], { group: "Polearm/Spear", attackMode: "melee" })));

/* G — the Strike: every comparison goes through the helper */
const aw = read("module", "combat", "attack-workflow.mjs");
ok("G19 Weapon Focus, on the attack and in the preview, reads each group", (aw.match(/const theseGroups = weaponGroupsOf\(weaponData\.group\);/g) ?? []).length === 2 && (aw.match(/if \(group && theseGroups\.includes\(group\)\)/g) ?? []).length === 2);
ok("G20 Improved Critical, Weapon Mastery and Weapon Specialisation read each group", /inAnyWeaponGroup\(weaponData\.group, improvedCriticalGroups\)/.test(aw) && /inAnyWeaponGroup\(weapon\.system\?\.group, focusedGroups\)/.test(aw) && /inAnyWeaponGroup\(weaponData\.group, specGroups\)/.test(aw));
ok("G21 the Archer's bow, the bow's fumble and Skewering Strikes' spear", (aw.match(/inWeaponGroup\(weaponData\.group, "bow"\)/g) ?? []).length === 2 && /inWeaponGroup\(swung\.group, "bow"\)/.test(aw) && /inWeaponGroup\(weapon\?\.system\?\.group, "spear"\)/.test(aw));
ok("G22 no comparison of a weapon's group for equality is left in the Strike", !/\.group \?\? ""\)\.trim\(\)\.toLowerCase\(\) ===/.test(aw) && !/Groups\.includes\(String\(/.test(aw) && !/group === thisGroup/.test(aw));
const others = ["module/combat/sheathed.mjs", "module/combat/fumble-riders-workflow.mjs", "module/combat/unarmed-profile.mjs", "module/combat/action-feats-workflow.mjs", "module/combat/melee-ability.mjs", "module/bow-casting.mjs", "module/fighter.mjs", "module/divine-aspect.mjs", "module/proficiency-rules.mjs", "module/conditionals.mjs", "module/combat/attack.mjs", "module/feats.mjs"];
ok("G23 each file that asks the question imports the helper", others.every((f) => /from "\.{1,2}\/weapon-groups\.mjs";/.test(read(...f.split("/")))) && /from "\.\.\/weapon-groups\.mjs";/.test(aw));
ok("G24 the fumble's bow and Knife Fighter's knife", /if \(groups\.length\) return groups\.includes\("bow"\);/.test(read("module", "combat", "fumble-riders-workflow.mjs")) && /knife: equipped\.some\(\(w\) => inWeaponGroup\(w\.system\?\.group, "knife"\)\),/.test(read("module", "combat", "action-feats-workflow.mjs")));

/* W — a material's weight on a weapon */
const custom = (type, material, weight, extra = {}) => Q.computeFullCustomisation(type, { level: 1, price: 100, hp: 20, weight, category: type === "armour" ? "Heavy" : "heavy" }, { quality: "standard", material, traitKeys: [], ...extra });
ok("W1 a Mithril, Silver or Alchemical Silver weapon weighs half", custom("weapon", "mithril", 4).weight === 2 && custom("weapon", "silver", 3).weight === 1.5 && custom("weapon", "alchemicalSilver", 6).weight === 3);
ok("W2 a weapon of no material, or of one that prints no weight, weighs what it did", custom("weapon", "", 4).weight === 4 && custom("weapon", "adamantine", 4).weight === 4 && custom("weapon", "coldIron", 4).weight === 4);
ok("W3 Eaog's lighter weight stays armour's alone", custom("weapon", "eaog", 4).weight === 4 && custom("armour", "eaog", 40).weight === 20 && Q.computeWeaponModifiers("standard", "eaog").weightPercent === 0);
ok("W4 armour and shields are as they were", custom("armour", "mithril", 40).weight === 20 && custom("shield", "mithril", 10).weight === 5 && custom("armour", "", 40).weight === 40);
ok("W5 Lightweight's pound comes off after the material's share", Q.computeWeaponModifiers("expert", "mithril", ["lightweight"]).weightDelta === -1 && Q.computeWeaponModifiers("expert", "mithril", ["lightweight"]).weightPercent === -50 && custom("weapon", "mithril", 4, { quality: "expert", traitKeys: ["lightweight"] }).weight === 1);
const api = await load("module", "module-api.mjs");
api.registerMaterial("tHeavy", { label: "T Heavy", levelDelta: 1, appliesTo: ["weapon"], weightPercent: 25 }, "t");
ok("W6 a module's material is read the same way, heavier as well as lighter", custom("weapon", "tHeavy", 4).weight === 5 && Q.computeWeaponModifiers("standard", "tHeavy").weightPercent === 25);
ok("W7 nothing else of a weapon's modifiers changed", (() => { const m = Q.computeWeaponModifiers("standard", "mithril"); return m.extraDice === 0 && m.damageBonusPerDie === 0 && m.fumbleDCDelta === 0 && m.weightDelta === 0 && same(m.grantedTraits, ["Keen"]) && m.countsAsSilver === true; })());

/* R — the record */
ok("R1 the repair log records both", /## R-0080 — A weapon in more than one group/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## R-0081 — A material's weight did not reach weapons/.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the API reference says a weapon's group may name several", /## Added in 3\.721\.27/.test(read("TRG_CORE_API_REFERENCE.md")) && /Polearm\/Spear/.test(read("TRG_CORE_API_REFERENCE.md")));
ok("R3 the release notes and the changelog say so", /`module\/weapon-groups\.mjs` \(`weaponGroupsOf`/.test(read("Reports/release-notes-3.721.27.md")) && /weightPercent/.test(read("Reports/release-notes-3.721.27.md")) && /## 3\.721\.27 — 7 December 2026/.test(read("CHANGELOG.md")));
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.27 or later, in both files", atLeast(system.version, "3.721.27") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-27: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-27: OK — ${checks} checks.\n`);
