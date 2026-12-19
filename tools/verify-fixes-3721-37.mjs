#!/usr/bin/env node
/**
 * verify-fixes-3721-37 — Daily Preparation's gate refuses an Active stretch,
 * and a GM may override it (R-0094).
 *
 * Graham, 10 December 2026: "yes i would like it tightened with also having a
 * gm override" — of 3.721.37's note that the gate (3.582.0) counted an Active
 * stretch's hours as rest.
 *
 *   G  the gate, pure
 *   P  the preparation: the refusal, the GM's question, the card
 *   S  the sheet's rest dialog: the GM's way to the preparation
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
const strip = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/[^\n]*/g, "$1 ");

const g = await load("module", "rest", "daily-preparation-gate.mjs");

/* G — the gate */
const act = g.dailyPreparationAllowed({ hoursRested: 8, requiredHours: 8, activity: "active" });
ok("G1 eight hours Active is refused", act.allowed === false && act.active === true, JSON.stringify(act));
ok("G2 …and twelve", g.dailyPreparationAllowed({ hoursRested: 12, requiredHours: 8, activity: "active" }).allowed === false);
ok("G3 eight hours Sleeping or Resting still prepares",
  g.dailyPreparationAllowed({ hoursRested: 8, requiredHours: 8, activity: "sleeping" }).allowed
  && g.dailyPreparationAllowed({ hoursRested: 8, requiredHours: 8, activity: "resting" }).allowed);
ok("G4 a record from before 3.721.37 names no activity and is read as the rest it was", g.dailyPreparationAllowed({ hoursRested: 8, requiredHours: 8 }).allowed === true
  && g.dailyPreparationAllowed({ hoursRested: 8, requiredHours: 8, activity: undefined }).allowed === true);
ok("G5 no rest recorded still prepares, and says so (3.586.2)", (() => { const r = g.dailyPreparationAllowed({ hoursRested: null, requiredHours: 8, activity: "active" }); return r.allowed && r.unrecorded; })());
ok("G6 a short rest is still refused, short by what it was", (() => { const r = g.dailyPreparationAllowed({ hoursRested: 6, requiredHours: 8, activity: "sleeping" }); return !r.allowed && r.short === 2 && !r.active; })());
ok("G7 the refusal says why: Active", /8 hours Active — time spent active is not a rest\. Page 229\./.test(g.preparationRefusal(act, "Ann", 8)));
ok("G8 …or short", /Daily preparation needs 8 hours; the last rest was 6 — 2 short\. Page 229\./.test(g.preparationRefusal(g.dailyPreparationAllowed({ hoursRested: 6, requiredHours: 8 }), "Ann", 6)));

/* P — the preparation */
const uw = strip(read("module", "uses-workflow.mjs"));
const prep = uw.slice(uw.indexOf("export async function performDailyPreparation(actor) {"));
ok("P1 the preparation gives the gate the rest's activity", /requiredHours: fullRestHours\(actor\),\s*activity: lastRest\?\.activity \?\? ""\s*\}\);/.test(prep));
ok("P2 a GM is asked; a player is not", /const override = game\.user\?\.isGM \? await askPreparationOverride\(actor, refusal\) : false;/.test(prep));
ok("P3 without the override, the refusal card, and a player is told the GM can override",
  /if \(!override\) \{\s*return postCard\(actor, "Daily Preparation", \[\s*line\(refusal\),\s*\.\.\.\(game\.user\?\.isGM \? \[\] : \[line\(`<em>The GM can override this from \$\{actor\.name\}'s sheet\.<\/em>`\)\]\)/.test(prep));
ok("P4 with it, the preparation runs and its card says it was the GM's call, and why",
  /preparationNotes\.push\(`<strong>GM override:<\/strong> prepared without a full rest\. \$\{refusal\.replace/.test(prep) && /\.\.\.preparationNotes\.map\(\(text\) => line\(text\)\),/.test(uw));
ok("P5 the GM's question defaults to not preparing", /\{ action: "refuse", label: "Don't prepare", icon: "fa-solid fa-xmark", default: true \}/.test(uw)
  && /return answer === "override";/.test(uw));

/* S — the sheet's rest dialog */
const rw = strip(read("module", "rest", "rest-workflow.mjs"));
const fn = rw.slice(rw.indexOf("export async function openActorRest(actor) {"));
ok("S1 the GM, and only the GM, may go straight to Daily Preparation from the rest dialog",
  /\.\.\.\(game\.user\?\.isGM \? \[\{ action: "prepareOnly", label: "Daily Preparation only \(GM\)", icon: "fa-solid fa-gavel" \}\] : \[\]\),/.test(fn));
ok("S2 …which skips the rest and asks the gate (and its override)",
  /if \(form === "prepareOnly"\) \{\s*await performDailyPreparation\(actor\);\s*return \{ summary: null, prepared: true \};\s*\}/.test(fn)
  && fn.indexOf('if (form === "prepareOnly")') < fn.indexOf("const [summary] = await performRest("));

/* R — the record */
ok("R1 the repair log carries the entry", /## R-0094 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the release notes and the changelog say so", /R-0094/.test(read("Reports/release-notes-3.721.37.md")) && /## 3\.721\.37 — 10 December 2026/.test(read("CHANGELOG.md")));
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.37 or later, in both files", atLeast(system.version, "3.721.37") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stdout.write(`verify-fixes-3721-37: ${failures.length} of ${checks} FAILED\n${failures.map((f) => `  ✗ ${f}`).join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-37: OK — ${checks} checks.\n`);
