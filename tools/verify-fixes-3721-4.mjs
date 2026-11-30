#!/usr/bin/env node
/**
 * verify-fixes-3721-4 — Release changes a held weapon's grip (R-0057).
 *
 * Graham, 30 November 2026: "check the change grip from core. This should
 * enable a weapon to be changed from one-handed to two handed (for a
 * weapon with the hand and a half trait). Is this actually working." It
 * was not: the button posted a card and the weapon's stored grip stayed
 * as it was. He also ruled that Echoes of Steel's Change Grip "should
 * replace core when installed", so a module can take the change over.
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

/* ---- A. the pure rule, run ---------------------------------------- */
const grip = await load("module", "combat", "grip-change.mjs");
const weapon = (name, traits, equipped, twoHandedGrip, type = "weapon") => ({ id: name, name, type, system: { traits, equipped, twoHandedGrip, hands: 1 } });
const bastard = weapon("Bastard Sword", "Hand & a Half, Versatile S", true, false);
const bastard2 = weapon("Bastard Sword", "Hand & a Half", true, true);
const sheathed = weapon("Sheathed", "Hand & a Half", false, false);
const dagger = weapon("Dagger", "Agile, Finesse", true, false);
const notWeapon = weapon("Odd Shield", "Hand & a Half", true, false, "armor");

const found = grip.gripChangeCandidates([bastard, sheathed, dagger, notWeapon]);
ok("A1 a held Hand & a Half weapon is a candidate, and only that", found.length === 1 && found[0] === bastard, found.map((i) => i.name).join(","));
ok("A2 a sheathed one is not", !grip.gripChangeCandidates([sheathed]).length);
ok("A3 a weapon without the trait is not", !grip.gripChangeCandidates([dagger]).length);
ok("A4 nothing held, nothing offered", grip.gripChangeCandidates([]).length === 0 && grip.gripChangeCandidates(null).length === 0);
ok("A5 one-handed changes to two-handed", grip.gripAfterChange(bastard) === true);
ok("A6 two-handed changes to one-handed", grip.gripAfterChange(bastard2) === false);
const re = grip.asRegripped(bastard);
ok("A7 the weapon asked about is the weapon in its new grip", re.system.twoHandedGrip === true && re.id === bastard.id && re.type === "weapon" && re.system.traits === bastard.system.traits);
ok("A8 asking does not change the weapon itself", bastard.system.twoHandedGrip === false);
ok("A9 the label names both grips, old then new", grip.gripChangeLabel(bastard) === "Bastard Sword: one-handed → two-handed" && grip.gripChangeLabel(bastard2) === "Bastard Sword: two-handed → one-handed");

/* ---- B. the hand budget is asked about the NEW grip, run ----------- */
const held = await load("module", "held-items.mjs");
ok("B1 the regripped weapon reads as two-handed to the hand rules", held.heldInTwoHandGrip(re) === true && held.heldInTwoHandGrip(bastard) === false);

