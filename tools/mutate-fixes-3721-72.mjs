#!/usr/bin/env node
/** mutate-fixes-3721-72 — each break of R-0134 (Pick Lock and Disable Device take the GM's DC; Gather Herbs the herb's) must fail verify-fixes-3721-72. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const DD = M("module", "combat", "action-default-dc.mjs");
const AW = M("module", "combat", "action-workflow.mjs");
const SR = M("module", "survival-rules.mjs");
const GS = M("module", "general-skill-options-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-72.mjs");

const MUTATIONS = [
  { file: DD, name: "Pick Lock defaults to a level DC again", from: "  \"coverTracks\"\n]);", to: "  \"coverTracks\",\n  \"pickLock\"\n]);", breaks: "A1" },
  { file: DD, name: "Disable Device defaults to a level DC again", from: "  \"coverTracks\"\n]);", to: "  \"coverTracks\",\n  \"disableADevice\"\n]);", breaks: "A1" },
  { file: DD, name: "Gather Herbs defaults to the gatherer's level DC again", from: "  \"coverTracks\"\n]);", to: "  \"coverTracks\",\n  \"gatherHerbs\"\n]);", breaks: "A6" },
  { file: SR, name: "the herb's DC is a flat level DC with no base", from: "  return levelDC(Math.trunc(n));", to: "  return Math.trunc(n);", breaks: "C1" },
  { file: SR, name: "anything with a level counts as a herb", from: "  return herbTraitWords(entry).some((w) => w.toLowerCase() === \"herb\");", to: "  return true;", breaks: "C3" },
  { file: SR, name: "an Uncommon or Rare herb is no harder to find", from: "dc: base + rarity, rarity,", to: "dc: base, rarity,", breaks: "C3b" },
  { file: SR, name: "space-separated traits read as one word", from: "  return text.split(/[\\s,;]+/)", to: "  return text.split(/[,;]+/)", breaks: "C3" },
  { file: SR, name: "herbs not sorted by level", from: "  return out.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));", to: "  return out;", breaks: "C3" },
  { file: AW, name: "the declared herb ignored", from: "    resolved.dc = gatherHerbsSetup.herb.dc;", to: "    void gatherHerbsSetup.herb.dc;", breaks: "C5" },
  { file: AW, name: "the dialog given no herbs", from: "      await compendiumHerbs()\n", to: "      []\n", breaks: "C6" },
  { file: GS, name: "the not-listed choice picks the first herb", from: "    herb: result.herbChoice === \"\" ? null : (list[Number(result.herbChoice)] ?? null)", to: "    herb: list[Number(result.herbChoice)] ?? null", breaks: "C7" },
  { file: DD, name: "every degree-gated action gets a level DC", from: "  return against === \"none\" && DEGREE_GATED_WITHOUT_DC.includes(String(actionKey ?? \"\"));", to: "  return against === \"none\";", breaks: "A1" },
  { file: DD, name: "Pick Lock no longer listed as the GM's", from: "export const GM_ASSIGNED_DC = Object.freeze([\n  \"disableADevice\",\n  \"gatherHerbs\",\n  \"pickLock\"\n]);", to: "export const GM_ASSIGNED_DC = Object.freeze([\n  \"disableADevice\",\n  \"gatherHerbs\"\n]);", breaks: "A4" },
  { file: AW, name: "a peril's Disable DC ignored", from: "    resolved.dc = perilTarget.dc;", to: "    void perilTarget.dc;", breaks: "B5" },
  { file: AW, name: "the roll carries no outcome for a late DC", from: "  const check = await TRGCheck.roll({ pendingOutcome, ...rollConfig });", to: "  const check = await TRGCheck.roll({ pendingOutcome: null, ...rollConfig });", breaks: "B2" }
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
    process.stderr.write("mutate-fixes-3721-72: verify already fails on an unmodified tree.\n");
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
    if (m.all && occurrences > 0) {
      fs.writeFileSync(m.file, original.split(m.from).join(m.to));
      const survivedAll = run();
      fs.writeFileSync(m.file, original);
      results.push({ name: m.name, state: survivedAll ? "SURVIVED" : "caught", breaks: m.breaks });
      continue;
    }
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
    ? `\nmutate-fixes-3721-72: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-72: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
