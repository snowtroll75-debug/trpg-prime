#!/usr/bin/env node
/**
 * mutate-fixes-3721-15 — can verify-fixes-3721-15 fail? NEW at 3.721.15: a thrown Strike that takes the bearer's melee benefits (R-0068, D50).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const TM = M("module", "combat", "thrown-as-melee.mjs");
const CN = M("module", "conditionals.mjs");
const CK = M("module", "dice", "check.mjs");
const ATK = M("module", "combat", "attack-workflow.mjs");
const API = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-15.mjs");

const MUTATIONS = [
  { file: TM, name: "no Conviction needed", from: "    if (row.requiresConviction === true && !(Number(conviction) >= 1)) continue;", to: "", breaks: "A2" },
  { file: TM, name: "two Conviction needed", from: "!(Number(conviction) >= 1)", to: "!(Number(conviction) >= 2)", breaks: "A1" },
  { file: TM, name: "a disabled carrier declares", from: "    if (!carrier || carrier.disabled) continue;", to: "    if (!carrier) continue;", breaks: "A2" },
  { file: TM, name: "a plain true is ignored", from: "    const row = raw === true ? {} : raw;", to: "    const row = raw;", breaks: "A3" },
  { file: TM, name: "the modes for any Strike", from: "  return thrown && label ? [\"melee\"] : [];", to: "  return label ? [\"melee\"] : [];", breaks: "A4" },
  { file: CN, name: "the extra modes are never read", from: "  if (wantedAttackModes && !wantedAttackModes.some((t) => wantedModesSeen.includes(t))) return false;", to: "  if (wantedAttackModes && !wantedAttackModes.some((t) => attackModes.includes(t))) return false;", breaks: "B1" },
  { file: CN, name: "an exclusion reads the extra modes", from: "  if (excludes(excluded.attackModes, attackModes)) return false;", to: "  if (excludes(excluded.attackModes, wantedModesSeen)) return false;", breaks: "B3" },
  { file: CN, name: "the extra modes replace the Strike's own", from: "  const wantedModesSeen = [...attackModes, ", to: "  const wantedModesSeen = [", breaks: "B2" },
  { file: ATK, name: "asked of every Strike", from: "  let thrownAsMeleeLabel = \"\";\n  if (thrownAttack) {", to: "  let thrownAsMeleeLabel = \"\";\n  if (true) {", breaks: "C1" },
  { file: ATK, name: "the Conviction is not told", from: "{ conviction: Number(actor.system?.resources?.conviction?.value ?? 0) }", to: "{}", breaks: "C1" },
  { file: ATK, name: "the attack check is not told", from: "    // …AND, THROWN, MELEE TOO (3.721.15, D50).\n    alsoAttackModes,\n", to: "", breaks: "C2" },
  { file: CK, name: "the check drops it", from: "          alsoAttackModes: check.alsoAttackModes ?? [],\n", to: "", breaks: "C2" },
  { file: ATK, name: "the damage roll is not told", from: "      context: {\n        targetUuid: attackCheckConfig.targetUuid,\n        targetTypes: attackCheckConfig.targetTypes,\n        targetTraits: attackCheckConfig.targetTraits,\n        attackMode: attackCheckConfig.attackMode,\n        alsoAttackModes: attackCheckConfig.alsoAttackModes ?? [],", to: "      context: {\n        targetUuid: attackCheckConfig.targetUuid,\n        targetTypes: attackCheckConfig.targetTypes,\n        targetTraits: attackCheckConfig.targetTraits,\n        attackMode: attackCheckConfig.attackMode,", breaks: "C3" },
  { file: ATK, name: "the hook is silent", from: "meleeBenefits: !isRanged || Boolean(thrownAsMeleeLabel),", to: "meleeBenefits: !isRanged,", breaks: "C4" },
  { file: ATK, name: "the card is silent", from: "  if (thrownAsMeleeLabel) reactionDetailLines.push(", to: "  if (false) reactionDetailLines.push(", breaks: "C4" },
  { file: API, name: "the API reference is silent", from: "## Added in 3.721.15", to: "## Added later", breaks: "R1" },
  { file: LOG, name: "the repair log is silent", from: "## R-0068", to: "## R-XXXX", breaks: "R2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.136\"", to: "\"version\": \"3.721.14\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.136\"", to: "\"version\": \"3.721.14\"", breaks: "Z" }
].filter((m) => !m.skip);

function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([TM, CN, CK, ATK, API, LOG, SJ, PJ, CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-15: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-15: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-15: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
