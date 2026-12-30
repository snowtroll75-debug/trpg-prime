#!/usr/bin/env node
/**
 * mutate-fixes-3721-31 — can verify-fixes-3721-31 fail? NEW at 3.721.31: a weapon rule's base dice are asked again for the hit (R-0087).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const ATK = M("module", "combat", "attack-workflow.mjs");
const WE = M("module", "weapon-enhancements.mjs");
const REF = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const CL = M("CHANGELOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-31.mjs");

const ASK = "      const hitEnhancement = weaponEnhancementsFor(weapon, actor, null, { charge: Boolean(charge) });\n";
const MUTATIONS = [
  { file: ATK, name: "THE DEFECT: the base dice are the first answer's", from: "      strikeEnhancement.baseDice = hitEnhancement.baseDice;\n", to: "", breaks: "B4" },
  { file: ATK, name: "the dice are added but not said on the card", from: "      strikeEnhancement.baseDiceLabels = hitEnhancement.baseDiceLabels;\n", to: "", breaks: "B4" },
  { file: ATK, name: "the second asking reuses the first answer", from: ASK, to: "      const hitEnhancement = strikeEnhancement;\n", breaks: "B3, B4, B6" },
  { file: ATK, name: "the second asking forgets the Charge", from: ASK, to: "      const hitEnhancement = weaponEnhancementsFor(weapon, actor, null, {});\n", breaks: "B3, B4, B6" },
  { file: ATK, name: "the second answer's dice are added to the first's", from: "      strikeEnhancement.baseDice = hitEnhancement.baseDice;\n", to: "      strikeEnhancement.baseDice += hitEnhancement.baseDice;\n", breaks: "B4" },
  { file: ATK, name: "the second answer replaces the traits too", from: "      strikeEnhancement.baseDice = hitEnhancement.baseDice;\n", to: "      strikeEnhancement.baseDice = hitEnhancement.baseDice;\n      strikeEnhancement.traits = hitEnhancement.traits;\n", breaks: "B4, B7" },
  { file: ATK, name: "the damage no longer reads the rule's base dice", from: " + runeBaseDice.dice + strikeEnhancement.baseDice),", to: " + runeBaseDice.dice),", breaks: "B5" },
  { file: ATK, name: "the Strike no longer asks the rules as it begins", from: "  const strikeEnhancement = weaponEnhancementsFor(weapon, actor, null, { charge: Boolean(charge) });", to: "  const strikeEnhancement = weaponEnhancementsFor(weapon, actor, [], { charge: Boolean(charge) });", breaks: "B3, B6" },
  { file: WE, name: "a rule's base dice are dropped", from: "        out.baseDice += baseDice;", to: "", breaks: "B1" },
  { file: WE, name: "the answer is frozen", from: "  return out;\n}", to: "  return Object.freeze(out);\n}", breaks: "B2" },
  { file: REF, name: "the API reference has no heading", from: "## Changed in 3.721.31", to: "## Changed later", breaks: "R1" },
  { file: LOG, name: "the repair log has no entry", from: "## R-0087 ", to: "## R-9087 ", breaks: "R2" },
  { file: CL, name: "the changelog has no entry", from: "## 3.721.31 — 8 December 2026", to: "## Later", breaks: "R3" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.131\"", to: "\"version\": \"3.721.30\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.131\"", to: "\"version\": \"3.721.30\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-31: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-31: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-31: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
