#!/usr/bin/env node
/**
 * mutate-fixes-3721-39 — can verify-fixes-3721-39 fail? NEW at 3.721.39: a levelled alchemical item's name (R-0097), the refresh keeps its level (R-0098), Use buttons for alchemical items (R-0099).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const LVL = M("module", "alchemical-levels.mjs");
const MG = M("module", "migration.mjs");
const REF = M("module", "compendium-refresh.mjs");
const SHEET = M("module", "sheets", "actor-sheet.mjs");
const HBS = M("templates", "actor", "actor-sheet.hbs");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const CLG = M("CHANGELOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-39.mjs");

const MUTATIONS = [
  { file: LVL, name: "THE OLD WAY: the name never says the level", from: "  if (!(at > base)) return plain;", to: "  return plain;", breaks: "N2, N3, N7, N9, M1" },
  { file: LVL, name: "the base level is bracketed too", from: "  if (!(at > base)) return plain;", to: "  if (false) return plain;", breaks: "N1, N3, N8" },
  { file: LVL, name: "re-levelling adds a second bracket", from: '  return String(name ?? "").replace(LEVEL_SUFFIX, "");', to: '  return String(name ?? "");', breaks: "N4, N6" },
  { file: LVL, name: "any bracket is stripped, a chosen one too", from: "const LEVEL_SUFFIX = /\\s\\(\\d+(?::[^)]*)?\\)$/;", to: "const LEVEL_SUFFIX = /\\s\\([^)]*\\)$/;", breaks: "N6" },
  { file: LVL, name: "Speed's plan is not in its name", from: "  return chosen ? `${plain} (${at}: +${chosen.bonus} ft, ${chosen.duration})` : `${plain} (${at})`;", to: "  return `${plain} (${at})`;", breaks: "N5" },
  { file: LVL, name: "made at a level, the name is not set", from: "  out.name = alchemicalLevelName(out, choice.level, choice.plan);", to: "", breaks: "N7" },
  { file: LVL, name: "Craft at Level does not rename", from: "    ...(item ? { name: alchemicalLevelName(item, choice.level, choice.plan) } : {})", to: "", breaks: "N9" },
  { file: LVL, name: "the update always carries a name", from: "    ...(item ? { name: alchemicalLevelName(item, choice.level, choice.plan) } : {})", to: "    name: alchemicalLevelName(item ?? {}, choice.level, choice.plan)", breaks: "N10" },
  { file: LVL, name: "the migration renames a chosen name", from: "  if (!names.has(String(item?.name ?? \"\"))) return null;", to: "", breaks: "M3" },
  { file: LVL, name: "the migration renames an item with no ladder", from: "  if (!asksLevelOnAdd(item)) return null;\n  const names", to: "  const names", breaks: "M5" },
  { file: LVL, name: "the refresh keeps nothing", from: '  if (path !== "itemLevel" && path !== "price") return false;', to: "  return false;", breaks: "F1" },
  { file: LVL, name: "the refresh keeps every field", from: '  if (path !== "itemLevel" && path !== "price") return false;', to: "", breaks: "F3" },
  { file: LVL, name: "the refresh keeps a base-level item's level", from: "  return Number.isFinite(own) && own !== printed;", to: "  return Number.isFinite(own);", breaks: "F2" },
  { file: REF, name: "THE OLD WAY: the refresh resets the level", from: "    if (refreshKeepsField(item, source, path)) continue;", to: "", breaks: "F5" },
  { file: MG, name: "the schema is not raised", from: 'export const TRG_SCHEMA_VERSION = "3.721.95";', to: 'export const TRG_SCHEMA_VERSION = "3.721.35";', breaks: "M6" },
  { file: MG, name: "the rename pass is gated where nothing reaches it", from: 'runIf("3.721.39", "levelled alchemical items take their level in their name",', to: 'runIf("3.721.35", "levelled alchemical items take their level in their name",', breaks: "M6" },
  { file: MG, name: "the GM is not told", from: "    if (result.levelledNames?.length) {", to: "    if (false) {", breaks: "M8" },
  { file: SHEET, name: "THE OLD WAY: no Use button on an alchemical item", from: "            row.canUseConsumable = true;\n            row.consumableVerb = verb;", to: "            row.consumableVerb = verb;", breaks: "U1" },
  { file: SHEET, name: "a bomb gets a Use button too", from: "          if (!bomb) {\n            const verb", to: "          if (true) {\n            const verb", breaks: "U3" },
  { file: SHEET, name: "every alchemical item is Used", from: '  if (key === "elixir") return "Drink";', to: "", breaks: "U4" },
  { file: HBS, name: "the item's own tooltip is ignored", from: '{{#if item.consumableTip}}{{item.consumableTip}}{{else}}', to: '{{#if false}}{{item.consumableTip}}{{else}}', breaks: "U5" },
  { file: LOG, name: "the repair log has no entry", from: "## R-0099 ", to: "## R-9099 ", breaks: "R1" },
  { file: CLG, name: "the changelog has no entry", from: "## 3.721.39 — 10 December 2026", to: "## Later", breaks: "R2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.128\"", to: "\"version\": \"3.721.38\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.128\"", to: "\"version\": \"3.721.38\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-39: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-39: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-39: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
