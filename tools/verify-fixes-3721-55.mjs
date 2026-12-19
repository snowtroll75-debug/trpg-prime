#!/usr/bin/env node
/**
 * verify-fixes-3721-55 — Graham's to-do (15 December 2026), R-0116:
 *
 *   C1 "Caster level not being added on by Arcane Knight and other feats
 *      that grant it (the system recognises it but does not show it
 *      physically on the sheet)." The Magic tab showed the hand-set box
 *      (0) unless the caster level came from a class.
 *   P1 "Add a custom Specialist Skill does not allow you to change the
 *      name." The name box sat inside the roll button (clicking it rolled
 *      the skill), and "name it yourself" had no box to name it in.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };

/* C — the Caster Level box */
{
  const sheet = read("module", "sheets", "actor-sheet.mjs");
  ok("C1 a Knight feat's caster level is shown read-only, as a class's is", /const clSource = system\.magic\?\.casterLevelSource;\n\s*context\.casterLevelFixed = clSource === "class" \|\| clSource === "feat";/.test(sheet));
  ok("C2 its tooltip names the feat and the rule (half your level, rounded up)", /\? `From \$\{knightCastingSources\(Array\.from\(actor\.items \?\? \[\]\)\)\.map\(\(k\) => k\.label\)\.join\(" and "\) \|\| "a Knight feat"\}: ` \+\n\s*`half your level, rounded up \(caster level \$\{system\.magic\?\.casterLevelValue\}\)\.`/.test(sheet) && /import \{ knightCastingSources, liveFeatSlotIds \} from "\.\.\/magic\/feat-casting\.mjs";/.test(sheet));
  ok("C3 a class's caster level still reads as before", /: `Fixed by your class — \$\{system\.progression\?\.source \?\? "your class"\} casts at ` \+/.test(sheet));
  const hbs = read("templates", "actor", "actor-sheet.hbs");
  ok("C4 the box shows the resolved value when fixed, the hand-set field otherwise", /\{\{#if casterLevelFixed\}\}\n\s*<output data-tooltip="\{\{casterLevelWhy\}\}">\{\{system\.magic\.casterLevelValue\}\}<\/output>/.test(hbs));
  ok("C5 the hand-set field's tooltip no longer promises a character-level fallback", /0 = take it from a casting class or a Knight feat; a character with neither has none\./.test(hbs) && !/or from your character level if your class has none/.test(hbs));
}

/* P — the Specialist Skill name */
{
  const hbs = read("templates", "actor", "actor-sheet.hbs");
  const row = hbs.slice(hbs.indexOf("{{#each specialistSkills as |skill|}}"), hbs.indexOf("{{/each}}", hbs.indexOf("{{#each specialistSkills as |skill|}}")));
  const btnStart = row.indexOf('data-action="rollSpecialistSkill"');
  const btnEnd = row.indexOf("</button>", btnStart);
  const nameAt = row.indexOf('name="system.specialistSkills.{{skill.key}}.label"');
  ok("P1 the name field is outside the roll button", btnStart > 0 && btnEnd > btnStart && nameAt > btnEnd);
  ok("P2 the roll button keeps its dice and says what it rolls", /data-action="rollSpecialistSkill"\n\s*data-specialist="\{\{skill\.key\}\}"\n\s*data-tooltip="Roll \{\{skill\.label\}\}"/.test(row) && /<i class="fa-solid fa-dice-d20"><\/i>\n\s*<\/button>/.test(row));
  const css = read("styles", "trg-prime.css");
  ok("P3 the name cell lays the button and the field side by side", /\.specialist-skill-row \.specialist-skill-name \{\n\s*display: grid;\n\s*grid-template-columns: 30px 1fr;/.test(css) && !/\.specialist-skill-row > button:first-child/.test(css));
  const dlg = read("module", "specialist-skill-table-workflow.mjs");
  ok("P4 \"name it yourself\" has a box for the name", /<input type="text" name="specialistName"/.test(dlg));
  ok("P5 the typed name is used", /const name = String\(root\?\.querySelector\?\.\('input\[name="specialistName"\]'\)\?\.value \?\? ""\)\.trim\(\);\n\s*return \{ custom: true, label: name \};/.test(dlg) && /if \(result\.custom\) return \{ label: result\.label \|\| null, ability: null, custom: true \};/.test(dlg));
  ok("P6 the sheet names the new skill from it", /if \(chosen\.label\) skill\.label = chosen\.label;/.test(read("module", "sheets", "actor-sheet.mjs")));
}

/* R — records */
ok("R1 repair log", /## R-0116 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 notes", ["Caster Level", "Specialist Skill"].every((w) => read("Reports/release-notes-3.721.55.md").includes(w)));
ok("R3 the version", (() => { const [a, b, c] = JSON.parse(read("system.json")).version.split(".").map(Number); return a > 3 || b > 721 || c >= 55; })());

if (failures.length) { console.log(`verify-fixes-3721-55: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-55: OK — ${checks} checks.`);
