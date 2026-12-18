#!/usr/bin/env node
/** mutate-fixes-3721-77 — each break of R-0139 (a Spell Adder pays where the pool cannot) must fail verify-fixes-3721-77. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const CW = M("module", "magic", "cast-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-77.mjs");

const MUTATIONS = [
  { file: CW, name: "the core branch refuses again", from: "      if (!ritualSubstitutes && await adderCanCover(rodDraw)) ppShortForAdder = short;\n      else {", to: "      if (false) ppShortForAdder = short;\n      else {", breaks: "B1" },
  { file: CW, name: "the source branch refuses again", from: "      if (!ritualSubstitutes && await adderCanCover(rodDraw + ppSources.total)) ppShortForAdder = short;", to: "      if (false) ppShortForAdder = short;", breaks: "B1" },
  { file: CW, name: "a declined adder casts anyway", from: "        ui.notifications.warn(ppShortForAdder);\n        return null;", to: "        ui.notifications.warn(ppShortForAdder);", breaks: "C2" },
  { file: CW, name: "Spell Storing let on", from: "    && !stored && !(storingNow && !holdingNow)\n", to: "    && !stored\n", breaks: "D1" },
  { file: CW, name: "a surcharge the pool cannot meet let on", from: "    && surcharge.pp <= ppPool + drawn\n", to: "", breaks: "D3" },
  { file: CW, name: "let on with no use left", from: "    && (await spellAdderUsesToday()).left > 0;", to: "    && true;", breaks: "D2" },
  { file: CW, name: "a ritual variant let on", from: "      if (!ritualSubstitutes && await adderCanCover(rodDraw)) ppShortForAdder = short;", to: "      if (await adderCanCover(rodDraw)) ppShortForAdder = short;", breaks: "D4" },
  { file: CW, name: "the offer reads its own count again", from: "    const { rated, spent, left } = await spellAdderUsesToday();", to: "    const { rated, spent } = await spellAdderUsesToday(); const left = 1;", breaks: "A3" },
  { file: CW, name: "the familiar's battery dropped from the count", from: "spellAdderFor(withWondrousAdders(withWondrousAdders(spellAdderSources(actor), wondrous), battery),", to: "spellAdderFor(withWondrousAdders(spellAdderSources(actor), wondrous),", breaks: "A2" }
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
    process.stderr.write("mutate-fixes-3721-77: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-77: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-77: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
