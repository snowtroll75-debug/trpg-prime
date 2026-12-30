#!/usr/bin/env node
/** mutate-fixes-3721-132 — each break of R-0210 must fail verify-fixes-3721-132. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const CHECK = M("tools", "verify-fixes-3721-132.mjs");
const CT = path.join(SYSTEM_ROOT, "module", "containers.mjs");
const MUTATIONS = [
  { file: CT, name: "size is not looked at", from: "  && (!k.size || sizeRank(item) <= SIZES.indexOf(k.size));", to: ";", breaks: "A1" },
  { file: CT, name: "any consumable is poison", from: "  && (!k.traits || k.traits.test(", to: "  && (true || k.traits.test(", breaks: "A3" },
  { file: CT, name: "shields hold nothing", from: '  if (!["gear", "shield"].includes(item?.type)) return null;', to: '  if (item?.type !== "gear") return null;', breaks: "A4" },
  { file: CT, name: "a sheath hides its weapon", from: "if (!containerSpec(up)?.sheath) return true;", to: "return true;", breaks: "A5" },
  { file: CT, name: "every draw costs", from: "Boolean(containerSpec(container)?.quick)", to: "false", breaks: "A6" },
  { file: CT, name: "a pouch takes things", from: "  if (spec.amount) return no(", to: "  if (false) return no(", breaks: "C4" },
  { file: CT, name: "more coins than it holds", from: "Math.min(spec.max, Math.max(0, Math.round(", to: "Math.min(1e9, Math.max(0, Math.round(", breaks: "C3" },
  { file: CT, name: "a satchel takes a sword", from: "  if (spec.only && !fitsKind(spec.only, item))", to: "  if (false)", breaks: "D2" },
  { file: CT, name: "sourcebooks are not asked", from: "addedContainer(name);", to: "null;", breaks: "D2" }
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
    process.stderr.write("mutate-fixes-3721-132: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-132: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-132: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
