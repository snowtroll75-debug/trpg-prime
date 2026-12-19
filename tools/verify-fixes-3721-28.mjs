#!/usr/bin/env node
/**
 * verify-fixes-3721-28 — the openings firearms need (R-0082; Echoes of Steel Block 10b,
 * approved by Graham on 7 December 2026):
 *   L a magazine with a Load of its own, and half a reload
 *   U a weapon a module says may not be fired or reloaded
 *   S what a reload put in the weapon
 *   A the stack a weapon was loaded from; rounds that are not found again; a shot already paid for
 *   T a weapon's own fumble table
 *   E what a module may say of a weapon: its Fumble DC, fired engaged, Armour Rending against non-rigid armour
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
const quiet = async (fn) => { const e = console.error; console.error = () => {}; try { return await fn(); } finally { console.error = e; } };

const R = await load("module", "combat", "reload.mjs");
const O = await load("module", "combat", "weapon-openings.mjs");
const api = await load("module", "module-api.mjs");
const AM = await load("module", "combat", "ammunition.mjs");
const WE = await load("module", "weapon-enhancements.mjs");
const HL = await load("module", "combat", "hit-location.mjs");
const AT = await load("module", "combat", "attack.mjs");

/* L — a magazine with a Load of its own */
ok("L1 a magazine with a Load refills for its Load; one without takes the full round; no magazine, nothing",
  R.magazineReloadAp("AR 1, Magazine 6, Load 6, Range 50") === 6 && R.magazineReloadAp("Magazine 3, Load 2") === 2
  && R.magazineReloadAp("Magazine 10") === R.MAGAZINE_RELOAD_AP && R.MAGAZINE_RELOAD_AP === 3 && R.magazineReloadAp("Load 3") === 0 && R.magazineReloadAp("") === 0);
ok("L2 a Load weapon with no magazine loads each shot; one with a magazine does not; Quick Load alone still does",
  R.loadsEachShot("Load 3, Range 150") === true && R.loadsEachShot("Magazine 6, Load 6") === false && R.loadsEachShot("Quick Load") === true
  && R.loadsEachShot("Magazine 10") === false && R.loadsEachShot("Range 50") === false);
ok("L3 half a reload: half the cost rounded up, half the rounds rounded down",
  same(R.halfReload(6, 6, 0), { ap: 3, rounds: 3 }) && same(R.halfReload(5, 5, 0), { ap: 3, rounds: 2 }) && same(R.halfReload(4, 4, 1), { ap: 2, rounds: 2 }));
ok("L4 …never less than one round, and not offered where it would cost no less",
  same(R.halfReload(3, 3, 0), { ap: 2, rounds: 1 }) && R.halfReload(1, 2, 0) === null && R.halfReload(0, 4, 0) === null);
ok("L5 …nor where it would fill the magazine anyway, nor on a magazine of one",
  R.halfReload(6, 6, 3) === null && R.halfReload(6, 6, 4) === null && same(R.halfReload(6, 6, 2), { ap: 3, rounds: 3 }) && R.halfReload(3, 1, 0) === null && R.halfReload(3, 2, 1) === null && same(R.halfReload(3, 2, 0), { ap: 2, rounds: 1 }));

/* U — a weapon that may not be used */
api.resetModuleRegistry();
ok("U1 a refusal registers with a key and a function, and not without",
  api.registerWeaponRefusal("t-jam", () => null, "t") === true && await quiet(() => api.registerWeaponRefusal("t-bad", "no")) === false && await quiet(() => api.registerWeaponRefusal("", () => null)) === false
  && api.registeredWeaponRefusals().length === 1 && api.registeredWeaponRefusals()[0].key === "t-jam");
const seen = [];
api.registerWeaponRefusal("t-jam", (ctx) => { seen.push(ctx.use); return ctx.weapon.jammed ? `  ${ctx.weapon.name} is jammed.  ` : null; }, "t");
ok("U2 it is asked with the actor, the weapon and the use, and its reason comes back trimmed",
  O.weaponRefusalFor({ actor: { name: "A" }, weapon: { name: "Pistol", jammed: true }, use: "strike" }) === "Pistol is jammed."
  && O.weaponRefusalFor({ actor: {}, weapon: { name: "Pistol", jammed: false }, use: "reload" }) === null && same(seen, ["strike", "reload"]));
