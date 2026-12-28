#!/usr/bin/env node
/** mutate-fixes-3721-107 — each break of R-0180 must fail verify-fixes-3721-107. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const RG = M("module", "conditions", "registry.mjs"); const AC = M("module", "documents", "actor.mjs"); const EF = M("module", "combat", "effect-application-workflow.mjs");
const PE = M("module", "peril-effect.mjs"); const DF = M("module", "defences.mjs"); const PR = M("module", "effect-parser.mjs"); const MG = M("module", "conditions", "manager.mjs");
const CHECK = M("tools", "verify-fixes-3721-107.mjs");
const MUTATIONS = [
  { file: RG, name: "a printed condition can be overwritten", from: "{ writable: false, configurable: false }", to: "{ writable: true, configurable: true }", breaks: "B6" },
  { file: RG, name: "a printed name can be taken", from: " || def.label.toLowerCase() === said) {", to: ") {", breaks: "B4" },
  { file: RG, name: "one with no lay is taken", from: "if (typeof spec.lay !== \"function\")", to: "if (false)", breaks: "B5" },
  { file: PE, name: "a result reads the printed names only", from: "const conditionNames = () => Object.entries(CONDITIONS)", to: "const conditionNames = () => Object.entries(CONDITIONS).filter(([, d]) => !d.registered)", breaks: "C1" },
  { file: DF, name: "an Immunity cannot name it", from: " ?? registeredConditionId(lower)", to: "", breaks: "C2" },
  { file: PR, name: "prose is taken for it", from: "def.registered ? \"g\" : \"gi\"", to: "\"gi\"", breaks: "C3" },
  { file: EF, name: "it is set outright, not laid afresh", from: "fresh: true, timed,", to: "timed,", breaks: "D1" },
  { file: EF, name: "its own clock is kept under the source's", from: "fresh: true, timed,", to: "fresh: true,", breaks: "D2" },
  { file: EF, name: "the source's clock is not stamped", from: "if (Object.keys(updates).length) await effect.update?.(updates);", to: "", breaks: "D2" },
  { file: AC, name: "its trait gives no immunity", from: " || Boolean(CONDITIONS[statusId]?.immune?.(this))", to: "", breaks: "E1" },
  { file: AC, name: "a player lays it on another's creature directly", from: "    if (condition?.registered) return this.#toggleRegistered(statusId, condition, options);\n", to: "", breaks: "E2" },
  { file: AC, name: "off leaves the others", from: "held.map((e) => e.id));\n      return false;", to: "[held[0].id]);\n      return false;", breaks: "F1" },
  { file: AC, name: "a value of 0 is laid", from: "(condition.valued && value !== undefined && Number(value) <= 0)", to: "false", breaks: "F2" },
  { file: RG, name: "its save calls it by its key", from: "(CONDITIONS[id]?.registered ? CONDITIONS[id].label : id)", to: "id", breaks: "C4" },
  { file: MG, name: "the token offers it twice", from: "|| list.some((entry) => entry?.id === id)) continue;\n    list.push", to: ") continue;\n    list.push", breaks: "G1b" }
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
    process.stderr.write("mutate-fixes-3721-107: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-107: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-107: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
