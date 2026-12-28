#!/usr/bin/env node
/**
 * verify-fixes-3721-105 — R-0177 and R-0178, on the Effects tab: the
 * "+ Affliction" button was cut off, and the notes beside the headings were
 * pale gold on cream. Graham, 28 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };

const css = read("styles", "trg-prime.css");
ok("A1 a labelled button in a card's heading is as wide as its label (R-0177)", /\.trg-prime \.card-heading > \.gold-button \{\s*flex: 0 0 auto;\s*width: auto;\s*height: auto;\s*white-space: nowrap;/.test(css)
  && css.indexOf(".trg-prime .card-heading > .gold-button {") > css.indexOf(".trg-prime .card-heading > button {"));
ok("A2 and + Affliction is one", /<h2>Afflictions<\/h2>\s*\{\{#if editable\}\}\s*<button type="button" class="gold-button" data-action="itemCreate" data-item-type="affliction">/.test(read("templates", "actor", "actor-sheet.hbs")));
ok("A3 a note in a card's heading is dark red on the cream (R-0178)", /\.trg-prime \.card-heading \.eyebrow,\s*\.trg-prime \.section-subheading \.eyebrow \{\s*color: var\(--trg-burgundy\);/.test(css));
ok("A4 and the sheet header's keeps its light gold", /\.trg-prime \.eyebrow \{[^}]*color: var\(--trg-gold-light\);/.test(css));

{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.105 or later, in both places", v(sys.version) >= v("3.721.105") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.105/.test(read("CHANGELOG.md")) && /R-0178/.test(read("Reports", "release-notes-3.721.105.md")) && /## R-0178/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}
if (failures.length) { console.log(`verify-fixes-3721-105: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-105: ${checks} checks — all green.`);
