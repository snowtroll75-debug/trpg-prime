#!/usr/bin/env node
/**
 * verify-fixes-3721-119 — R-0197: the Summary tab's saving throw buttons
 * take their content's height, not Foundry's fixed one. Graham, 29 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const css = read("styles", "trg-prime.css");
const at = css.indexOf(".trg-prime .save-row button {");
const rule = css.slice(at, css.indexOf("}", at));
ok("A1 the button grows to its text", at > 0 && /\n\s*height: auto;/.test(rule) && /min-height: 36px;/.test(rule));

{
  const v = (s) => String(s).split(".").reduce((n, x) => n * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.119 or later, in both places", v(sys.version) >= v("3.721.119") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0197/.test(read("Reports", "release-notes-3.721.119.md")) && /## R-0197/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.119/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-119: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-119: ${checks} checks — all green.`);
