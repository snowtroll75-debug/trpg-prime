#!/usr/bin/env node
/**
 * verify-fixes-3721-104 — R-0176. An affliction whose incubation no clock can
 * count (Lycanthropy, "until full moon") told the Gamesmaster to begin it, and
 * nothing did. Graham, 28 December 2026: add the button.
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

// A. The question.
ok("A1 caught, with an incubation nothing counts", A.awaitsFirstStage({ incubating: true, currentStage: 1 }) === true && A.awaitsFirstStage({ incubating: true, currentStage: 2 }, null) === true);
ok("A2 not one the clock is counting", A.awaitsFirstStage({ incubating: true, currentStage: 1 }, 734) === false);
ok("A3 not the copy an exposure is made from, nor one begun", A.awaitsFirstStage({ incubating: true, currentStage: 0 }) === false && A.awaitsFirstStage({ incubating: false, currentStage: 1 }) === false && A.awaitsFirstStage(null) === false);
ok("A4 Lycanthropy's incubation is such a span", A.afflictionSpan("until full moon")?.kind === "open");

// B. The button.
const wf = read("module", "combat", "affliction-workflow.mjs");
const begin = wf.slice(wf.indexOf("export async function beginAffliction("), wf.indexOf("export function hasAfflictions("));
ok("B1 the Gamesmaster's only", /if \(!globalThis\.game\?\.user\?\.isGM\) \{[^}]*return false;/.test(begin));
ok("B2 it asks the question, then begins the stage the exposure chose", begin.includes("if (!awaitsFirstStage(item?.system, recordOf(item).incubationEndsAt)) return false;") && begin.includes("await beginFirstStage(actor, item, Number(item.system.currentStage));"));
ok("B3 the clock and the button begin it in one place", (wf.match(/await beginFirstStage\(/g) ?? []).length === 2 && (wf.match(/"system\.incubating": false \}\);/g) ?? []).length === 1);
const sheet = read("module", "sheets", "actor-sheet.mjs"); const hbs = read("templates", "actor", "actor-sheet.hbs");
ok("B4 the sheet offers it", sheet.includes("beginAffliction: TRGActorSheet.beginAffliction,") && sheet.includes("return beginAffliction(this.actor, item);") && /row\.canBegin = Boolean\(game\.user\?\.isGM\)\s+&& awaitsFirstStage\(/.test(sheet)
  && /\{\{#if item\.canBegin\}\}\s+<button type="button" data-action="beginAffliction"/.test(hbs));
ok("B5 and a caught one no longer reads Ready to Apply", hbs.includes("{{#if item.system.currentStage}}Incubating{{else}}Ready to Apply{{/if}}"));
ok("B6 the card names what is there", wf.includes("the Gamesmaster begins it, with the play button beside it") && !wf.includes("begin it from the affliction's card"));

{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.104 or later, in both places", v(sys.version) >= v("3.721.104") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.104/.test(read("CHANGELOG.md")) && /R-0176/.test(read("Reports", "release-notes-3.721.104.md")) && /## R-0176/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}
if (failures.length) { console.log(`verify-fixes-3721-104: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-104: ${checks} checks — all green.`);
