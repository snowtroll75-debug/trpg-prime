#!/usr/bin/env node
/** mutate-fixes-3721-68 — each break of R-0130 (Healing Channel's d10s on a warped Cure) must fail verify-fixes-3721-68. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const HC = M("module", "magic", "healing-channel.mjs");
const CW = M("module", "magic", "cast-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-68.mjs");

const MUTATIONS = [
  { file: HC, name: "the warp's dice left as d8", from: "    if (typeof out[key] === \"string\" && out[key]) out[key] = out[key].replace(DIE_FROM, DIE_TO);\n", to: "", breaks: "A1" },
  { file: HC, name: "only the damage dice changed", from: "  for (const key of [\"healDice\", \"damageDice\"]) {", to: "  for (const key of [\"damageDice\"]) {", breaks: "A1" },
  { file: HC, name: "the caller's mods changed in place", from: "  const out = { ...warpMods };", to: "  const out = warpMods;", breaks: "A2" },
  { file: CW, name: "never applied", from: "    Object.assign(warpMods, healingChannelWarpMods(warpMods));\n", to: "", breaks: "B2" },
  { file: CW, name: "applied to every spell", from: "  if (healingChannelApplies(spell.name, hasHealingChannel)) {\n    Object.assign", to: "  if (true) {\n    Object.assign", breaks: "B2" }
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
    process.stderr.write("mutate-fixes-3721-68: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-68: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-68: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
