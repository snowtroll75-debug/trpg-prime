#!/usr/bin/env node
/**
 * mutate-fixes-3721-18 — can verify-fixes-3721-18 fail? NEW at 3.721.18: the GM moves freely, asked (R-0071).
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
const CHECK = M("tools", "verify-fixes-3721-18.mjs");

const MUTATIONS = [
  { file: GM, name: "a player is asked too", from: "  return Boolean(user?.isGM) && GM_HAND_METHODS.includes(String(method ?? \"\"));", to: "  return GM_HAND_METHODS.includes(String(method ?? \"\"));", breaks: "A1" },
  { file: GM, name: "the system's own moves are asked about", from: "const GM_HAND_METHODS = Object.freeze([\"dragging\", \"keyboard\"]);", to: "const GM_HAND_METHODS = Object.freeze([\"dragging\", \"keyboard\", \"api\"]);", breaks: "A1" },
  // RE-ANCHORED AT 3.721.19 (R-0072): the method is read from `_movement` first.
  { file: GM, name: "the method read from the wrong place", from: "  return String(options?._movement?.[tokenId]?.method ?? options?.movement?.[tokenId]?.method ?? options?.method ?? \"\");", to: "  return String(options?.method ?? \"\");", breaks: "A2" },
  { file: GM, name: "the waypoint keeps the ruler's extras", from: "  for (const key of [\"elevation\", \"width\", \"height\", \"depth\", \"shape\", \"level\", \"action\"]) {", to: "  for (const key of Object.keys(destination).filter((k) => k !== \"x\" && k !== \"y\")) {", breaks: "A3" },
  { file: GM, name: "the GM is not told why", from: "  return `${why ? `${why}. ` : \"\"}As GM", to: "  return `As GM", breaks: "A4" },
  { file: GM, name: "every move is a GM placement", from: "  return Boolean(tokenDocument?.id) && OVERRIDDEN.has(tokenDocument.id);", to: "  return Boolean(tokenDocument?.id);", breaks: "A5" },
  { file: GM, name: "a refusal is warned as well as asked", from: "  if (allowed === false && caught.length) {\n    onRefused(String(caught.at(-1)[0] ?? \"\"));\n  } else if", to: "  if (allowed === false && caught.length) {\n    onRefused(String(caught.at(-1)[0] ?? \"\"));\n    for (const [message, rest] of caught) warn.call(notifications, message, ...rest);\n  } else if", breaks: "B1" },
  { file: GM, name: "the warning is never given back", from: "    if (notifications && typeof warn === \"function\") notifications.warn = warn;\n  }", to: "  }", breaks: "B1" },
  { file: GM, name: "an allowed move's warnings are lost", from: "    for (const [message, rest] of caught) warn.call(notifications, message, ...rest);\n  }\n  return allowed;", to: "  }\n  return allowed;", breaks: "B2" },
  { file: GM, name: "a silent refusal asks", from: "  if (allowed === false && caught.length) {", to: "  if (allowed === false) {", breaks: "B3" },
  { file: GM, name: "Move anyway stays a placement afterwards", from: "    } finally {\n      OVERRIDDEN.delete(id);\n    }", to: "    } finally {\n    }", breaks: "C3" },
  { file: GM, name: "Cancel moves it anyway", from: "    if (!yes) return false;\n", to: "", breaks: "C3" },
  { file: MW, name: "Move anyway is charged like any move", from: "  if (gmMoveOverridden(tokenDocument)) return true;\n  if (!GM_GATE.inside", to: "  if (!GM_GATE.inside", breaks: "C1" },
  { file: MW, name: "the GM is never asked", from: "  if (!GM_GATE.inside && gmMayBeAsked(globalThis.game?.user, movement?.method)) {", to: "  if (false) {", breaks: "C1" },
  { file: MW, name: "the GM's run asks again forever", from: "  if (!GM_GATE.inside && gmMayBeAsked(", to: "  if (gmMayBeAsked(", breaks: "C1" },
  { file: ST, name: "stasis refuses Move anyway", from: "    if (gmMoveOverridden(doc)) return true;\n", to: "", breaks: "D1" },
  { file: ST, name: "stasis never asks the GM", from: "    if (gmMayBeAsked(globalThis.game?.user, updateMoveMethod(options, doc.id))) {", to: "    if (false) {", breaks: "D1" },
  { file: API, name: "the API reference is silent", from: "## Added in 3.721.18", to: "## Added in 3.721.x", breaks: "R1" },
  { file: LOG, name: "the repair log is silent", from: "## R-0071", to: "## R-XXXX", breaks: "R2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.134\"", to: "\"version\": \"3.721.17\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.134\"", to: "\"version\": \"3.721.17\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-18: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-18: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-18: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
