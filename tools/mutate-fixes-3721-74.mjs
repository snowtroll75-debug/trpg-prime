#!/usr/bin/env node
/** mutate-fixes-3721-74 — each break of R-0136 (the PC helper) must fail verify-fixes-3721-74. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const OR = M("module", "outstanding-resources.mjs");
const SH = M("module", "sheets", "actor-sheet.mjs");
const HB = M("templates", "actor", "actor-sheet.hbs");
const SWR = M("module", "starting-wealth.mjs");
const SWW = M("module", "starting-wealth-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-74.mjs");

const MUTATIONS = [
  { file: OR, name: "an overspent budget counts as outstanding", from: "const left = (b) => Math.max(0, Math.floor(Number(b?.available ?? 0) - Number(b?.spent ?? 0)));", to: "const left = (b) => Math.abs(Math.floor(Number(b?.available ?? 0) - Number(b?.spent ?? 0)));" },
  { name: "the ability points never show", file: OR, from: '  if (ability > 0) add("ability",', to: '  if (ability > 99) add("ability",' },
  { name: "skill points send the player to the Summary tab", file: OR, from: 'spent).`, "skills");', to: 'spent).`, "summary");' },
  { name: "the archetype feat group is forgotten", file: OR, from: '["general", "General"], ["archetype", "Archetype"],', to: '["general", "General"],' },
  { name: "known cantrips are not counted", file: OR, from: '  if (cantrips > 0) add("cantrips",', to: '  if (cantrips > 99) add("cantrips",' },
  { name: "a free spellbook addition is not counted", file: OR, from: "    const free = Math.max(0, Math.floor(Number(a?.freeRemaining ?? 0)));", to: "    const free = 0;" },
  { name: "no Background is not said", file: OR, from: '[["race", "Race"], ["background", "Background"], ["class", "Class"]]', to: '[["race", "Race"], ["class", "Class"]]' },
  { name: "starting wealth is not said", file: OR, from: '  if (s.startingWealthUnclaimed) {', to: '  if (false) {' },
  { name: "the helper on every actor", file: SH, from: "    if (context.isCharacter) {\n      const has = ", to: "    if (true) {\n      const has = " },
  { name: "the Wizard School asked for when one is held", file: SH, from: 'wizardSchoolMissing: Boolean(context.needsWizardSchool) && !has("wizard-school"),', to: "wizardSchoolMissing: Boolean(context.needsWizardSchool)," },
  { name: "a row's button opens nothing", file: SH, from: '          sheet.element?.querySelector(`[data-action="selectTab"][data-group="primary"][data-tab="${button.dataset.tab}"]`)?.click();', to: "" },
  { name: "players cannot click the icon", file: HB, from: 'data-action="showOutstanding" data-player-ok', to: 'data-action="showOutstanding"' },
  { name: "a waived character counts as paid", file: SWR, from: "  return startingWealthGranted(actor) || startingWealthDismissed(actor);", to: "  return startingWealthGranted(actor);" },
  { name: "waiving pays no-one but marks them as paid", file: SWW, from: '  await actor.setFlag(SYSTEM_ID, "startingWealthDismissed", true);\n  return true;', to: '  await actor.setFlag(SYSTEM_ID, "startingWealthGranted", true);\n  return true;' },
  { name: "waiving without asking", file: SWW, from: "  if (!yes) return false;\n  await actor.setFlag(SYSTEM_ID, \"startingWealthDismissed\"", to: "  await actor.setFlag(SYSTEM_ID, \"startingWealthDismissed\"" },
  { name: "the sheet keeps offering a waived wealth", file: SH, from: "    context.startingWealthTaken = startingWealthSettled(actor);", to: "    context.startingWealthTaken = Boolean(actor?.flags?.[\"trg-prime\"]?.startingWealthGranted);" },
  { name: "the Items tab has no Not needed button", file: HB, from: '            <button type="button" data-action="dismissStartingWealth"', to: '            <button type="button" data-action="dismissStartingWealthX"' },
  { name: "the helper row offers no clear", file: OR, from: '    rows[rows.length - 1].clear = "startingWealth";', to: "" },
  { name: "the icon shows no count", file: HB, from: '<span class="pc-helper-count">{{outstanding.count}}</span>', to: "" }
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
    process.stderr.write("mutate-fixes-3721-74: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-74: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-74: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
