#!/usr/bin/env node
/**
 * verify-fixes-3721-73 — the Level DC is shown on the sheet (R-0135).
 * Graham, 17 December 2026: "A characters Level DC does not show anywhere on
 * the character. I would like this to be shown."
 *
 *   A  the number: the same levelDC every action uses
 *   B  the sheet passes it and shows it, for every actor type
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
const R = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "dice", "resolution.mjs")).href);

/* A — the number */
{
  ok("A1 level + 14", R.levelDC(0) === 14 && R.levelDC(1) === 15 && R.levelDC(5) === 19 && R.levelDC(20) === 34);
}

/* B — the sheet */
{
  const S = read("module", "sheets", "actor-sheet.mjs");
  ok("B1 the sheet imports the one levelDC", /import \{ levelDC \} from "\.\.\/dice\/resolution\.mjs";/.test(S));
  ok("B2 the context carries the actor's own Level DC", /context\.levelDC = levelDC\(Math\.max\(0, Math\.trunc\(Number\(actor\.system\?\.identity\?\.level\) \|\| 0\)\)\);/.test(S));
  const H = read("templates", "actor", "actor-sheet.hbs");
  const seal = H.indexOf('<div class="level-seal">');
  const badge = H.indexOf('<div class="level-dc-badge"');
  const titleEnd = H.indexOf('<div class="identity-grid">');
  ok("B3 the badge sits beside the Level seal in the header, outside every actor-type branch", seal > -1 && badge > seal && badge < titleEnd);
  ok("B4 it shows the number and says what it is", /<label>Level DC<\/label>\s*\n\s*<output>\{\{levelDC\}\}<\/output>/.test(H) && /data-tooltip="Level DC: level \{\{system\.identity\.level\}\} \+ 14\./.test(H));
  ok("B5 shown for every actor: not inside the PC/NPC/companion/familiar level branches", (() => { const between = H.slice(seal, badge); const opens = (between.match(/\{\{#if /g) ?? []).length; const closes = (between.match(/\{\{\/if\}\}/g) ?? []).length; return opens === closes; })());
  const C = read("styles", "trg-prime.css");
  ok("B6 styled", /\.trg-prime \.level-dc-badge \{/.test(C) && /\.trg-prime \.level-dc-badge output \{/.test(C));
}

/* Z — records */
{
  const sys = JSON.parse(read("system.json"));
  const n = (v) => String(v).split(".").map(Number).reduce((t, x) => t * 10000 + x, 0);
  ok("Z1 3.721.73 or later, in both places", n(sys.version) >= n("3.721.73") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.73/.test(read("CHANGELOG.md")) && /R-0135/.test(read("Reports/release-notes-3.721.73.md")) && /## R-0135/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-73: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-73: ${checks} checks — all green.`);
