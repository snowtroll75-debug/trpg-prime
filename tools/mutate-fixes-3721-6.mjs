#!/usr/bin/env node
/**
 * mutate-fixes-3721-6 — can verify-fixes-3721-6 fail? NEW at 3.721.6: a conjuring spell's limit is an Effective Level (R-0059).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const CC = M("module", "magic", "conjured-creature.mjs");
const WF = M("module", "magic", "control-register-workflow.mjs");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-6.mjs");

const MUTATIONS = [
  { file: CC, name: "a creature at the ceiling does not fit", from: "fits: whole <= top,", to: "fits: whole < top,", breaks: "A1" },
  { file: CC, name: "every creature fits", from: "fits: whole <= top,", to: "fits: true,", breaks: "A3" },
  { file: CC, name: "the excess is not worked out", from: "over: Math.max(0, whole - top) };", to: "over: 0 };", breaks: "A3" },
  { file: CC, name: "the excess can be negative", from: "over: Math.max(0, whole - top) };", to: "over: whole - top };", breaks: "A2" },
  { file: CC, name: "no number is read as 0", from: "  if (!Number.isFinite(el) || !Number.isFinite(max)) return null;\n", to: "", breaks: "A5" },
  { file: CC, name: "a missing ceiling is read as 0", from: "if (!Number.isFinite(el) || !Number.isFinite(max)) return null;", to: "if (!Number.isFinite(el)) return null;", breaks: "A5" },
  { file: CC, name: "the card names a bare level", from: "up to <strong>Effective Level ${result.level}</strong> (printed", to: "up to <strong>level ${result.level}</strong> (printed", breaks: "C1" },
  { file: CC, name: "the card drops the caster-level cap", from: "  return `${head}${body} — capped at your caster level ${casterLevel}.`;", to: "  return `${head}${body}.`;", breaks: "C3" },
  { file: CC, name: "the card prints the uncapped number", from: "<strong>Effective Level ${result.level}</strong>", to: "<strong>Effective Level ${result.warped}</strong>", breaks: "C3" },
  { file: CC, name: "the prompt names a level", from: "conjures a creature of up to <strong>Effective Level ${ceiling}</strong>.</p>`,", to: "conjures a level ${ceiling} creature.</p>`,", breaks: "D1" },
  { file: CC, name: "the tally leaves the casting out", from: "  const after = held + ceiling;", to: "  const after = held;", breaks: "D2" },
  { file: CC, name: "the over-cap words are lost", from: "${after > cap ? \" — over the cap, so it will pull to break free each round\" : \"\"}", to: "", breaks: "D2" },
  { file: CC, name: "the selected creature's numbers are not shown", from: "    lines.push(`<p>The selected token <strong>${escapeHtml(selected.name)}</strong>${numbers} will", to: "    lines.push(`<p>The selected token <strong>${escapeHtml(selected.name)}</strong> will", breaks: "D4" },
  { file: CC, name: "the level is shown as the Effective Level", from: "? ` (Effective Level ${fit.effectiveLevel}${Number.isFinite", to: "? ` (Effective Level ${Math.trunc(Number(selected.level))}${Number.isFinite", breaks: "D4" },
  { file: CC, name: "the verdict is given on the level", from: "  const fit = selected ? conjuredFit(selected.effectiveLevel, ceiling) : null;", to: "  const fit = selected ? conjuredFit(selected.level, ceiling) : null;", breaks: "D5" },
  { file: CC, name: "the verdict is given on the higher of the two", from: "  const fit = selected ? conjuredFit(selected.effectiveLevel, ceiling) : null;", to: "  const fit = selected ? conjuredFit(Math.max(selected.effectiveLevel, selected.level), ceiling) : null;", breaks: "D5" },
  { file: CC, name: "no warning is given", from: "    if (fit && !fit.fits) {", to: "    if (false) {", breaks: "D6" },
  { file: CC, name: "every selected creature is warned about", from: "    if (fit && !fit.fits) {", to: "    if (fit) {", breaks: "D5" },
  { file: CC, name: "the warning does not say how far over", from: "`${fit.over} more than this casting may conjure.</strong>", to: "`more than this casting may conjure.</strong>", breaks: "D6" },
  { file: CC, name: "an over-ceiling creature is not offered", from: "  lines.push(`<p>Record it against ${escapeHtml(casterName)}'s control levels?</p>`);", to: "  if (!fit || fit.fits) lines.push(`<p>Record it against ${escapeHtml(casterName)}'s control levels?</p>`);", breaks: "D7" },
  { file: CC, name: "a token with no numbers prints NaN", from: "    const numbers = fit\n", to: "    const numbers = true\n", breaks: "D8" },
  { file: CC, name: "names are not escaped", from: "const escapeHtml = (text) => String(text ?? \"\").replace(", to: "const escapeHtml = (text) => String(text ?? \"\"); const unusedEscape = (text) => String(text ?? \"\").replace(", breaks: "D9" },
  { file: WF, name: "the prompt is fed the creature's level as its EL", from: "effectiveLevel: effectiveLevelOf(selected.actor.system), level:", to: "effectiveLevel: Number(selected.actor.system?.identity?.level ?? NaN), level:", breaks: "E1" },
  { file: WF, name: "the EL is read some other way", from: "  const { effectiveLevelOf } = await import(\"../rewards.mjs\");", to: "  const effectiveLevelOf = (system) => Number(system?.gm?.challenge ?? 0);", breaks: "E2" },
  { file: WF, name: "the selected creature is not passed", from: "      selected: selected?.actor\n", to: "      unused: selected?.actor\n", breaks: "E1" },
  { file: WF, name: "the register entry still says level", from: "    name: `${spellName} (up to EL ${level})`,", to: "    name: `${spellName} (level ${level})`,", breaks: "E3" },
  { file: WF, name: "the selected creature's EL is recorded in place of the ceiling", from: "    token: selected,\n    level,\n    name: `${spellName} (up to EL", to: "    token: selected,\n    level: selected?.actor ? effectiveLevelOf(selected.actor.system) : level,\n    name: `${spellName} (up to EL", breaks: "E3" },
  { file: WF, name: "the lasting warning reads the creature's level", from: "  const fit = selected?.actor ? conjuredFit(effectiveLevelOf(selected.actor.system), level) : null;", to: "  const fit = selected?.actor ? conjuredFit(Number(selected.actor.system?.identity?.level), level) : null;", breaks: "E4b" },
  { file: WF, name: "a creature above the ceiling is refused", from: "  if (fit && !fit.fits) {\n    ui.notifications.warn(", to: "  if (fit && !fit.fits) {\n    return null; ui.notifications.warn(", breaks: "E4b" },
  { file: WF, name: "no lasting warning", from: "  if (fit && !fit.fits) {\n    ui.notifications.warn(", to: "  if (false) {\n    ui.notifications.warn(", breaks: "E4b" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.6\"", to: "\"version\": \"3.721.5\"", breaks: "Z" },
  { file: PJ, name: "package.json is left behind", from: "\"version\": \"3.721.6\"", to: "\"version\": \"3.721.5\"", breaks: "Z" }
].filter((m) => !m.skip);


function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([CC, WF, SJ, PJ, CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-6: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-6: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-6: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
