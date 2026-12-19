#!/usr/bin/env node
/** mutate-fixes-3721-85 — each break of R-0147 (every player character's token linked) must fail verify-fixes-3721-85. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const AC = M("module", "documents", "actor.mjs");
const MG = M("module", "migration.mjs");
const CHECK = M("tools", "verify-fixes-3721-85.mjs");

const MUTATIONS = [
  { file: AC, name: "the incoming data wins again", from: "    if (isCharacter) prototypeToken.actorLink = true;\n", to: "", breaks: "A1" },
  { file: MG, name: "every actor linked, NPCs too", from: 'if (actor?.type !== "character" || actor.prototypeToken?.actorLink !== false) continue;', to: "if (actor.prototypeToken?.actorLink !== false) continue;", breaks: "B1" },
  { file: MG, name: "placed copies converted", from: 'if (base?.type === "character") placed.push({ token: token.name, actor: base.name, scene: scene.name });', to: 'if (base?.type === "character") { placed.push({ token: token.name, actor: base.name, scene: scene.name }); await token.update({ actorLink: true }); }', breaks: "B2" },
  { file: MG, name: "the schema not bumped", from: 'export const TRG_SCHEMA_VERSION = "3.721.85";', to: 'export const TRG_SCHEMA_VERSION = "3.721.52";', breaks: "B3" },
  { file: MG, name: "the placed copies not reported", from: "    if (result.unlinkedPlaced?.length) {", to: "    if (false) {", breaks: "B4" }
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
    process.stderr.write("mutate-fixes-3721-85: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-85: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-85: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
