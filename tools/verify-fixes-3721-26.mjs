#!/usr/bin/env node
/**
 * verify-fixes-3721-26 — gear a table prints (R-0079; Graham, 7 December 2026: "Yes please"):
 *   D an armour's DR against one damage type: on the item, and from its material
 *   H a material that multiplies a shield's HP alone
 *   A Armour Rending a weapon's material adds
 *   V a shield's own Versatile bash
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

const api = await load("module", "module-api.mjs");
const Q = await load("module", "item-quality.mjs");
const items = await load("module", "items.mjs");
const bash = await load("module", "combat", "shield-bash.mjs");

const before = api.registrationProblems().length;
api.registerMaterial("tHornstone", { label: "T Hornstone", levelDelta: 2, appliesTo: ["weapon", "armour", "shield"], armourDrByType: { Bludgeoning: 1, fire: "2", cold: 0, slashing: -1, "": 3, piercing: 1.9 } }, "t");
api.registerMaterial("tGiantbone", { label: "T Giantbone", levelDelta: 2, appliesTo: ["weapon", "armour", "shield"], shieldHpMultiplier: 2, weaponArmourRending: 1 }, "t");
api.registerMaterial("tPlain", { label: "T Plain", levelDelta: 1, appliesTo: ["weapon", "armour", "shield"] }, "t");
ok("0 the three test materials register with no problem", api.registrationProblems().length === before && Q.materialOf("tHornstone")?.label === "T Hornstone");

/* D — typed DR */
ok("D1 a declaration is cleaned: lower-case keys, whole numbers above zero, nothing else",
  same(Q.typedDR({ Bludgeoning: 2, fire: "1", cold: 0, slashing: -1, "": 3, piercing: 1.9, acid: "x" }), { bludgeoning: 2, fire: 1, piercing: 1 }));
ok("D2 what is not a plain object declares nothing", same(Q.typedDR(null), {}) && same(Q.typedDR("bludgeoning"), {}) && same(Q.typedDR([3, 2]), {}) && same(Q.typedDR(undefined), {}));
const armour = (extra = {}, flags = {}) => ({ type: "armour", flags, system: { dr: 5, quality: "standard", material: "", superiorTraits: "", category: "Heavy", ...extra } });
ok("D3 an armour's own typed DR is added against that type and no other, and not to its plain DR",
  items.effectiveArmourDR(armour({}, { "trg-prime": { drByType: { bludgeoning: 2 } } }), "bludgeoning") === 7
  && items.effectiveArmourDR(armour({}, { "trg-prime": { drByType: { bludgeoning: 2 } } }), "slashing") === 5
  && items.effectiveArmourDR(armour({}, { "trg-prime": { drByType: { bludgeoning: 2 } } })) === 5);
ok("D4 an armour that declares nothing is as it was", items.effectiveArmourDR(armour(), "bludgeoning") === 5 && items.effectiveArmourDR(armour({}, { "trg-prime": {} }), "fire") === 5 && items.effectiveArmourDR(armour()) === 5);
ok("D5 the damage type is matched whatever its case; a bad figure adds nothing",
  items.effectiveArmourDR(armour({}, { "trg-prime": { drByType: { Fire: 1 } } }), "fire") === 6
  && items.effectiveArmourDR(armour({}, { "trg-prime": { drByType: { fire: 1 } } }), "Fire") === 6
  && items.effectiveArmourDR(armour({}, { "trg-prime": { drByType: { fire: -3 } } }), "fire") === 5);
ok("D6 it adds to a superior trait's and a material's against the same type",
  items.effectiveArmourDR(armour({ superiorTraits: "cushioned", material: "tHornstone" }, { "trg-prime": { drByType: { bludgeoning: 2 } } }), "bludgeoning") === 9
  && items.effectiveArmourDR(armour({ superiorTraits: "cushioned" }, { "trg-prime": { drByType: { bludgeoning: 2 } } }), "bludgeoning") === 8);
ok("D7 a material's typed DR reaches armour made of it, cleaned, in the typed pool",
  same(Q.computeArmourModifiers("standard", "tHornstone", [], { category: "Heavy" }).drByType, { bludgeoning: 1, fire: 2, piercing: 1 })
  && Q.computeArmourModifiers("standard", "tHornstone", [], { category: "Heavy" }).drBonus === 0
  && items.effectiveArmourDR(armour({ material: "tHornstone" }), "bludgeoning") === 6 && items.effectiveArmourDR(armour({ material: "tHornstone" }), "slashing") === 5);
