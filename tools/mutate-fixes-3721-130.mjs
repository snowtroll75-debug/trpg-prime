#!/usr/bin/env node
/** mutate-fixes-3721-130 — each break of R-0208 must fail verify-fixes-3721-130. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const SI = M("module", "sourcebook-icons.mjs");
const CHECK = M("tools", "verify-fixes-3721-130.mjs");
const MUTATIONS = [
  { file: SI, name: "the id is not looked at", from: "same.find((s) => idOf(s) === idOf(item)) ?? same[0]", to: "same[0]", breaks: "A1" },
  { file: SI, name: "no fallback to the name", from: "=== idOf(item)) ?? same[0]", to: "=== idOf(item))", breaks: "A2" },
  { file: SI, name: "every picture is replaced", from: "    if (!lost(item)) continue;\n", to: "", breaks: "A4" },
  { file: SI, name: "a missing picture replaces a missing picture", from: "source?.img && !lost(source)", to: "source?.img", breaks: "A5" },
  { file: SI, name: "an item's own source is not used", from: '  if (lost(item)) return lost(entry) ? "" : img;\n', to: "", breaks: "A6" },
  { file: SI, name: "actors are not repaired", from: "        await repairMissing(actor, actor._stats?.compendiumSource);\n", to: "", breaks: "B1" },
  { file: SI, name: "linked tokens are written too", from: "token.actorLink || ", to: "", breaks: "B1" }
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
    process.stderr.write("mutate-fixes-3721-130: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-130: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-130: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
