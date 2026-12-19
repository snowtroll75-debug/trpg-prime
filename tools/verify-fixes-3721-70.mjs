#!/usr/bin/env node
/**
 * verify-fixes-3721-70 — the GM's feat allowance adjustment (R-0132). Graham,
 * 17 December 2026: "a box for each feat type (Racial, Class and General) which
 * allows me to add or deduct feats from the character."
 *
 *   A  featBudget with gmAdjust, driven
 *   B  the data field, the sheet's call, the GM tab and the banner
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
const F = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "feats.mjs")).href);

/* A — the budget */
{
  const avail = (b) => [b.racial.available, b.class.available, b.general.available];
  const base = F.featBudget({ groups: {}, level: 5 });
  const plus = F.featBudget({ groups: {}, level: 5, gmAdjust: { racial: 1, class: 2, general: 3 } });
  eq("A1 added to each group", avail(plus), avail(base).map((n, i) => n + [1, 2, 3][i]));
  const minus = F.featBudget({ groups: {}, level: 5, gmAdjust: { racial: -1, class: -1, general: -1 } });
  eq("A2 deducted from each group", avail(minus), avail(base).map((n) => n - 1));
  eq("A3 never below 0", avail(F.featBudget({ groups: {}, level: 1, gmAdjust: { racial: -50, class: -50, general: -50 } })), [0, 0, 0]);
  ok("A4 no adjustment, no note, and the numbers are the Level Table's", base.gmAdjust === undefined && base.gmAdjustText === undefined && JSON.stringify(avail(F.featBudget({ groups: {}, level: 5, gmAdjust: { racial: 0, class: 0, general: 0 } }))) === JSON.stringify(avail(base)));
  eq("A5 the banner's words", plus.gmAdjustText + " | " + F.featBudget({ groups: {}, level: 5, gmAdjust: { class: -2 } }).gmAdjustText, "Racial +1, Class +2, General +3 | Class \u22122");
  eq("A6 whole numbers; junk is 0", avail(F.featBudget({ groups: {}, level: 5, gmAdjust: { racial: "2.7", class: "x", general: null } })), avail(base).map((n, i) => n + [2, 0, 0][i]));
  const spent = F.featBudget({ groups: { generalFeats: [{ type: "feat" }, { type: "feat" }] }, level: 5, gmAdjust: { general: 1 } });
  eq("A7 spending is unchanged", spent.general.spent, 2);
}

/* B — wiring */
{
  const T = JSON.parse(read("template.json"));
  const gm = T.Actor?.templates ? Object.values(T.Actor.templates).find((t) => t?.gm)?.gm : null;
  eq("B1 the field, defaulting to 0", gm?.featAdjust, { racial: 0, class: 0, general: 0 });
  ok("B2 the sheet passes it", /gmAdjust: system\.gm\?\.featAdjust/.test(read("module", "sheets", "actor-sheet.mjs")));
  const H = read("templates", "actor", "actor-sheet.hbs");
  ok("B3 three boxes on the GM tab", ["racial", "class", "general"].every((k) => H.includes(`name="system.gm.featAdjust.${k}" value="{{system.gm.featAdjust.${k}}}"`)) && H.indexOf("trg-feat-adjust-card") > H.indexOf('data-tab="gm"'));
  ok("B4 not on a companion or familiar", /\{\{#unless isCompanion\}\}\{\{#unless isFamiliar\}\}\n\s+<article class="ornate-card trg-feat-adjust-card">/.test(H));
  ok("B5 the banner says so", H.includes("{{#if featPicks.gmAdjustText}} Adjusted by the GM: {{featPicks.gmAdjustText}}.{{/if}}"));
}

/* Z — records */
{
  const sys = JSON.parse(read("system.json"));
  const n = (v) => String(v).split(".").map(Number).reduce((t, x) => t * 10000 + x, 0);
  ok("Z1 3.721.70 or later, in both places", n(sys.version) >= n("3.721.70") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.70/.test(read("CHANGELOG.md")) && /R-0132/.test(read("Reports/release-notes-3.721.70.md")) && /## R-0132/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-70: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-70: ${checks} checks — all green.`);