api.registerWeaponRefusal("t-second", () => "second", "t");
ok("U3 the first reason given is the one used; a blank or a non-string is no reason",
  O.weaponRefusalFor({ weapon: { name: "P", jammed: true }, use: "strike" }) === "P is jammed." && O.weaponRefusalFor({ weapon: { name: "P" }, use: "strike" }) === "second"
  && O.weaponRefusalFor({}, [{ key: "a", refuse: () => "   " }, { key: "b", refuse: () => 7 }, { key: "c", refuse: () => true }]) === null);
ok("U4 one that throws is skipped and the next is asked",
  await quiet(() => O.weaponRefusalFor({}, [{ key: "a", refuse: () => { throw new Error("broken"); } }, { key: "b", refuse: () => "held" }])) === "held");
api.resetModuleRegistry();
ok("U5 a reset clears them", api.registeredWeaponRefusals().length === 0 && O.weaponRefusalFor({ weapon: { jammed: true } }) === null);

/* S — what a reload put in */
ok("S1 a step registers with a key and a function, and not without",
  api.registerReloadStep("t-load", async () => null, "t") === true && await quiet(() => api.registerReloadStep("t-bad", {})) === false && api.registeredReloadSteps().length === 1);
ok("S2 an answer may lower the rounds and never raise them, nor take them below nothing",
  same(O.roundsAfterSteps(6, [{ rounds: 4 }]), { rounds: 4, lines: [] }) && O.roundsAfterSteps(6, [{ rounds: 9 }]).rounds === 6 && O.roundsAfterSteps(6, [{ rounds: -2 }]).rounds === 0
  && O.roundsAfterSteps(6, [{ rounds: 4 }, { rounds: 5 }, { rounds: 2.9 }]).rounds === 2);
ok("S3 no answer, or one without a number, changes nothing; lines are gathered, blanks dropped",
  O.roundsAfterSteps(3, [null, undefined, {}, { rounds: "x" }, "no"]).rounds === 3 && O.roundsAfterSteps(3).rounds === 3
  && same(O.roundsAfterSteps(3, [{ lines: ["Loaded with Bullets.", "  "] }, { lines: ["Refined Propellant."] }]).lines, ["Loaded with Bullets.", "Refined Propellant."]));
{
  const asked = [];
  const out = await O.runReloadSteps({ actor: { name: "A" }, weapon: { name: "W" }, rounds: 6, capacity: 6, held: 0 }, [
    { key: "a", step: async (ctx) => { asked.push(ctx.rounds); return { rounds: 4, lines: ["four bullets"] }; } },
    { key: "b", step: async (ctx) => { asked.push(ctx.rounds); return { rounds: 3 }; } },
    { key: "c", step: (ctx) => { asked.push(ctx.rounds); return null; } }
  ]);
  ok("S4 each step is awaited in turn and told what the one before left", same(asked, [6, 4, 3]) && same(out, { rounds: 3, lines: ["four bullets"] }));
  const broken = await quiet(() => O.runReloadSteps({ rounds: 2 }, [{ key: "a", step: async () => { throw new Error("broken"); } }, { key: "b", step: async () => ({ lines: ["kept"] }) }]));
  ok("S5 a step that throws is skipped; with no steps the reload is as it was", same(broken, { rounds: 2, lines: ["kept"] }) && same(await O.runReloadSteps({ rounds: 5 }, []), { rounds: 5, lines: [] }));
}
api.resetModuleRegistry();
ok("S6 a reset clears them, and the registry is what is asked by default", api.registeredReloadSteps().length === 0 && same(await O.runReloadSteps({ rounds: 5 }), { rounds: 5, lines: [] }));

