#!/usr/bin/env node
/**
 * mutate-fixes-3721-40 — can verify-fixes-3721-40 fail? NEW at 3.721.40: the Skills tab in two columns, details on demand (R-0100).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const COL = M("module", "sheets", "skill-columns.mjs");
const SHEET = M("module", "sheets", "actor-sheet.mjs");
const HBS = M("templates", "actor", "actor-sheet.hbs");
const CSS = M("styles", "trg-prime.css");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const CLG = M("CHANGELOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-40.mjs");

const MUTATIONS = [
  { file: COL, name: "the extra row goes right", from: "  const half = Math.ceil(list.length / 2);", to: "  const half = Math.floor(list.length / 2);", breaks: "C3, C5" },
  { file: COL, name: "across then down", from: "  return [list.slice(0, half), list.slice(half)];", to: "  return [list.filter((_, i) => i % 2 === 0), list.filter((_, i) => i % 2 === 1)];", breaks: "C2" },
  { file: COL, name: "one column", from: "  return [list.slice(0, half), list.slice(half)];", to: "  return [list, []];", breaks: "C1, C2" },
  { file: COL, name: "nothing is ever open", from: "detailsOpen: open.has(row?.key)", to: "detailsOpen: false", breaks: "C6, C7" },
  { file: COL, name: "the rows handed in are changed", from: "  return Array.from(rows ?? []).map((row) => ({ ...row, detailsOpen: open.has(row?.key) }));", to: "  return Array.from(rows ?? []).map((row) => Object.assign(row, { detailsOpen: open.has(row?.key) }));", breaks: "C6" },
  { file: COL, name: "only a Set is accepted", from: "  const open = openKeys instanceof Set ? openKeys : new Set(openKeys ?? []);", to: "  const open = openKeys instanceof Set ? openKeys : new Set();", breaks: "C7" },
  { file: HBS, name: "THE OLD WAY: Attribute in the header", from: "          <span>Skill</span>\n          <span>Ranks</span>\n          <span>Class</span>\n          <span>Total</span>", to: "          <span>Skill</span>\n          <span>Attribute</span>\n          <span>Ranks</span>\n          <span>Class</span>\n          <span>Total</span>", breaks: "T1" },
  { file: HBS, name: "the details are left out instead of hidden", from: '<div class="skill-details"{{#unless skill.detailsOpen}} hidden{{/unless}}>', to: '{{#if skill.detailsOpen}}<div class="skill-details">{{/if}}', breaks: "T6" },
  { file: HBS, name: "no details button", from: '              <button type="button" class="skill-details-toggle" data-action="toggleSkillDetails"', to: '              <button type="button" class="skill-details-toggle"', breaks: "T3" },
  { file: HBS, name: "a sheet-wide value read from the wrong level", from: "{{selectOptions @root.abilityChoices selected=skill.ability}}", to: "{{selectOptions ../abilityChoices selected=skill.ability}}", breaks: "T7" },
  { file: HBS, name: "the entry carries no key", from: '" data-skill-key="{{skill.key}}">\n          <div class="skill-row">', to: '">\n          <div class="skill-row">', breaks: "T8" },
  { file: HBS, name: "a custom skill can no longer be renamed", from: '                  name="system.skills.{{skill.key}}.label"', to: '                  data-name="label"', breaks: "T5" },
  { file: SHEET, name: "the columns are not built", from: "    context.skillColumns = skillColumns(withOpenDetails(context.skills, this.#openSkillDetails));", to: "    context.skillColumns = [context.skills, []];", breaks: "A1" },
  { file: SHEET, name: "the toggle is not wired", from: "      toggleSkillDetails: TRGActorSheet.toggleSkillDetails,", to: "", breaks: "A3" },
  { file: SHEET, name: "the open panel closes on every save", from: "    if (open) this.#openSkillDetails.add(key);\n    else this.#openSkillDetails.delete(key);", to: "    void 0;", breaks: "A4" },
  { file: SHEET, name: "a new skill opens closed", from: "    this.#openSkillDetails.add(key);\n    await this.actor.update({ [`system.skills.${key}`]: skill });", to: "    await this.actor.update({ [`system.skills.${key}`]: skill });", breaks: "A5" },
  { file: CSS, name: "the columns stack when narrow", from: "  .trg-prime .skills-columns {\n    display: grid;\n    grid-template-columns: repeat(2, minmax(0, 1fr));", to: "  .trg-prime .skills-columns {\n    display: grid;\n    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));", breaks: "S1" },
  { file: CSS, name: "THE OLD WAY: the 1078 px minimum", from: "  .trg-prime .skills-table {\n    min-width: 0;\n  }", to: "  .trg-prime .skills-table {\n    min-width: 1078px;\n  }", breaks: "S3" },
  { file: CSS, name: "a hidden panel shows", from: "  .trg-prime .skill-details[hidden] {\n    display: none;\n  }", to: "", breaks: "S4" },
  { file: LOG, name: "the repair log has no entry", from: "## R-0100 ", to: "## R-9100 ", breaks: "R1" },
  { file: CLG, name: "the changelog has no entry", from: "## 3.721.40 — 10 December 2026", to: "## Later", breaks: "R2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.112\"", to: "\"version\": \"3.721.39\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.112\"", to: "\"version\": \"3.721.39\"", breaks: "Z" }
];




function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([...new Set(MUTATIONS.map((m) => m.file)), CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-40: verify already fails on an unmodified tree.\n");
    guard.release();
    process.exit(2);
  }
  for (const m of MUTATIONS) {
    const original = fs.readFileSync(m.file, "utf8");
    if (m.edit) {
      const changed = m.edit(original);
      if (changed === original) { results.push({ name: m.name, state: "ANCHOR MISSING" }); continue; }
      fs.writeFileSync(m.file, changed);
      const survivedEdit = run();
      fs.writeFileSync(m.file, original);
      results.push({ name: m.name, state: survivedEdit ? "SURVIVED" : "caught", breaks: m.breaks });
      continue;
    }
    const occurrences = original.split(m.from).length - 1;
    if (occurrences !== 1) {
      results.push({ name: m.name, state: occurrences === 0 ? "ANCHOR MISSING" : `ANCHOR x${occurrences}` });
      continue;
    }
    fs.writeFileSync(m.file, original.replace(m.from, m.to));
    const survived = run();
    fs.writeFileSync(m.file, original);
    results.push({ name: m.name, state: survived ? "SURVIVED" : "caught", breaks: m.breaks });
  }
} finally {
  guard.restore();
  guard.release();
}

const bad = results.filter((r) => r.state !== "caught");
for (const r of results) {
  process.stdout.write(`  ${r.state === "caught" ? "caught  " : r.state.padEnd(8)}  ${r.name}\n`);
  if (r.state === "SURVIVED") process.stdout.write(`            should have broken: ${r.breaks}\n`);
}
process.stdout.write(
  bad.length
    ? `\nmutate-fixes-3721-40: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-40: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
