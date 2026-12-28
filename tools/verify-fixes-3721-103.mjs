#!/usr/bin/env node
/**
 * verify-fixes-3721-103 — R-0174 and R-0175. Graham, 27 December 2026: "The
 * default rule is that a partial is treated as a failure unless it has a
 * specific entry", and an affliction's duration runs from its first stage.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const load = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);
const A = await load("module", "afflictions.mjs");
const P = await load("module", "poisons.mjs");
const DG = await load("module", "combat", "action-degrees.mjs");
const R = await load("module", "dice", "resolution.mjs");
const PE = await load("module", "peril-effect.mjs");

// A. A Partial with no entry of its own is a Failure (R-0174).
ok("A1 a stage save's Partial worsens it by 1, as a Failure does", A.stageDelta("partial") === 1 && A.stageDelta("partial") === A.stageDelta("failure"));
ok("A2 the rest of the ladder stands", [["heroic", -2], ["critical", -2], ["success", -1], ["fumble", 2], ["blunder", 2]].every(([d, n]) => A.stageDelta(d) === n));
ok("A3 held at the highest stage", A.applyStageChange(3, A.stageDelta("partial"), 3).stage === 3);
ok("A4 as the exposure save, a one-save poison and a peril already read it", A.initialExposureOutcome("partial").startingStage === 1
  && P.exposureResult({ outcomes: { failure: { effect: "Dazed" } } }, "partial").outcome?.degree === "failure"
  && PE.perilEffectOutcome(PE.perilEffectSpec("A creature attempts a Will save.\nFailure Frightened 2."), "partial").rows[0]?.value === 2);
ok("A5 and an action's own Partial is kept where it has one", DG.declaredDegree(["success", "failure"], "partial", R.DEGREES) === "failure" && DG.declaredDegree(["success", "partial", "failure"], "partial", R.DEGREES) === "partial");

// B. The duration runs from the first stage (R-0175).
const wf = read("module", "combat", "affliction-workflow.mjs");
const sweep = wf.slice(wf.indexOf("export async function sweepAfflictions("));
ok("B1 an affliction that incubates is given no end at the exposure; one that does not is", wf.includes("    endsAt: incubates ? null : await stampDuration(item),\n"));
ok("B2 its end is counted when the first stage begins", /async function beginFirstStage\([^)]*\) \{\n[^\n]+\n  await setRecord\(item, \{ incubationEndsAt: null, endsAt: await stampDuration\(item\) \}\);/.test(wf) && sweep.includes("await beginFirstStage(actor, item, stage);"));
ok("B3 one still incubating cannot be over", sweep.includes("const record = item.system.incubating ? { ...recordOf(item), endsAt: null } : recordOf(item);"));
ok("B4 nothing else restarts it", (wf.match(/await stampDuration\(item\)/g) ?? []).length === 2);

{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.103 or later, in both places", v(sys.version) >= v("3.721.103") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.103/.test(read("CHANGELOG.md")) && /R-0175/.test(read("Reports", "release-notes-3.721.103.md")) && /## R-0174/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## R-0175/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}
if (failures.length) { console.log(`verify-fixes-3721-103: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-103: ${checks} checks — all green.`);
