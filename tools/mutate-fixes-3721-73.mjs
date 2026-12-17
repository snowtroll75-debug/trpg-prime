#!/usr/bin/env node
/** mutate-fixes-3721-73 — each break of R-0135 (the Level DC is shown) must fail verify-fixes-3721-73. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const SH = M("module", "sheets", "actor-sheet.mjs");
const HB = M("templates", "actor", "actor-sheet.hbs");
const CSS = M("styles", "trg-prime.css");
const CHECK = M("tools", "verify-fixes-3721-73.mjs");

const MUTATIONS = [
  { file: SH, name: "the context never gets the Level DC", from: "    context.levelDC = levelDC(", to: "    context.levelDCx = levelDC(", breaks: "B2" },
  { file: SH, name: "the level itself shown as the DC", from: "    context.levelDC = levelDC(Math.max(0, Math.trunc(Number(actor.system?.identity?.level) || 0)));", to: "    context.levelDC = Math.max(0, Math.trunc(Number(actor.system?.identity?.level) || 0));", breaks: "B2" },
  { file: HB, name: "the badge shows nothing", from: "          <output>{{levelDC}}</output>", to: "          <output></output>", breaks: "B4" },
  { file: HB, name: "the badge only on an NPC", from: "        <div class=\"level-dc-badge\"", to: "        {{#if isNPC}}<div class=\"level-dc-badge\"", breaks: "B5" },
  { file: CSS, name: "the badge unstyled", from: "  .trg-prime .level-dc-badge output {", to: "  .trg-prime .level-dc-badge-x output {", breaks: "B6" }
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
    process.stderr.write("mutate-fixes-3721-73: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-73: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-73: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
