#!/usr/bin/env node
/** mutate-fixes-3721-98 — each break of R-0163 to R-0167 (down creatures and the Attack of Opportunity, Kip Up, Unyielding Tenacity, Cutting Words) must fail verify-fixes-3721-98. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const OR = M("module", "combat", "opportunity-rules.mjs");
const OP = M("module", "combat", "opportunity.mjs");
const BC = M("module", "combat", "basic-action-conditions.mjs");
const DG = M("module", "combat", "death-guard.mjs");
const DW = M("module", "combat", "death-guard-workflow.mjs");
const CW = M("module", "magic", "cutting-words.mjs");
const CF = M("module", "magic", "cutting-words-workflow.mjs");
const SC = M("scripts", "trg-prime.mjs");
const WA = M("module", "combat", "action-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-98.mjs");
const MUTATIONS = [
  { file: BC, name: "a Failure's Stand is free", from: "    return { ap: 1, stays: false, line: \"Standing normally costs <strong>1 AP</strong> (the Stand action).\" };", to: "    return { ap: 0, stays: false, line: \"\" };", breaks: "E2" },
  { file: BC, name: "a Failure with no AP stands anyway", from: "    if (!(Number(ap) >= 1)) return { ap: 0, stays: true, line: \"No AP left for the ordinary Stand: you stay Prone.\" };\n", to: "", breaks: "E3" },
  { file: BC, name: "a Fumble wastes nothing", from: "      ? { ap: 1, stays: true, line: \"<strong>1 AP</strong> is wasted.\" }", to: "      ? { ap: 0, stays: true, line: \"\" }", breaks: "E4" },
  { file: BC, name: "AP counted out of an encounter", from: "    if (!inCombat) return { ap: 0, stays: false, line: \"\" };\n", to: "", breaks: "E5" },
  { file: WA, name: "the AP not spent", from: "      if (kipUp?.ap) await spendActionCost(actor, String(kipUp.ap), \"Stand\", { traits: \"Movement\" });\n", to: "", breaks: "E7" },
  { file: WA, name: "Prone removed though the character could not stand", from: "applyBasicActionConditionEffects(kipUp?.stays ? [] : applied, actor, targetActor,", to: "applyBasicActionConditionEffects(applied, actor, targetActor,", breaks: "E7" },
  { file: WA, name: "every action charged as a Kip Up", from: "      const kipUp = action.key === \"kipUp\"\n        ? kipUpAftermath(", to: "      const kipUp = true\n        ? kipUpAftermath(", breaks: "E6" },
  { file: OR, name: "a Dying creature is up", from: "  if (dying) return \"Dying\";\n", to: "", breaks: "A1" },
  { file: OR, name: "a Dead creature is up", from: "  if (dead) return \"Dead\";\n", to: "", breaks: "A1" },
  { file: OR, name: "Unconscious and Petrified are up", from: "  if (unconscious) return \"Unconscious\";\n  if (petrified) return \"Petrified\";\n", to: "", breaks: "A1" },
  { file: OP, name: "the down are still among those who threaten", from: " && !downStateOf(t?.actor) && t?.actor && !nonCreatureToken(t)", to: " && t?.actor && !nonCreatureToken(t)", breaks: "A5" },
  { file: OP, name: "a fallen reactor answers a late card", from: "  if (downStateOf(actor)) return null;\n", to: "", breaks: "A6" },
  { file: OP, name: "Dying not read off the creature", from: "    dying: Boolean(actor?.hasCondition?.(\"dying\")),", to: "    dying: false,", breaks: "A4" },
  { file: OP, name: "death not read off the creature", from: "    dead: isDead(actor),", to: "    dead: false,", breaks: "A4" },
  { file: BC, name: "a Failure leaves Prone", from: "    failure: [{ target: \"self\", conditionKey: \"prone\", active: false }]\n  },\n  grappleAttack", to: "    failure: []\n  },\n  grappleAttack", breaks: "B2" },
  { file: BC, name: "Kip Up has no row", from: "  kipUp: {\n    success: [{ target: \"self\", conditionKey: \"prone\", active: false }],", to: "  kipUpOff: {\n    success: [{ target: \"self\", conditionKey: \"prone\", active: false }],", breaks: "B1" },
  { file: BC, name: "Kip Up knocks you down", from: "  kipUp: {\n    success: [{ target: \"self\", conditionKey: \"prone\", active: false }],", to: "  kipUp: {\n    success: [{ target: \"self\", conditionKey: \"prone\", active: true }],", breaks: "B1" },
  { file: DG, name: "no guard from the feat", from: "  if (!feat) return [];", to: "  if (feat || !feat) return [];", breaks: "C1" },
  { file: DG, name: "any item of the name is the feat", from: "  const feats = Array.from(items ?? []).filter((i) => i?.type === \"feat\");", to: "  const feats = Array.from(items ?? []);", breaks: "C3" },
  { file: DG, name: "it answers a blow that kills outright", from: "offer: true, reaction: true, askOwner: true, notOutright: true,", to: "offer: true, reaction: true, askOwner: true,", breaks: "C1, C5" },
  { file: DG, name: "it costs no reaction", from: "offer: true, reaction: true, askOwner: true, notOutright: true,", to: "offer: true, askOwner: true, notOutright: true,", breaks: "C1" },
  { file: DG, name: "no Injured", from: "      injured: 1,\n", to: "", breaks: "C2" },
  { file: DG, name: "the daily counter read even with Incredible Tenacity", from: "      ...(hourly ? {} : { usesItemId: String(feat.id ?? \"\") }),", to: "      usesItemId: String(feat.id ?? \"\"),", breaks: "C6" },
  { file: DG, name: "used with no use left", from: "  if (spec.usesItemId && !(Number(ctx.itemUses?.[spec.usesItemId] ?? 0) > 0)) return \"no uses remain today\";\n", to: "", breaks: "C4" },
  { file: DG, name: "the new fields leak onto older guards", from: "  if (Math.trunc(Number(raw.injured) || 0) > 0) out.injured = Math.trunc(Number(raw.injured));", to: "  out.injured = Math.trunc(Number(raw.injured) || 0);", breaks: "C8" },
  { file: DW, name: "the feat's guard never asked", from: "  effects.push(...featDeathGuardCarriers(Array.from(actor?.items ?? [])));\n", to: "", breaks: "C9" },
  { file: DW, name: "the use not spent", from: "      if (item) await item.update({ \"system.usesValue\": left });\n", to: "", breaks: "C10" },
  { file: DW, name: "Injured not laid", from: "      await actor.toggleStatusEffect(\"injured\", { active: true, value: injured });\n", to: "", breaks: "C10" },
  { file: CW, name: "offered with no PP", from: "  if (Number(pp) < Number(ppCost)) return `needs ${Number(ppCost)} PP`;\n", to: "", breaks: "D3" },
  { file: CW, name: "offered when it cannot be cast today", from: "  if (blocked) return String(blocked);\n  if (pending)", to: "  if (pending)", breaks: "D2" },
  { file: CW, name: "offered twice on one attacker", from: "  if (pending) return \"the attacker already carries a Cutting Words penalty\";\n", to: "", breaks: "D4" },
  { file: CW, name: "offered at an ally or out of range", from: "  if (targetReason) return `the attacker ${targetReason}`;\n", to: "", breaks: "D5" },
  { file: CF, name: "no offer for an ally", from: "  registerDefenceOffer(`${CUTTING_WORDS} (for an ally)`, { ...shared, forAlly: true, protects: true, reachFeet: 100000 });\n", to: "", breaks: "D6" },
  { file: CF, name: "the ally steps in", from: "{ ...shared, forAlly: true, protects: true, reachFeet: 100000 }", to: "{ ...shared, forAlly: true, reachFeet: 100000 }", breaks: "D6" },
  { file: CF, name: "the spell's own gate not asked", from: "    targetReason: !token ? \"has no token on this scene\" : (ask ? ask(token) : null)", to: "    targetReason: null", breaks: "D8" },
  { file: CF, name: "cast at nobody", from: "  return castAsReaction(caster, spell, [token.id]);", to: "  return castAsReaction(caster, spell, []);", breaks: "D9" },
  { file: SC, name: "not registered at ready", from: "  registerCuttingWordsOffers();\n  registerStoneShieldOffer();", to: "  registerStoneShieldOffer();", breaks: "D10" }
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
    process.stderr.write("mutate-fixes-3721-98: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-98: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-98: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
