#!/usr/bin/env node
/** mutate-fixes-3721-83 — each break of R-0145 (hover a picker row for its description) must fail verify-fixes-3721-83. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const PW = M("module", "picker-workflow.mjs");
const MW = M("module", "magic", "memorisation-workflow.mjs");
const CSS = M("styles", "trg-prime.css");
const CHECK = M("tools", "verify-fixes-3721-83.mjs");

const MUTATIONS = [
  { file: PW, name: "loaded on every hover", from: "  if (hoverDescriptions.has(uuid)) return hoverDescriptions.get(uuid);\n", to: "", breaks: "A1" },
  { file: PW, name: "the name is not escaped", from: 'foundry.utils.escapeHTML(String(doc?.name ?? ""))', to: 'String(doc?.name ?? "")', breaks: "A2" },
  { file: PW, name: "it never goes away", from: "      if (game.tooltip.element === row) game.tooltip.deactivate();\n", to: "", breaks: "A3" },
  { file: PW, name: "the picker rows lose their UUID", from: ' data-uuid="${escapeAttribute(entry.uuid ?? `Compendium.${entry._pack}.Item.${entry._id}`)}"', to: "", breaks: "B1" },
  { file: PW, name: "the picker never turns it on", from: "    if (!search) return;\n    attachHoverDescriptions(root);", to: "    if (!search) return;", breaks: "B2" },
  { file: MW, name: "the preparation list is left out", from: "    import(\"../picker-workflow.mjs\").then(({ attachHoverDescriptions }) => attachHoverDescriptions(root)).catch(() => {});\n", to: "", breaks: "B3" },
  { file: CSS, name: "an unbounded tooltip", from: "  max-width: 420px;\n  max-height: 60vh;\n  overflow-y: auto;\n", to: "  max-width: 420px;\n", breaks: "C1" }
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
    process.stderr.write("mutate-fixes-3721-83: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-83: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-83: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
