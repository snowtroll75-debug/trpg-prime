#!/usr/bin/env node
/**
 * verify-fixes-3721-60 — a registered class access passes the class-feat
 * picker's source gate (R-0121). Found in the live check of Pillars of Faith
 * 0.13.5 (16 December 2026): Echoes of Steel's Primal Endurance, source-tagged
 * Beastwalker, was refused to the Folkwarden and the Shaman before their
 * access list was read.
 *
 *   A  the picker, driven with stand-in entries
 *   Z  records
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

const PF = await mod("picker-filters.mjs");
const API = await mod("module-api.mjs");

/* A — the picker */
{
  API.registerClass?.("Beastwalker", { traits: [] }, "verify");
  API.registerClass?.("Folkwarden", { traits: [] }, "verify");
  API.registerFeatAccess("class", "Folkwarden", ["Primal Endurance"], "verify");
  const feat = (name, sourceClass, traits) => ({ name, type: "feat", system: { category: "Class", sourceClass, traits, prerequisites: "" } });
  const pass = (cls, entry) => PF.buildPickerFilter("classFeat", { class: cls, ownClass: cls })(entry);
  const primal = feat("Primal Endurance", "Beastwalker", "Beastwalker");
  const other = feat("Wild Roar", "Beastwalker", "Beastwalker");
  eq("A1 a feat source-tagged for another class is offered to a class whose access list names it", pass("Folkwarden", primal), true);
  eq("A2 one it does not name stays closed", pass("Folkwarden", other), false);
  eq("A3 a class with no such list is still refused it", pass("Healer", primal), false);
  eq("A4 its own class still has it", pass("Beastwalker", primal), true);
  eq("A5 an untagged core feat on a list is unchanged", (() => { API.registerFeatAccess("class", "Folkwarden", ["Wild Stride"], "verify"); return pass("Folkwarden", feat("Wild Stride", "", "Druid, Ranger")); })(), true);
  const src = read("module", "picker-filters.mjs");
  ok("A6 the gate reads the list beside the tag", /if \(!matchesSource\(entry\.system\?\.sourceClass, \[className, \.\.\.openedByTrait\]\.join\(", "\)\)\n\s*&& !hasRegisteredFeatAccess\("class", className, entry\.name\)\) return false;/.test(src));
}

/* Z — records */
ok("Z1 repair log", /## R-0121 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("Z2 notes", ["Primal Endurance", "Pillars of Faith"].every((w) => read("Reports/release-notes-3.721.60.md").includes(w)));
ok("Z3 the version", (() => { const [a, b, c] = JSON.parse(read("system.json")).version.split(".").map(Number); return a > 3 || b > 721 || c >= 60; })());

if (failures.length) { console.log(`verify-fixes-3721-60: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-60: OK — ${checks} checks.`);
