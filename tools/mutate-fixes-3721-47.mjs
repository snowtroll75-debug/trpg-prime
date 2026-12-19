#!/usr/bin/env node
/** mutate-fixes-3721-47 — each break of R-0108 (seam E1) must fail verify-fixes-3721-47. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const MCM = M("module", "dice", "module-check-modifiers.mjs");
const CHK = M("module", "dice", "check.mjs");
const CHECK = M("tools", "verify-fixes-3721-47.mjs");
const CAST = M("module", "magic", "cast-workflow.mjs");
const API = M("module", "module-api.mjs");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const NOTES = M("Reports/release-notes-3.721.47.md");
const APIREF = M("TRG_CORE_API_REFERENCE.md");

const MUTATIONS = [
  { file: MCM, name: "type not defaulted", from: 'type: String(m.type ?? "circumstance")', to: 'type: String(m.type ?? "untyped")', breaks: "N1" },
  { file: MCM, name: "zero kept", from: " && Number(m.value) !== 0)", to: ")", breaks: "N3" },
  { file: MCM, name: "not marked with its key", from: ", moduleModifier: key }));", to: " }));", breaks: "N1" },
  { file: MCM, name: "a throw stops the rest", from: "      console.warn(`TRG Prime | the check modifier \"${key}\" failed`, err);", to: "      return out;", breaks: "A2" },
  { file: API, name: "a non-function kept", from: 'if (!k || typeof fn !== "function") { problem(`registerCheckModifier', to: 'if (!k) { problem(`registerCheckModifier', breaks: "A3" },
  { file: CHK, name: "never asked", from: "    await this.#takeModuleModifiers();\n", to: "\n", breaks: "C1" },
  { file: CHK, name: "asked for a flat check", from: "if (this.flat || this.presetModifiers || !this.actor) return;", to: "if (!this.actor) return;", breaks: "C3" },
  { file: CHK, name: "a reroll doubles it", from: "this.modifiers = [...this.modifiers.filter((m) => !keys.has(m.moduleModifier)), ...added];", to: "this.modifiers = [...this.modifiers, ...added];", breaks: "C4" },
  { file: CHK, name: "a save's provoker counted as the action", from: '(this.type === "save" ? "" : this.traits)', to: "(this.traits)", breaks: "C5" },
  { file: CAST, name: "a casting check without its traits", from: 'actionTraits: String(spell.system?.traits ?? ""),\n      label: `${spell.name} — Cast a Spell`,', to: "label: `${spell.name} — Cast a Spell`,", breaks: "C7" },
  { file: LOG, name: "no repair log", from: "## R-0108 ", to: "## R-9108 ", breaks: "R1" },
  { file: NOTES, name: "notes silent", edit: (t) => t.replaceAll("registerCheckModifier", "registerCheckMod"), breaks: "R2" },
  { file: APIREF, name: "reference silent", edit: (t) => t.replaceAll("actionTraits", "actTraits"), breaks: "R3" }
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
    process.stderr.write("mutate-fixes-3721-47: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-47: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-47: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
