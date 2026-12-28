#!/usr/bin/env node
/**
 * verify-fixes-3721-109 — R-0182: a sourcebook's archetype prepares cantrips
 * each day as the Priest does. Graham, 28 December 2026 (the Mentalist).
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };

globalThis.CONFIG ??= { statusEffects: [], specialStatusEffects: {} };
globalThis.ui ??= { notifications: { info() {}, warn() {} } };
globalThis.game ??= { i18n: { localize: (s) => s }, user: { isGM: true } };
globalThis.Hooks ??= { on() {}, once() {}, callAll() {} };
globalThis.foundry ??= { applications: { api: { DialogV2: class {}, HandlebarsApplicationMixin: (c) => c, ApplicationV2: class {} } }, utils: {} };

const ac = await import("../module/magic/archetype-casting.mjs");
const api = await import("../module/module-api.mjs");
const { featSheetTradition } = await import("../module/magic/feat-casting.mjs");
const feat = (name) => ({ id: name, type: "feat", name });
const spell = (tradition, source) => ({ type: "spell", name: "S", system: { tradition, ppCost: 0 }, flags: { "trg-prime": { archetypeCantrip: { source, kind: "daily" } } } });

ok("A1 unregistered, a sourcebook's feat is no source", ac.archetypeCastingSources([feat("Mentalist")]).length === 0);
ok("A2 it registers", api.registerArchetypeCasting("Mentalist", { tradition: "ethereal", dailyCantrips: 2 }, "m") === true && api.registerArchetypeCasting("Dabbler", { tradition: "any", dailyCantrips: 1 }, "m") === true);
const was = api.registrationProblems().length;
ok("A3 one of the core's own, no tradition and no cantrips are refused, and reported", !api.registerArchetypeCasting("Priest", { tradition: "ethereal", dailyCantrips: 9 }) && !api.registerArchetypeCasting("X", { dailyCantrips: 2 }) && !api.registerArchetypeCasting("X", { tradition: "arcane" }) && api.registrationProblems().length === was + 3 && ac.archetypeCastingByName("Priest").tradition === "divinity");

const [m] = ac.archetypeCastingSources([feat("Mentalist")]);
const [d] = ac.archetypeCastingSources([feat("Dabbler")]);
ok("B1 it is a source: two a day, prepared from the list", m?.style === "list" && ac.archetypeCantripState(m, { daily: [] }).dailyRemaining === 2);
ok("B2 of its tradition only", ac.archetypeCantripEligible({ tradition: "divinity, ethereal", ppCost: 0 }, m) && !ac.archetypeCantripEligible({ tradition: "arcane", ppCost: 0 }, m) && !ac.archetypeCantripEligible({ tradition: "ethereal", ppCost: 1 }, m));
ok("B3 'any' takes every printed tradition, and no spell without one", ["arcane", "verdant"].every((t) => ac.archetypeCantripEligible({ tradition: t, ppCost: 0 }, d)) && !ac.archetypeCantripEligible({ tradition: "", ppCost: 0 }, d));
ok("B4 its cantrips are counted", ac.archetypeCantrips([spell("ethereal", "mentalist"), spell("divinity", "priest")], "mentalist").daily.length === 1);

ok("C1 a Fighter's is cast on Charisma", ac.archetypeSpellcraftAbility(spell("ethereal", "mentalist"), "intelligence") === "charisma" && ac.archetypeSpellcraftAbility(spell("ethereal", "mentalist"), "charisma") === null);
const attrs = { wisdom: { total: 1 }, charisma: { total: 3 }, constitution: { total: 0 } };
ok("C2 'any' is cast on the spell's own tradition, the best of several", ac.archetypeSpellcraftAbility(spell("divinity", "dabbler"), "intelligence", { attributes: attrs }) === "wisdom" && ac.archetypeSpellcraftAbility(spell("divinity, ethereal, verdant", "dabbler"), "intelligence", { attributes: attrs }) === "charisma");
ok("C3 or the caster's own, when it is one of them", ac.archetypeSpellcraftAbility(spell("divinity, ethereal", "dabbler"), "wisdom", { tradition: "divinity", attributes: attrs }) === null);
ok("C3b a Fighter has none of their own: Intelligence is only the field's default", ac.archetypeSpellcraftAbility(spell("arcane, ethereal", "dabbler"), "intelligence", { tradition: "", attributes: attrs }) === "charisma");
ok("C4 the cast passes the attributes", /archetypeSpellcraftAbility\(spell, system\.magic\?\.castingAbility, \{ tradition: system\.magic\?\.tradition, attributes: system\.attributes \}/.test(read("module", "magic", "cast-workflow.mjs")));
ok("C5 the sheet takes its tradition; 'any' sets none and hides nobody else's", featSheetTradition([m], [], {})?.ability === "charisma" && featSheetTradition([d], [], {}) === null && featSheetTradition([m, d], [], {})?.tradition === "ethereal");

ok("D1 it claims no BSB", !/BSB/.test(ac.archetypeCasterLevelNote(m, { casterLevelSource: "none", knightTable: { a: { tradition: "ethereal", label: "Z" } } })) && /cantrips/.test(ac.archetypeCasterLevelNote(m, { casterLevelSource: "none" })));
ok("D2 the API and the Use helper", /registerArchetypeCasting: \(name, spec, moduleId\)/.test(read("module", "module-api-workflow.mjs")) && typeof (await import("../module/feats-workflow.mjs")).MODULE_HELPERS.runArchetypeCasting === "function" && /`registerArchetypeCasting`/.test(read("TRG_CORE_API_REFERENCE.md")));

{
  const v = (s) => { const [a, b, c] = String(s).split(".").map(Number); return a * 1e6 + b * 1e3 + c; };
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.109 or later, in both places", v(sys.version) >= v("3.721.109") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.109/.test(read("CHANGELOG.md")) && /R-0182/.test(read("Reports", "release-notes-3.721.109.md")) && /## R-0182/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}
if (failures.length) { console.log(`verify-fixes-3721-109: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-109: ${checks} checks — all green.`);
process.exit(0);
