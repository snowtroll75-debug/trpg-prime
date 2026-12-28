#!/usr/bin/env node
/** mutate-fixes-3721-55 — each break of R-0116 (Graham's to-do: Caster Level shown; Specialist Skill names editable) must fail verify-fixes-3721-55. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const SHEET = M("module", "sheets", "actor-sheet.mjs");
const HBS = M("templates", "actor", "actor-sheet.hbs");
const CSS = M("styles", "trg-prime.css");
const DLG = M("module", "specialist-skill-table-workflow.mjs");
const SYS = M("system.json");
const CHECK = M("tools", "verify-fixes-3721-55.mjs");

const MUTATIONS = [
  { file: SHEET, name: "a feat's caster level not shown", from: 'context.casterLevelFixed = clSource === "class" || clSource === "feat";', to: 'context.casterLevelFixed = clSource === "class";', breaks: "C1" },
  { file: SHEET, name: "the tooltip forgets the rule", from: "`half your level, rounded up (caster level", to: "`your level (caster level", breaks: "C2" },
  { file: HBS, name: "the fixed box shows the hand-set value", from: '<output data-tooltip="{{casterLevelWhy}}">{{system.magic.casterLevelValue}}</output>', to: '<output data-tooltip="{{casterLevelWhy}}">{{system.magic.casterLevel}}</output>', breaks: "C4" },
  { file: HBS, name: "the name back inside the button", from: '                <i class="fa-solid fa-dice-d20"></i>\n              </button>\n              <input\n                type="text"\n                name="system.specialistSkills.{{skill.key}}.label"\n                value="{{skill.label}}"\n                aria-label="Specialist skill name"\n              >', to: '                <i class="fa-solid fa-dice-d20"></i>\n              <input\n                type="text"\n                name="system.specialistSkills.{{skill.key}}.label"\n                value="{{skill.label}}"\n                aria-label="Specialist skill name"\n              >\n              </button>', breaks: "P1" },
  { file: CSS, name: "the name cell not laid out", from: "grid-template-columns: 30px 1fr;", to: "grid-template-columns: 1fr;", breaks: "P3" },
  { file: DLG, name: "no name box", from: '<input type="text" name="specialistName"', to: '<input type="hidden" name="specialistName"', breaks: "P4" },
  { file: DLG, name: "the typed name dropped", from: "return { custom: true, label: name };", to: "return { custom: true };", breaks: "P5" },
  { file: DLG, name: "the label lost on the way out", from: "if (result.custom) return { label: result.label || null, ability: null, custom: true };", to: "if (result.custom) return { label: null, ability: null, custom: true };", breaks: "P5" },
  { file: SYS, name: "the version is not raised", from: "\"version\": \"3.721.109\"", to: "\"version\": \"3.721.54\"", breaks: "R3" }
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
    process.stderr.write("mutate-fixes-3721-55: verify already fails on an unmodified tree.\n");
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
    if (m.all && occurrences > 0) {
      fs.writeFileSync(m.file, original.split(m.from).join(m.to));
      const survivedAll = run();
      fs.writeFileSync(m.file, original);
      results.push({ name: m.name, state: survivedAll ? "SURVIVED" : "caught", breaks: m.breaks });
      continue;
    }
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
    ? `\nmutate-fixes-3721-55: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-55: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