/* ---- C. the write -------------------------------------------------- */
const hiw = read("module", "held-items-workflow.mjs");
const at = hiw.indexOf("export async function changeWeaponGrip(actor, item) {");
const fn = at >= 0 ? hiw.slice(at, hiw.indexOf("\n}\n", at)) : "";
ok("C1 there is one function that changes a grip", fn.length > 0);
ok("C2 it refuses what is not a held Hand & a Half weapon", /if \(!item \|\| !gripChangeCandidates\(\[item\]\)\.length\) \{\n    return \{ changed: false/.test(fn));
ok("C3 it asks the hand budget about the weapon in its new grip", /const result = canEquip\(actor, asRegripped\(item\)\);\n  if \(!result\.allowed\) return \{ changed: false, twoHanded: current, reason: result\.reason \};/.test(fn));
ok("C4 the budget is asked before anything is written", fn.indexOf("canEquip(") > 0 && fn.indexOf("canEquip(") < fn.indexOf("item.update("));
ok("C5 it writes the stored grip, and only that", /await item\.update\(\{ "system\.twoHandedGrip": twoHanded \}\);/.test(fn) && (fn.match(/\.update\(/g) ?? []).length === 1 && !/system\.equipped/.test(fn));
ok("C6 the equip prompt no longer says the only way is to re-equip", !/change grip by re-equipping/.test(hiw) && /To change grip later, use Release \(a free action\)\./.test(hiw));

/* ---- D. Release offers it and does it ------------------------------ */
const aw = read("module", "combat", "action-workflow.mjs");
const pAt = aw.indexOf("async function promptReleaseItem(actor) {");
const prompt = pAt >= 0 ? aw.slice(pAt, aw.indexOf("\n}\n", pAt)) : "";
ok("D1 the Release dialog is found", prompt.length > 0);
ok("D2 it lists the held Hand & a Half weapons", /const regrips = takenOver\.length \? \[\] : gripChangeCandidates\(actor\.items\);/.test(prompt));
ok("D3 each row shows the grip it would move to", /name="regripped" value="\$\{item\.id\}"/.test(prompt) && /<span>\$\{gripChangeLabel\(item\)\}<\/span>/.test(prompt));
ok("D4 the rows are in the dialog", /\$\{gripBlock\}\n      <\/div>`/.test(prompt));
ok("D5 there is a Change Grip button only when there is a grip to change", /\.\.\.\(regrips\.length\n        \? \[\n            \{\n              action: "grip",\n              label: "Change Grip",/.test(prompt));
ok("D6 the button returns the chosen weapon", /return `grip:\$\{new FDE\(form\)\.object\.regripped\}`;/.test(prompt) && /if \(typeof result === "string" && result\.startsWith\("grip:"\)\) \{\n    const weapon = actor\.items\.get\(result\.slice\(5\)\);\n    return weapon \? \{ item: null, grip: weapon \} : \{ item: null \};/.test(prompt));
ok("D7 the button that changed nothing no longer claims to change grip", !/Change Grip Only/.test(aw) && /label: "Release Hold Only"/.test(prompt));
ok("D8 the old excuse is gone from the source", !/grip is already chosen per-attack/.test(aw));
ok("D9 the action changes the grip through the one function", /if \(releaseChoice\?\.grip\) \{[\s\S]{0,400}const regrip = await changeWeaponGrip\(actor, releaseChoice\.grip\);/.test(aw));
ok("D10 the card says what the weapon is now held in, or why not", /is now held <strong>\$\{regrip\.grip\}<\/strong>/.test(aw) && /The grip is not changed: \$\{regrip\.reason\}/.test(aw));
ok("D11 dropping an item is as it was", /if \(releaseChoice\?\.item\) \{\n      await releaseChoice\.item\.update\(\{ "system\.equipped": false \}\);/.test(aw) && /return new FDE\(form\)\.object\.released;/.test(prompt));
const basic = read("module", "data", "basic-actions.mjs");
ok("D12 Release is still free and still does not provoke", /key: "release",\n    name: "Release",\n    traits: "Manipulate",\n    apCost: "Free",\n    checkType: "none",\n    provokeExempt: true,/.test(basic));
ok("D13 its description says the picker changes the grip too", /a Hand & a Half weapon you hold is offered there, and choosing it changes the weapon's grip/.test(basic));

/* ---- E. a sourcebook can take the change of grip over, run --------- */
const api = await load("module", "module-api.mjs");
ok("E1 nothing has taken it over by default", api.registeredGripChangeRules().length === 0);
const quiet = console.warn; console.warn = () => {};
const refused = api.registerGripChangeRule("no-label", {}, "test");
console.warn = quiet;
ok("E2 a rule without a label is refused", refused === false && api.registeredGripChangeRules().length === 0);
ok("E3 a rule with a label is kept", api.registerGripChangeRule("eos-change-grip", { label: "Change Grip (Echoes of Steel)" }, "test") === true && api.registeredGripChangeRules().length === 1 && api.registeredGripChangeRules()[0].label === "Change Grip (Echoes of Steel)");
ok("E4 registering it twice keeps one", api.registerGripChangeRule("eos-change-grip", { label: "Change Grip (Echoes of Steel)" }, "test") === true && api.registeredGripChangeRules().length === 1);
ok("E5 Release reads the register and leaves its own rows out", /const takenOver = registeredGripChangeRules\(\);/.test(prompt) && /takenOver\.length \? \[\] :/.test(prompt));
ok("E6 and names the module's action instead", /To change a weapon's grip, use \$\{takenOver\.map\(\(r\) => r\.label\)\.join\(" or "\)\}\./.test(prompt));
const maw = read("module", "module-api-workflow.mjs");
ok("E7 the register is on the API a module is handed", /registerGripChangeRule: \(key, spec, moduleId\) => registerGripChangeRule\(key, spec, moduleId\),/.test(maw));
const fw = read("module", "feats-workflow.mjs");
ok("E8 a module can change a grip through the helpers", /changeWeaponGrip: async \(actor, item\) => \(await import\("\.\/held-items-workflow\.mjs"\)\)\.changeWeaponGrip\(actor, item\),/.test(fw));
ok("E9 and ask which weapons can be changed", /gripChangeCandidates: async \(actor\) => \(await import\("\.\/combat\/grip-change\.mjs"\)\)\.gripChangeCandidates\(actor\?\.items \?\? \[\]\),/.test(fw));

/* ---- Z ------------------------------------------------------------- */
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.4 or later, in both files", atLeast(system.version, "3.721.4") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-4: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-4: OK — ${checks} checks.\n`);
