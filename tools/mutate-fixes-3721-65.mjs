#!/usr/bin/env node
/** mutate-fixes-3721-65 — each break of R-0127 (the sheet reads the item's own automation variant) must fail verify-fixes-3721-65. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const API = M("module", "module-api.mjs");
const FW = M("module", "feats-workflow.mjs");
const SH = M("module", "sheets", "actor-sheet.mjs");
const GW = M("module", "grants-workflow.mjs");
const MW = M("module", "module-api-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-65.mjs");

const MUTATIONS = [
  { file: API, name: "passive dropped at registration", from: ", ...(entry.passive === true ? { passive: true } : {}) };", to: " };", breaks: "A1" },
  { file: API, name: "a single passive registration has no variants", from: "(incoming.passive ? { ...incoming, variants: [incoming] } : incoming)", to: "incoming", breaks: "A2" },
  { file: API, name: "the variant ignores the item", from: "  return pickFeatAutomationVariant(entry.variants, item);\n}\n\nexport function mergeFeatAutomation", to: "  return entry.variants.at(-1);\n}\n\nexport function mergeFeatAutomation", breaks: "A3" },
  { file: API, name: "no item still picks", from: "  if (!item || !Array.isArray(entry?.variants) || !entry.variants.length) return null;", to: "  if (!Array.isArray(entry?.variants) || !entry.variants.length) return null;", breaks: "A4" },
  { file: FW, name: "a passive variant keeps its Use button", from: "  return featAutomationVariantFor(entry, item)?.passive !== true;", to: "  return true;", breaks: "B1" },
  { file: FW, name: "a passive variant not shown as passive", from: "  if (featAutomationVariantFor(FEAT_AUTOMATION[normalise(name)], item)?.passive === true) return true;\n", to: "", breaks: "B2" },
  { file: FW, name: "the hint joined again", from: '  if (variant) return variant.hint ?? "";', to: "", breaks: "B3" },
  { file: SH, name: "the ability row asks by name only", from: 'row.hasFeatAction = hasFeatAutomation(item.name, "", item)', to: "row.hasFeatAction = hasFeatAutomation(item.name)", breaks: "C1" },
  { file: SH, name: "the passive control asks by name only", from: "isPassiveAutomation(item.name, item.type, item)", to: "isPassiveAutomation(item.name, item.type)", breaks: "C1" },
  { file: SH, name: "the foundation hint asks by name only", from: "? (featAutomationHint(item.name, item.type, item)", to: "? (featAutomationHint(item.name, item.type)", breaks: "C2" },
  { file: GW, name: "the grants nudge joins the hints", from: "featAutomationHint(granted.name, granted.type, granted)", to: "featAutomationHint(granted.name, granted.type)", breaks: "C4" },
  { file: MW, name: "the flush drops the variants", from: "module: true, ...(entry.variants ? { variants: entry.variants } : {}),", to: "module: true,", breaks: "C5" }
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
    process.stderr.write("mutate-fixes-3721-65: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-65: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-65: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
