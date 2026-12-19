#!/usr/bin/env node
/**
 * verify-fixes-3721-77 — a Spell Adder pays where the pool cannot (R-0139).
 * Found live, 18 December 2026: 0 PP and a free use left, refused "costs 1 PP;
 * only 0 remain" before the adder was offered. Graham: "Yes you should fix that".
 *
 *   A  one reading of today's uses, shared by the PP test and the offer
 *   B  the PP test: a short pool with a use left goes on, keeping its refusal
 *   C  the offer: declined, that refusal is given; taken, as before
 *   D  what stays refused
 *   Z  records
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const src = read("module", "magic", "cast-workflow.mjs");
const at = (s) => src.indexOf(s);

/* A — one reading */
{
  ok("A1 the uses are read by one closure", (src.match(/const spellAdderUsesToday = async \(\) => \{/g) ?? []).length === 1 && /return \{ rated, spent, left: spellAdderRemaining\(rated\.total, spent\) \};/.test(src));
  ok("A2 it carries the wondrous, scoped and familiar adders as before", /const rated = spellAdderFor\(withWondrousAdders\(withWondrousAdders\(spellAdderSources\(actor\), wondrous\), battery\), spellData\.traits \?\? ""\);/.test(src) && (src.match(/const rated = spellAdderFor\(/g) ?? []).length === 1);
  ok("A3 the offer reads the same closure", /const \{ rated, spent, left \} = await spellAdderUsesToday\(\);/.test(src));
  ok("A4 defined before the PP test, used after", at("const spellAdderUsesToday") > 0 && at("const spellAdderUsesToday") < at("ppShortForAdder = short") && at("ppShortForAdder = short") < at("await spellAdderUsesToday();\n    if (left > 0)"));
}

/* B — the PP test */
{
  const both = src.match(/if \(!ritualSubstitutes && await adderCanCover\((rodDraw \+ ppSources\.total|rodDraw)\)\) ppShortForAdder = short;\n      else \{\n        ui\.notifications\.warn\(short\);\n        return null;\n      \}/g) ?? [];
  ok("B1 both branches of the test let a coverable cast on, and refuse the rest as before", both.length === 2 && both.some((b) => b.includes("rodDraw + ppSources.total")) && both.some((b) => b.includes("adderCanCover(rodDraw))")));
  ok("B2 the refusal text is kept, not lost", (src.match(/const short = `\$\{spell\.name\} costs /g) ?? []).length === 2 && !/ui\.notifications\.warn\(\n\s*`\$\{spell\.name\} costs \$\{totalPP\} PP \(\$\{basePP\} base/.test(src));
  ok("B3 nothing is spent at the test (no flag set there)", !/ppShortForAdder = short;[\s\S]{0,80}setFlag\(SYSTEM_ID, SPELL_ADDER_USED_FLAG/.test(src));
}

/* C — the offer */
{
  ok("C1 taken: spent as before", /if \(take\) \{\n\s*spellAdderUsed = true;\n\s*adderSummary = \{ left: left - 1, saved: totalPP, sources: rated\.sources \};\n\s*await actor\.setFlag\(SYSTEM_ID, SPELL_ADDER_USED_FLAG, spent \+ 1\);/.test(src));
  ok("C2 declined when only the adder let it on: the PP test's refusal", /\} else if \(ppShortForAdder\) \{[\s\S]{0,200}ui\.notifications\.warn\(ppShortForAdder\);\n\s*return null;\n\s*\}/.test(src));
}

/* D — what stays refused */
{
  const cover = src.slice(at("const adderCanCover"), at("const adderCanCover") + 500);
  ok("D1 a threaded spell, a released stored one and Spell Storing are not let on", /!threaded/.test(cover) && /!stored && !\(storingNow && !holdingNow\)/.test(cover));
  ok("D2 only a cast that takes an adder (not cantrip, innate or item), and only with a use left", /spellAdderApplies\(\{ isCantrip, isInnate, isItemCast, totalPP \}\)/.test(cover) && /\(await spellAdderUsesToday\(\)\)\.left > 0/.test(cover));
  ok("D3 the pool must still meet any surcharge on its own", /surcharge\.pp <= ppPool \+ drawn/.test(cover));
  ok("D4 a ritual variant is not let on", (src.match(/if \(!ritualSubstitutes && await adderCanCover\(/g) ?? []).length === 2);
  ok("D5 the cap is still tested after the offer", at("} else if (ppShortForAdder)") < at("if (!isInnate && totalPP > castCap)"));
}

/* Z — records */
{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.77 or later, in both places", v(sys.version) >= v("3.721.77") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.77/.test(read("CHANGELOG.md")) && /R-0139/.test(read("Reports/release-notes-3.721.77.md")) && /## R-0139/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-77: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-77: ${checks} checks — all green.`);