ok("D7a it adds to a superior trait's against the same type, in the one pool", Q.computeArmourModifiers("standard", "tHornstone", ["cushioned"], { category: "Heavy" }).drByType.bludgeoning === 2 && Q.computeArmourModifiers("standard", "tHornstone", ["flameResistant"], { category: "Heavy" }).drByType.fire === 3);
ok("D8 a material that declares none, and the core's own, give none", same(Q.computeArmourModifiers("standard", "tPlain", [], { category: "Heavy" }).drByType, {}) && same(Q.computeArmourModifiers("standard", "adamantine", [], { category: "Heavy" }).drByType, {}) && same(Q.computeArmourModifiers("standard", "", [], { category: "Heavy" }).drByType, {}));
ok("D9 it is armour's alone: a shield of the material gains no DR from it", Q.computeShieldModifiers("standard", "tHornstone", [], { category: "heavy" }).drBonus === 0);
ok("D10 the item's level is untouched by its own typed DR (a superior trait raises it; this does not)", Q.computeEffectiveLevel(3, "standard", "", []) === 3 && Q.computeEffectiveLevel(3, "standard", "", ["cushioned"]) === 4 && (() => { const src = read("module", "item-quality.mjs"); const from = src.indexOf("export function computeEffectiveLevel"), to = src.indexOf("export function computeCustomisedPrice"); return from > 0 && to > from && /const traitDelta = traitKeys\.length;/.test(src.slice(from, to)) && !/drByType/.test(src.slice(from, to)); })());

/* H — a shield's HP alone */
ok("H1 the multiplier is read for a shield", Q.computeShieldModifiers("standard", "tGiantbone", [], { category: "heavy" }).hpMultiplier === 2 && Q.computeItemHP(20, Q.computeShieldModifiers("standard", "tGiantbone", [], { category: "heavy" })) === 40);
ok("H2 and not for armour of the same material", Q.computeArmourModifiers("standard", "tGiantbone", [], { category: "Heavy" }).hpMultiplier === 1);
ok("H3 it multiplies with quality's own", Q.computeShieldModifiers("expert", "tGiantbone", [], { category: "heavy" }).hpMultiplier === 4);
ok("H4 a material without it, and the core's own, are as they were", Q.computeShieldModifiers("standard", "tPlain", [], { category: "heavy" }).hpMultiplier === 1 && Q.computeShieldModifiers("standard", "adamantine", [], { category: "heavy" }).hpMultiplier === 2 && Q.computeArmourModifiers("standard", "adamantine", [], { category: "Heavy" }).hpMultiplier === 2);
ok("H5 the whole customisation carries it to the shield's HP", Q.computeFullCustomisation("shield", { level: 1, price: 100, hp: 25, weight: 20, category: "heavy" }, { quality: "standard", material: "tGiantbone", traitKeys: [] }).hpMax === 50 && Q.computeFullCustomisation("armour", { level: 1, price: 100, hp: 25, weight: 20, category: "Heavy" }, { quality: "standard", material: "tGiantbone", traitKeys: [] }).hpMax === 25);

/* A — a material's Armour Rending */
ok("A1 the material's figure, a whole number above zero", Q.materialArmourRending("tGiantbone") === 1 && Q.materialArmourRending("tPlain") === 0 && Q.materialArmourRending("") === 0 && Q.materialArmourRending("adamantine") === 0 && Q.materialArmourRending("nothing") === 0);
api.registerMaterial("tBadAR", { label: "T Bad", appliesTo: ["weapon"], weaponArmourRending: -2 }, "t");
api.registerMaterial("tFracAR", { label: "T Frac", appliesTo: ["weapon"], weaponArmourRending: "2.7" }, "t");
ok("A2 a bad figure adds nothing; a fraction is cut down", Q.materialArmourRending("tBadAR") === 0 && Q.materialArmourRending("tFracAR") === 2);
const attackSrc = read("module", "combat", "attack-workflow.mjs");
ok("A3 a Strike adds it to the weapon's own AR after quality, beside ammunition's and a declared rending",
  /const arValue = combinedArmourRending\(\n(\s+\/\/ [^\n]+\n)+\s+armourRendingValue\(weaponData\.traits, weaponData\.quality \|\| "standard"\) \+ materialArmourRending\(weaponData\.material\),\n\s+ammo\n\s+\) \+ Math\.max\(0, Number\(declaredRending\) \|\| 0\);/.test(attackSrc));
ok("A4 it is imported where it is used", /import \{ [^}]*\bmaterialArmourRending\b[^}]* \} from "\.\.\/item-quality\.mjs";/.test(attackSrc));
ok("A5 the material grants no trait for it: a weapon's printed AR is not replaced", same(Q.materialGrantedWeaponTraits({ material: "tGiantbone" }), []));

