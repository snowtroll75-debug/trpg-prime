#!/usr/bin/env node
/** mutate-fixes-3721-67 — each break of R-0129 (a Sustain that only adds asks no Spell Concentration check) must fail verify-fixes-3721-67. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const AS = M("module", "magic", "sustain-only-adds.mjs");
const ASW = M("module", "magic", "active-spells.mjs");
const MMF = M("module", "magic", "metamagic.mjs");
const CW = M("module", "magic", "cast-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-67.mjs");

const MUTATIONS = [
  { file: AS, name: "a sustained spell never counts as only adding", from: "  if (!spellData?.sustained) return false;\n  const d", to: "  return false;\n  const d", breaks: "A1" },
  { file: AS, name: "(S) spells counted as only adding", from: "  return !/\\(S\\)/.test(d) && !/sustain/i.test(d);", to: "  return !/sustain/i.test(d);", breaks: "A2" },
  { file: AS, name: "Sustained spells counted as only adding", from: "  return !/\\(S\\)/.test(d) && !/sustain/i.test(d);", to: "  return !/\\(S\\)/.test(d);", breaks: "A2" },
  { file: AS, name: "an unsustained spell counted", from: "  if (!spellData?.sustained) return false;\n  const d", to: "  const d", breaks: "A3" },
  { file: MMF, name: "metamagic still treats them as sustained", from: "  if (sustainOnlyAdds(spellData)) return false;\n", to: "", breaks: "C1" },
  { file: CW, name: "the cast ignores the rule", from: " || sustainOnlyAdds(spellData),", to: ",", breaks: "B1" },
  { file: ASW, name: "damage threatens an uninterrupted entry", from: "  return Boolean(entry?.sustained) && entry?.uninterrupted !== true;", to: "  return Boolean(entry?.sustained);", breaks: "B3" }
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
    process.stderr.write("mutate-fixes-3721-67: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-67: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-67: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
