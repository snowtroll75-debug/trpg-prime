#!/usr/bin/env node
/** verify-fixes-3721-136 — R-0214: the Export to PDF button. */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";
let checks = 0; const failures = [];
const ok = (label, x) => { checks += 1; if (!x) failures.push(label); };
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");
const hbs = read("templates", "actor", "actor-sheet.hbs"); const sheet = read("module", "sheets", "actor-sheet.mjs"); const css = read("styles", "trg-prime.css");
ok("A1 the button is in the sheet's header, above the tabs", hbs.indexOf('data-action="exportPdf"') > 0 && hbs.indexOf('data-action="exportPdf"') < hbs.indexOf('class="identity-grid"'));
ok("A2 for a character its user owns", /\{\{#if canExportPdf\}\}\s*<button[^>]*data-action="exportPdf"/.test(hbs) && /context\.canExportPdf = context\.isCharacter && actor\.isOwner;/.test(sheet));
ok("A3 it is wired to the export", /exportPdf: TRGActorSheet\.exportPdf,/.test(sheet) && /static async exportPdf\(event, target\) \{[^}]*await exportCharacterSheet\(this\.actor\);/.test(sheet));
ok("A4 a second click waits for the first", /target\.disabled = true;[\s\S]{0,120}finally \{ target\.disabled = false; \}/.test(sheet));
ok("A5 it says what it does to a screen reader, and looks like its neighbours", /data-action="exportPdf"[^>]*aria-label="Export to PDF"/.test(hbs) && /\.export-pdf-button,\n {2}\.trg-prime \.pc-helper \{/.test(css));
ok("A6 a narrow sheet gives the name its own line", /@container trg-actor-sheet \(max-width: 760px\) \{[\s\S]{0,400}\.title-row \.name-field \{\n\s*flex: 1 0 100%;/.test(css));
const v = (s) => String(s).split(".").reduce((m, x) => m * 1000 + Number(x), 0);
const sys = JSON.parse(read("system.json"));
ok("Z1 3.721.136 or later", v(sys.version) >= v("3.721.136") && JSON.parse(read("package.json")).version === sys.version);
ok("Z2 the notes and the log", /R-0214/.test(read("Reports", "release-notes-3.721.136.md")) && /## R-0214/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.136/.test(read("CHANGELOG.md")));
if (failures.length) { console.log(`verify-fixes-3721-136: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-136: ${checks} checks — all green.`);
