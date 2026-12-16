#!/usr/bin/env node
/**
 * verify-fixes-3721-63 — a poison stage's condition with its own duration, and
 * a rolled value (R-0124). Dreams & Shadows Block 10, Graham's Q1 ("Core seam:
 * own durations") and Q2 ("Roll it, give Bleeding"), 16 December 2026.
 *
 *   A  the plan (poisons.mjs stageConditionPlan), driven
 *   B  the workflow applies one clock per group, and rolls the die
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

const P = await mod("poisons.mjs");
const { CONDITIONS } = await mod("conditions", "registry.mjs");

/* A — the plan */
eq("A1 False Dawn Draught 3: confused for 1 round, sickened 1 for the stage's own clock",
  P.stageConditionPlan([{ key: "confused", duration: "1 round" }, { key: "sickened", value: 1 }], CONDITIONS),
  [{ key: "confused", label: "Confused", value: null, duration: "1 round", rollValue: "" }, { key: "sickened", label: "Sickened", value: 1, duration: "", rollValue: "" }]);
eq("A2 Black Lace Venom: Bleeding of a 1d4 die, rolled when the stage takes hold",
  P.stageConditionPlan([{ key: "bleeding", value: "1d4" }], CONDITIONS), [{ key: "bleeding", label: "Bleeding", value: 1, duration: "", rollValue: "1d4" }]);
eq("A3 a die on an unvalued condition is ignored", P.stageConditionPlan([{ key: "blinded", value: "1d4" }], CONDITIONS)[0].rollValue, "");
eq("A4 an unknown condition is dropped, a missing list is none", [P.stageConditionPlan([{ key: "nope" }], CONDITIONS), P.stageConditionPlan(undefined, CONDITIONS)], [[], []]);
eq("A5 the core's own stages are unchanged: a numbered value, no duration of its own", P.stageConditionPlan([{ key: "sickened", value: 2 }, { key: "unconscious", value: null }], CONDITIONS).map((c) => [c.key, c.value, c.duration, c.rollValue]), [["sickened", 2, "", ""], ["unconscious", null, "", ""]]);
eq("A6 a die with a modifier is a die; words are not", [P.stageConditionPlan([{ key: "bleeding", value: "1d4+1" }], CONDITIONS)[0].rollValue, P.stageConditionPlan([{ key: "bleeding", value: "lots" }], CONDITIONS)[0].value], ["1d4+1", 1]);

/* B — the workflow */
{
  const W = read("module", "combat", "affliction-workflow.mjs");
  ok("B1 the stage's conditions come from the plan", /const planned = stageConditionPlan\(entry\?\.conditions, CONDITIONS\);/.test(W));
  ok("B2 a die is rolled when the stage takes hold", /if \(c\.rollValue\) c\.value = Math\.max\(1, Number\(\(await new Roll\(c\.rollValue\)\.evaluate\(\)\)\.total\) \|\| 1\);/.test(W));
  ok("B3 each condition takes its own clock, or the stage's", /const clock = c\.duration \|\| stageText;/.test(W) && /const done = await applyConditionTags\(actor, tags, await timingFor\(clock\)\);/.test(W));
  ok("B4 the record keeps the rolled value, so the stage change takes back what it gave", /value: planned\.find\(\(t\) => t\.key === a\.key\)\?\.value \?\? null/.test(W));
}

/* Z — records */
ok("Z1 repair log", /## R-0124 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("Z2 notes", ["own duration", "Bleeding"].every((w) => read("release-notes-3.721.63.md").includes(w)));
ok("Z3 the version", (() => { const [a, b, c] = JSON.parse(read("system.json")).version.split(".").map(Number); return a > 3 || b > 721 || c >= 63; })());

if (failures.length) { console.log(`verify-fixes-3721-63: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-63: OK — ${checks} checks.`);
