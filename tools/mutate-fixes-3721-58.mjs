#!/usr/bin/env node
/** mutate-fixes-3721-58 — each break of R-0119 (the seams for Dreams & Shadows Block 7c) must fail verify-fixes-3721-58. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const MD = M("module", "combat", "movement-denial.mjs");
const OPP = M("module", "combat", "opportunity.mjs");
const MW = M("module", "combat", "movement-workflow.mjs");
const PF = M("module", "picker-filters.mjs");
const RR = M("module", "rest", "rest-rate.mjs");
const RW = M("module", "rest", "rest-workflow.mjs");
const PW = M("module", "poison-workflow.mjs");
const API = M("module", "module-api-workflow.mjs");
const AW = M("module", "combat", "attack-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-58.mjs");

const MUTATIONS = [
  { file: MD, name: "a manipulate provoke counted as movement", from: 'const MOVEMENT_TRIGGERS = Object.freeze(["movement", "approach", "movementRule", "enterReach"]);', to: 'const MOVEMENT_TRIGGERS = Object.freeze(["movement", "approach", "movementRule", "enterReach", "manipulate"]);', breaks: "D1" },
  { file: MD, name: "first outranks all", from: '    if (spec.mode === "all") return found;\n', to: "", breaks: "D3" },
  { file: MD, name: "a denial for any mover", from: "    if (!spec || spec.moverUuid !== mover) continue;", to: "    if (!spec) continue;", breaks: "D3" },
  { file: MD, name: "a disabled denial still denies", from: "    if (!effect || effect.disabled || effect.isSuppressed) continue;", to: "    if (!effect) continue;", breaks: "D3" },
  { file: MD, name: "denied outright still offered", from: "      continue;\n    }\n    if (denial?.mode === \"first\")", to: "    }\n    if (denial?.mode === \"first\")", breaks: "D4" },
  { file: MD, name: "the lost reaction not named", from: '    if (denial?.mode === "first") lost[String(r.actor?.id ?? "")] = { label: denial.label, effectId: denial.effectId };\n', to: "", breaks: "D4" },
  { file: OPP, name: "denials read on every provoke", from: "  if (isMovementTrigger(triggerKind)) {", to: "  if (true) {", breaks: "D6" },
  { file: OPP, name: "the denied reactors not told why", from: "blocked: [...(found?.blocked ?? []), ...sorted.blocked]", to: "blocked: [...(found?.blocked ?? [])]", breaks: "D6" },
  { file: OPP, name: "the card forgets the lost denial", from: "...(lost[actor.id] ? { lostTo: lost[actor.id] } : {})", to: "", breaks: "D7" },
  { file: OPP, name: "the lost reaction strikes anyway", from: "  if (entry.lostTo) return loseOpportunityReaction(message, card, entry, reactor);\n  const result = await performOpportunityStrike", to: "  const result = await performOpportunityStrike", breaks: "D8" },
  { file: OPP, name: "the lost reaction not spent", from: "  await spendReaction(reactor, `Attack of Opportunity (lost: ${entry.lostTo.label})`, { traits: \"Attack\" });\n", to: "", breaks: "D9" },
  { file: OPP, name: "the denial never used up", from: "    try { await effect.delete(); } catch (_e) { /* the GM removes it */ }", to: "    /* kept */", breaks: "D9" },
  { file: MW, name: "the no-reactions move never read", from: "    const moverImmune = jumpAvoided || nextAvoided || firstFree || Boolean(", to: "    const moverImmune = jumpAvoided || firstFree || Boolean(", breaks: "M2" },
  { file: MW, name: "the no-reactions move never cleared", from: '    if (nextAvoided) actor?.unsetFlag?.(SYSTEM_ID, "nextMoveReactionsAvoided")?.catch?.(() => {});', to: "", breaks: "M1" },
  { file: PF, name: "a lent feat counts for prerequisites", from: '.filter((item) => (item?.type === "feat" || item?.type === "ability") && !countsAsNoPrerequisite(item))', to: '.filter((item) => (item?.type === "feat" || item?.type === "ability"))', breaks: "K3" },
  { file: PF, name: "a lent feat opens feat gates", from: '.filter((i) => i?.type === "feat" && !countsAsNoPrerequisite(i))', to: '.filter((i) => i?.type === "feat")', breaks: "K4" },
  { file: PF, name: "every feat lent", from: '  return Boolean(v) && String(v).trim() !== "";', to: "  return true;", breaks: "K1" },
  { file: RR, name: "extra rest every hour", from: "  return h + Math.floor(h / spec.per) * spec.extra;", to: "  return h + h * spec.extra;", breaks: "H2" },
  { file: RR, name: "several declarations stack", from: "    if (!best || spec.extra / spec.per > best.extra / best.per) best = spec;", to: "    if (!best) best = spec; else best = { ...best, extra: best.extra + spec.extra };", breaks: "H4" },
  { file: RR, name: "a disabled declaration read", from: "    if (!doc || doc.disabled || doc.isSuppressed) continue;\n    const spec = normaliseRestExtra", to: "    if (!doc) continue;\n    const spec = normaliseRestExtra", breaks: "H4" },
  { file: RW, name: "extra rest on an active night", from: '  const extraApplies = Boolean(restExtra) && activity !== "active";', to: "  const extraApplies = Boolean(restExtra);", breaks: "H5" },
  { file: RW, name: "the party's extra rest never passed on", from: "performRestForActor(entry.actor, { ...shared, ...entry, restExtra })", to: "performRestForActor(entry.actor, { ...shared, ...entry })", breaks: "H6" },
  { file: PW, name: "any poison's dose taken", from: '  if (!poison || !data || poison.delivery !== "injury") return null;', to: "  if (!poison || !data) return null;", breaks: "V1" },
  { file: PW, name: "the dose delivered as applied", from: 'withAfflictionSource(dose.data, attacker, "weapon")', to: 'withAfflictionSource(dose.data, attacker, "applied")', breaks: "V2" },
  { file: AW, name: "the declared precision named on a miss", from: "declaredPrecision: Boolean(outcome?.hits) && strikeLands ? declaredPrecision", to: "declaredPrecision: true ? declaredPrecision", breaks: "V4" }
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
    process.stderr.write("mutate-fixes-3721-58: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-58: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-58: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
