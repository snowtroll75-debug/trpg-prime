#!/usr/bin/env node
/**
 * mutate-fixes-3721-19 — can verify-fixes-3721-19 fail? NEW at 3.721.19: the move method read where Foundry puts it, and stasis refused before anything is charged (R-0072).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const GM = M("module", "combat", "gm-move.mjs");
const MW = M("module", "combat", "movement-workflow.mjs");
const ST = M("module", "magic", "stasis-workflow.mjs");
const API = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-19.mjs");

const MUTATIONS = [
  { file: GM, name: "the method read from the instruction only", from: "  return String(options?._movement?.[tokenId]?.method ?? options?.movement?.[tokenId]?.method ?? options?.method ?? \"\");", to: "  return String(options?.movement?.[tokenId]?.method ?? \"\");", breaks: "A1" },
  { file: GM, name: "the top-level method wins", from: "  return String(options?._movement?.[tokenId]?.method ?? options?.movement?.[tokenId]?.method ?? options?.method ?? \"\");", to: "  return String(options?.method ?? options?._movement?.[tokenId]?.method ?? options?.movement?.[tokenId]?.method ?? \"\");", breaks: "A2" },
  { file: MW, name: "stasis not refused in the gate", from: "  if (stasisEffectOf(tokenDocument?.actor?.effects)) {\n    ui.notifications.warn(`${tokenDocument.name} is in stasis and cannot be moved.`);\n    return false;\n  }\n", to: "", breaks: "B1" },
  { file: MW, name: "stasis refused but allowed", from: "    ui.notifications.warn(`${tokenDocument.name} is in stasis and cannot be moved.`);\n    return false;", to: "    ui.notifications.warn(`${tokenDocument.name} is in stasis and cannot be moved.`);\n    return true;", breaks: "B1" },
  { file: ST, name: "the backstop removed", from: "    ui.notifications.warn(`${doc.name} is in stasis and cannot be moved.`);\n    return false;\n  });", to: "    return true;\n  });", breaks: "B3" },
  { file: LOG, name: "the repair log is silent", from: "## R-0072", to: "## R-XXXX", breaks: "R1" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.111\"", to: "\"version\": \"3.721.18\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.111\"", to: "\"version\": \"3.721.18\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-19: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-19: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-19: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
