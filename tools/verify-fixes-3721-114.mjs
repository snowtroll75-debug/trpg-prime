#!/usr/bin/env node
/**
 * verify-fixes-3721-114 — R-0191: a sourcebook's standing rule on the Casting
 * DC is part of the DC. R-0192: an interrupted Specialist Spell's Spell
 * Concentration is made against its reduced DC. Graham, 29 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const api = await import("../module/module-api.mjs");
const { standingCastingDC } = await import("../module/magic/spell-check-gates.mjs");
const { assembledCastingDC, promptCastingDC } = await import("../module/magic/casting-dc.mjs");

eq("A1 no rule, nothing", await standingCastingDC({}), []);
ok("A2 a rule must be a function", api.registerCastingDCRule("bad", 3) === false);
api.registerCastingDCRule("one", (ctx) => (ctx.highMagic ? { label: "Ley Bond", value: -1 } : null), "m");
api.registerCastingDCRule("two", async () => [{ label: "Null Aura", value: 3 }, { label: "", value: 2 }, { label: "Nought", value: 0 }, { label: "Broken", value: "x" }], "m");
const quiet = console.error; console.error = () => {};
api.registerCastingDCRule("throws", () => { throw new Error("no"); }, "m");
eq("A3 each rule's rows, read with the cast's facts; an unnamed, zero or broken row is dropped, and a failing rule costs its own answer", [await standingCastingDC({ highMagic: true }), await standingCastingDC({})], [[{ label: "Ley Bond", value: -1 }, { label: "Null Aura", value: 3 }], [{ label: "Null Aura", value: 3 }]]);
console.error = quiet;
eq("A4 they are parts of the DC the box says", promptCastingDC(assembledCastingDC({ totalPP: 2, casterLevel: 8, highMagicDelta: 2, eloquence: true, moduleParts: [{ label: "Ley Bond", value: -1 }] }), { totalPP: 2 }).dc, 13);

const cw = read("module", "magic", "cast-workflow.mjs");
ok("B1 asked before the box, and in the one sum both use", cw.indexOf("const standingDC = await standingCastingDC({") > 0 && cw.indexOf("const standingDC = await standingCastingDC({") < cw.indexOf("const castingDCAt = ") && cw.includes("moduleParts: [...standingDC, ...moduleParts],"));
ok("B2 told whether a check is rolled as the gates are", cw.split("rollsCheck: castingRollsCheck").length === 3);
ok("B3 a ritual's check takes them", /\.\.\.ritualPlan\.dcRows,[\s\S]{0,160}standingCastingDC\(\{[\s\S]{0,200}ritual: true, rollsCheck: true/.test(cw));
ok("B4 and an innate cast a zone makes roll", cw.includes("zone.dc += standingDC.reduce((sum, p) => sum + p.value, 0);"));
ok("B5 the API hands it to modules", read("module", "module-api-workflow.mjs").includes("registerCastingDCRule: (key, rule, moduleId) => registerCastingDCRule(key, rule, moduleId),"));

const pw = read("module", "magic", "pending-cast-workflow.mjs");
ok("C1 an interruption's Spell Concentration is against the DC the roll is read against", cw.includes("      dc: readDC\n    });") && pw.includes("increments, unit, size, bonus, dc, handle, castAP,") && pw.includes('data-dc="${record.dc}"'));

ok("C2 and a sustained spell's; a ritual's check has no Specialist step; the Casting DC a polymorph is countered against is kept as it was", cw.includes("        castingDC: dc,\n") && cw.includes("        concentrationDC: ritual ? dc : readDC,\n") && read("module", "trait-rules-workflow.mjs").includes("entry?.entry?.castingDC"));
ok("C3 it is recorded, and read; a spell sustained since before keeps its own", read("module", "magic", "active-spells.mjs").includes("concentrationDC: Number(concentrationDC ?? castingDC) || 0,") && read("module", "magic", "sustain-workflow.mjs").includes("{ dc: Number(entry.concentrationDC ?? entry.castingDC) || 0 }"));

{
  const v = (s) => String(s).split(".").reduce((n, x) => n * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.114 or later, in both places", v(sys.version) >= v("3.721.114") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0191[\s\S]*R-0192/.test(read("Reports", "release-notes-3.721.114.md")) && /## R-0192[\s\S]*## R-0191/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.114/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-114: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-114: ${checks} checks — all green.`);
