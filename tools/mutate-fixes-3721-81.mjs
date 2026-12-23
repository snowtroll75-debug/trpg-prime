#!/usr/bin/env node
/** mutate-fixes-3721-81 — each break of R-0143 (In Sunlight carried switched off) must fail verify-fixes-3721-81. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const SW = M("module", "sunlight-workflow.mjs");
const AC = M("module", "documents", "actor.mjs");
const CHECK = M("tools", "verify-fixes-3721-81.mjs");

const MUTATIONS = [
  { file: SW, name: "switching off no longer lifts", from: '    else if (!inSunlight(actor)) liftSunlight(actor).catch(warn("lift"));', to: "", breaks: "A1" },
  { file: SW, name: "switching on no longer applies", from: '    if (!effect.disabled) applySunlight(actor).catch(warn("apply"));\n', to: "", breaks: "A1" },
  { file: SW, name: "added switched off is applied anyway", from: "    if (effect.disabled) return;\n", to: "", breaks: "A2" },
  { file: SW, name: "given switched on", from: "  data.disabled = true;\n", to: "", breaks: "B1" },
  { file: SW, name: "given to any creature", from: "    if (!sunlightAbilityOf(actor) || inSunlightEffects(actor).length) return false;", to: "    if (inSunlightEffects(actor).length) return false;", breaks: "B1" },
  { file: SW, name: "checks run side by side again", from: "  if (ensuring.has(key)) return ensuring.get(key);\n", to: "", breaks: "B1b" },
  { file: SW, name: "not given on gaining the ability", from: "    ensureInSunlightCondition(item.parent).catch(warn(\"add\"));", to: "", breaks: "B2" },
  { file: SW, name: "removed without lifting", from: "    await liftSunlight(actor);\n    if (ids.length)", to: "    if (ids.length)", breaks: "B4" },
  { file: SW, name: "removals run side by side again", from: "  if (dropping.has(key)) return dropping.get(key);\n", to: "", breaks: "B4b" },
  { file: AC, name: "the toggle deletes and re-adds again", from: '    if (statusId === "inSunlight") {', to: '    if (false) {', breaks: "C1" }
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
    process.stderr.write("mutate-fixes-3721-81: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-81: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-81: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
