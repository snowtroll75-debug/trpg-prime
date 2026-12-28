#!/usr/bin/env node
/**
 * mutate-fixes-3721-13 — can verify-fixes-3721-13 fail? NEW at 3.721.13: two more openings for Echoes of Steel's racial feats (R-0066).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const HI = M("module", "held-items.mjs");
const ATK = M("module", "combat", "attack-workflow.mjs");
const RX = M("module", "combat", "reactions.mjs");
const CMB = M("module", "documents", "combat.mjs");
const API = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-13.mjs");

const MUTATIONS = [
  { file: HI, name: "the penalty is not whole", from: "    const penalty = Math.max(0, Math.trunc(Math.abs(Number(raw.penalty) || 0)));", to: "    const penalty = Number(raw.penalty) || 0;", breaks: "A1" },
  { file: HI, name: "a disabled carrier grips", from: "  for (const carrier of carriers ?? []) {\n    if (!carrier || carrier.disabled) continue;\n    const raw = carrier.flags?.[\"trg-prime\"]?.oversizedGrip;", to: "  for (const carrier of carriers ?? []) {\n    if (!carrier) continue;\n    const raw = carrier.flags?.[\"trg-prime\"]?.oversizedGrip;", breaks: "A1" },
  { file: HI, name: "a bare true grips", from: "    if (!raw || typeof raw !== \"object\") continue;\n    const penalty", to: "    if (!raw) continue;\n    const penalty", breaks: "A1" },
  { file: HI, name: "three sizes larger can be held", from: "  if (sizeDelta >= 3) return null;", to: "  if (sizeDelta >= 4) return null;", breaks: "A3" },
  { file: HI, name: "two larger needs no grip", from: "  if (sizeDelta === 2) return oversizedGrip ? 2 : null;", to: "  if (sizeDelta === 2) return 2;", breaks: "A2" },
  { file: HI, name: "two larger never held", from: "  if (sizeDelta === 2) return oversizedGrip ? 2 : null;", to: "  if (sizeDelta === 2) return null;", breaks: "A3" },
  { file: HI, name: "one larger always one-handed with the grip", from: "  if (sizeDelta === 1) return oversizedGrip && oneHanded && !hasTwoHanded ? 1 : 2;", to: "  if (sizeDelta === 1) return oversizedGrip ? 1 : 2;", breaks: "A4" },
  { file: HI, name: "the 2-Handed trait ignored", from: "  if (sizeDelta === 1) return oversizedGrip && oneHanded && !hasTwoHanded ? 1 : 2;", to: "  if (sizeDelta === 1) return oversizedGrip && oneHanded ? 1 : 2;", breaks: "A4" },
  { file: HI, name: "the item never asks its actor", from: "      oversizedGrip: item.type === \"weapon\" && Boolean(oversizedGripOf(item)),", to: "      oversizedGrip: false,", breaks: "A5" },
  { file: HI, name: "the weapon's one-hand setting ignored", from: "      oneHanded: oversizedOneHandSet(item)\n", to: "      oneHanded: false\n", breaks: "A5" },
  { file: HI, name: "the penalty everywhere the grip is declared", from: "  const applies = delta === 2 || oneHanded;", to: "  const applies = true;", breaks: "A6" },
  { file: HI, name: "no penalty two sizes larger", from: "  const applies = delta === 2 || oneHanded;", to: "  const applies = oneHanded;", breaks: "A6" },
  { file: HI, name: "the penalty is a bonus", from: "  return { label: `${state.label} (${how})`, value: -state.penalty, type: \"untyped\" };", to: "  return { label: `${state.label} (${how})`, value: state.penalty, type: \"untyped\" };", breaks: "A6" },
  { file: HI, name: "one-handed still gets the x1.5", from: "  if (itemStep !== null && itemStep - actorStep === 1) return !oversizedGripState(item, actorSize).oneHanded;", to: "  if (itemStep !== null && itemStep - actorStep === 1) return true;", breaks: "A7" },
  { file: HI, name: "a natural weapon is oversized", from: "  if (item?.type !== \"weapon\" || item?.system?.natural) return none;", to: "  if (item?.type !== \"weapon\") return none;", breaks: "A8" },
  { file: ATK, name: "the Strike carries no penalty", from: "    const oversized = oversizedGripAttackRow(weapon, system.identity?.size ?? \"medium\");\n    if (oversized) modifiers.push(oversized);", to: "    const oversized = null;", breaks: "A9" },
  { file: ATK, name: "the maneuver carries no penalty", from: "  const oversized = oversizedGripAttackRow(weapon, system.identity?.size ?? \"medium\");\n  if (oversized) rows.push(oversized);", to: "", breaks: "A9" },
  { file: ATK, name: "the x1.5 question sees a bare weapon", from: "    twoHandedStrengthApplies({ type: \"weapon\", system: weaponData, flags: weapon?.flags, parent: weapon?.parent ?? actor }", to: "    twoHandedStrengthApplies({ type: \"weapon\", system: weaponData }", breaks: "A10" },
  { file: RX, name: "a disabled carrier waives", from: "    if (!carrier || carrier.disabled) continue;\n    const raw = carrier.flags?.[\"trg-prime\"]?.flatFootedReactions;", to: "    if (!carrier) continue;\n    const raw = carrier.flags?.[\"trg-prime\"]?.flatFootedReactions;", breaks: "B1" },
  { file: RX, name: "the waiver ignored", from: "  if (flatFooted && !flatFootedWaived) return FLAT_FOOTED_BLOCK;", to: "  if (flatFooted) return FLAT_FOOTED_BLOCK;", breaks: "B2" },
  { file: RX, name: "the waiver lifts every block", from: "  if (flatFooted && !flatFootedWaived) return FLAT_FOOTED_BLOCK;", to: "  if (flatFootedWaived) return null;\n  if (flatFooted) return FLAT_FOOTED_BLOCK;", breaks: "B2" },
  { file: RX, name: "acted outside a started combat", from: "  if (!actor || !combat?.started) return false;", to: "  if (!actor || !combat) return false;", breaks: "B3" },
  { file: RX, name: "anyone's stamp counts", from: "  return mine.some((c) => c?.getFlag?.(\"trg-prime\", ACTED_IN_COMBAT_FLAG) === true);", to: "  return Array.from(combat.combatants ?? []).some((c) => c?.getFlag?.(\"trg-prime\", ACTED_IN_COMBAT_FLAG) === true);", breaks: "B3" },
  { file: RX, name: "no turn needed", from: "  return Boolean(declaredFlatFootedReactions(declarationCarriers(actor))) && actorHasActedInCombat(actor, combat);", to: "  return Boolean(declaredFlatFootedReactions(declarationCarriers(actor)));", breaks: "B4" },
  { file: RX, name: "the actor's block never asks", from: "    flatFootedWaived: Boolean(actor?.hasCondition?.(\"flatFooted\")) && flatFootedReactionsWaived(actor)", to: "    flatFootedWaived: false", breaks: "B5" },
  { file: CMB, name: "the combatant is never stamped", from: "      await combatant.setFlag(SYSTEM_ID, ACTED_IN_COMBAT_FLAG, true);", to: "", breaks: "B6" },
  { file: API, name: "the API reference is silent", from: "## Added in 3.721.13", to: "## Added later", breaks: "F1" },
  { file: LOG, name: "the repair log is silent", from: "## R-0066", to: "## R-XXXX", breaks: "F2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.111\"", to: "\"version\": \"3.721.12\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.111\"", to: "\"version\": \"3.721.12\"", breaks: "Z" }
].filter((m) => !m.skip);

function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([HI, ATK, RX, CMB, API, LOG, SJ, PJ, CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-13: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-13: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-13: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
