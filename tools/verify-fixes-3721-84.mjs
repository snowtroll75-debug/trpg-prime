#!/usr/bin/env node
/**
 * verify-fixes-3721-84 — hover a sheet item's name for its description (R-0146).
 * Graham, 19 December 2026: "yes to have the same hover on character sheet".
 *
 *   A  the sheet: every item row's name carries its item's UUID, and is turned on
 *   B  the helper: sheet items read afresh, compendium kept, each element bound once
 *   Z  records
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const sheet = read("module", "sheets", "actor-sheet.mjs");
const pw = read("module", "picker-workflow.mjs");
const hbs = read("templates", "actor", "actor-sheet.hbs");

/* A */
{
  const r = sheet.slice(sheet.indexOf("  _onRender(context, options) {"), sheet.indexOf("const locked = lockedSlotsFromChanges("));
  ok("A1 every item row's name gets its item's UUID", /for \(const name of this\.element\.querySelectorAll\("\.item-row\[data-item-id\] \.item-name"\)\) \{\s*const item = this\.actor\.items\.get\(name\.closest\("\[data-item-id\]"\)\?\.dataset\.itemId\);\s*if \(item\) name\.dataset\.uuid = item\.uuid;/.test(r));
  ok("A2 …and the sheet turns the hover on", /attachHoverDescriptions\(this\.element\);/.test(r) && /import \{[^}]*attachHoverDescriptions[^}]*\} from "\.\.\/picker-workflow\.mjs";/.test(sheet));
  const rows = (hbs.match(/class="item-row[^"]*" data-item-id="\{\{item\.id\}\}"[^>]*>\s*(?:<[^>]+>\s*)?<button type="button" class="item-name"/g) ?? []).length;
  ok("A3 the sheet's item rows hold an .item-name (feats, gear, spells and the rest)", rows >= 18, `${rows}`);
  ok("A4 no other element on the actor sheet uses data-uuid", !/data-uuid/.test(hbs));
}

/* B */
{
  ok("B1 only compendium descriptions are kept", /if \(uuid\.startsWith\("Compendium\."\)\) hoverDescriptions\.set\(uuid, html\);/.test(pw));
  ok("B2 each element bound once", /if \(row\.dataset\.hoverBound\) continue;\s*row\.dataset\.hoverBound = "1";/.test(pw));
}

/* Z */
{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.84 or later, in both places", v(sys.version) >= v("3.721.84") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.84/.test(read("CHANGELOG.md")) && /R-0146/.test(read("Reports/release-notes-3.721.84.md")) && /## R-0146/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-84: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-84: ${checks} checks — all green.`);
