#!/usr/bin/env node
/**
 * mutate-fixes-3721-17 — can verify-fixes-3721-17 fail? NEW at 3.721.17: a declared mounted pool above a creature's own AP maximum (R-0070).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const MA = M("module", "combat", "mounted-ap.mjs");
const MW = M("module", "combat", "mounted-workflow.mjs");
const ACT = M("module", "documents", "actor.mjs");
const API = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-17.mjs");

const MUTATIONS = [
  { file: MA, name: "the allowance is the whole pool", from: "value: Math.max(0, whole(pool) - whole(max)) };", to: "value: whole(pool) };", breaks: "A1" },
  { file: MA, name: "the allowance never stops at zero", from: "value: Math.max(0, whole(pool) - whole(max)) };", to: "value: whole(pool) - whole(max) };", breaks: "A1" },
  { file: MA, name: "the record forgets its round", from: "  return { combatId: combatId ?? null, round: round ?? null, value: Math.max(0, whole(pool) - whole(max)) };", to: "  return { combatId: combatId ?? null, value: Math.max(0, whole(pool) - whole(max)) };", breaks: "A1" },
  { file: MA, name: "any round's allowance holds", from: "  if (String(record.combatId ?? \"\") !== String(combatId) || Number(record.round) !== Number(round)) return 0;\n  return whole(record.value);\n}", to: "  return whole(record.value);\n}", breaks: "A2" },
  { file: MW, name: "the sync records nothing", from: "    if (rule) {\n      update[`flags.${SYSTEM_ID}.${MOUNTED_AP_ALLOWANCE_FLAG}`]", to: "    if (false) {\n      update[`flags.${SYSTEM_ID}.${MOUNTED_AP_ALLOWANCE_FLAG}`]", breaks: "B1" },
  { file: MW, name: "against the pool, not the half's maximum", from: "        shared, who.system?.resources?.ap?.max, {", to: "        shared, 0, {", breaks: "B1" },
  { file: MW, name: "the value written apart from the record", from: "    if (Object.keys(update).length) await who.update(update);", to: "    if (Object.keys(update).length) { await who.update({ \"system.resources.ap.value\": shared }); await who.update(update); }", breaks: "B2" },
  { file: ACT, name: "the clamp ignores the allowance", from: "        + mountedApAllowanceNow(this.flags?.[\"trg-prime\"]?.[MOUNTED_AP_ALLOWANCE_FLAG],\n          { combatId: globalThis.game?.combat?.id ?? null, round: globalThis.game?.combat?.round ?? null }),", to: "        + 0,", breaks: "C1" },
  { file: ACT, name: "the clamp drops every allowance", from: "    const max = Number(resource.max ?? 0)\n      + (key === \"ap\" ? Math.max(0, Number(apAllowance) || 0) : 0)", to: "    const max = Number(resource.max ?? 0)\n      + 0", breaks: "C2" },
  { file: API, name: "the API reference is silent", from: "## Added in 3.721.17", to: "## Added in 3.721.x", breaks: "R1" },
  { file: LOG, name: "the repair log is silent", from: "## R-0070", to: "## R-XXXX", breaks: "R2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.126\"", to: "\"version\": \"3.721.16\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.126\"", to: "\"version\": \"3.721.16\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-17: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-17: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-17: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
