#!/usr/bin/env node
/** mutate-fixes-3721-108 — each break of R-0181 must fail verify-fixes-3721-108. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const FW = M("module", "feats-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-108.mjs");
const MUTATIONS = [
  { file: FW, name: "THE DEFECT: no button unless listed by name", from: "if (!entry) return Boolean(declaredChoiceAutomation(item));", to: "if (!entry) return false;", breaks: "A1" },
  { file: FW, name: "a spell choice is not seen", from: "\"skillChoice\", \"spellChoice\", \"specialistAlternative\"];\nfunction", to: "\"skillChoice\", \"specialistAlternative\"];\nfunction", breaks: "A2" },
  { file: FW, name: "every item type is read", from: "if (!FOUNDATION_ITEM_TYPES.includes(item?.type)) return null;", to: "", breaks: "A5" },
  { file: FW, name: "a button with nothing to choose", from: "if (!declared.length) return null;", to: "", breaks: "A4" },
  { file: FW, name: "the tooltip is blank", from: "    ?? declaredChoiceAutomation(item)?.hint\n", to: "", breaks: "B1" },
  { file: FW, name: "the button does nothing", from: " ?? declaredChoiceAutomation(item);", to: ";", breaks: "C1" },
  { file: FW, name: "the printed options are not offered", from: "const answer = from.length\n", to: "const answer = false\n", breaks: "D1" },
  { file: FW, name: "the list forgets the present choice", from: "[esc(name), esc(name)]), esc(currentLabel))", to: "[esc(name), esc(name)]))", breaks: "D2" }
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
    process.stderr.write("mutate-fixes-3721-108: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-108: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-108: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
