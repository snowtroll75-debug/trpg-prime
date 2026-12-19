#!/usr/bin/env node
/** mutate-fixes-3721-82 — each break of R-0144 (the fumble card buttons) must fail verify-fixes-3721-82. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const CC = M("module", "dice", "check-card-interactions.mjs");
const FW = M("module", "combat", "fumble-riders-workflow.mjs");
const AS = M("module", "magic", "area-save-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-82.mjs");

const MUTATIONS = [
  { file: CC, name: "nothing listens again", from: 'for (const actionKey of ["fumbleLevelDCSave", "fumbleInteractEscape"]) {', to: "for (const actionKey of []) {", breaks: "A2" },
  { file: CC, name: "a button never retires", from: "            await message.setFlag(SYSTEM_ID, actionKey, { ...raw, applied: true });\n", to: "", breaks: "A3" },
  { file: FW, name: "Strength on a missile weapon", from: 'const strength = category === "missile" ? 0 : Number(', to: 'const strength = 0 + Number(', breaks: "B1" },
  { file: FW, name: "the blow as a spell area", from: "      magical: false, area: false\n", to: "      magical: true, area: true\n", breaks: "B4" },
  { file: FW, name: "only the fumbler on unarmed 100", from: "  for (const target of [actor, ...others]) {", to: "  for (const target of [actor]) {", breaks: "B5" },
  { file: AS, name: "spells lose their magic for defences", from: "      magical: magical !== false,", to: "      magical: false,", breaks: "B6" },
  { file: FW, name: "the escape is free", from: "  await spendActionPoints(actor, String(interacts), label);\n", to: "", breaks: "C1" },
  { file: FW, name: "the escape frees nothing", from: "  if (frees && actor.hasCondition?.(frees)) await actor.toggleStatusEffect(frees, { active: false });\n", to: "", breaks: "C2" }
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
    process.stderr.write("mutate-fixes-3721-82: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-82: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-82: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