/* A — ammunition */
const stacks = [{ id: "b1", name: "Bullets", system: { quantity: 4 } }, { id: "s1", name: "Slugs", system: { quantity: 2 } }];
ok("A1 a weapon that declares the stack it was loaded from fires from it", AM.loadedAmmunitionOf({ loadedAmmunition: "s1" }, stacks).declared === true && AM.loadedAmmunitionOf({ loadedAmmunition: "s1" }, stacks).ammo === stacks[1]);
ok("A2 a declared stack that is gone gives nothing, and is still declared", same(AM.loadedAmmunitionOf({ loadedAmmunition: "gone" }, stacks), { declared: true, ammo: null }) && same(AM.loadedAmmunitionOf({ loadedAmmunition: "b1" }, []), { declared: true, ammo: null }));
ok("A3 a weapon that declares none is asked as before", same(AM.loadedAmmunitionOf({}, stacks), { declared: false, ammo: null }) && same(AM.loadedAmmunitionOf(null, stacks), { declared: false, ammo: null }) && same(AM.loadedAmmunitionOf({ loadedAmmunition: "  " }, stacks), { declared: false, ammo: null }));
ok("A4 rounds are found again unless the stack says not", AM.isRecoverable({}) === true && AM.isRecoverable(null) === true && AM.isRecoverable({ noRecovery: false }) === true && AM.isRecoverable({ noRecovery: true }) === false && AM.isRecoverable({ noRecovery: "true" }) === true);
const aw = read("module", "combat", "ammunition-workflow.mjs");
ok("A5 the choice of ammunition reads the loaded stack before anything is asked, among every stack carried with rounds left, and blocks when it is gone",
  /const carried = Array\.from\(actor\.items \?\? \[\]\)\.filter\(\(item\) => item\?\.type === "ammunition" && roundsRemaining\(item\.system\) > 0\);\s*const loaded = loadedAmmunitionOf\(weapon\.flags\?\.\[SYSTEM_ID\], carried\);\s*if \(loaded\.declared\) return loaded\.ammo \? \{ \.\.\.none, ammo: loaded\.ammo \} : \{ \.\.\.none, blocked: true \};/.test(aw)
  && aw.indexOf("const loaded = loadedAmmunitionOf(") < aw.indexOf("if (!options.length) {") && aw.indexOf("const loaded = loadedAmmunitionOf(") > aw.indexOf("const options = usableAmmunition("));
