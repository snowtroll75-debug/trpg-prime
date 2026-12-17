#!/usr/bin/env node
/**
 * verify-fixes-3721-72 — Pick Lock and Disable Device take the GM's DC
 * (R-0134). Graham, 17 December 2026: "The system seems to generate this as
 * a level DC at the moment which is wrong. The DC should be determined by
 * the complexity of the lock, thus GM assigned. Disable Device should also
 * be the same."
 *
 *   A  the default-DC rule, driven
 *   B  the workflow and the card still reach a degree
 *   Z  records
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const D = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "combat", "action-default-dc.mjs")).href);

/* A — the rule */
{
  for (const key of ["pickLock", "disableADevice"]) {
    ok(`A1 ${key}: no level DC is pre-filled, at any level`, [0, 1, 5, 20].every((level) => D.defaultActionDC({ actionKey: key, against: "none", level }) === null));
    ok(`A2 ${key}: so no "Medium (level + 14)" caption`, D.defaultDCCaption({ resolvedDC: null, suggestedDC: D.defaultActionDC({ actionKey: key, against: "none", level: 5 }), finalDC: null, level: 5 }) === null);
    ok(`A3 ${key}: a DC from elsewhere (a peril's Disable DC) still stands`, D.defaultActionDC({ actionKey: key, against: "none", resolvedDC: 23, level: 5 }) === 23);
  }
  ok("A4 both are listed as the GM's to assign, and not as defaulting", JSON.stringify([...D.GM_ASSIGNED_DC].sort()) === JSON.stringify(["disableADevice", "pickLock"]) && !D.DEGREE_GATED_WITHOUT_DC.includes("pickLock") && !D.DEGREE_GATED_WITHOUT_DC.includes("disableADevice"));
  ok("A5 the other defaulting actions are unchanged", D.defaultActionDC({ actionKey: "coverTracks", against: "none", level: 4 }) !== null && D.defaultActionDC({ actionKey: "studyTarget", against: "none", level: 4 }) !== null);
}

/* B — a degree is still reached */
{
  const W = read("module", "combat", "action-workflow.mjs");
  const C = read("module", "dice", "check-card-interactions.mjs");
  ok("B1 the dialog opens on the GM's DC: it is given no suggestion for these", /dc: resolved\.dc \?\? suggestedDC,/.test(W) && /const suggestedDC = defaultActionDC\(\{/.test(W));
  ok("B2 the roll carries its outcome for a late DC", /const pendingOutcome = pendingOutcomeContext\(actor, action, outcomeContext\);/.test(W) && /TRGCheck\.roll\(\{ pendingOutcome, \.\.\.rollConfig \}\)/.test(W));
  ok("B3 the card's Set DC applies it once the GM enters the lock's DC", /async function onSetDC\(/.test(C) && /await resumeActionOutcome\(/.test(C));
  ok("B4 the successes are still counted on the degree", /action\.key === "disableADevice" \|\| action\.key === "pickLock"\) && degree\)/.test(W));
  ok("B5 a targeted peril still sets Disable Device's DC", /if \(perilTarget\?\.dc\) \{\s*\n\s*resolved\.dc = perilTarget\.dc;/.test(W));
}

/* Z — records */
{
  const sys = JSON.parse(read("system.json"));
  const n = (v) => String(v).split(".").map(Number).reduce((t, x) => t * 10000 + x, 0);
  ok("Z1 3.721.72 or later, in both places", n(sys.version) >= n("3.721.72") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.72/.test(read("CHANGELOG.md")) && /R-0134/.test(read("release-notes-3.721.72.md")) && /## R-0134/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-72: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-72: ${checks} checks — all green.`);
