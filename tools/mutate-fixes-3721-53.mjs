#!/usr/bin/env node
/** mutate-fixes-3721-53 — each break of R-0114 (Dreams & Shadows Block 6's seams) must fail verify-fixes-3721-53. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const FD = M("module", "focus-declarations.mjs");
const FW = M("module", "combat", "falling-workflow.mjs");
const API = M("module", "module-api.mjs");
const APIW = M("module", "module-api-workflow.mjs");
const CB = M("module", "documents", "combat.mjs");
const ST = M("module", "study-target.mjs");
const AW = M("module", "combat", "action-workflow.mjs");
const FT = M("module", "feats-workflow.mjs");
const SO = M("module", "combat", "strike-options.mjs");
const AT = M("module", "combat", "attack-workflow.mjs");
const GW = M("module", "grants-workflow.mjs");
const RW = M("module", "reactions", "reactions-workflow.mjs");
const SYS = M("system.json");
const CHECK = M("tools", "verify-fixes-3721-53.mjs");

const MUTATIONS = [
  { file: FD, name: "the largest fraction wins", from: "factor = Math.min(factor, f);", to: "factor = Math.max(factor, f);", breaks: "C1b" },
  { file: FD, name: "a fraction of 1 accepted", from: "return Number.isFinite(n) && n > 0 && n < 1 ? n : 0.5;", to: "return Number.isFinite(n) && n > 0 && n <= 2 ? n : 0.5;", breaks: "C1d" },
  { file: FD, name: "the fraction rounds up", from: "const halved = f < 1 ? Math.floor(start * f) : start;", to: "const halved = f < 1 ? Math.ceil(start * f) : start;", breaks: "C1c" },
  { file: FW, name: "the falling roll drops the fraction", from: "factor: fallHalf.factor, ", to: "", breaks: "C1f" },
  { file: API, name: "a non-function offer accepted", from: "if (!k || typeof offer !== \"function\") { problem(`registerDyingCheckOffer", to: "if (!k) { problem(`registerDyingCheckOffer", breaks: "C2b" },
  { file: APIW, name: "the register not on the API", from: "    registerDyingCheckOffer: (key, offer, moduleId) => registerDyingCheckOffer(key, offer, moduleId),\n", to: "", breaks: "C2c" },
  { file: CB, name: "offered on a Critical", from: "if (degree !== \"critical\" && degree !== \"heroic\") {\n      const { registeredDyingCheckOffers }", to: "if (true) {\n      const { registeredDyingCheckOffers }", breaks: "C2d" },
  { file: CB, name: "the answer's degree ignored", from: "if (done.degree) degree = String(done.degree);", to: "", breaks: "C2e" },
  { file: CB, name: "no HP floor", from: "if (hpFloor > 0 && hpNow < hpFloor) {", to: "if (false) {", breaks: "C2f" },
  { file: ST, name: "declared capacity ignored", from: "total: int + level + bonus + declaredBonus };", to: "total: int + level + bonus };", breaks: "C3b" },
  { file: ST, name: "declared times ignored", from: "return STUDY_TIME_OPTIONS.map((o) => (o.key in swap ? { ...o, modifier: swap[o.key], declared: true } : o));", to: "return STUDY_TIME_OPTIONS.slice();", breaks: "C3c" },
  { file: AW, name: "the action asks without the actor", from: "promptStudyTime(actor)", to: "promptStudyTime()", breaks: "C3e" },
  { file: FT, name: "any condition accepted", from: "if (row && String(row.key ?? \"\").toLowerCase() === \"hidden\") {", to: "if (row) {", breaks: "C4a" },
  { file: FT, name: "the stance still gives Concealed", from: "await applyConditionTags(actor, [{ key: swap.key, label: swap.label }], { expiresRound });", to: "await applyConditionTags(actor, [{ key: \"concealed\", label: \"Concealed\" }], { expiresRound });", breaks: "C4b" },
  { file: SO, name: "plurals not read", from: "if (/f$/.test(w)) forms.add(`${w.slice(0, -1)}ves`);", to: "", breaks: "C5a" },
  { file: SO, name: "a word inside another matches", from: "new RegExp(`\\\\b(?:${flankWordForms(w).join(\"|\")})\\\\b`)", to: "new RegExp(`(?:${flankWordForms(w).join(\"|\")})`)", breaks: "C5a" },
  { file: AT, name: "the declared partner always asked", from: "if (!flankingAlly) {\n        const { declaredFlankPartner }", to: "{\n        const { declaredFlankPartner }", breaks: "C5b" },
  { file: FD, name: "components kept", from: "if (entry.components === \"none\") out.components = { somatic: false, verbal: false, material: false, focus: false };", to: "", breaks: "C6a" },
  { file: FD, name: "traits added twice", from: "if (!list.some((x) => x.toLowerCase() === String(t).toLowerCase())) list.push(String(t));", to: "list.push(String(t));", breaks: "C6c" },
  { file: GW, name: "the grant ignores the overrides", from: "const overrides = grantedSpellOverridesFor(sourceItem, data.name);", to: "const overrides = null;", breaks: "C6d" },
  { file: APIW, name: "no naturalHealingHP", from: "naturalHealingHP: async (...args) =>", to: "naturalHealing: async (...args) =>", breaks: "C7" },
  { file: RW, name: "a degree answer ignored", from: "if (!out?.reroll && typeof out?.degree === \"string\") {", to: "if (false) {", breaks: "C8a" },
  { file: RW, name: "the reroll's bonus dropped", from: "for (const row of onReroll) next.applyExtraModifier(row);", to: "", breaks: "C9" },
  { file: RW, name: "a reroll's bonus on the first roll too", from: "const added = out?.reroll ? [] : reactionModifiersOf(out, spec.key);", to: "const added = reactionModifiersOf(out, spec.key);", breaks: "C9" },
  { file: M("module", "combat", "attack-workflow.mjs"), name: "an avoided Strike leaves the defence up", from: "      await consumeOneAttackEffects(targetActor, { kind: \"weapon\", melee: !isRanged, attackerUuid: actor?.uuid ?? \"\" });\n      return null;", to: "      return null;", breaks: "C10" },
  { file: SYS, name: "the version is not raised", from: "\"version\": \"3.721.114\"", to: "\"version\": \"3.721.52\"", breaks: "R3" }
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
    process.stderr.write("mutate-fixes-3721-53: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-53: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-53: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
