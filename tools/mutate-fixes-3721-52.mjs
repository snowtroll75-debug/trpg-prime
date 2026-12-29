#!/usr/bin/env node
/** mutate-fixes-3721-52 — each break of R-0113 (the Arcanist's note) must fail verify-fixes-3721-52. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const PR = M("module", "data", "pack-repairs.mjs");
const MG = M("module", "migration.mjs");
const DF = M("tools", "data-fixes.json");
const SYS = M("system.json");
const CHECK = M("tools", "verify-fixes-3721-52.mjs");

const MUTATIONS = [
  { file: PR, name: "the owned-copy repair dropped", from: "    id: \"arcanist-note-spellbook\", itemType: \"feat\"", to: "    id: \"arcanist-note-gone\", itemType: \"feat\"", breaks: "O1" },
  { file: PR, name: "the repair waits for another version", from: "    since: \"3.721.52\",", to: "    since: \"3.721.53\",", breaks: "O1" },
  { file: MG, name: "the effect-repairs pass not re-gated", from: "runIf(\"3.721.52\", \"declared effect repairs on owned items", to: "runIf(\"3.705.1\", \"declared effect repairs on owned items", breaks: "O3" },
  { file: MG, name: "the schema not raised", from: "export const TRG_SCHEMA_VERSION = \"3.721.95\";", to: "export const TRG_SCHEMA_VERSION = \"3.721.51\";", breaks: "O3" },
  { file: DF, name: "the fix names another feat", from: "\"id\": \"arcanist-note-spellbook\",\n      \"op\": \"editEffect\",\n      \"pack\": \"feats\",\n      \"name\": \"Arcanist\",", to: "\"id\": \"arcanist-note-spellbook\",\n      \"op\": \"editEffect\",\n      \"pack\": \"feats\",\n      \"name\": \"Arcane Knight\",", breaks: "N1" },
  { file: DF, name: "the new text keeps the old card", from: "on the Magic tab (Arcanist — Memorisation card).", to: "on the Magic tab (Arcanist card).", all: true, breaks: "N3" },
  { file: SYS, name: "the version is not raised", from: "\"version\": \"3.721.122\"", to: "\"version\": \"3.721.51\"", breaks: "R3" }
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
    process.stderr.write("mutate-fixes-3721-52: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-52: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-52: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
