#!/usr/bin/env node
/**
 * mutate-fixes-3721-7 — can verify-fixes-3721-7 fail? NEW at 3.721.7: a conjured creature counts its own Effective Level; Animate Dead's option (R-0060).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const CC = M("module", "magic", "conjured-creature.mjs");
const SW = M("module", "magic", "spell-warp.mjs");
const WF = M("module", "magic", "control-register-workflow.mjs");
const PR = M("module", "data", "pack-repairs.mjs");
const AU = M("tools", "author-animate-dead-el.mjs");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-7.mjs");

const MUTATIONS = [
  { file: CC, name: "the limit is always counted", from: "  return Number.isFinite(own) ? Math.max(0, Math.trunc(own)) : top;", to: "  return top;", breaks: "A1" },
  { file: CC, name: "a creature never counts more than the limit", from: "  return Number.isFinite(own) ? Math.max(0, Math.trunc(own)) : top;", to: "  return Number.isFinite(own) ? Math.min(top, Math.max(0, Math.trunc(own))) : top;", breaks: "A2" },
  { file: CC, name: "a creature never counts less than the limit", from: "  return Number.isFinite(own) ? Math.max(0, Math.trunc(own)) : top;", to: "  return Number.isFinite(own) ? Math.max(top, Math.trunc(own)) : top;", breaks: "A1" },
  { file: CC, name: "an Effective Level of 0 is read as none", from: "  return Number.isFinite(own) ? Math.max(0, Math.trunc(own)) : top;", to: "  return own > 0 ? Math.trunc(own) : top;", breaks: "A3" },
  { file: CC, name: "no creature counts nothing", from: "const own = effectiveLevel === null || effectiveLevel === undefined || effectiveLevel === \"\" ? NaN : Number(effectiveLevel);", to: "const own = Number(effectiveLevel ?? 0);", breaks: "A4" },
  { file: CC, name: "a negative count is kept", from: "  return Number.isFinite(own) ? Math.max(0, Math.trunc(own)) : top;", to: "  return Number.isFinite(own) ? Math.trunc(own) : top;", breaks: "A5" },
  { file: CC, name: "the prompt totals the limit whatever is selected", from: "  const counts = conjuredControlLevels(ceiling, selected?.effectiveLevel);", to: "  const counts = conjuredControlLevels(ceiling);", breaks: "B1" },
  { file: CC, name: "the prompt counts the creature's level", from: "  const counts = conjuredControlLevels(ceiling, selected?.effectiveLevel);", to: "  const counts = conjuredControlLevels(ceiling, selected?.level);", breaks: "B3" },
  { file: CC, name: "the prompt does not say what counts", from: "${fit ? `this creature counts ${counts}, which` : `this counts ${counts}, which`} would make it ", to: "this would make it ", breaks: "B1" },
  { file: CC, name: "the prompt does not say how to record the creature's own", from: " Select the creature's token first to record its own Effective Level.", to: "", breaks: "B4" },
  { file: CC, name: "an uncapped option is capped in the chooser", from: "  if (mods?.conjuredUncapped === true) return null;\n", to: "", breaks: "C4" },
  { file: CC, name: "an uncapped option is capped in the result", from: "  const capped = mods?.conjuredUncapped !== true && Number.isFinite(ceiling) && ceiling > 0;", to: "  const capped = Number.isFinite(ceiling) && ceiling > 0;", breaks: "C4" },
  { file: CC, name: "every conjure is uncapped", from: "  const capped = mods?.conjuredUncapped !== true && Number.isFinite(ceiling) && ceiling > 0;", to: "  const capped = false;", breaks: "C5" },
  { file: CC, name: "the card ignores the label", from: "  const what = String(mods?.conjuredLabel ?? \"\").trim() || \"Conjured creature\";", to: "  const what = \"Conjured creature\";", breaks: "C7" },
  { file: CC, name: "an unlabelled spell prints no noun", from: "  const what = String(mods?.conjuredLabel ?? \"\").trim() || \"Conjured creature\";", to: "  const what = String(mods?.conjuredLabel ?? \"\").trim();", breaks: "C9" },
  { file: SW, name: "the uncapped flag is lost when bought", from: "      if (m.conjuredUncapped === true) mods.conjuredUncapped = true;\n", to: "", breaks: "C1" },
  { file: SW, name: "the label is lost when bought", from: "      if (m.conjuredLabel) mods.conjuredLabel = String(m.conjuredLabel);\n", to: "", breaks: "C1" },
  { file: SW, name: "every conjure is flagged uncapped", from: "    conjuredUncapped: false, conjuredLabel: \"\",", to: "    conjuredUncapped: true, conjuredLabel: \"\",", breaks: "C2" },
  { file: WF, name: "the register takes the limit whatever is selected", from: "    level: conjuredControlLevels(level, fit?.effectiveLevel),", to: "    level,", breaks: "E1" },
  { file: PR, name: "the repair writes other data than the pack holds", from: "mods: { conjuredLevel: 1, conjuredBase: 0, conjuredUncapped: true, conjuredLabel: \"Animated undead\" } },", to: "mods: { conjuredLevel: 1, conjuredBase: 1, conjuredUncapped: true, conjuredLabel: \"Animated undead\" } },", breaks: "D6" },
  { file: PR, name: "the repair matches an already-declared copy", from: "      { ppCost: 1, text: \"increase the maximum level of the animated undead by 1\", mods: {} },", to: "      { ppCost: 1, text: \"increase the maximum level of the animated undead by 1\", mods: { conjuredLevel: 1 } },", breaks: "D6" },
  { file: PR, name: "the repair is not recorded", from: "    id: \"animate-dead-el-warp\",", to: "    id: \"animate-dead-warp\",", breaks: "D6" },
  { file: AU, name: "the authoring tool would write a capped option", from: "conjuredBase: 0, conjuredUncapped: true, conjuredLabel: \"Animated undead\" });", to: "conjuredBase: 0, conjuredUncapped: false, conjuredLabel: \"Animated undead\" });", breaks: "D7" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.125\"", to: "\"version\": \"3.721.6\"", breaks: "Z" },
  { file: PJ, name: "package.json is left behind", from: "\"version\": \"3.721.125\"", to: "\"version\": \"3.721.6\"", breaks: "Z" }
].filter((m) => !m.skip);


function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([CC, SW, WF, PR, AU, SJ, PJ, CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-7: verify already fails on an unmodified tree.\n");
    guard.release();
    process.exit(2);
  }
  for (const m of MUTATIONS) {
    const original = fs.readFileSync(m.file, "utf8");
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
    ? `\nmutate-fixes-3721-7: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-7: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
