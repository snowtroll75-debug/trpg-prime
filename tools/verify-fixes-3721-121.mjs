#!/usr/bin/env node
/**
 * verify-fixes-3721-121 — R-0199: a charged item's PP is one number, whatever
 * its sheet had left there, and its sheet no longer leaves anything else. Graham, 29 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const { storedCharge } = await import("../module/charged-items.mjs");

eq("A1 a number is itself, 0 included", [6, 0, 12, "5"].map((u) => storedCharge(u, 12)), [6, 0, 12, 5]);
eq("A2 THE DEFECT: the empty pair the sheet left, the template's, and the null NaN became, are full", [{ value: null, max: null }, { value: 0, max: 0 }, { value: "", max: "" }, {}, null, undefined, NaN].map((u) => storedCharge(u, 12)), [12, 12, 12, 12, 12, 12, 12]);
eq("A3 a pair somebody filled in gives its value, a spent one too", [{ value: 4, max: 12 }, { value: 4, max: null }, { value: 0, max: 12 }].map((u) => storedCharge(u, 12)), [4, 4, 0]);
eq("A4 never below 0, never a fraction, never NaN", [storedCharge(-3, 12), storedCharge(2.7, 12), storedCharge({}, undefined)], [0, 2, 0]);

const doc = read("module", "documents", "item.mjs");
const base = doc.slice(doc.indexOf("  prepareBaseData() {"), doc.indexOf("  prepareDerivedData() {"));
ok("B1 every reader gets the number: the item sets it as it is prepared, on charged items alone", /const charged = this\.flags\?\.\["trg-prime"\]\?\.chargedItem;\s*if \(charged && this\.system && Number\.isFinite\(Number\(charged\.maximumPP\)\)\) \{\s*this\.system\.uses = storedCharge\(this\.system\.uses, charged\.maximumPP\);/.test(base));
const hbs = read("templates", "item", "item-sheet.hbs");
const gear = hbs.slice(hbs.indexOf("{{#if isGear}}"), hbs.indexOf('name="system.itemSize"'));
const split = gear.indexOf("{{else}}");
ok("B2 a charged item's sheet has one box for its PP and one for its maximum; the pair is other gear's", gear.indexOf("{{#if chargedItem}}") > 0 && gear.indexOf('name="system.uses" value="{{system.uses}}"') < split && gear.indexOf('name="system.uses"') > 0 && gear.indexOf('name="flags.trg-prime.chargedItem.maximumPP"') < split && gear.indexOf('name="flags.trg-prime.chargedItem.maximumPP"') > 0 && gear.indexOf('name="system.uses.value"') > split && gear.indexOf('name="system.uses.max"') > split);
ok("B3 the sheet says which it is", read("module", "sheets", "item-sheet.mjs").includes('context.chargedItem = this.item.flags?.["trg-prime"]?.chargedItem ?? null;'));

{
  const v = (s) => String(s).split(".").reduce((n, x) => n * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.121 or later, in both places", v(sys.version) >= v("3.721.121") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0199/.test(read("Reports", "release-notes-3.721.121.md")) && /## R-0199/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.121/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-121: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-121: ${checks} checks — all green.`);
