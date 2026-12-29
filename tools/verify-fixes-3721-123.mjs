#!/usr/bin/env node
/**
 * verify-fixes-3721-123 — R-0201: the party's tables without Foundry's dark band. Graham, 29 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const css = read("styles", "trg-prime.css");
const of = ":is(.party-loot-table, .party-skills-table, .send-list table)";
ok("A1 the band, the heading and the stripes are all cleared, on all three", css.includes(`.trg-prime ${of},\n.trg-prime ${of} :is(thead, tbody, tr) {\n  background: transparent;\n}`));
ok("A2 the heading has no box", css.includes(`.trg-prime ${of} thead { border: 0; }`));

{
  const v = (s) => String(s).split(".").reduce((n, x) => n * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.123 or later, in both places", v(sys.version) >= v("3.721.123") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0201/.test(read("Reports", "release-notes-3.721.123.md")) && /## R-0201/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.123/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-123: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-123: ${checks} checks — all green.`);
