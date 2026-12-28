#!/usr/bin/env node
/**
 * verify-fixes-3721-107 — R-0180: a module can add a condition, and whatever
 * the system reads that names it then lays it. Graham, 28 December 2026.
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
globalThis.game ??= { combat: null, time: { worldTime: 0 }, i18n: { localize: (s) => s }, user: { isGM: true } };
globalThis.Hooks ??= { on() {}, once() {}, callAll() {} };
globalThis.foundry ??= { applications: { api: { DialogV2: class {}, HandlebarsApplicationMixin: (c) => c, ApplicationV2: class {} } }, utils: {} };

const registry = await import("../module/conditions/registry.mjs");
const api = await import("../module/module-api.mjs");
const peril = await import("../module/peril-effect.mjs");
const defences = await import("../module/defences.mjs");
const parser = await import("../module/effect-parser.mjs");
const { CONDITIONS, CONDITION_IDS, conditionHasTrait, resolveConditions } = registry;

// Nothing registered: exactly as shipped.
ok("A1 an empty registry leaves the printed list alone", JSON.stringify(Object.keys(CONDITIONS)) === JSON.stringify(CONDITION_IDS) && CONDITION_IDS.length === 38, String(CONDITION_IDS.length));
const before = JSON.stringify(peril.perilEffectSpec("Failure Rattled 2 for 1 round")?.conditions?.failure ?? []);
ok("A2 and an unknown name is still not read", before === "[]", before);

const laid = [];
const spec = { label: "Rattled", valued: true, traits: ["Mental"], immune: (a) => a?.steady === true,
  lay: async (actor, o) => { laid.push(o); const e = { value: o.value, updates: {}, getFlag: (_s, k) => (k === "sourceTraits" ? ["mental"] : e.value), statuses: new Set(["rattled"]), update: async (u) => { Object.assign(e.updates, u); } }; actor.effects.push(e); return e; } };
ok("B1 a condition is added", api.registerCondition("rattled", spec, "m") === true && CONDITIONS.rattled?.label === "Rattled" && CONDITIONS.rattled.registered);
ok("B2 with its traits", conditionHasTrait("rattled", "mental"));
ok("B3 and it takes part in what a creature has", resolveConditions(["rattled", "blinded"]).effective.has("rattled"));
const problems = () => api.registrationProblems().length; const was = problems();
ok("B4 a printed key or name is refused, in any case", api.registerCondition("prone", spec) === false && api.registerCondition("flatfooted", spec) === false && api.registerCondition("mine", { ...spec, label: "Flat-Footed" }) === false && problems() === was + 3 && CONDITIONS.prone.label === "Prone" && !CONDITIONS.prone.registered);
ok("B5 so is one with no name, key or lay", !api.registerCondition("x", { ...spec, label: "" }) && !api.registerCondition("a.b", { ...spec, label: "Q" }) && !api.registerCondition("x", { label: "Q" }));
let threw = false; try { CONDITIONS.prone = {}; } catch { threw = true; }
ok("B6 a printed one cannot be overwritten or removed", threw && registry.removeRegisteredCondition("prone") === false && CONDITIONS.prone.label === "Prone");

const rows = peril.perilEffectSpec("Failure Rattled 2 for 1 round and Prone").conditions.failure;
ok("C1 a result is read: the value and the clock", rows.some((r) => r.key === "rattled" && r.value === 2 && r.rounds === 1) && rows.some((r) => r.key === "prone"), JSON.stringify(rows));
ok("C2 an Immunity names it", defences.classifyDefence("Rattled").conditions.includes("rattled") && /registeredConditionId\(lower\)/.test(read("module", "defences.mjs")));
ok("C3 a table names it by its name, not in passing prose", parser.conditionMentions("Rattled 2 and rattled 3").filter((m) => m.key === "rattled").map((m) => m.value).join() === "2");

{
  const { conditionSaveLine } = await import("../module/magic/condition-save.mjs");
  const said = (condition) => conditionSaveLine({ label: "X", save: "will", condition }, "T", "success", { ends: true });
  ok("C4 its save calls it by its name, and a printed one as before", /Rattled ends/.test(said("rattled")) && /frightened ends/.test(said("frightened")), said("rattled"));
}
const { applyConditionTags } = await import("../module/combat/effect-application-workflow.mjs");
{
  const passed = [];
  const actor = { name: "T", effects: [], isImmuneToCondition: () => false, toggleStatusEffect: async (key, o) => { passed.push({ key, ...o }); return CONDITIONS[key].lay(actor, o); } };
  const said = await applyConditionTags(actor, [{ key: "rattled", label: "Rattled", value: 2 }], {});
  ok("D1 it is laid as a new application, on its own clock", passed[0]?.fresh === true && passed[0].timed === false && passed[0].value === 2 && said[0]?.value === 2, JSON.stringify(passed));
  await applyConditionTags(actor, [{ key: "rattled", label: "Rattled", value: 3, expiresRound: 5 }], { sourceTraits: ["fear"] });
  ok("D2 the incoming value goes as it came; what lays it brings its clock", passed[1]?.value === 3 && passed[1].timed === true && actor.effects[1].updates["flags.trg-prime.conditionExpiresRound"] === 5, JSON.stringify(actor.effects[1].updates));
  ok("D3 with the traits of what laid it, beside its own", JSON.stringify(actor.effects[1].updates["flags.trg-prime.sourceTraits"]) === '["mental","fear"]', JSON.stringify(actor.effects[1].updates));
  const immune = await applyConditionTags({ ...actor, isImmuneToCondition: () => true }, [{ key: "rattled", label: "Rattled", value: 2 }], {});
  ok("D4 an immune creature takes nothing", immune[0]?.immune === true && passed.length === 2);
}

const actorFile = read("module", "documents", "actor.mjs");
ok("E1 the actor asks the condition's own immunity", /CONDITIONS\[statusId\]\?\.immune\?\.\(this\)/.test(actorFile));
{
  // The method itself, on a stand-in.
  const body = /async #toggleRegistered\(id, condition, options\) \{([\s\S]*?)\n  \}\n\n  \/\*\* Create or update/.exec(actorFile)?.[1] ?? "";
  const run = new Function("promptConditionValue", `return async function (id, condition, options) {${body}\n}`)(async () => ({ action: "apply", value: 4 }));
  const make = (n) => { const a = { gone: [], effects: Array.from({ length: n }, (_, i) => ({ id: `e${i}`, disabled: false, statuses: new Set(["rattled"]), getFlag: () => 1 })), deleteEmbeddedDocuments: async (_t, ids) => { a.gone.push(...ids); } }; return a; };
  const said = []; const cond = { valued: true, lay: async (_a, o) => { said.push(o); return "effect"; } };
  let a = make(2); ok("F1 off takes every one of them", (await run.call(a, "rattled", cond, { active: false })) === false && a.gone.join() === "e0,e1" && !said.length);
  a = make(1); ok("F2 a value of 0 is off", (await run.call(a, "rattled", cond, { value: 0 })) === false && a.gone.length === 1);
  a = make(0); await run.call(a, "rattled", cond, { value: 2 }); ok("F3 a value set outright is not a new application", said[0]?.value === 2 && said[0].fresh === false && said[0].timed === false);
  await run.call(a, "rattled", cond, { value: 2, fresh: true, timed: true, force: true }); ok("F4 and a new one says so", said[1]?.fresh && said[1].timed && said[1].force);
  await run.call(a, "rattled", cond, { active: true }); ok("F5 with no value it is asked for", said[2]?.value === 4);
  a = make(1); ok("F6 one with no value toggles", (await run.call(a, "rattled", { ...cond, valued: false }, {})) === false && a.gone.length === 1);
}
ok("E2 after the immunity and the relay", actorFile.indexOf("if (condition?.registered) return this.#toggleRegistered") > actorFile.indexOf("if (statusRelayNeeded(this, game.user))"));

const { offerRegisteredConditions } = await import("../module/conditions/manager.mjs");
CONFIG.statusEffects = [{ id: "prone" }]; offerRegisteredConditions(); offerRegisteredConditions();
ok("G1 the token offers it, once", CONFIG.statusEffects.filter((s) => s.id === "rattled").length === 1);
CONFIG.statusEffects = [{ id: "rattled", own: true }]; offerRegisteredConditions();
ok("G1b and never beside an entry the module put there", CONFIG.statusEffects.length === 1 && CONFIG.statusEffects[0].own);
CONFIG.statusEffects = []; api.registerCondition("rattled", { ...spec, hud: false }); offerRegisteredConditions();
ok("G2 unless the module offers its own", !CONFIG.statusEffects.some((s) => s.id === "rattled"));
ok("G3 a module may give its condition a new form, and take it back", api.unregisterCondition("rattled") === true && !CONDITIONS.rattled && JSON.stringify(Object.keys(CONDITIONS)) === JSON.stringify(CONDITION_IDS));
ok("G4 both are on the module API", /registerCondition: \(key, spec, moduleId\)/.test(read("module", "module-api-workflow.mjs")) && /unregisterCondition: \(key\)/.test(read("module", "module-api-workflow.mjs")));

{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.107 or later, in both places", v(sys.version) >= v("3.721.107") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.107/.test(read("CHANGELOG.md")) && /R-0180/.test(read("Reports", "release-notes-3.721.107.md")) && /## R-0180/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}
if (failures.length) { console.log(`verify-fixes-3721-107: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-107: ${checks} checks — all green.`);
process.exit(0);
