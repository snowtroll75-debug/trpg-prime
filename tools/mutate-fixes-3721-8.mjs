#!/usr/bin/env node
/**
 * mutate-fixes-3721-8 — can verify-fixes-3721-8 fail? NEW at 3.721.8: an innate spell is cast at a PP equal to the level (R-0061).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const CPP = M("module", "magic", "cast-pp.mjs");
const CW = M("module", "magic", "cast-workflow.mjs");
const PR = M("module", "data", "pack-repairs.mjs");
const MG = M("module", "migration.mjs");
const AU = M("tools", "author-shape-animal-prompt.mjs");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-8.mjs");

const MUTATIONS = [
  { file: CPP, name: "an innate cast is 0 PP", from: "export function innateCastPP(level) {\n  return whole(level);", to: "export function innateCastPP(level) {\n  return 0;", breaks: "A1" },
  { file: CPP, name: "a part level is kept", from: "export function innateCastPP(level) {\n  return whole(level);", to: "export function innateCastPP(level) {\n  return Math.max(0, Number(level) || 0);", breaks: "A2" },
  { file: CPP, name: "the whole level is free warping", from: "  return Math.max(0, whole(level) - whole(printedPP));", to: "  return whole(level);", breaks: "B1" },
  { file: CPP, name: "the room can be negative", from: "  return Math.max(0, whole(level) - whole(printedPP));", to: "  return whole(level) - whole(printedPP);", breaks: "B3" },
  { file: CPP, name: "the room leaves one PP spare", from: "  return Math.max(0, whole(level) - whole(printedPP));", to: "  return Math.max(0, whole(level) - whole(printedPP) + 1);", breaks: "B2" },
  { file: CPP, name: "an innate rider count is still printed plus warps", from: "    return innateCastPP(innateLevel) + whole(poolPP);", to: "    return whole(spellPP) + whole(warpPP) + whole(metamagicPP);", breaks: "C1" },
  { file: CPP, name: "pool-paid metamagic is not counted", from: "    return innateCastPP(innateLevel) + whole(poolPP);", to: "    return innateCastPP(innateLevel);", breaks: "C3" },
  { file: CPP, name: "the warps are counted on top of the level", from: "    return innateCastPP(innateLevel) + whole(poolPP);", to: "    return innateCastPP(innateLevel) + whole(warpPP) + whole(poolPP);", breaks: "C1" },
  { file: CPP, name: "an item's cast counts the wielder's level", from: "  if (itemCast) return whole(itemPP ?? spellPP) + whole(warpPP) + whole(metamagicPP);\n  if (innate) {", to: "  if (innate) {", breaks: "C4" },
  { file: CPP, name: "no level is read as level 0", from: "    if (innateLevel === null || innateLevel === undefined) return whole(spellPP) + whole(warpPP) + whole(metamagicPP);\n", to: "", breaks: "C7" },
  { file: CPP, name: "a module's apply() is not told the level", from: "totalPP: asCast, innateLevel, poolPP });", to: "totalPP: asCast });", breaks: "C8" },
  { file: CW, name: "the warping room is the whole level", from: "innateWarpBudget(innateWarpRoom(innateLevel, spellData.ppCost)) : 0;", to: "innateWarpBudget(innateLevel) : 0;", breaks: "D1" },
  { file: CW, name: "an item's cast is given the wielder's level as its PP", from: "  const innatePP = (isInnate && !isItemCast) ? innateCastPP(innateLevel) : 0;", to: "  const innatePP = isInnate ? innateCastPP(innateLevel) : 0;", breaks: "D1" },
  { file: CW, name: "effects still read what was paid", from: "  const castAtPP = (isInnate && !isItemCast) ? innatePP : totalPP;", to: "  const castAtPP = totalPP;", breaks: "D2" },
  { file: CW, name: "the effects' roll data reads the paid PP", from: "level: characterLevel, casterLevel, pp: castAtPP, saveDC: nominalSaveDC,", to: "level: characterLevel, casterLevel, pp: totalPP, saveDC: nominalSaveDC,", breaks: "D3" },
  { file: CW, name: "Spell Turning reads the paid PP", from: "        spellPP: castAtPP, castTotal:", to: "        spellPP: totalPP, castTotal:", breaks: "D4" },
  { file: CW, name: "an innate cast is charged its level", from: "    (isCantrip || isInnate) ? 0 : 1,", to: "    isCantrip ? 0 : 1,", breaks: "D5" },
  { file: CW, name: "the rider count is not given the level", from: "    innateLevel: (isInnate && !isItemCast) ? innateLevel : null, poolPP: Number(mmx?.ppSpent ?? 0)\n", to: "", breaks: "D6" },
  { file: CW, name: "the chooser still says the level is free warping", from: "The spell itself is ${Math.max(0, Math.trunc(Number(spellData.ppCost) || 0))} PP of that, leaving <strong>${innateBudget} PP</strong> of <strong>free</strong> warping.", to: "<strong>Free</strong> warping up to <strong>${innateBudget} PP</strong>.", breaks: "D7" },
  { file: CW, name: "the card still says 0 PP", from: "`<strong>Innate spell</strong> — cast at ${innatePP} PP (${innateLevelWord}), none of your own spent", to: "`<strong>Innate spell</strong> — 0 PP, cast at ${innateLevelWord}", breaks: "D8" },
  { file: PR, name: "the repair writes the old sentence", from: "    to: \"Shape Of The Animal offers two base forms. Both forms cost the same; the form chooses the numbers.", to: "    to: \"Shape Of The Animal offers two base forms. Both cost the same 2 AP; the form chooses the numbers.", breaks: "E5" },
  { file: PR, name: "the repair is not recorded", from: "    id: \"shape-of-the-animal-prompt\",", to: "    id: \"shape-of-the-animal\",", breaks: "E5" },
  { file: AU, name: "the authoring tool would write another sentence", from: "export const NEW_SENTENCE = \"Both forms cost the same; the form chooses the numbers.\";", to: "export const NEW_SENTENCE = \"Both forms cost 2 AP; the form chooses the numbers.\";", breaks: "E6" },
  { file: MG, name: "the schema stamp stays where it was", from: "export const TRG_SCHEMA_VERSION = \"3.721.95\";", to: "export const TRG_SCHEMA_VERSION = \"3.721.7\";", breaks: "E7" },
  { file: MG, name: "the owned-copy pass is not re-gated", from: "  const packCopies = (await runIf(\"3.721.35\",", to: "  const packCopies = (await runIf(\"3.721.7\",", breaks: "E7" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.126\"", to: "\"version\": \"3.721.7\"", breaks: "Z" },
  { file: PJ, name: "package.json is left behind", from: "\"version\": \"3.721.126\"", to: "\"version\": \"3.721.7\"", breaks: "Z" }
].filter((m) => !m.skip);


function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([CPP, CW, PR, MG, AU, SJ, PJ, CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-8: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-8: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-8: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
