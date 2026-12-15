#!/usr/bin/env node
/** mutate-fixes-3721-59 — each break of R-0120 (the seams for Dreams & Shadows Block 8) must fail verify-fixes-3721-59. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const PO = M("module", "poisons.mjs");
const PW = M("module", "poison-workflow.mjs");
const TH = M("module", "thievery.mjs");
const AW = M("module", "combat", "action-workflow.mjs");
const GS = M("module", "general-skill-options-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-59.mjs");

const MUTATIONS = [
  { file: PO, name: "a reduction of 0 accepted", from: "    if (!(by >= 1) || by > 10) continue;\n    if (!best || by > best.by)", to: "    if (by > 10) continue;\n    if (!best || by > best.by)", breaks: "P1" },
  { file: PO, name: "reductions stack", from: "    if (!best || by > best.by) best = { by,", to: "    best = { by: (best?.by ?? 0) + by,", breaks: "P2" },
  { file: PO, name: "a disabled reduction read", from: "    if (!doc || doc.disabled || doc.isSuppressed) continue;\n    const raw = doc.flags?.[SYSTEM_ID]?.[POISON_COAT_AP_DOWN_FLAG];", to: "    if (!doc) continue;\n    const raw = doc.flags?.[SYSTEM_ID]?.[POISON_COAT_AP_DOWN_FLAG];", breaks: "P2" },
  { file: PO, name: "reduced to nothing", from: "  return Math.max(1, base - reduction.by);", to: "  return Math.max(0, base - reduction.by);", breaks: "P3" },
  { file: PO, name: "a free coat made to cost", from: "  if (!reduction || base <= 0) return base;", to: "  if (!reduction) return base;", breaks: "P3" },
  { file: PW, name: "the effects not read", from: "poisonCoatApDownOf([...Array.from(actor.items ?? []), ...Array.from(actor.appliedEffects ?? actor.effects ?? [])]);", to: "poisonCoatApDownOf([...Array.from(actor.items ?? [])]);", breaks: "P4" },
  { file: PW, name: "the full AP spent", from: "      await spendActionPoints(actor, coatAp, item.name);", to: "      await spendActionPoints(actor, cost.ap, item.name);", breaks: "P5" },
  { file: PW, name: "the card silent", from: "${esc(reduction.label)}: ${cost.ap - coatAp} AP less", to: "less", breaks: "P6" },
  { file: TH, name: "a raise for any action", from: "    if (!actions.includes(key)) continue;\n", to: "", breaks: "G1" },
  { file: TH, name: "a disabled raise read", from: "    if (!doc || doc.disabled || doc.isSuppressed) continue;\n    const raw = doc.flags?.[\"trg-prime\"]?.[GUARDED_ATTEMPT_RAISE_FLAG];", to: "    if (!doc) continue;\n    const raw = doc.flags?.[\"trg-prime\"]?.[GUARDED_ATTEMPT_RAISE_FLAG];", breaks: "G2" },
  { file: TH, name: "the largest raise used", from: "    if (!best || dc < best.dc) best", to: "    if (!best || dc > best.dc) best", breaks: "G2" },
  { file: AW, name: "a module's action never runs the rule", from: "  const guardedRule = action.key === \"pickPocket\" || action.guardedAutoFail === true;", to: "  const guardedRule = action.key === \"pickPocket\";", breaks: "G4" },
  { file: AW, name: "a module's action asked the location", from: "      : { title: `${action.name} — is the creature on guard?`, askGuarded: false,", to: "      : { title: `${action.name} — is the creature on guard?`, askGuarded: true,", breaks: "G5" },
  { file: AW, name: "the raise never clears the failure", from: "    pickPocketSetup = { ...declared, autoFail: raise ? \"\" : autoFailReason, raisedBy: raise };", to: "    pickPocketSetup = { ...declared, autoFail: autoFailReason, raisedBy: raise };", breaks: "G6" },
  { file: AW, name: "a raise for an attempt that would not fail", from: "    const raise = autoFailReason\n      ? guardedAttemptRaiseOf(", to: "    const raise = true\n      ? guardedAttemptRaiseOf(", breaks: "G6" },
  { file: AW, name: "the failure rolled anyway", from: "      await commitActionCost(actor, action, readied, action.apCost, action.name, { traits: action.traits });\n      await postCard(actor, action.name, [\n        line(`<strong>The attempt automatically fails</strong>", to: "      await postCard(actor, action.name, [\n        line(`<strong>The attempt automatically fails</strong>", breaks: "G7" },
  { file: AW, name: "the raise never reaches the DC", from: "    finalDC += pickPocketSetup.raisedBy.dc;", to: "    finalDC += 0;", breaks: "G8" },
  { file: GS, name: "the location box always shown", from: "  const guardedBox = askGuarded", to: "  const guardedBox = true", breaks: "G10" }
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
    process.stderr.write("mutate-fixes-3721-59: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-59: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-59: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
