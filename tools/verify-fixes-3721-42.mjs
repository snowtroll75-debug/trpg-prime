#!/usr/bin/env node
/**
 * verify-fixes-3721-42 — a sheet drop is not an import (3.721.42, F1 of the
 * Dreams & Shadows live test, 11 December 2026).
 *
 * Foundry V14's sheet drop passes `keepId: true` for any item the actor does
 * not hold, and the core's drop does as Foundry does. The grant pass and
 * Deep Focus's top-up stood down on `keepId`, reading it as an import, so a
 * race dropped from a compendium applied no grants. The drop now marks
 * itself (`SHEET_DROP`); both hooks stand down only for an import or a copy.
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

const { SHEET_DROP, isImportOrCopy } = await load("module", "creation-origin.mjs");

/* D — the rule */
ok("D1 an ordinary add (no keepId) is not an import", isImportOrCopy({}) === false && isImportOrCopy() === false && isImportOrCopy(null) === false);
ok("D2 keepId alone is an import or a copy", isImportOrCopy({ keepId: true }) === true);
ok("D3 keepId with the sheet-drop mark is a drop", isImportOrCopy({ keepId: true, [SHEET_DROP]: true }) === false);
ok("D4 only a true mark counts", isImportOrCopy({ keepId: true, [SHEET_DROP]: "yes" }) === true && isImportOrCopy({ keepId: true, [SHEET_DROP]: 1 }) === true);
ok("D5 the mark is the core's own option name", SHEET_DROP === "trgPrimeSheetDrop");

/* W — the wiring */
const add = strip(read("module", "item-add-workflow.mjs"));
ok("W1 the core's sheet drop marks its creation", /addOrStackItem\(actor, data, \{ keepId, \[SHEET_DROP\]: true \}\)/.test(add) && /import \{ SHEET_DROP \} from "\.\/creation-origin\.mjs";/.test(add));
const grant = strip(read("module", "grant-autorun.mjs"));
ok("W2 the grant pass stands down only for an import or a copy", /if \(isImportOrCopy\(options\)\) return;/.test(grant) && !/if \(options\?\.keepId\) return;/.test(grant));
const few = strip(read("module", "focus-extra-workflow.mjs"));
ok("W3 Deep Focus's top-up the same", /if \(isImportOrCopy\(options\)\) return;/.test(few) && !/if \(options\?\.keepId\) return;/.test(few));
ok("W4 no other createItem hook in the core stands down on keepId alone", (() => {
  const dir = path.join(SYSTEM_ROOT, "module");
  const files = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith(".mjs")) files.push(p); } };
  walk(dir);
  return files.filter((f) => /Hooks\.on\("createItem"[\s\S]{0,400}?options\?\.keepId\) return;/.test(strip(fs.readFileSync(f, "utf8")))).length === 0;
})());

/* R — the records */
ok("R1 the repair log names it", /F1[^\n]*sheet drop|sheet drop[^\n]*F1|R-0103/.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the release notes name it", /sheet drop/i.test(read("Reports/release-notes-3.721.42.md")));

if (failures.length) {
  process.stdout.write(`verify-fixes-3721-42: ${failures.length} of ${checks} FAILED\n${failures.map((f) => `  ✗ ${f}`).join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-42: OK — ${checks} checks.\n`);
