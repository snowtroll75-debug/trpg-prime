#!/usr/bin/env node
/** mutate-fixes-3721-78 — each break of R-0140 (the item sheet saves entered values) must fail verify-fixes-3721-78. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const SH = M("module", "sheets", "item-sheet.mjs");
const HB = M("templates", "item", "item-sheet.hbs");
const IT = M("module", "documents", "item.mjs");
const CHECK = M("tools", "verify-fixes-3721-78.mjs");

const MUTATIONS = [
  { file: HB, name: "Attack Bonus shows the total again", from: 'name="system.attackBonus" value="{{source.attackBonus}}"', to: 'name="system.attackBonus" value="{{system.attackBonus}}"', breaks: "B2/B6" },
  { file: HB, name: "Damage shows the grown damage again", from: '<input type="text" name="system.damage" value="{{source.damage}}"{{#if grownNaturalDamage}}', to: '<input type="text" name="system.damage" value="{{system.damage}}"{{#if grownNaturalDamage}}', breaks: "B4/B6" },
  { file: HB, name: "Equipped shows the derived box again", from: '{{checked source.equipped}}', to: '{{checked system.equipped}}', breaks: "B5/B6" },
  { file: HB, name: "the runes' share not shown", from: '+{{runeAttackBonus}} from runes: +{{system.attackBonus}} in all', to: '', breaks: "B3" },
  { file: SH, name: "no stored values in the context", from: "    context.source = this.item._source?.system ?? {};", to: "    context.source = this.item.system;", breaks: "B1" },
  { file: IT, name: "the derivation compounds on the derived value", from: "const authored = Number(this._source?.system?.attackBonus ?? 0) || 0;", to: "const authored = Number(this.system?.attackBonus ?? 0) || 0;", breaks: "A1" }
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
    process.stderr.write("mutate-fixes-3721-78: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-78: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-78: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
