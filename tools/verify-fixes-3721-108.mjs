#!/usr/bin/env node
/**
 * verify-fixes-3721-108 — R-0181: a race, heritage or background that declares
 * a choice has a Use button, listed by name or not. Graham, 28 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };

let typed = null; const asked = []; const told = [];
globalThis.CONFIG ??= { statusEffects: [], specialStatusEffects: {} };
globalThis.ui = { notifications: { info: (m) => told.push(m), warn: (m) => told.push(m) } };
globalThis.game ??= { i18n: { localize: (s) => s }, user: { isGM: false }, packs: [], settings: { get: () => null } };
globalThis.Hooks ??= { on() {}, once() {}, callAll() {} };
globalThis.ChatMessage ??= { create: async () => {}, getSpeaker: () => ({}) };
globalThis.foundry = { applications: { api: { DialogV2: { wait: async (o) => { asked.push(o.content); return typed === null ? "cancel" : { text: typed, choice: typed }; } }, HandlebarsApplicationMixin: (c) => c, ApplicationV2: class {} } }, utils: {} };

const feats = await import("../module/feats-workflow.mjs");
const choice = { label: "Legal Lore, Theology or Warfare", prompt: "Your Numari specialist skill", placeholder: "x" };
const make = (type, name, flags) => ({ id: "h1", type, name, system: {}, flags: { "trg-prime": flags }, getFlag(s, k) { return this.flags[s]?.[k]; } });
const numari = make("heritage", "Numari", { specialistChoice: choice });
const has = (i) => feats.hasFeatAutomation(i.name, i.type, i);

ok("A1 a heritage that declares a specialist skill has Use", has(numari));
ok("A2 and one that declares a spell", has(make("heritage", "Taurin", { spellChoice: { label: "verdant cantrip" } })));
ok("A3 a race and a background too", has(make("race", "Zz", { skillChoice: { count: 1 } })) && has(make("background", "Zz", { specialistChoice: choice })));
ok("A4 one with nothing to choose has none", !has(make("heritage", "Akindri", {})));
ok("A5 a feat's flag is not read here", !has(make("feat", "Zz", { specialistChoice: choice })));
ok("B1 the tooltip says what is chosen", feats.featAutomationHint("Numari", "heritage", numari).includes("Legal Lore, Theology or Warfare"));
ok("B2 a listed name keeps its own", feats.featAutomationHint("Scout", "background", make("background", "Scout", { specialistChoice: choice })).startsWith("Name the terrain"));

const updates = [];
const actor = { id: "a1", name: "T", items: [numari], effects: [], system: { specialistSkills: {} }, getFlag: () => undefined, setFlag: async () => {}, update: async (u) => { updates.push(u); } };
typed = "Theology";
let error = ""; try { await feats.useFeat(actor, numari); } catch (e) { error = e.message; }
ok("C1 pressing it asks the heritage's own question", asked.some((c) => c.includes("Your Numari specialist skill")), told.join() || error);
ok("C2 and the answer is written to the sheet", JSON.stringify(updates).includes("Theology"), error || JSON.stringify(updates));

const listed = make("heritage", "Numari", { specialistChoice: { ...choice, from: ["Legal Lore", "Theology", "Warfare"] } });
asked.length = 0; updates.length = 0; typed = "Warfare";
await feats.useFeat({ ...actor, items: [listed], system: { specialistSkills: { theology: { label: "Theology" } } }, getFlag: (_s, k) => (k === "backgroundChoiceKeys" ? { h1: ["theology"] } : undefined) }, listed);
ok("D1 a choice with printed options is a list of them, and nothing to type in", (asked[0]?.match(/<option/g) ?? []).length === 3 && !/type="text"/.test(asked[0]), asked[0]);
ok("D2 it opens on the present choice", /value="Theology" selected/.test(asked[0] ?? ""), asked[0]);
ok("D3 the pick is written", JSON.stringify(updates).includes("Warfare"), JSON.stringify(updates));

{
  const v = (s) => { const [a, b, c] = String(s).split(".").map(Number); return a * 1e6 + b * 1e3 + c; };
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.108 or later, in both places", v(sys.version) >= v("3.721.108") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.108/.test(read("CHANGELOG.md")) && /R-0181/.test(read("Reports", "release-notes-3.721.108.md")) && /## R-0181/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}
if (failures.length) { console.log(`verify-fixes-3721-108: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-108: ${checks} checks — all green.`);
process.exit(0);
