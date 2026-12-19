#!/usr/bin/env node
/** mutate-fixes-3721-89 — each break of R-0151 (an aura toggle on Aura-trait feats and abilities) must fail verify-fixes-3721-89. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const RU = M("module", "aura-toggle.mjs");
const CA = M("module", "creature-auras.mjs");
const WF = M("module", "creature-aura-workflow.mjs");
const SH = M("module", "sheets", "actor-sheet.mjs");
const CHECK = M("tools", "verify-fixes-3721-89.mjs");

const MUTATIONS = [
  { file: RU, name: "the trait matched inside other words", from: '=== "aura");', to: '.includes("aura"));', breaks: "A1" },
  { file: RU, name: "an unticked ability counted on", from: '  return item?.type === "ability" && item?.system?.active === false;', to: "  return false;", breaks: "A2" },
  { file: RU, name: "spells given a toggle", from: 'export const AURA_TOGGLE_TYPES = Object.freeze(["ability", "feat"]);', to: 'export const AURA_TOGGLE_TYPES = Object.freeze(["ability", "feat", "spell"]);', breaks: "A3" },
  { file: RU, name: "an ability left inactive when turned on", from: '  if (turnOn && item?.type === "ability" && item?.system?.active === false) update["system.active"] = true;\n', to: "", breaks: "A4" },
  { file: RU, name: "a sheet's dotted update missed", from: "  if (Object.hasOwn(changed, `flags.${SYSTEM_ID}.${AURA_OFF_FLAG}`)) return true;\n", to: "", breaks: "A6" },
  { file: CA, name: "a switched-off aura still emitted", from: "    if (auraSwitchedOff(item)) continue;", to: "    void auraSwitchedOff;", breaks: "B1" },
  { file: WF, name: "the circle left after a switch", from: "if (!touchesAuraSource(changed) && !touchesAuraSwitch(changed)) return;", to: "if (!touchesAuraSource(changed)) return;", breaks: "B2" },
  { file: SH, name: "the button does not update the item", from: "    await item.update(auraToggleUpdate(item, turnOn));", to: "    void turnOn;", breaks: "B4" }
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
    process.stderr.write("mutate-fixes-3721-89: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-89: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-89: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
