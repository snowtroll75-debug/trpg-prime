#!/usr/bin/env node
/** mutate-fixes-3721-66 — each break of R-0128 (Coup de Grace's DC from the creature killed; Easy reads DC -2) must fail verify-fixes-3721-66. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const CDG = M("module", "combat", "coup-de-grace.mjs");
const AW = M("module", "combat", "action-workflow.mjs");
const BA = M("module", "data", "basic-actions.mjs");
const SA = M("module", "data", "skill-actions.mjs");
const IQ = M("module", "item-quality.mjs");
const RW = M("module", "rest", "rest-workflow.mjs");
const MM = M("module", "magic", "metamagic.mjs");
const CHECK = M("tools", "verify-fixes-3721-66.mjs");

const MUTATIONS = [
  { file: CDG, name: "the DC from no level at all", from: "  return levelDC(targetLevel);", to: "  return levelDC(1);", breaks: "A1" },
  { file: AW, name: "the attacker's level again", from: "const targetLevel = Number(targetActor.system?.identity?.level ?? 1);", to: "const targetLevel = Number(actor.system?.identity?.level ?? 1);", breaks: "A2" },
  { file: BA, name: "the description doesn't say whose level", from: "a level-based DC set by their own level", to: "their level-based Fortitude saving throw", breaks: "A5" },
  { file: SA, name: "Healing Trance reads +2 again", from: "An Easy (DC -2) level-based check using your own level.", to: "An Easy (DC +2) level-based check using your own level.", breaks: "B1" },
  { file: SA, name: "Rally reads +2 again", from: "An Easy (DC -2) Diplomacy check.", to: "An Easy (+2) Diplomacy check.", breaks: "B2" },
  { file: IQ, name: "the Inferior label reads +2 again", from: 'craftDC: "Easy (DC -2)"', to: 'craftDC: "Easy (+2)"', breaks: "B4" },
  { file: RW, name: "Healing Trance rolls Medium", from: '        actionKey: "healingTrance",\n', to: '        actionKey: "healingTranceX",\n', breaks: "B5" },
  { file: MM, name: "Temporal Extension a full PP per step", from: "+${Math.ceil(basePP / 2)} PP per step", to: "+${basePP} PP per step", breaks: "C2" }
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
    process.stderr.write("mutate-fixes-3721-66: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-66: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-66: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
