#!/usr/bin/env node
/** mutate-fixes-3721-104 — each break of R-0176 (the Gamesmaster begins an affliction no clock can) must fail verify-fixes-3721-104. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const AF = M("module", "afflictions.mjs");
const WF = M("module", "combat", "affliction-workflow.mjs");
const SH = M("module", "sheets", "actor-sheet.mjs");
const HB = M("templates", "actor", "actor-sheet.hbs");
const CHECK = M("tools", "verify-fixes-3721-104.mjs");
const MUTATIONS = [
  { file: AF, name: "the uncaught copy may begin", from: "Boolean(system?.incubating) && Number(system?.currentStage ?? 0) >= 1 && !incubationEndsAt", to: "Boolean(system?.incubating) && !incubationEndsAt", breaks: "A3" },
  { file: AF, name: "one the clock counts may begin", from: ">= 1 && !incubationEndsAt;", to: ">= 1;", breaks: "A2" },
  { file: AF, name: "one already begun may begin again", from: "Boolean(system?.incubating) && Number(", to: "Number(", breaks: "A3" },
  { file: WF, name: "a player may begin it", from: "  if (!globalThis.game?.user?.isGM) {\n    ui.notifications.warn(\"Only the Gamesmaster decides", to: "  if (false) {\n    ui.notifications.warn(\"Only the Gamesmaster decides", breaks: "B1" },
  { file: WF, name: "the question is not asked", from: "  if (!awaitsFirstStage(item?.system, recordOf(item).incubationEndsAt)) return false;\n", to: "", breaks: "B2" },
  { file: WF, name: "it always begins at Stage 1", from: "await beginFirstStage(actor, item, Number(item.system.currentStage));", to: "await beginFirstStage(actor, item, 1);", breaks: "B2" },
  { file: SH, name: "the sheet does not know the button", from: "      beginAffliction: TRGActorSheet.beginAffliction,\n", to: "", breaks: "B4" },
  { file: HB, name: "the button is not drawn", from: "data-action=\"beginAffliction\"", to: "data-action=\"none\"", breaks: "B4" }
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
    process.stderr.write("mutate-fixes-3721-104: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-104: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-104: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
