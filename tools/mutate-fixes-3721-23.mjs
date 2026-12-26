#!/usr/bin/env node
/**
 * mutate-fixes-3721-23 — can verify-fixes-3721-23 fail? NEW at 3.721.23: Flourish is once a turn, whoever's turn it is (R-0076).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const TR = M("module", "combat", "turn-records.mjs");
const CB = M("module", "documents", "combat.mjs");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-23.mjs");

const MUTATIONS = [
  { file: TR, name: "the Flourish is never cleared", from: "    await actor.setFlag(SYSTEM_ID, TRAIT_USAGE_FLAG, withoutFlourish(record));\n", to: "", breaks: "A1" },
  { file: TR, name: "the whole record is cleared", from: "  return { ...(record && typeof record === \"object\" ? record : {}), flourish: 0 };", to: "  return { flourish: 0 };", breaks: "A2" },
  { file: TR, name: "the attack count goes with it", from: "  return { ...(record && typeof record === \"object\" ? record : {}), flourish: 0 };", to: "  return { ...(record && typeof record === \"object\" ? record : {}), flourish: 0, attack: 0 };", breaks: "A2" },
  { file: TR, name: "a clear record is written anyway", from: "    if (flourishIsClear(record)) continue;\n", to: "", breaks: "A3" },
  { file: TR, name: "only a second Flourish is cleared", from: "  return !(Number(record?.flourish) > 0);", to: "  return !(Number(record?.flourish) > 1);", breaks: "A1" },
  { file: CB, name: "the turn's start does not call it", from: "      await clearFlourishRecords(this);\n", to: "", breaks: "B1" },
  { file: CB, name: "only for the creature whose turn it is", from: "      await clearFlourishRecords(this);\n", to: "      await clearFlourishRecords({ combatants: [combatant] });\n", breaks: "B1" },
  { file: CB, name: "after the surprised creature's early return", from: "    if (!TRGCombat.automates) return;\n\n    // FLOURISH IS ONCE A TURN, ANYBODY'S (3.721.23, R-0076)", to: "    if (!TRGCombat.automates) return;\n    await expireStaleDelay(combatant);\n\n    // FLOURISH IS ONCE A TURN, ANYBODY'S (3.721.23, R-0076)", breaks: "B1" },
  { file: LOG, name: "the repair is not logged", from: "## R-0076", to: "## R-00xx", breaks: "R1" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.100\"", to: "\"version\": \"3.721.22\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.100\"", to: "\"version\": \"3.721.22\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-23: verify already fails on an unmodified tree.\n");
    guard.release();
    process.exit(2);
  }
  for (const m of MUTATIONS) {
    const original = fs.readFileSync(m.file, "utf8");
    const occurrences = original.split(m.from).length - 1;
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
    ? `\nmutate-fixes-3721-23: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-23: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