ok("A6 a round that is not found again is not counted for recovery", /export async function recordAmmunitionSpent\(actor, item, \{ source = null \} = \{\}\) \{\s*try \{\s*\/\/[^\n]*\n\s*if \(!isRecoverable\(item\?\.flags\?\.\[SYSTEM_ID\]\)\) return;/.test(aw));

/* T — a fumble table of the weapon's own */
const rows100 = (extra = {}) => [{ min: 1, max: 55, effect: "You take 1 damage.", name: "Caught Finger" }, { min: 56, max: 99, effect: "The firearm becomes jammed.", name: "Jam", key: "jam", manual: true }, { min: 100, max: 100, effect: "Destroyed.", ...extra }];
ok("T1 a table registers with a key, a test and rows covering 1 to 100",
  api.registerFumbleTable("t-misfire", { label: "firearm misfire", applies: (w) => w.firearm === true, rows: rows100(), rollTwice: (ctx) => ctx.weapon?.wrong === true }, "t") === true && api.registeredFumbleTables().length === 1);
ok("T2 …and not with a gap, an overlap past 100, no test or no key",
  await quiet(() => api.registerFumbleTable("t-gap", { applies: () => true, rows: rows100().slice(0, 2) })) === false
  && await quiet(() => api.registerFumbleTable("t-none", { rows: rows100() })) === false && await quiet(() => api.registerFumbleTable("", { applies: () => true, rows: rows100() })) === false
  && await quiet(() => api.registerFumbleTable("t-blank", { applies: () => true, rows: [{ min: 1, max: 100, effect: "  " }] })) === false && api.registeredFumbleTables().length === 1);
const table = O.moduleFumbleTableFor({ firearm: true }, { thrown: false });
ok("T3 it is the table for a weapon it applies to, and no other", table?.key === "t-misfire" && table.label === "firearm misfire" && O.moduleFumbleTableFor({ firearm: false }) === null && O.moduleFumbleTableFor(null) === null);
ok("T4 a d100 lands on its row, with its name, key and whether the module settles it",
  O.moduleFumbleRow(table, 1).name === "Caught Finger" && O.moduleFumbleRow(table, 55).manual === false && O.moduleFumbleRow(table, 56).key === "jam" && O.moduleFumbleRow(table, 56).manual === true
  && O.moduleFumbleRow(table, 100).effect === "Destroyed." && O.moduleFumbleRow(table, 0) === null && O.moduleFumbleRow(table, 101) === null && O.moduleFumbleRow(null, 5) === null);
ok("T5 it rolls twice only where the table says so", O.fumbleRollsTwice(table, { weapon: { wrong: true } }) === true && O.fumbleRollsTwice(table, { weapon: {} }) === false && O.fumbleRollsTwice({ rollTwice: null }, {}) === false && O.fumbleRollsTwice(null) === false
  && await quiet(() => O.fumbleRollsTwice({ rollTwice: () => { throw new Error("x"); } }, {})) === false);
ok("T6 a test that throws is no table, and the next is asked", (await quiet(() => O.moduleFumbleTableFor({}, {}, [{ key: "a", applies: () => { throw new Error("x"); } }, { key: "b", applies: () => true }])))?.key === "b"
  && O.moduleFumbleTableFor({}, {}, [{ key: "a", applies: () => "yes" }]) === null);
ok("T7 the table handed out cannot be changed by the one who reads it", Object.isFrozen(table) && Object.isFrozen(table.rows) && Object.isFrozen(table.rows[0]));
ok("T9 a row keeps the wording the core reads and its own ally range", (() => {
  api.registerFumbleTable("t-reads", { applies: () => true, rows: [{ min: 1, max: 100, effect: "Printed.", reads: "You are Stunned 2.", allyRangeIncrements: 1 }] }, "t");
  const row = O.moduleFumbleRow(api.registeredFumbleTables().find((t) => t.key === "t-reads"), 50);
  return row.effect === "Printed." && row.reads === "You are Stunned 2." && row.allyRangeIncrements === 1;
})());
{
  const fn = read("module", "combat", "attack-workflow.mjs"); const from = fn.indexOf("async function fumbleTableAfterConfirmation(");
  const tableFn = fn.slice(from, fn.indexOf("\n}\n", fn.indexOf("const row = typeof printed.reads", from)) + 3);
  const after = tableFn.slice(tableFn.indexOf("const row = typeof printed.reads"));
  ok("T10 what is read is the row's `reads` where it has one; the printed row is what is shown and returned",
    /const row = typeof printed\.reads === "string" && printed\.reads\.trim\(\) \? \{ \.\.\.printed, effect: printed\.reads\.trim\(\) \} : printed;/.test(tableFn) && /extractTextDuration\(row\.effect\)/.test(after) && /extractConditionTags\(row\.effect\)/.test(after)
    && /extractSelfDamage\(row\.effect\)/.test(after) && /applyFumbleRiders\(actor, row, \{/.test(after) && !/return row;/.test(tableFn) && (after.match(/return printed;/g) ?? []).length === 2 && /\n  return printed;\n\}\n$/.test(after)
    && /\$\{printed\.effect\}<\/em>`\)/.test(tableFn) && tableFn.indexOf("${printed.effect}</em>") < tableFn.indexOf("const row = typeof printed.reads"));
  const fr = read("module", "combat", "fumble-riders-workflow.mjs");
const FRR = await load("module", "combat", "fumble-riders.mjs");
  ok("T11 the ally is looked for within the row's own increments of a fired or thrown weapon; anything else keeps its reach",
    FRR.allyRangeFeet(300, { attackMode: "missile", rangeIncrement: 50 }, { allyRangeIncrements: 1 }) === 50 && FRR.allyRangeFeet(300, { attackMode: "thrown", rangeIncrement: 20 }, { allyRangeIncrements: 2 }) === 40
    && FRR.allyRangeFeet(300, { attackMode: "missile", rangeIncrement: 50 }, {}) === 300 && FRR.allyRangeFeet(300, { attackMode: "missile", rangeIncrement: 50 }, { allyRangeIncrements: 0 }) === 300
    && FRR.allyRangeFeet(5, { attackMode: "melee", rangeIncrement: 50 }, { allyRangeIncrements: 1 }) === 5 && FRR.allyRangeFeet(5, { attackMode: "missile", rangeIncrement: 0 }, { allyRangeIncrements: 1 }) === 5 && FRR.allyRangeFeet(30, null, null) === 30
    && /const rangeFeet = allyRangeFeet\(attackRangeFeet\(actor, weapon\), weapon\?\.system, row\);/.test(fr));
}
api.resetModuleRegistry();
ok("T8 a reset clears them", api.registeredFumbleTables().length === 0 && O.moduleFumbleTableFor({ firearm: true }) === null);

/* E — what a module may say of a weapon */
const weapon = { id: "w", name: "Pistol", system: {} };
const enh = (answers) => WE.weaponEnhancementsFor(weapon, {}, [{ key: "t", fn: () => answers }]);
ok("E1 a raise and a cut of the Fumble DC are kept apart, and each is labelled",
  enh([{ label: "Crystalline Rounds", fumbleDc: 2 }, { label: "Refined Propellant", fumbleDc: -2 }]).fumbleDcRaise === 2 && enh([{ label: "Crystalline Rounds", fumbleDc: 2 }, { label: "Refined Propellant", fumbleDc: -2 }]).fumbleDcCut === 2
  && same(enh([{ label: "Crystalline Rounds", fumbleDc: 2 }, { label: "Refined Propellant", fumbleDc: -2 }]).fumbleDcLabels, ["Crystalline Rounds +2", "Refined Propellant -2"]));
ok("E2 nothing said is nothing changed", enh([{ label: "x", damage: 1, damageType: "untyped" }]).fumbleDcRaise === 0 && enh([]).fumbleDcCut === 0 && enh([]).engagedDisadvantage === "" && enh([]).rendingVersusNonRigid === 1 && WE.weaponEnhancementsFor(null, {}).rendingVersusNonRigid === 1);
ok("E3 the cut stops at 4 and the raise is added to the printed DC first",
  AT.effectiveFumbleDC(10 + 0, { floored: 2 }) === 8 && AT.effectiveFumbleDC(5, { floored: 2 }) === 4 && AT.effectiveFumbleDC(5 + 2, { floored: 2 }) === 5 && AT.effectiveFumbleDC(3, { floored: 2 }) === 3 && AT.effectiveFumbleDC(16 + 2, {}) === 18);
ok("E4 fired engaged at disadvantage is said once, with the label of the one who said it", enh([{ label: "Firearm", engagedDisadvantage: true }, { label: "Other", engagedDisadvantage: true }]).engagedDisadvantage === "Firearm" && enh([{ label: "x", engagedDisadvantage: "yes" }]).engagedDisadvantage === "");
ok("E5 the multiplier against non-rigid armour is a whole number of 2 or more, the greatest holding",
  enh([{ label: "Ballistic", rendingVersusNonRigid: 2 }]).rendingVersusNonRigid === 2 && enh([{ label: "Ballistic", rendingVersusNonRigid: 2 }]).rendingVersusNonRigidLabel === "Ballistic"
  && enh([{ label: "a", rendingVersusNonRigid: 2 }, { label: "b", rendingVersusNonRigid: 3 }]).rendingVersusNonRigid === 3 && enh([{ rendingVersusNonRigid: 1 }]).rendingVersusNonRigid === 1 && same(enh([{ label: "x", rendingVersusNonRigid: 1 }]).labels, []) && enh([{ label: "x", rendingVersusNonRigid: 1 }]).rendingVersusNonRigidLabel === "" && enh([{ rendingVersusNonRigid: "x" }]).rendingVersusNonRigid === 1 && enh([{ rendingVersusNonRigid: 0.5 }]).rendingVersusNonRigid === 1);
ok("E6 an answer that says only one of these is still counted as used", same(enh([{ label: "Ballistic", rendingVersusNonRigid: 2 }]).labels, ["Ballistic"]) && same(enh([{ label: "F", engagedDisadvantage: true }]).labels, ["F"]) && same(enh([{ label: "P", fumbleDc: -2 }]).labels, ["P"]));
const armour = (traits, extra = {}) => ({ type: "armour", system: { equipped: true, traits, coversTorso: true, ...extra } });
ok("E7 worn armour is judged by what covers the torso", same(HL.wornArmourRigidity([armour("Flexible")]), { worn: true, rigid: false }) && same(HL.wornArmourRigidity([armour("Metal, Rigid")]), { worn: true, rigid: true })
  && same(HL.wornArmourRigidity([armour("Flexible"), armour("Rigid, Metal", { coversTorso: false, isHelmet: true })]), { worn: true, rigid: false }));
ok("E8 …by every piece when nothing covers the torso; unequipped armour and other items are not worn", same(HL.wornArmourRigidity([armour("Rigid", { coversTorso: false, isHelmet: true })]), { worn: true, rigid: true })
  && same(HL.wornArmourRigidity([armour("Rigid", { equipped: false }), { type: "weapon", system: { equipped: true, traits: "Rigid" } }]), { worn: false, rigid: false }) && same(HL.wornArmourRigidity([]), { worn: false, rigid: false }) && same(HL.wornArmourRigidity(null), { worn: false, rigid: false }));
ok("E9 Armour Rending is multiplied only against worn armour that is not rigid", HL.rendingVersusArmour(3, 2, { worn: true, rigid: false }) === 6 && HL.rendingVersusArmour(3, 2, { worn: true, rigid: true }) === 3 && HL.rendingVersusArmour(3, 2, { worn: false, rigid: false }) === 3
  && HL.rendingVersusArmour(3, 1, { worn: true, rigid: false }) === 3 && HL.rendingVersusArmour(0, 2, { worn: true, rigid: false }) === 0 && HL.rendingVersusArmour(2, 2, null) === 2);
ok("E10 the starting bias: advantage, disadvantage, or neither when both hold", O.startingBias(true, false) === "advantage" && O.startingBias(false, true) === "disadvantage" && O.startingBias(true, true) === null && O.startingBias(false, false) === null);

/* W — the workflows read them */
const atk = read("module", "combat", "attack-workflow.mjs");
const rl = read("module", "combat", "reload-workflow.mjs");
const strike = atk.slice(atk.indexOf("export async function rollWeaponAttack("), atk.indexOf("async function resolveWeaponDamage("));
ok("W1 a Strike asks the refusals before the weapon's load is looked at, and stops on a reason",
  /const refusedUse = weaponRefusalFor\(\{ actor, weapon, use: "strike" \}\);\s*if \(refusedUse\) \{\s*ui\.notifications\.warn\(refusedUse\);\s*return null;\s*\}/.test(strike)
  && strike.indexOf("const refusedUse = weaponRefusalFor(") < strike.indexOf("loadsEachShot(weapon.system.traits) && !weapon.system.loaded") && strike.indexOf("const refusedUse = weaponRefusalFor(") < strike.indexOf("await selectAmmunition("));
ok("W2 only a weapon that loads each shot must be loaded to fire, and only it is unloaded by the shot",
  /if \(!shotPaid && loadsEachShot\(weapon\.system\.traits\) && !weapon\.system\.loaded\) \{/.test(strike) && /if \(!shotPaid && loadsEachShot\(weaponData\.traits\) && weaponData\.loaded\) \{\s*await weapon\.update\(\{ "system\.loaded": false, "system\.reloadProgress": 0 \}\);/.test(strike)
  && !/needsReloading\(weapon\.system\.traits\) && !weapon\.system\.loaded/.test(strike));
ok("W3 a shot already paid for is the round handed in: nothing is checked, chosen or spent again",
  /presetAmmunition = null,/.test(strike) && /const shotPaid = Boolean\(presetAmmunition\);/.test(strike) && /const ammoChoice = await selectAmmunition\(actor, weapon, \{ skipPrompt: skipDialog\(event\), preset: presetAmmunition \}\);/.test(strike) && /if \(!weaponUsesAmmunition\(weapon\?\.system\)\) return none;\s*(?:\/\/[^\n]*\n\s*)*if \(preset\) return \{ \.\.\.none, ammo: preset \};/.test(aw) && aw.indexOf("if (preset) return {") < aw.indexOf("const options = usableAmmunition(")
  && /if \(ammo && !shotPaid\) \{\s*ammoRemaining = await consumeAmmunition\(ammo\);\s*(?:\/\/[^\n]*\n\s*)*Hooks\.callAll\("trgPrimeAmmunitionSpent", \{ actor, weapon, ammunition: ammo, remaining: ammoRemaining \}\);\s*\}/.test(strike) && /if \(magazineCapacity > 0 && !shotPaid\) \{/.test(strike) && /if \(!shotPaid && magazineCapacity > 0 && Number\(weapon\.system\.magazine \?\? 0\) <= 0\) \{/.test(strike));
ok("W3b a shot already paid for gives no count of rounds and provokes nothing a second time (live, 8 Dec 2026)",
  /spent\.push\(shotPaid \? "— the same shot\." : `— <strong>\$\{ammoRemaining\}<\/strong> left\.`\);/.test(strike)
  && /if \(!shotPaid && isRanged && !isReaction && game\.combat\?\.started && rangedStrikeProvokes\(/.test(strike));
ok("W4 a firearm fired while engaged starts at disadvantage, and advantage cancels it",
  /if \(attackerEngaged && strikeEnhancement\.engagedDisadvantage\) firedEngagedLabel = strikeEnhancement\.engagedDisadvantage;/.test(strike) && /\.\.\.\(conditionTerms\?\.advantage( \|\| riderFold\?\.advantage)? \? \{ bias: "advantage" \} : \{\}\),\s*(?:\/\/[^\n]*\n\s*)*\.\.\.\(firedEngagedLabel \? \{ bias: startingBias\(Boolean\(conditionTerms\?\.advantage\)( \|\| Boolean\(riderFold\?\.advantage\))?, true\) \?\? undefined \} : \{\}\),/.test(strike) /* re-anchored at 3.721.57: a rider\'s Advantage */
  && strike.indexOf("value: ENGAGED_RANGED_PENALTY,") < strike.indexOf("firedEngagedLabel = strikeEnhancement.engagedDisadvantage"));
ok("W5 the fumble check adds the module's raise to the printed DC and its cut to the floored ones",
  /const baseFumbleDC = effectiveFumbleDC\(Math\.floor\(Number\(swung\.fumbleDC \?\? 5\)\) \+ enhancedFumble\.fumbleDcRaise, \{\s*flat: archerBowBonus,\s*floored: masteryReduction \+ balancedReduction \+ enhancedFumble\.fumbleDcCut\s*\}\);/.test(atk)
  && /const enhancedFumble = weaponEnhancementsFor\(weapon, actor\);/.test(atk));
ok("W6 a confirmed fumble is rolled on the module's table where one applies, twice where it says so, the higher kept",
  /async function fumbleTableAfterConfirmation\(actor, weapon, category\) \{\s*(?:\/\/[^\n]*\n\s*)*const moduleTable = moduleFumbleTableFor\(weapon\?\.system \?\? null, \{ thrown: category === "thrown", weapon, actor \}\);/.test(atk)
  && /if \(moduleTable && fumbleRollsTwice\(moduleTable, \{ actor, weapon \}\)\) \{\s*const second = await new Roll\("1d100"\)\.evaluate\(\);\s*rolls\.push\(second\);\s*rolled = Math\.max\(roll\.total, second\.total\);/.test(atk)
  && /const printed = \(moduleTable \? moduleFumbleRow\(moduleTable, rolled\) : null\) \?\? lookupTableRow\(FUMBLE_TABLES\[category\], rolled\);/.test(atk));
ok("W7 a row the module settles is printed and nothing in it is read", (() => {
  const fn = atk.slice(atk.indexOf("async function fumbleTableAfterConfirmation("));
  const manual = fn.indexOf("if (printed.manual === true) {");
  return manual > 0 && manual < fn.indexOf("extractTextDuration(row.effect)") && manual < fn.indexOf("extractSelfDamage(row.effect)") && manual < fn.indexOf("applyFumbleRiders(")
    && /if \(printed\.manual === true\) \{\s*await postCard\(actor, "Fumble!", lines, rolls\);\s*return printed;\s*\}/.test(fn);
})());
ok("W8 Chaos's fumble roll reads the weapon's own table too", /const moduleTable = moduleFumbleTableFor\(weapon\?\.system \?\? null, \{ thrown: false, weapon, actor \}\);\s*const row = \(moduleTable \? moduleFumbleRow\(moduleTable, roll\.total\) : null\) \?\? lookupTableRow\(FUMBLE_TABLES\[category\], roll\.total\);/.test(atk));
ok("W9 the damage step multiplies the Armour Rending against the worn pool only, and says so",
  /const armourAr = rendingVersusArmour\(arValue, enhancement\.rendingVersusNonRigid, wornArmourRigidity\(Array\.from\(targetActor\?\.items \?\? \[\]\)\)\);\s*const rendedDr = drAfterRendingAndPenetrating\(dr, armourAr, penetrating\);\s*const rendedNaturalArmourDr = drAfterRendingAndPenetrating\(\s*naturalArmourDrValue,\s*arValue,/.test(atk)
  && /if \(armourAr !== arValue\) lines\.push\(line\(`<em>\$\{enhancement\.rendingVersusNonRigidLabel \|\| "Armour Rending"\}:<\/em> the armour worn is not rigid/.test(atk));
ok("W10 a reload asks the refusals before the hands' own check spends anything, and before the magazine branch",
  /const refused = weaponRefusalFor\(\{ actor, weapon, use: "reload" \}\);\s*if \(refused\) \{\s*ui\.notifications\.warn\(refused\);\s*return null;\s*\}/.test(rl) && rl.indexOf('use: "reload"') < rl.indexOf("return reloadMagazine(actor, weapon, magazineCap);"));
const mag = rl.slice(rl.indexOf("async function reloadMagazine("));
ok("W11 a magazine refills for its own Load less what a module takes off a full reload, or the full round without one",
  /const printedCost = magazineReloadAp\(weaponData\.traits\) \|\| MAGAZINE_RELOAD_AP;/.test(mag) && /const fullCost = ownLoad \? enhancedLoad\(printedCost, weaponEnhancementsFor\(weapon, actor\)\.reloadReduction\) : printedCost;/.test(mag) && /const result = applyReloadProgress\(progress, apSpent, cost\);/.test(mag) && /const cost = half \? halfOption\.ap : fullCost;/.test(mag));
ok("W12 half a reload is offered only on a weapon that declares it, asked as the reload begins and remembered",
  /const halfPrinted = weapon\.getFlag\?\.\(SYSTEM_ID, "partialReload"\) === true \? halfReload\(printedCost, capacity, held\) : null;\s*const halfOption = halfPrinted && halfPrinted\.ap < fullCost \? halfPrinted : null;/.test(mag) && /if \(halfOption && progress <= 0\) \{/.test(mag) && /await weapon\.setFlag\(SYSTEM_ID, "reloadHalf", half\);/.test(mag)
  && /const target = half \? Math\.min\(capacity, held \+ halfOption\.rounds\) : capacity;/.test(mag) && /if \(!choice \|\| choice === "cancel"\) return null;/.test(mag));
ok("W13 what went in is asked as the reload completes, and the magazine holds what the answer leaves",
  /const put = result\.complete\s*\? await runReloadSteps\(\{ actor, weapon, rounds: target - held, capacity, held \}\)\s*: \{ rounds: 0, lines: \[\] \};\s*const now = held \+ put\.rounds;\s*if \(result\.complete\) updates\["system\.magazine"\] = now;/.test(mag));
ok("W14 a Load weapon is asked too, and is not loaded when nothing went in",
  /const put = result\.complete\s*\? await runReloadSteps\(\{ actor, weapon, rounds: 1, capacity: 1, held: 0 \}\)\s*: \{ rounds: 0, lines: \[\] \};\s*const nowLoaded = result\.complete && put\.rounds > 0;\s*const updates = \{ "system\.reloadProgress": result\.progress, "system\.loaded": nowLoaded \};/.test(rl));
ok("W15 a completed reload is announced, for a Load weapon and for a magazine",
  /if \(nowLoaded\) Hooks\.callAll\("trgPrimeWeaponReloaded", \{ actor, weapon, rounds: 1, capacity: 1 \}\);/.test(rl) && /if \(result\.complete && put\.rounds > 0\) Hooks\.callAll\("trgPrimeWeaponReloaded", \{ actor, weapon, rounds: put\.rounds, capacity \}\);/.test(mag));
ok("W17 a Strike may be told it deals half damage: halved after a glancing blow's own, rounded up, and said",
  /\n  halfDamage = false,\n/.test(strike) && /glancing: Boolean\(outcome\.glancing\),\s*halfDamage: Boolean\(halfDamage\),/.test(strike) && /\{ critical = null, glancing = false, halfDamage = false, locationArmoured = true,/.test(atk)
  && /if \(glancing\) total = Math\.ceil\(total \/ 2\);\s*(?:\/\/[^\n]*\n\s*)*if \(halfDamage\) total = Math\.ceil\(total \/ 2\);/.test(atk) && /\$\{halfDamage \? ", half damage" : ""\}\)\.`/.test(atk));
const wf = read("module", "module-api-workflow.mjs");
ok("W16 a module reaches the three registers through the API",
  /registerWeaponRefusal: \(key, refuse, moduleId\) => registerWeaponRefusal\(key, refuse, moduleId\),/.test(wf) && /registerReloadStep: \(key, step, moduleId\) => registerReloadStep\(key, step, moduleId\),/.test(wf) && /registerFumbleTable: \(key, spec, moduleId\) => registerFumbleTable\(key, spec, moduleId\),/.test(wf));

/* D — the record */
const ref = read("TRG_CORE_API_REFERENCE.md");
ok("D1 the API reference names each opening, under its own heading", /## Added in 3\.721\.28/.test(ref) && ["registerWeaponRefusal", "registerReloadStep", "registerFumbleTable", "trgPrimeWeaponReloaded", "trgPrimeAmmunitionSpent", "`reads`", "allyRangeIncrements", "loadedAmmunition", "noRecovery", "partialReload", "presetAmmunition", "halfDamage", "fumbleDc", "engagedDisadvantage", "rendingVersusNonRigid"].every((name) => ref.slice(ref.indexOf("## Added in 3.721.28")).includes(name)));
ok("D2 the repair log has the entry", /R-0082/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /3\.721\.28/.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("D3 the release notes and the changelog say so", /registerFumbleTable/.test(read("Reports/release-notes-3.721.28.md")) && /R-0082/.test(read("Reports/release-notes-3.721.28.md")) && /## 3\.721\.28 \u2014 7 December 2026/.test(read("CHANGELOG.md")));
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.28 or later, in both files", atLeast(system.version, "3.721.28") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-28: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-28: OK — ${checks} checks.\n`);
