#!/usr/bin/env node
/**
 * verify-fixes-3721-40 — the Skills tab in two columns, with each skill's
 * details behind a button (R-0100).
 *
 * Graham, 10 December 2026: "I would like the skills table to display only
 * the following headings all of the time: Skill, Ranks, Class, Total. The
 * other information for each skill should be available to edit if a button
 * next to the skill name is pressed. Also, at the moment the skills are
 * displayed in one column. I would like this to be two evenly split columns."
 * Ruled the same day: the details open under the row; the columns fill down
 * then across; the Specialist Skills table is left as it is.
 *
 *   C  the columns, pure
 *   T  the template
 *   A  the sheet: the toggle, kept across renders; Add Skill opens its details
 *   S  the styles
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

const sc = await load("module", "sheets", "skill-columns.mjs");

/* C — the columns */
const rows = (n) => Array.from({ length: n }, (_, i) => ({ key: `s${i}`, label: String.fromCharCode(65 + i) }));
const [l26, r26] = sc.skillColumns(rows(26));
ok("C1 twenty-six skills: thirteen and thirteen", l26.length === 13 && r26.length === 13);
ok("C2 down then across: the left column is the first half, in order",
  l26.map((r) => r.label).join("") === "ABCDEFGHIJKLM" && r26.map((r) => r.label).join("") === "NOPQRSTUVWXYZ");
const [l27, r27] = sc.skillColumns(rows(27));
ok("C3 an odd count puts the extra row on the left (14 and 13)", l27.length === 14 && r27.length === 13);
ok("C4 nothing is lost or repeated", [...l27, ...r27].map((r) => r.key).join(",") === rows(27).map((r) => r.key).join(","));
ok("C5 no skills, two empty columns; one skill, on the left",
  JSON.stringify(sc.skillColumns([])) === "[[],[]]" && sc.skillColumns(rows(1))[0].length === 1 && sc.skillColumns(rows(1))[1].length === 0);
const given = rows(3);
const marked = sc.withOpenDetails(given, new Set(["s1"]));
ok("C6 an open skill is marked, the others not, and the rows handed in are untouched",
  marked.map((r) => r.detailsOpen).join(",") === "false,true,false" && given.every((r) => !("detailsOpen" in r)));
ok("C7 the open keys may be any iterable", sc.withOpenDetails(rows(2), ["s0"])[0].detailsOpen === true);

/* T — the template */
const hbs = read("templates", "actor", "actor-sheet.hbs");
const skillsStart = hbs.indexOf('<div class="skills-columns">');
const skills = hbs.slice(skillsStart, hbs.indexOf('<div class="section-heading specialist-heading">'));
const header = skills.slice(skills.indexOf('<div class="skill-row skill-header">'), skills.indexOf("</div>", skills.indexOf('<div class="skill-row skill-header">')));
ok("T1 the header is Skill, Ranks, Class, Total and nothing else",
  JSON.stringify([...header.matchAll(/<span>([^<]*)<\/span>/g)].map((m) => m[1])) === JSON.stringify(["Skill", "Ranks", "Class", "Total"]));
