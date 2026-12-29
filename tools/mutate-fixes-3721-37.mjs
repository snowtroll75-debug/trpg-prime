#!/usr/bin/env node
/**
 * mutate-fixes-3721-37 — can verify-fixes-3721-37 fail? NEW at 3.721.37: the preparation gate refuses an Active stretch, with a GM override (R-0094).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const GT = M("module", "rest", "daily-preparation-gate.mjs");
const UW = M("module", "uses-workflow.mjs");
const RW = M("module", "rest", "rest-workflow.mjs");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const CLG = M("CHANGELOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-37.mjs");

const MUTATIONS = [
  { file: GT, name: "THE OLD WAY: an Active stretch prepares", from: "    allowed: rested >= required && !active,", to: "    allowed: rested >= required,", breaks: "G1, G2" },
  { file: GT, name: "every rest is read as Active", from: '  const active = String(activity ?? "") === "active";', to: "  const active = true;", breaks: "G3" },
  { file: GT, name: "a record with no activity is refused", from: '  const active = String(activity ?? "") === "active";', to: '  const active = String(activity ?? "") !== "sleeping" && String(activity ?? "") !== "resting";', breaks: "G4" },
  { file: GT, name: "the refusal does not say Active", from: "  if (gate?.active) {", to: "  if (false) {", breaks: "G7" },
  { file: UW, name: "THE OLD WAY: the gate is not told the activity", from: '      requiredHours: fullRestHours(actor),\n      activity: lastRest?.activity ?? ""\n    });', to: "      requiredHours: fullRestHours(actor)\n    });", breaks: "P1" },
  { file: UW, name: "a player may override", from: "    const override = game.user?.isGM ? await askPreparationOverride(actor, refusal) : false;", to: "    const override = await askPreparationOverride(actor, refusal);", breaks: "P2" },
  { file: UW, name: "the GM is never asked", from: "    const override = game.user?.isGM ? await askPreparationOverride(actor, refusal) : false;", to: "    const override = false;", breaks: "P2" },
  { file: UW, name: "the player is not told", from: "          ...(game.user?.isGM ? [] : [line(`<em>The GM can override this from ${actor.name}'s sheet.</em>`)])", to: "          ...[]", breaks: "P3" },
  { file: UW, name: "the override is not on the card", from: "      preparationNotes.push(`<strong>GM override:</strong> prepared without a full rest.", to: "      void (`<strong>GM override:</strong> prepared without a full rest.", breaks: "P4" },
  { file: UW, name: "the GM's question defaults to preparing", from: '      { action: "override", label: "Prepare anyway (GM override)", icon: "fa-solid fa-gavel" },\n      { action: "refuse", label: "Don\'t prepare", icon: "fa-solid fa-xmark", default: true }', to: '      { action: "override", label: "Prepare anyway (GM override)", icon: "fa-solid fa-gavel", default: true },\n      { action: "refuse", label: "Don\'t prepare", icon: "fa-solid fa-xmark" }', breaks: "P5" },
  { file: RW, name: "players get the GM's button", from: '      ...(game.user?.isGM ? [{ action: "prepareOnly"', to: '      ...(true ? [{ action: "prepareOnly"', breaks: "S1" },
  { file: RW, name: "the GM's button rests first", from: '  if (form === "prepareOnly") {\n    await performDailyPreparation(actor);', to: '  if (form === "prepareOnly") {\n    void 0;', breaks: "S2" },
  { file: LOG, name: "the repair log has no entry", from: "## R-0094 ", to: "## R-9094 ", breaks: "R1" },
  { file: CLG, name: "the changelog has no entry", from: "## 3.721.37 — 10 December 2026", to: "## Later", breaks: "R2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.130\"", to: "\"version\": \"3.721.36\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.130\"", to: "\"version\": \"3.721.36\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-37: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-37: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-37: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