/* V — a shield's Versatile bash */
const shield = (extra = {}) => ({ shieldBashDamage: "1d4", shieldBashDamageType: "bludgeoning", category: "light", quality: "standard", material: "", superiorTraits: "", ...extra });
ok("V1 a shield that declares nothing bashes as it did", same(bash.shieldBashProfile(shield()), { damage: "1d4", types: ["bludgeoning"], boss: 0, spikes: false, versatile: "" }) && same(bash.shieldBashProfile(shield(), {}).types, ["bludgeoning"]));
ok("V2 a declared type is a second choice", same(bash.shieldBashProfile(shield(), { versatile: "slashing" }).types, ["bludgeoning", "slashing"]) && bash.shieldBashProfile(shield(), { versatile: " Slashing " }).versatile === "slashing");
ok("V3 the shield's own type again, or a word that is no weapon damage type, adds nothing", same(bash.shieldBashProfile(shield(), { versatile: "bludgeoning" }).types, ["bludgeoning"]) && same(bash.shieldBashProfile(shield(), { versatile: "fire" }).types, ["bludgeoning"]) && bash.shieldBashProfile(shield(), { versatile: "fire" }).versatile === "" && same(bash.shieldBashProfile(shield(), { versatile: null }).types, ["bludgeoning"]));
ok("V4 beside Spikes it is a third choice; where Spikes already gives it, it is not repeated",
  same(bash.shieldBashProfile(shield({ quality: "expert", superiorTraits: "spikes" }), { versatile: "slashing" }).types, ["bludgeoning", "piercing", "slashing"])
  && same(bash.shieldBashProfile(shield({ quality: "expert", superiorTraits: "spikes" }), { versatile: "piercing" }).types, ["bludgeoning", "piercing"])
  && bash.shieldBashProfile(shield({ quality: "expert", superiorTraits: "spikes" })).spikes === true);
ok("V5 the damage die is untouched by it", bash.shieldBashProfile(shield(), { versatile: "slashing" }).damage === "1d4" && bash.shieldBashProfile(shield({ quality: "expert", superiorTraits: "boss" }), { versatile: "slashing" }).damage === bash.shieldBashProfile(shield({ quality: "expert", superiorTraits: "boss" })).damage);
const bashSrc = read("module", "combat", "shield-bash.mjs");
ok("V6 the roll reads it off the shield's own flag and hands the choice on", /const profile = shieldBashProfile\(shield\.system, \{ versatile: shield\.flags\?\.\["trg-prime"\]\?\.bashVersatile \}\);/.test(bashSrc) && /return \{ total: roll\.total, formula, roll, types: profile\.types, spikes: profile\.spikes, versatile: profile\.versatile \};/.test(bashSrc));
const actionSrc = read("module", "combat", "action-workflow.mjs");
ok("V7 the card names the shield when Spikes is not the reason, and Spikes when it is", /const why = damageResult\.versatile && !damageResult\.spikes \? bashShield\.name : "Spikes";/.test(actionSrc) && /lines\.push\(line\(`<em>\$\{why\}: choose \$\{damageResult\.types\.join\(" or "\)\} damage \(Versatile\)\.<\/em>`\)\);/.test(actionSrc));

/* R — the record */
ok("R1 the repair log records it", /## R-0079 — Gear a table prints/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /fix\/echoes-block10a-gear/.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the API reference says what a material and an item may now declare", /## Added in 3\.721\.26/.test(read("TRG_CORE_API_REFERENCE.md")) && ["armourDrByType", "shieldHpMultiplier", "weaponArmourRending", "flags.trg-prime.drByType", "flags.trg-prime.bashVersatile"].every((w) => read("TRG_CORE_API_REFERENCE.md").includes(w)));
ok("R3 the register's own comment names the three properties", ["armourDrByType", "shieldHpMultiplier", "weaponArmourRending"].every((w) => read("module", "module-api.mjs").includes(w)));
ok("R4 the release notes and the changelog say so", /shieldHpMultiplier/.test(read("Reports/release-notes-3.721.26.md")) && /## 3\.721\.26 — 7 December 2026/.test(read("CHANGELOG.md")));
ok("R5 no core material declares any of them: with the core alone nothing changes", Object.values(Q.MATERIALS).every((m) => !m.armourDrByType && !m.shieldHpMultiplier && !m.weaponArmourRending));
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.26 or later, in both files", atLeast(system.version, "3.721.26") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-26: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-26: OK — ${checks} checks.\n`);
