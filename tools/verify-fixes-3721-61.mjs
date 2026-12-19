#!/usr/bin/env node
/**
 * verify-fixes-3721-61 — the Death or Fatal save decides the death, not the
 * row's words (R-0122). Found live testing Dreams & Shadows 0.13.0 (16
 * December 2026): Mental 99's "Target dies instantly" was parsed into a Dead
 * condition and applied after the dream route had turned the death into Dream
 * Defeat, leaving the waking actor Dead at 12 HP.
 *
 *   A  the pure rule, against the six rows that carry the tag
 *   B  the workflow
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

const A = await mod("combat", "attack.mjs");
const P = await mod("effect-parser.mjs");
const { CRITICAL_TABLES } = await mod("data", "critical-tables.mjs");

/* A — the rule */
{
  const tagged = [];
  for (const [table, rows] of Object.entries(CRITICAL_TABLES)) for (const r of rows) if (P.resolveEffectiveConditions(r, null).some((t) => t.key === "dead")) tagged.push(`${table} ${r.min} ${r.persistence}`);
  eq("A1 the six rows whose words read as Dead", tagged, ["bludgeoning 99 Death", "piercing 96 Fatal", "piercing 99 Death", "acid 99 Death", "electricity 96 Death", "mental 99 Death"]);
  const every = Object.entries(CRITICAL_TABLES).flatMap(([table, rows]) => rows.map((r) => ({ table, r })));
  ok("A2 every one of them is a Death or Fatal row: the save is always there to decide", every.filter(({ r }) => P.resolveEffectiveConditions(r, null).some((t) => t.key === "dead")).every(({ table, r }) => A.deathOrFatalSave(r, table, 5) !== null));
  const mental99 = CRITICAL_TABLES.mental.find((r) => r.min === 99);
  const save = A.deathOrFatalSave(mental99, "mental", 5);
  eq("A3 on a Death row the Dead tag goes", A.tagsAfterDeathSave(P.resolveEffectiveConditions(mental99, null), save), []);
  eq("A4 the row's other conditions stay", A.tagsAfterDeathSave([{ key: "dead" }, { key: "dazed", value: 5 }], save), [{ key: "dazed", value: 5 }]);
  eq("A5 a row with no save keeps every tag", A.tagsAfterDeathSave([{ key: "dead" }, { key: "dazed", value: 1 }], null), [{ key: "dead" }, { key: "dazed", value: 1 }]);
  eq("A6 nothing in, nothing out", A.tagsAfterDeathSave(undefined, save), []);
}

/* B — the workflow */
{
  const W = read("module", "combat", "attack-workflow.mjs");
  ok("B1 the injury's tags pass through the rule before anything applies them", /\), \{ active: skeweringActive, severity \}\), tableKey, DAMAGE_TYPES\);\n(?:\s*\/\/.*\n)+\s*tags = tagsAfterDeathSave\(tags, save\);/.test(W));
  ok("B2 with the save itself (the one the death branch read)", W.indexOf("const save = deathOrFatalSave(") > 0 && W.indexOf("const save = deathOrFatalSave(") < W.indexOf("tags = tagsAfterDeathSave(tags, save);"));
  ok("B3 the rule is imported", /deathOrFatalSave,\n\s+tagsAfterDeathSave,/.test(W));
}

/* Z — records */
ok("Z1 repair log", /## R-0122 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("Z2 notes", ["dies instantly", "Dream Defeat"].every((w) => read("Reports/release-notes-3.721.61.md").includes(w)));
ok("Z3 the version", (() => { const [a, b, c] = JSON.parse(read("system.json")).version.split(".").map(Number); return a > 3 || b > 721 || c >= 61; })());

if (failures.length) { console.log(`verify-fixes-3721-61: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-61: OK — ${checks} checks.`);
