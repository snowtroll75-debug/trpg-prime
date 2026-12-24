#!/usr/bin/env node
/**
 * verify-fixes-3721-99 — R-0168: an armour or shield proficiency feat a
 * character already has the benefit of is not offered, and counts as held for
 * a prerequisite. Graham, 24 December 2026: "If a class gains proficiency with
 * Light, Medium or Heavy armour, the respective Armour feats are still showing
 * as options in the feats selection."
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const P = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "proficiency-rules.mjs")).href);
const actorOf = (className, feats = []) => ({ items: [{ type: "class", name: className, system: {} }, ...feats.map((n) => ({ type: "feat", name: n, system: {} }))], system: {} });
const armourOf = (profile) => P.heldProficiencyFeats(profile).filter((n) => n.startsWith("armour"));
const shieldOf = (profile) => P.heldProficiencyFeats(profile).filter((n) => n.startsWith("shield"));
const held = (className, feats) => P.heldProficiencyFeats(P.proficiencyProfile(actorOf(className, feats)));

// A. Read off the real class table.
ok("A1 a Fighter holds all three armour feats and all three shield feats", same(held("Fighter"), ["armour proficiency, light", "armour proficiency, medium", "armour proficiency, heavy", "shield proficiency, light", "shield proficiency, heavy", "shield proficiency, tower"]), held("Fighter").join("; "));
ok("A2 a Wizard holds none", same(held("Wizard"), []));
ok("A3 a Druid holds Light only: four named medium armours are not the Medium category", same(armourOf(P.proficiencyProfile(actorOf("Druid"))), ["armour proficiency, light"]));
ok("A4 a Wizard holds no shield feat", shieldOf(P.proficiencyProfile(actorOf("Wizard"))).length === 0);
ok("A5 a feat already taken counts too", same(armourOf(P.proficiencyProfile(actorOf("Wizard", ["Armour Proficiency, Light"]))), ["armour proficiency, light"]));
ok("A6 from the profile's own categories, whatever gave them", same(armourOf({ armourCategories: new Set(["Light", "Heavy"]) }), ["armour proficiency, light", "armour proficiency, heavy"])
  && same(shieldOf({ shieldCategories: new Set(["buckler", "light", "heavy"]) }), ["shield proficiency, light", "shield proficiency, heavy"]));
ok("A7 Light shields need the buckler and the light shield both", same(shieldOf({ shieldCategories: new Set(["light"]) }), []) && same(shieldOf({ shieldCategories: ["buckler"] }), []));
ok("A8 nothing held, nothing listed", same(P.heldProficiencyFeats({}), []) && same(P.heldProficiencyFeats(null), []));
ok("A9 the names are the six feats the grants table knows", ["armour proficiency, light", "armour proficiency, medium", "armour proficiency, heavy", "shield proficiency, light", "shield proficiency, heavy", "shield proficiency, tower"].every((n) => P.FEAT_GRANTS[n]));

// B. The picker, run. Foundry's globals are not needed for these two gates.
const F = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "picker-filters.mjs")).href).catch((e) => ({ err: e }));
if (F.err) ok("B0 picker-filters loads without Foundry", false, String(F.err?.message ?? F.err));
else {
  const entry = (name, prerequisites = "") => ({ _id: name, name, type: "feat", system: { prerequisites, traits: "" } });
  const shown = (className, name) => F.withFeatGates(null, actorOf(className), "generalFeat")(entry(name));
  ok("B1 a Fighter is offered none of the six", ["Armour Proficiency, Light", "Armour Proficiency, Medium", "Armour Proficiency, Heavy", "Shield Proficiency, Light", "Shield Proficiency, Heavy", "Shield Proficiency, Tower"].every((n) => !shown("Fighter", n)));
  ok("B2 a Wizard is offered all of them", ["Armour Proficiency, Light", "Armour Proficiency, Medium", "Armour Proficiency, Heavy", "Shield Proficiency, Light"].every((n) => shown("Wizard", n)));
  ok("B3 a Druid is offered Medium and Heavy, not Light", !shown("Druid", "Armour Proficiency, Light") && shown("Druid", "Armour Proficiency, Medium") && shown("Druid", "Armour Proficiency, Heavy"));
  ok("B4 other feats are untouched", shown("Fighter", "Toughness") && shown("Fighter", "Armour Focus"));
  ok("B5 only in the feat slots", F.withFeatGates(null, actorOf("Fighter"), "spell") === null);
  const known = new Set(["armour proficiency, light", "armour proficiency, medium", "armour proficiency, heavy"]);
  const open = (className, name, pre) => F.withPrerequisitesGate(null, actorOf(className), "generalFeat", known)(entry(name, pre));
  ok("B6 a Druid, with light armour from the class, may take Armour Proficiency, Medium", open("Druid", "Armour Proficiency, Medium", "Armour Proficiency, Light"));
  ok("B7 a Wizard still may not", !open("Wizard", "Armour Proficiency, Medium", "Armour Proficiency, Light"));
  ok("B8 a feat asking for heavy armour is open to a Fighter and closed to a Druid", open("Fighter", "Some Feat", "Armour Proficiency, Heavy") && !open("Druid", "Some Feat", "Armour Proficiency, Heavy"));
}

// C. Wired where the picker and the prerequisite gate read.
const pf = read("module", "picker-filters.mjs");
ok("C1 the picker hides them", /const heldProficiency = new Set\(heldProficiencyFeats\(proficiencyProfile\(actor\)\)\);\s*return \(entry\) => \{/.test(pf) && /if \(exclusiveFeatConflict\(entry\?\.name, owned\)\) return false;\s*if \(heldProficiency\.has\(String\(entry\?\.name \?\? ""\)\.trim\(\)\.toLowerCase\(\)\)\) return false;/.test(pf));
ok("C2 the prerequisite gate counts them as held", /for \(const name of heldProficiencyFeats\(proficiencyProfile\(actor\)\)\) ownedNames\.add\(prerequisiteNameKey\(name\)\);/.test(pf));

{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.99 or later, in both places", v(sys.version) >= v("3.721.99") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes (in Reports/) and repair log", /## 3\.721\.99/.test(read("CHANGELOG.md")) && /R-0168/.test(read("Reports", "release-notes-3.721.99.md")) && /## R-0168/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-99: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-99: ${checks} checks — all green.`);
