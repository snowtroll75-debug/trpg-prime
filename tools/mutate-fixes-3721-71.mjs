#!/usr/bin/env node
/** mutate-fixes-3721-71 — each break of R-0133 (derived fields are not submitted) must fail verify-fixes-3721-71. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const HB = M("templates", "actor", "actor-sheet.hbs");
const AC = M("module", "documents", "actor.mjs");
const CHECK = M("tools", "verify-fixes-3721-71.mjs");

const MUTATIONS = [
  { file: HB, name: "maximum HP submitted again", from: "              type=\"number\"\n              value=\"{{system.resources.hp.max}}\"", to: "              type=\"number\"\n              name=\"system.resources.hp.max\"\n              value=\"{{system.resources.hp.max}}\"", breaks: "A1" },
  { file: HB, name: "maximum HP made editable", from: "              value=\"{{system.resources.hp.max}}\"\n              readonly", to: "              value=\"{{system.resources.hp.max}}\"", breaks: "A1" },
  { file: HB, name: "the Weight Allowance submitted again", from: "{{system.encumbrance.max}} lb</strong>", to: "{{system.encumbrance.max}} lb</strong><input name=\"system.encumbrance.max\" value=\"{{system.encumbrance.max}}\">", breaks: "A2" },
  { file: HB, name: "Reach submitted again", from: "<input type=\"number\" value=\"{{system.combat.reach}}\" readonly", to: "<input type=\"number\" name=\"system.combat.reach\" value=\"{{system.combat.reach}}\" readonly", breaks: "A3" },
  { file: HB, name: "a character's Conviction maximum submitted again", from: "{{#if isNPC}}name=\"system.resources.conviction.max\"{{/if}}", to: "name=\"system.resources.conviction.max\"", breaks: "A4" },
  { file: HB, name: "an NPC's Conviction maximum no longer saved", from: "{{#if isNPC}}name=\"system.resources.conviction.max\"{{/if}}", to: "", breaks: "A4" },
  { file: HB, name: "current HP no longer saved", from: "              name=\"system.resources.hp.value\"\n", to: "", breaks: "A7" },
  { file: AC, name: "Reach no longer derived", from: "combat.reach = sizeEntry.reach", to: "combat.reachX = sizeEntry.reach", breaks: "B1" }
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
    process.stderr.write("mutate-fixes-3721-71: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-71: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-71: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
