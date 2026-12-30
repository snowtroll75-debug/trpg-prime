#!/usr/bin/env node
/** mutate-fixes-3721-135 — each break of R-0213 must fail verify-fixes-3721-135. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const CHECK = M("tools", "verify-fixes-3721-135.mjs");
const CT = path.join(SYSTEM_ROOT, "module", "containers.mjs");
const PG = path.join(SYSTEM_ROOT, "module", "character-pdf.mjs");
const PW = path.join(SYSTEM_ROOT, "module", "pdf-writer.mjs");
const MUTATIONS = [
  { file: PG, name: "a bonus with no box is dropped", from: "misc: whole(total - Object.values(boxes).reduce((a, b) => a + b, 0)), total }", to: "misc: 0, total }", breaks: "A3" },
  { file: PG, name: "what is left of a table is lost", from: "  return rows.slice(each * columns.length);", to: "  return [];", breaks: "B5" },
  { file: PG, name: "what is left of a list is lost", from: "      return lines.slice(count);", to: "      return [];", breaks: "B5" },
  { file: PG, name: "a long name runs on", from: "      const shown = cut(said, room, at, font);", to: "      const shown = said.repeat(3);", breaks: "B" },
  { file: PW, name: "the table points wrongly", from: "    const at = length;\n    put(`${i + 1}", to: "    const at = length + 1;\n    put(`${i + 1}", breaks: "C2" },
  { file: PW, name: "a picture is kept twice", from: "!images.has(page.image.bytes)", to: "true", breaks: "C" }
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
    process.stderr.write("mutate-fixes-3721-135: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-135: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-135: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
