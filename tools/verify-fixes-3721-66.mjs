#!/usr/bin/env node
/**
 * verify-fixes-3721-66 — Coup de Grace's DC from the creature being killed;
 * the last "Easy (+2)" labels (R-0128). Graham, 17 December 2026: "coup de
 * grace DC is set by the character being killed and the healing DC should be -2".
 *
 *   A  Coup de Grace: the DC is the target's level DC, driven and wired
 *   B  Easy reads DC -2 on Healing Trance, Rally and the Inferior quality; the rolls are Easy
 *   C  Temporal Extension's ladder, as ruled (unchanged)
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

/* A — Coup de Grace */
{
  const CDG = await mod("combat", "coup-de-grace.mjs");
  const { levelDC } = await mod("dice", "resolution.mjs");
  const AW = read("module", "combat", "action-workflow.mjs");
  ok("A1 the DC is a level DC of the level passed", [1, 5, 12, 20].every((l) => CDG.coupDeGraceSaveDC(l) === levelDC(l)) && CDG.coupDeGraceSaveDC(12) > CDG.coupDeGraceSaveDC(2));
  ok("A2 the workflow passes the TARGET's level", /const targetLevel = Number\(targetActor\.system\?\.identity\?\.level \?\? 1\);\n\s+const saveDC = coupDeGraceSaveDC\(targetLevel\);/.test(AW));
  ok("A3 and never the attacker's", !/coupDeGraceSaveDC\(attackerLevel\)/.test(AW) && !/const attackerLevel = Number\(actor\.system\?\.identity\?\.level/.test(AW));
  ok("A4 the parameter is named for the target", /export function coupDeGraceSaveDC\(targetLevel\) \{\n  return levelDC\(targetLevel\);/.test(read("module", "combat", "coup-de-grace.mjs")));
  ok("A5 the basic action's description says whose level", /a level-based DC set by their own level/.test(read("module", "data", "basic-actions.mjs")));
}

/* B — Easy is DC -2 */
{
  const SA = read("module", "data", "skill-actions.mjs");
  ok("B1 Healing Trance reads Easy (DC -2)", SA.includes("An Easy (DC -2) level-based check using your own level.") && !SA.includes("Easy (DC +2)"));
  ok("B2 Rally reads Easy (DC -2)", SA.includes("An Easy (DC -2) Diplomacy check."));
  ok("B3 no description or label left reading \"Easy (+2)\"", !/(description|craftDC|label): "[^"]*Easy \((DC )?\+2\)/.test(SA + read("module", "item-quality.mjs") + read("module", "rest", "rest-workflow.mjs")));
  ok("B4 the Inferior quality's crafting DC label", /craftDC: "Easy \(DC -2\)"/.test(read("module", "item-quality.mjs")));
  ok("B5 Healing Trance still rolls Easy", /actionKey: "healingTrance",[\s\S]{0,400}difficulty: "easy",/.test(read("module", "rest", "rest-workflow.mjs")));
  const R = await mod("dice", "resolution.mjs");
  eq("B6 and Easy is -2", R.DIFFICULTIES.find((d) => d.key === "easy")?.modifier, -2);
}

/* C — Temporal Extension, as ruled */
{
  const MM = read("module", "magic", "metamagic.mjs");
  ok("C1 the ladder: rounds, minutes, 10 minutes, hours, 12 hours", /\{ unit: "round", seconds: 6 \},\n  \{ unit: "minute", seconds: 60 \},\n  \{ unit: "10-minute", seconds: 600 \},\n  \{ unit: "hour", seconds: 3600 \},\n  \{ unit: "12-hour", seconds: 43200 \}/.test(MM));
  ok("C2 half the base PP per step", /\+\$\{Math\.ceil\(basePP \/ 2\)\} PP per step/.test(MM));
}

/* Z — records */
{
  const sys = JSON.parse(read("system.json"));
  const n = (v) => String(v).split(".").map(Number).reduce((t, x) => t * 10000 + x, 0);
  ok("Z1 3.721.66 or later, in both places", n(sys.version) >= n("3.721.66") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.66/.test(read("CHANGELOG.md")) && /R-0128/.test(read("Reports/release-notes-3.721.66.md")) && /## R-0128/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-66: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-66: ${checks} checks — all green.`);
