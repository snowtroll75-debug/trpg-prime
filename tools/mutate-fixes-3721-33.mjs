#!/usr/bin/env node
/**
 * mutate-fixes-3721-33 — can verify-fixes-3721-33 fail? NEW at 3.721.33: a push answered by the creature pushed (C2), and what a held change does (C1) (R-0089).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const FM = M("module", "combat", "forced-movement-workflow.mjs");
const AW = M("module", "combat", "action-workflow.mjs");
const BAT = M("module", "combat", "basic-action-at-total-workflow.mjs");
const API = M("module", "module-api.mjs");
const APIW = M("module", "module-api-workflow.mjs");
const REF = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const CL = M("CHANGELOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-33.mjs");

const MUTATIONS = [
  { file: FM, name: "THE OLD WAY: the pushed creature is never asked", from: "    if (out?.negate === true) return {", to: "    if (false) return {", breaks: "C2.1, C2.6" },
  { file: FM, name: "any answer negates", from: "    if (out?.negate === true) return {", to: "    if (out !== undefined) return {", breaks: "C2.3" },
  { file: FM, name: "a push no check made is asked", from: "  if (ctx.total === null || ctx.total === undefined || !Number.isFinite(total) || !ctx.target) return null;", to: "  if (!ctx.target) return null;", breaks: "C2.4" },
  { file: FM, name: "nobody pushed is still asked", from: "  if (ctx.total === null || ctx.total === undefined || !Number.isFinite(total) || !ctx.target) return null;", to: "  if (ctx.total === null || ctx.total === undefined || !Number.isFinite(total)) return null;", breaks: "C2.5" },
  { file: FM, name: "a throwing reaction stops the asking", from: "      console.error(`TRG Prime | forced-move reaction \"${key}\"`, error);\n      continue;", to: "      throw error;", breaks: "C2.1" },
  { file: FM, name: "the reaction is not told the feet", from: "total, feet: Number(ctx.feet) || 0, actionKey", to: "total, feet: 0, actionKey", breaks: "C2.2" },
  { file: FM, name: "the label is lost", from: "return { label: String(out.label ?? \"\").trim() || key,", to: "return { label: key,", breaks: "C2.1" },
  { file: FM, name: "the button does not ask", from: "  if (raw?.checkTotal !== null && raw?.checkTotal !== undefined && targetToken?.actor) {", to: "  if (false) {", breaks: "C2.9" },
  { file: FM, name: "a negated push still marks nothing", from: "applied: true, appliedFeet: 0, requestedFeet: feet, negatedBy: negated.label", to: "applied: false, appliedFeet: 0, requestedFeet: feet, negatedBy: negated.label", breaks: "C2.9" },
  { file: FM, name: "forceMoveAway does not ask", from: "  if (checkTotal !== null && checkTotal !== undefined && !direct) {", to: "  if (false) {", breaks: "C2.11" },
  { file: AW, name: "the card keeps no total", from: "              checkTotal: Number.isFinite(Number(checkTotal)) && checkTotal !== null ? Number(checkTotal) : null,\n", to: "", breaks: "C2.10" },
  { file: BAT, name: "the at-total Shove passes no total", from: "forceMoveAway(actor, target, pushFeet, { checkTotal: res.total, actionKey: data.key })", to: "forceMoveAway(actor, target, pushFeet)", breaks: "C2.11" },
  { file: API, name: "the register keeps nothing", from: "  registry.forcedMoveReactions.set(k, react);\n", to: "", breaks: "C2.8" },
  { file: APIW, name: "the API does not offer it", from: "    registerForcedMoveReaction: (key, react, moduleId) => registerForcedMoveReaction(key, react, moduleId),", to: "", breaks: "C2.12" },
  { file: AW, name: "THE OLD WAY: the attempt does not say what the held change does", from: "    heldChange: heldChange?.item && !heldChange.contained ? { item: heldChange.item, equip: Boolean(heldChange.equip), ...(heldChange.regrip ? { regrip: true } : {}) } : null };", to: "    heldChange: null };", breaks: "C1.1" },
  { file: AW, name: "a handler's cost is ignored", from: "    action = { ...action, apCost: String(attempt.apCost).trim() };", to: "    action = { ...action };", breaks: "C1.2" },
  { file: REF, name: "the API reference has no heading", from: "## Changed in 3.721.33", to: "## Changed later", breaks: "R1" },
  { file: LOG, name: "the repair log has no entry", from: "## R-0089 ", to: "## R-9089 ", breaks: "R2" },
  { file: CL, name: "the changelog has no entry", from: "## 3.721.33 — 9 December 2026", to: "## Later", breaks: "R3" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.135\"", to: "\"version\": \"3.721.32\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.135\"", to: "\"version\": \"3.721.32\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-33: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-33: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-33: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
