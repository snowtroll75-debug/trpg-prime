#!/usr/bin/env node
/**
 * mutate-fixes-3721-36 — can verify-fixes-3721-36 fail? NEW at 3.721.36: the sheet's Rest & Daily Preparation button (R-0093).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const SR = M("module", "rest", "sheet-rest.mjs");
const RW = M("module", "rest", "rest-workflow.mjs");
const UW = M("module", "uses-workflow.mjs");
const SH = M("module", "sheets", "actor-sheet.mjs");
const HB = M("templates", "actor", "actor-sheet.hbs");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const CLG = M("CHANGELOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-36.mjs");

const MUTATIONS = [
  { file: SR, name: "anyone may attempt Meditation", from: "  const trained = (Number(meditationRanks) || 0) >= 1;", to: "  const trained = true;", breaks: "S2" },
  { file: SR, name: "an untrained unlock is ignored", from: "  const may = (key) => trained || unlocked.has(key.toLowerCase());", to: "  const may = (key) => trained;", breaks: "S3" },
  { file: SR, name: "Healing Trance at full HP", from: " && (Number(hp) || 0) < (Number(maxHP) || 0),", to: ",", breaks: "S4" },
  { file: SR, name: "Power Recovery without a pool", from: '    powerRecovery: may("powerRecovery") && (Number(maxPP) || 0) > 0', to: '    powerRecovery: may("powerRecovery")', breaks: "S5" },
  { file: SR, name: "an Active stretch is a full rest", from: '  if (String(activity) === "active") return false;\n  if (restedHours', to: '  if (restedHours', breaks: "S8" },
  { file: SR, name: "the threshold is always 8", from: "  const need = Math.max(1, Number(requiredHours) || 8);\n  return (Number(restedHours) || 0) >= need;", to: "  const need = 8;\n  return (Number(restedHours) || 0) >= need;", breaks: "S6" },
  { file: SR, name: "a short rest offers preparation", from: "  return (Number(restedHours) || 0) >= need;", to: "  return (Number(restedHours) || 0) >= 1;", breaks: "S7" },
  { file: SR, name: "an Active stretch offers 'only'", from: "  if (String(lastRest.activity ?? \"\") === \"active\") return false;\n", to: "", breaks: "S11b" },
  { file: RW, name: "the rest does not say what it was", from: "    activity: String(activity ?? \"\"),\n    prepared: false", to: "    prepared: false", breaks: "U4" },
  { file: SR, name: "a used rest offers 'only' again", from: "  if (lastRest.prepared) return false;\n", to: "", breaks: "S11" },
  { file: SR, name: "a short rest on record offers 'only'", from: "  return (Number(lastRest.hours) || 0) >= Math.max(1, Number(requiredHours) || 8);", to: "  return (Number(lastRest.hours) || 0) >= 1;", breaks: "S10, S11" },
  { file: SR, name: "the mark is lost", from: "  return { ...lastRest, prepared: true };", to: "  return { ...lastRest };", breaks: "S12" },
  { file: SR, name: "an attempt not offered passes through", from: "    attemptHealingTrance: Boolean(offers?.healingTrance && f.healingTrance && activity !== \"active\"),", to: "    attemptHealingTrance: Boolean(f.healingTrance && activity !== \"active\"),", breaks: "S14" },
  { file: SR, name: "Power Recovery attempted when Active", from: "    attemptPowerRecovery: Boolean(offers?.powerRecovery && f.powerRecovery && activity !== \"active\"),", to: "    attemptPowerRecovery: Boolean(offers?.powerRecovery && f.powerRecovery),", breaks: "S15" },
  { file: RW, name: "THE OLD WAY: no 'Daily Preparation only'", from: "  if (unusedFullRest(lastRest, requiredHours)) {", to: "  if (false) {", breaks: "W2" },
  { file: RW, name: "the hours default to 1", from: 'name="hours" value="${requiredHours}" min="1">', to: 'name="hours" value="1" min="1">', breaks: "W3" },
  { file: RW, name: "Healing Trance shown to everyone", from: "    offers.healingTrance\n      ?", to: "    true\n      ?", breaks: "W5" },
  { file: RW, name: "the rest is not run", from: "  const [summary] = await performRest([{ actor, ...options }], { hours: options.hours, safeEnvironment: options.safeEnvironment });", to: "  const summary = null;", breaks: "W7" },
  { file: RW, name: "preparation offered after any rest", from: "  if (!restOffersPreparation({ restedHours: rested?.hours ?? null, requiredHours, activity: options.activity })) {", to: "  if (false) {", breaks: "W8" },
  { file: RW, name: "'yes' does not prepare", from: "  if (prepare !== \"yes\") return { summary, prepared: false };\n  await performDailyPreparation(actor);", to: "  if (prepare !== \"yes\") return { summary, prepared: false };", breaks: "W9" },
  { file: RW, name: "THE LIVE-TEST FAULT: a new rest keeps the last night's mark", from: "    activity: String(activity ?? \"\"),\n    prepared: false\n  });", to: "    activity: String(activity ?? \"\")\n  });", breaks: "U4" },
  { file: UW, name: "the preparation does not mark its rest", from: '    if (used) await actor.setFlag(SYSTEM_ID, "lastRest", used);\n', to: "", breaks: "U1" },
  { file: SH, name: "THE OLD WAY: the sun button only prepares", from: "    const { openActorRest } = await import(\"../rest/rest-workflow.mjs\");\n    return openActorRest(this.actor);", to: "    const { performDailyPreparation } = await import(\"../uses-workflow.mjs\");\n    return performDailyPreparation(this.actor);", breaks: "B3" },
  { file: HB, name: "THE OLD WAY: the Natural Healing button stays", from: '          <button type="button" class="gold-button" data-action="rollCounteractCheck">', to: '          <button type="button" class="gold-button" data-action="rollNaturalHealing"></button>\n          <button type="button" class="gold-button" data-action="rollCounteractCheck">', breaks: "B1" },
  { file: LOG, name: "the repair log has no entry", from: "## R-0093 ", to: "## R-9093 ", breaks: "R1" },
  { file: CLG, name: "the changelog has no entry", from: "## 3.721.36 — 10 December 2026", to: "## Later", breaks: "R2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.131\"", to: "\"version\": \"3.721.35\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.131\"", to: "\"version\": \"3.721.35\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-36: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-36: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-36: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
