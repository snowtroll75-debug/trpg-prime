#!/usr/bin/env node
/**
 * verify-fixes-3721-47 — seam E1, registered check modifiers (R-0108), for
 * Dreams & Shadows Block 2b's Quiet Room: "-2-circumstance penalty to
 * Concentrate and Mental actions" within its area. Graham's Q2, 12 Dec 2026.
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
const strip = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/[^\n]*/g, "$1 ");
const M = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "dice", "module-check-modifiers.mjs")).href);
const API = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "module-api.mjs")).href);

/* N — what a module returns */
eq("N1 one modifier, typed circumstance by default, marked with its key", M.normaliseModuleModifiers("quiet", { label: "The Quiet Room", value: -2 }), [{ label: "The Quiet Room", value: -2, type: "circumstance", moduleModifier: "quiet" }]);
eq("N2 a list, its own type kept", M.normaliseModuleModifiers("k", [{ label: "A", value: 1, type: "status" }, { label: "B", value: -1 }]).map((m) => [m.label, m.type]), [["A", "status"], ["B", "circumstance"]]);
eq("N3 nothing, a zero, a nameless or a non-number: dropped", M.normaliseModuleModifiers("k", [null, { label: "Z", value: 0 }, { value: -2 }, { label: "X", value: "a" }]), []);
eq("N4 nothing returned: none", M.normaliseModuleModifiers("k", undefined), []);

/* A — asked, in order, one failure skipped */
{
  const seen = [];
  const warn = console.warn; console.warn = () => {};
  const out = await M.checkModifiersFor({ actor: {}, type: "skill", subject: "mentalFocus", traits: "Concentrate, Mental" }, [
    ["boom", () => { throw new Error("x"); }],
    ["quiet", (ctx) => { seen.push(ctx); return /mental|concentrate/i.test(ctx.traits) && ctx.type !== "save" ? { label: "The Quiet Room", value: -2 } : null; }]
  ]);
  console.warn = warn;
  eq("A1 the context reaches the module", [seen[0]?.type, seen[0]?.subject, seen[0]?.traits], ["skill", "mentalFocus", "Concentrate, Mental"]);
  eq("A2 a throwing modifier is skipped, the next still asked", out.map((m) => m.moduleModifier), ["quiet"]);
  ok("A3 registerCheckModifier refuses a non-function", API.registerCheckModifier("bad", 3) === false);
  ok("A4 and keeps a function, in order", API.registerCheckModifier("v47", () => null) === true && API.registeredCheckModifiers().some(([k]) => k === "v47"));
}

/* C — where the check asks */
{
  const ch = strip(read("module", "dice", "check.mjs"));
  const ev = ch.slice(ch.indexOf("  async evaluate() {"));
  const at = ev.indexOf("await this.#takeModuleModifiers();");
  ok("C1 asked in evaluate, the window every check passes through", at > 0);
  ok("C2 before the dice and before the outcome reads the modifiers", at < ev.indexOf("this.dice = this.presetDice") && at < ev.indexOf("buildOutcome"));
  ok("C3 never for a flat check or a preset one", /if \(this\.flat \|\| this\.presetModifiers \|\| !this\.actor\) return;/.test(ch));
  ok("C4 a reroll replaces, never doubles", /this\.modifiers = \[\.\.\.this\.modifiers\.filter\(\(m\) => !keys\.has\(m\.moduleModifier\)\), \.\.\.added\];/.test(ch));
  ok("C5 the action's own traits: a save's are not its own", /this\.actionTraits = String\(config\.actionTraits \?\? \(this\.type === "save" \? "" : this\.traits\) \?\? ""\);/.test(ch));
  ok("C6 the module sees the action traits", /traits: this\.actionTraits/.test(ch));
  const cw = read("module", "magic", "cast-workflow.mjs");
  eq("C7 every casting check carries its spell's traits", ["Item Attack", "Innate Attack", "Cast a Spell (the Strike's roll)", "Cast a Spell", "Spellcraft (innate)", "Touch Attack"].map((l) => new RegExp("actionTraits: String\\(spell\\.system\\?\\.traits \\?\\? \"\"\\),\\n\\s*label: `\\$\\{spell\\.name\\} — " + l.replace(/[()']/g, (c) => "\\" + c) + "`,").test(cw)), [true, true, true, true, true, true]);
  ok("C8 on the API", /registerCheckModifier: \(key, fn, moduleId\) => registerCheckModifier\(key, fn, moduleId\)/.test(read("module", "module-api-workflow.mjs")));
  ok("C9 skill actions already set their traits", /traits: actionCheckTraits\(action, createItemTypeKey\)/.test(read("module", "combat", "action-workflow.mjs")));
}

/* R — records */
ok("R1 repair log", /## R-0108 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 notes", /registerCheckModifier/.test(read("Reports/release-notes-3.721.47.md")));
ok("R3 API reference", /registerCheckModifier/.test(read("TRG_CORE_API_REFERENCE.md")) && /actionTraits/.test(read("TRG_CORE_API_REFERENCE.md")));

if (failures.length) { console.log(`verify-fixes-3721-47: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-47: OK — ${checks} checks.`);