ok("T2 one table per column", /\{\{#each skillColumns as \|column\|\}\}\s*<div class="skills-table ornate-table">/.test(skills)
  && /\{\{#each column as \|skill\|\}\}/.test(skills) && !/\{\{#each skills as \|skill\|\}\}/.test(skills));
const row = skills.slice(skills.indexOf('<div class="skill-row">'), skills.indexOf('<div class="skill-details"'));
ok("T3 the row holds the roll, the details button, ranks, class and total — no other field",
  /data-action="rollSkill" data-skill="\{\{skill\.key\}\}"/.test(row) && /data-action="toggleSkillDetails"/.test(row)
  && /name="system\.skills\.\{\{skill\.key\}\}\.ranks"/.test(row) && /name="system\.skills\.\{\{skill\.key\}\}\.classSkill"/.test(row)
  && /<output data-tooltip="\{\{skill\.tooltip\}\}">\{\{skill\.total\}\}<\/output>/.test(row)
  && !/\.(ability|racial|item|status|other|label)"/.test(row) && !/skill\.dc/.test(row));
const details = skills.slice(skills.indexOf('<div class="skill-details"'));
ok("T4 the details hold attribute, racial, item, status, other and DC",
  ["ability", "racial", "item", "status", "other"].every((f) => new RegExp(`name="system\\.skills\\.\\{\\{skill\\.key\\}\\}\\.${f}"`).test(details))
  && /\{\{skill\.dc\}\}/.test(details));
ok("T5 a skill added by hand is named and deleted there",
  /\{\{#unless skill\.core\}\}\s*<label class="skill-detail skill-detail-name">[\s\S]*?name="system\.skills\.\{\{skill\.key\}\}\.label"/.test(details)
  && /\{\{#if @root\.editable\}\}\s*\{\{#unless skill\.core\}\}\s*<button[^>]*data-action="skillDelete"/.test(details));
ok("T6 the details are rendered hidden, not left out, so the form still holds every field",
  /<div class="skill-details"\{\{#unless skill\.detailsOpen\}\} hidden\{\{\/unless\}\}>/.test(skills));
ok("T7 inside the nested lists, sheet-wide values come from @root",
  /\{\{selectOptions @root\.abilityChoices selected=skill\.ability\}\}/.test(details) && /max="\{\{@root\.system\.identity\.level\}\}"/.test(row)
  && !/\.\.\/(abilityChoices|editable|system)/.test(skills));
ok("T8 the entry carries the skill key, for the toggle and the delete", /<div class="skill-entry\{\{#if skill\.detailsOpen\}\} details-open\{\{\/if\}\}" data-skill-key="\{\{skill\.key\}\}">/.test(skills));
const spec = hbs.slice(hbs.indexOf('<div class="specialist-skill-row skill-header">'), hbs.indexOf("{{#each specialistSkills as |skill|}}"));
ok("T9 the Specialist Skills table is left as it was (ruled)",
  JSON.stringify([...spec.matchAll(/<span>([^<]*)<\/span>/g)].map((m) => m[1]))
  === JSON.stringify(["Specialist Skill", "Attribute", "Level", "Class", "Racial", "Item", "Status", "Other", "+2", "Total", "DC", ""]));

/* A — the sheet */
const sheet = strip(read("module", "sheets", "actor-sheet.mjs"));
ok("A1 the columns are built from the alphabetical rows, open ones marked",
  /context\.skillColumns = skillColumns\(withOpenDetails\(context\.skills, this\.#openSkillDetails\)\);/.test(sheet)
  && sheet.indexOf("context.skills = TRGActorSheet.#buildSkillRows(") < sheet.indexOf("context.skillColumns = "));
ok("A2 the open keys live on the sheet", /#openSkillDetails = new Set\(\);/.test(sheet));
ok("A3 the toggle is wired", /toggleSkillDetails: TRGActorSheet\.toggleSkillDetails,/.test(sheet));
const toggle = sheet.slice(sheet.indexOf("static toggleSkillDetails(event, target) {"));
ok("A4 the toggle remembers the key and shows or hides the panel in place, without a render",
  /const open = !this\.#openSkillDetails\.has\(key\);\s*if \(open\) this\.#openSkillDetails\.add\(key\);\s*else this\.#openSkillDetails\.delete\(key\);/.test(toggle)
  && /if \(panel\) panel\.hidden = !open;/.test(toggle) && !/this\.render\(/.test(toggle.slice(0, toggle.indexOf("\n  }"))));
ok("A5 Add Skill opens the new skill's details, where its name is", /this\.#openSkillDetails\.add\(key\);\s*await this\.actor\.update\(\{ \[`system\.skills\.\$\{key\}`\]: skill \}\);/.test(sheet));
ok("A6 delete still finds its skill by the entry's key", /const key = target\.closest\("\[data-skill-key\]"\)\?\.dataset\.skillKey;/.test(sheet));

/* S — the styles */
const css = read("styles", "trg-prime.css");
ok("S1 always two columns, side by side", /\.trg-prime \.skills-columns \{\s*display: grid;\s*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/.test(css));
ok("S2 four tracks to a row", /\.trg-prime \.skill-row \{\s*display: grid;[\s\S]*?grid-template-columns:\s*minmax\(90px, 1fr\)\s*42px\s*60px\s*42px;/.test(css));
ok("S3 the old 1078 px minimum, which forced a sideways scroll, is gone", !/\.skills-table \{\s*min-width: 1078px;/.test(css));
ok("S4 a hidden panel stays hidden whatever else styles it", /\.trg-prime \.skill-details\[hidden\] \{\s*display: none;/.test(css));

/* R — the record */
ok("R1 the repair log carries the entry", /## R-0100 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the release notes and the changelog say so", /R-0100/.test(read("Reports/release-notes-3.721.40.md")) && /## 3\.721\.40 — 10 December 2026/.test(read("CHANGELOG.md")));
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.40 or later, in both files", atLeast(system.version, "3.721.40") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stdout.write(`verify-fixes-3721-40: ${failures.length} of ${checks} FAILED\n${failures.map((f) => `  ✗ ${f}`).join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-40: OK — ${checks} checks.\n`);
