#!/usr/bin/env node
/**
 * mutate-fixes-3721-11 — can verify-fixes-3721-11 fail? NEW at 3.721.11: three more seams for Echoes of Steel's Warmage spells (R-0064).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const DR = M("module", "combat", "damage-reduction.mjs");
const DW = M("module", "combat", "dying-workflow.mjs");
const DE = M("module", "magic", "declared-effect.mjs");
const SE = M("module", "magic", "spell-effects.mjs");
const EM = M("module", "magic", "emanation.mjs");
const CW = M("module", "magic", "cast-workflow.mjs");
const SW = M("module", "magic", "spell-warp.mjs");
const API = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-11.mjs");

const MUTATIONS = [
  { file: DR, name: "the amount is not whole", from: "  const amount = int(raw.amount);", to: "  const amount = Number(raw.amount);", breaks: "A1" },
  { file: DR, name: "a zero reduction is kept", from: "  if (amount <= 0) return null;", to: "", breaks: "A2" },
  { file: DR, name: "an array is a declaration", from: "  if (!raw || typeof raw !== \"object\" || Array.isArray(raw)) return null;", to: "  if (!raw || typeof raw !== \"object\") return null;", breaks: "A2" },
  { file: DR, name: "the label is lost", from: "  return { amount, label: text(raw.label) || \"Damage reduction\" };", to: "  return { amount, label: \"Damage reduction\" };", breaks: "A1" },
  { file: DR, name: "the reduction is not capped by the blow", from: "  const reduced = Math.min(record.amount, incoming);", to: "  const reduced = record.amount;", breaks: "A3" },
  { file: DR, name: "a zero blow spends it", from: "  if (!record || incoming <= 0) return { reduced: 0, remaining: incoming, spent: false };", to: "  if (!record) return { reduced: 0, remaining: incoming, spent: false };", breaks: "A4" },
  { file: DR, name: "a disabled carrier counts", from: "    if (!effect || effect.disabled) continue;", to: "    if (!effect) continue;", breaks: "A5" },
  { file: DR, name: "the card loses the numbers", from: "    + ` (${split.reduced + split.remaining} → ${split.remaining}), after its defences and before temporary HP.`;", to: "    + \".\";", breaks: "A6" },
  { file: DW, name: "the primitive never reads it", from: "    const carrier = reductionCarrier(actor?.effects, \"trg-prime\");", to: "    const carrier = null;", breaks: "A7" },
  { file: DW, name: "a redirected wound spends it", from: "  if (!redirected && !inStasis) {\n    const carrier", to: "  if (!inStasis) {\n    const carrier", breaks: "A9" },
  { file: DW, name: "it is never spent", from: "      if (actor?.effects?.get?.(carrier.effect.id)) await carrier.effect.delete();\n", to: "", breaks: "A9" },
  { file: DW, name: "the blow is not reduced", from: "      incoming = split.remaining;\n", to: "", breaks: "A9" },
  { file: DW, name: "stasis no longer protects", from: "  if (inStasis) {\n    return { case: \"stasis\"", to: "  if (false) {\n    return { case: \"stasis\"", breaks: "A9" },
  { file: DE, name: "a spell cannot declare it", from: "  // Brace) — combat/damage-reduction.mjs, read where damage is applied.\n  \"damageReduction\"", to: "  // Brace) — combat/damage-reduction.mjs, read where damage is applied.\n  \"damageReductionX\"", breaks: "A10" },
  { file: DE, name: "a malformed declaration passes", from: "      const spec = normaliseDamageReduction(raw[key]);\n      if (!spec) return null;", to: "      const spec = normaliseDamageReduction(raw[key]) ?? raw[key];\n      if (!spec) return null;", breaks: "A10" },
  { file: DE, name: "the cast line is silent", from: "  if (spec.flags.damageReduction) parts.push(", to: "  if (false) parts.push(", breaks: "A10" },
  { file: SE, name: "the warp does not grow it", from: "            spec.flags.damageReduction = { ...spec.flags.damageReduction, amount: spec.flags.damageReduction.amount + Math.trunc(warpBonus) };", to: "            spec.flags.damageReduction = { ...spec.flags.damageReduction };", breaks: "A11" },
  { file: EM, name: "a row cannot freeze", from: "  return Array.from(effects ?? []).some((e) => e?.freezeMembership === true);", to: "  return false;", breaks: "B1" },
  { file: EM, name: "a truthy row freezes", from: "  return Array.from(effects ?? []).some((e) => e?.freezeMembership === true);", to: "  return Array.from(effects ?? []).some((e) => Boolean(e?.freezeMembership));", breaks: "B2" },
  { file: EM, name: "the warp no longer freezes", from: "  if (warpMods?.freezeMembership) return true;\n", to: "", breaks: "B2" },
  { file: CW, name: "the record ignores the rows", from: "        frozen: membershipFrozen(warpMods, liveEmanationEffects(spellData))", to: "        frozen: membershipFrozen(warpMods)", breaks: "B3" },
  { file: SW, name: "the chooser ignores the count", from: "  const authored = authoredMaxTimes(warp);\n  if (authored !== null) return authored;\n", to: "", breaks: "C2" },
  { file: SW, name: "unlimited is not read", from: "  if (String(raw).trim().toLowerCase() === \"unlimited\") return WARP_UNLIMITED;", to: "", breaks: "C1" },
  { file: SW, name: "zero is a count", from: "  return Number.isFinite(n) && n >= 1 ? n : null;", to: "  return Number.isFinite(n) ? n : null;", breaks: "C1" },
  { file: SW, name: "the count is not whole", from: "  const n = Math.floor(Number(raw));", to: "  const n = Number(raw);", breaks: "C1" },
  { file: API, name: "the API reference is silent", from: "## Added in 3.721.11", to: "## Added later", breaks: "D1" },
  { file: LOG, name: "the repair log is silent", from: "## R-0064", to: "## R-XXXX", breaks: "D2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.119\"", to: "\"version\": \"3.721.10\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.119\"", to: "\"version\": \"3.721.10\"", breaks: "Z" }
].filter((m) => !m.skip);


function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([DR, DW, DE, SE, EM, CW, SW, API, LOG, SJ, PJ, CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-11: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-11: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-11: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
