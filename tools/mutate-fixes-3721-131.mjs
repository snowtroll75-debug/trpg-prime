#!/usr/bin/env node
/** mutate-fixes-3721-131 — each break of R-0209 must fail verify-fixes-3721-131. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const CHECK = M("tools", "verify-fixes-3721-131.mjs");
const CT = path.join(SYSTEM_ROOT, "module", "containers.mjs");
const PT = path.join(SYSTEM_ROOT, "module", "party-transfers.mjs");
const MUTATIONS = [
  { file: CT, name: "a thing in use stays inside", from: "holder !== item && !item.system?.equipped &&", to: "holder !== item &&", breaks: "B2" },
  { file: CT, name: "old stowed things go nowhere", from: "  if (old.length) {", to: "  if (false) {", breaks: "B4" },
  { file: CT, name: "a stack goes in or not, never part", from: "(inner || !each ? 0 : Math", to: "(true ? 0 : Math", breaks: "C2" },
  { file: CT, name: "a quiver takes anything", from: "    if (!fit) return { ...no(", to: "    if (false) return { ...no(", breaks: "C3" },
  { file: CT, name: "the container around it is not asked", from: "  for (let next = at.get(container); next; next", to: "  for (let next = null; next; next", breaks: "C6" },
  { file: CT, name: "what is in a bag weighs nothing going in", from: "  const inner = contentsWeight(item, at);", to: "  const inner = 0;", breaks: "C7" },
  { file: CT, name: "a sack in a sack", from: "  if (up.some((c) => itemStashCapacity(c)) &&", to: "  if (false &&", breaks: "C8" },
  { file: CT, name: "an uninvested sack takes things", from: "  if (spec.stash && !container.system?.invested)", to: "  if (false)", breaks: "C9" },
  { file: CT, name: "an uninvested sack frees weight", from: "    if (!sack.system?.invested) continue;\n", to: "", breaks: "D3" },
  { file: CT, name: "a sack frees more than it holds", from: "    free += Math.min(weight, itemStashCapacity(sack));", to: "    free += weight;", breaks: "D2" },
  { file: CT, name: "arrows bought join the quiver's", from: "  if (copy[SYSTEM_ID] && !copy[SYSTEM_ID][INSIDE_FLAG])", to: "  if (copy[SYSTEM_ID])", breaks: "F1" },
  { file: PT, name: "a container travels empty", from: "  if (inside.length) return containerSteps(", to: "  if (false) return containerSteps(", breaks: "G3" },
  { file: PT, name: "what was nested arrives loose in the outer one", from: "      const box = ids.has(at.get(i)?.id) ? at.get(i) : item;", to: "      const box = item;", breaks: "G3" }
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
    process.stderr.write("mutate-fixes-3721-131: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-131: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-131: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
