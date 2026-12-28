#!/usr/bin/env node
/**
 * mutate-fixes-3721-35 — can verify-fixes-3721-35 fail? NEW at 3.721.35: a caster-level step that replaces a spell's duration (R-0092).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const CL = M("module", "magic", "caster-level-mods.mjs");
const CW = M("module", "magic", "cast-workflow.mjs");
const PR = M("module", "data", "pack-repairs.mjs");
const MG = M("module", "migration.mjs");
const DT = M("tools", "declare-caster-level-durations.mjs");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const CLG = M("CHANGELOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-35.mjs");

const MUTATIONS = [
  { file: CL, name: "THE OLD WAY: a step's duration is never read", from: '    if (String(mod?.durationText ?? "").trim()) out.durationText = String(mod.durationText).trim();\n', to: "", breaks: "C2" },
  { file: CL, name: "the first step reached wins, not the highest", from: '    if (String(mod?.durationText ?? "").trim()) out.durationText = String(mod.durationText).trim();', to: '    if (String(mod?.durationText ?? "").trim() && !out.durationText) out.durationText = String(mod.durationText).trim();', breaks: "C6" },
  { file: CL, name: "the replacement is ignored when nothing lengthens", from: '  if (!replaced && !resolved?.duration?.amount) return null;', to: '  if (!resolved?.duration?.amount) return null;', breaks: "C2" },
  { file: CL, name: "an override is passed when nothing touches the duration", from: '  if (!replaced && !resolved?.duration?.amount) return null;', to: '  if (false) return null;', breaks: "C1, C8" },
  { file: CL, name: "lengthening is lost once a step replaces", from: "  return casterLevelDuration(replaced || printed, resolved?.duration);", to: "  return replaced || casterLevelDuration(printed, resolved?.duration);", breaks: "C7" },
  { file: CL, name: "the card says nothing", from: "  if (resolved.durationText) bits.push(`duration ${resolved.durationText}`);\n", to: "", breaks: "C9" },
  { file: CW, name: "THE OLD WAY: the cast passes only a lengthening", from: "      ...(casterLevelSpellDuration(spellData.duration, clMods) !== null && !String(warpMods?.durationText ?? \"\").trim()\n        ? { durationOverride: casterLevelSpellDuration(spellData.duration, clMods) }", to: "      ...(clMods?.duration?.amount && !String(warpMods?.durationText ?? \"\").trim()\n        ? { durationOverride: casterLevelSpellDuration(spellData.duration, clMods) }", breaks: "W1" },
  { file: CW, name: "the step overrides a warp's duration", from: "casterLevelSpellDuration(spellData.duration, clMods) !== null && !String(warpMods?.durationText ?? \"\").trim()", to: "casterLevelSpellDuration(spellData.duration, clMods) !== null", breaks: "W1" },
  { file: DT, name: "the pack's Guidance is declared at the wrong duration", from: 'durationText: "1 minute" })', to: 'durationText: "1 round" })', breaks: "P1, P5" },
  { file: PR, name: "owned Guidance copies are not repaired", from: 'id: "guidance-cl-duration-3721-35", pack: "spells", name: "Guidance",', to: 'id: "guidance-cl-duration-3721-35", pack: "spells", name: "Guidance (none)",', breaks: "P5" },
  { file: PR, name: "owned Tame copies are repaired to the wrong value", from: '"text":"The duration becomes 10 minutes.","durationText":"10 minutes"}],\n    reason', to: '"text":"The duration becomes 10 minutes.","durationText":"1 minute"}],\n    reason', breaks: "P5" },
  { file: MG, name: "the owned-copy pass is not re-gated", from: '  const packCopies = (await runIf("3.721.35",', to: '  const packCopies = (await runIf("3.721.8",', breaks: "P6" },
  { file: MG, name: "the schema is not raised", from: 'export const TRG_SCHEMA_VERSION = "3.721.95";', to: 'export const TRG_SCHEMA_VERSION = "3.721.8";', breaks: "P6" },
  { file: LOG, name: "the repair log has no entry", from: "## R-0092 ", to: "## R-9092 ", breaks: "R1" },
  { file: CLG, name: "the changelog has no entry", from: "## 3.721.35 — 10 December 2026", to: "## Later", breaks: "R2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.107\"", to: "\"version\": \"3.721.34\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.107\"", to: "\"version\": \"3.721.34\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-35: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-35: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-35: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
