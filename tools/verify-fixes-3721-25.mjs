#!/usr/bin/env node
/**
 * verify-fixes-3721-25 — one opening for a module (R-0078; Graham, 6 December 2026: "Yes please"):
 *   T a cast refused for the targets chosen, asked once the target set is final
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
const hooks = await load("module", "magic", "cast-hooks.mjs");

/* T — the register */
const problemsBefore = api.registrationProblems().length;
ok("T1 a target refusal is registered under its key, and counted once however often it is registered",
  api.registerCastTargetRefusal("t-armour", () => "", "t") === true && api.registerCastTargetRefusal("t-armour", () => "", "t") === true
  && api.registeredCastTargetRefusals().length === 1 && api.registrationProblems().length === problemsBefore);
ok("T2 one without a function, or without a key, is refused and reported",
  api.registerCastTargetRefusal("t-bad", "no") === false && api.registerCastTargetRefusal("", () => "") === false
  && api.registrationProblems().length === problemsBefore + 2 && api.registeredCastTargetRefusals().length === 1);
ok("T3 it is a register of its own: the refusal asked before the picker is not asked again", api.registeredCastRefusals().length === 0);

/* T — the asking */
const seen = [];
api.registerCastTargetRefusal("t-armour", (ctx) => { seen.push(ctx); return ctx.targets.some((t) => t.bare) ? `  ${ctx.targets.filter((t) => t.bare).map((t) => t.name).join(", ")} wears no armour.  ` : null; }, "t");
const ctx = (targets) => ({ actor: { name: "Caster" }, spell: { name: "Armour Lock" }, spellData: { ppCost: 4 }, targets, innate: false, itemCast: false, ritual: false });
ok("T4 no reason given: the cast goes on", (await hooks.castTargetRefusalFrom(ctx([{ name: "Bren" }]))) === "");
ok("T5 a reason stops it, trimmed, naming what the module said", (await hooks.castTargetRefusalFrom(ctx([{ name: "Bren" }, { name: "Asha", bare: true }]))) === "Asha wears no armour.");
ok("T6 the refusal is handed the caster, the spell, its data and the targets in order, with nothing missing among them",
  seen.at(-1).actor.name === "Caster" && seen.at(-1).spell.name === "Armour Lock" && seen.at(-1).spellData.ppCost === 4
  && same(seen.at(-1).targets.map((t) => t.name), ["Bren", "Asha"]) && seen.at(-1).ritual === false
  && (await hooks.castTargetRefusalFrom({ ...ctx([null, { name: "Cole" }, undefined]) })) === "" && same(seen.at(-1).targets.map((t) => t.name), ["Cole"]));
ok("T7 no targets at all is asked too, with an empty list", (await hooks.castTargetRefusalFrom({ actor: {}, spell: {} })) === "" && same(seen.at(-1).targets, []));
api.registerCastTargetRefusal("t-second", () => "second", "t");
ok("T8 the first reason given is the one shown", (await hooks.castTargetRefusalFrom(ctx([{ name: "Asha", bare: true }]))) === "Asha wears no armour." && (await hooks.castTargetRefusalFrom(ctx([{ name: "Bren" }]))) === "second");
api.registerCastTargetRefusal("t-armour", () => { throw new Error("broken"); }, "t");
const quiet = console.error; console.error = () => {};
ok("T9 a refusal that throws refuses nothing, and the next is still asked", (await hooks.castTargetRefusalFrom(ctx([{ name: "Bren" }]))) === "second");
console.error = quiet;
api.registerCastTargetRefusal("t-armour", () => 7, "t"); api.registerCastTargetRefusal("t-second", () => "   ", "t");
ok("T10 only a string with something in it is a reason", (await hooks.castTargetRefusalFrom(ctx([{ name: "Bren" }]))) === "");

/* T — where the cast asks */
const cw = read("module", "magic", "cast-workflow.mjs");
const iPicker = cw.indexOf("title: `${spell.name} — Select Target`");
const iAsk = cw.indexOf("const refusedAtTargets = await castTargetRefusalFrom({");
const iWarp = cw.indexOf("const warpMods = warp.mods;");
const iEarly = cw.indexOf("const refused = await castRefusalFrom({");
ok("T11 the cast asks after its own target picker and before the warps are settled; the earlier refusal still comes first",
  iPicker > 0 && iAsk > iPicker && iWarp > iAsk && iEarly > 0 && iEarly < iPicker);
ok("T12 it is handed the Actors the user has targeted then, and a reason warns and ends the cast with nothing spent",
  /targets: Array\.from\(game\.user\?\.targets \?\? \[\]\)\.map\(\(t\) => t\?\.actor\)\.filter\(Boolean\),\n\s+innate: Boolean\(spell\?\.system\?\.innate\), itemCast: Boolean\(spell\?\.getFlag\?\.\(SYSTEM_ID, "itemCast"\)\), ritual: Boolean\(ritual\)\n\s+\}\);\n\s+if \(refusedAtTargets\) \{\n\s+ui\.notifications\.warn\(refusedAtTargets\);\n\s+return null;\n\s+\}/.test(cw));
ok("T13 not for an area spell, a spell being stored, or a drunk potion", /if \(!storingNow && !drunkPotion && !isAreaSpell\(castShape\)\) \{\n\s+const \{ castTargetRefusalFrom \} = await import\("\.\/cast-hooks\.mjs"\);/.test(cw));
const wf = read("module", "module-api-workflow.mjs");
ok("T14 a module reaches it through the API", /registerCastTargetRefusal: \(key, refuse, moduleId\) => registerCastTargetRefusal\(key, refuse, moduleId\),/.test(wf) && /registerCastRefusal, registerCastTargetRefusal, registerDeferredTeleport,/.test(wf));

ok("R1 the repair log records R-0078", /## R-0078 — A cast refused for the targets chosen \(3\.721\.25\)/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /Graham, 6 December 2026: "Yes please"/.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the API reference names it, in its table and its own section", (read("TRG_CORE_API_REFERENCE.md").match(/registerCastTargetRefusal/g) ?? []).length >= 2 && /## Added in 3\.721\.25/.test(read("TRG_CORE_API_REFERENCE.md")));
ok("R3 the release notes and the changelog say so", /registerCastTargetRefusal/.test(read("Reports/release-notes-3.721.25.md")) && /## 3\.721\.25 — 6 December 2026/.test(read("CHANGELOG.md")));
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.25 or later, in both files", atLeast(system.version, "3.721.25") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-25: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-25: OK — ${checks} checks.\n`);
