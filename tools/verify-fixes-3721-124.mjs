#!/usr/bin/env node
/**
 * verify-fixes-3721-124 — R-0202: names on the party sheet stay in their column. Graham, 29 December 2026.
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
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => /\.loot-name|\.party-skills-name/.test(m[1])).map((m) => ({ sel: m[1], body: m[2] }));
ok("A1 THE DEFECT: neither name cell is a flex box", rules.length > 5 && !rules.some((r) => /display:\s*(inline-)?flex/.test(r.body)));
ok("A2 the portrait's width is counted", rules.some((r) => r.sel.includes(".loot-name img") && r.sel.includes(".party-skills-name img") && r.body.includes("max-width: none")));
ok("A3 a very long name is cut, and whole on hover", rules.some((r) => /party-skills-name span/.test(r.sel) && /max-width: 200px/.test(r.body) && /text-overflow: ellipsis/.test(r.body)) && read("templates", "actor", "party-sheet.hbs").includes('<span data-tooltip="{{r.name}}">{{r.name}}</span></th>'));

{
  const v = (s) => String(s).split(".").reduce((n, x) => n * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.124 or later, in both places", v(sys.version) >= v("3.721.124") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0202/.test(read("Reports", "release-notes-3.721.124.md")) && /## R-0202/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.124/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-124: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-124: ${checks} checks — all green.`);
