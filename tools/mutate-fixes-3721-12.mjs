#!/usr/bin/env node
/**
 * mutate-fixes-3721-12 — can verify-fixes-3721-12 fail? NEW at 3.721.12: six openings for Echoes of Steel's racial feats (R-0065).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const ACP = M("module", "armour-check-reduction.mjs");
const ACT = M("module", "documents", "actor.mjs");
const CA = M("module", "creature-auras.mjs");
const AA = M("module", "ally-aura-effects.mjs");
const AW = M("module", "ally-aura-effects-workflow.mjs");
const WE = M("module", "weapon-enhancements.mjs");
const ATK = M("module", "combat", "attack-workflow.mjs");
const CH = M("module", "combat", "charge-workflow.mjs");
const DT = M("module", "difficulty-tradeoffs.mjs");
const DTW = M("module", "difficulty-tradeoffs-workflow.mjs");
const ACW = M("module", "combat", "action-workflow.mjs");
const RW = M("module", "reactions", "reactions-workflow.mjs");
const API = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-12.mjs");

const MUTATIONS = [
  { file: ACP, name: "the amount is not whole", from: "  const amount = Math.trunc(Number(raw.amount) || 0);", to: "  const amount = Number(raw.amount) || 0;", breaks: "A1" },
  { file: ACP, name: "a zero reduction is kept", from: "  if (amount <= 0) return null;", to: "  if (amount < 0) return null;", breaks: "A2" },
  { file: ACP, name: "unknown tiers are kept", from: "    .map(lower).filter((c) => TIERS.includes(c));", to: "    .map(lower);", breaks: "A1" },
  { file: ACP, name: "perPiece is truthy", from: "perPiece: raw.perPiece === true,", to: "perPiece: Boolean(raw.perPiece),", breaks: "A1" },
  { file: ACP, name: "a label counts twice", from: "      if (labels.has(key)) continue;", to: "", breaks: "A2" },
  { file: ACP, name: "a disabled carrier counts", from: "    if (!carrier || carrier.disabled) continue;", to: "    if (!carrier) continue;", breaks: "A2" },
  { file: ACP, name: "any armour calls for it", from: "    const calling = Array.from(worn ?? []).filter((p) => !d.categories.length || d.categories.includes(armourPieceTier(p, otherTiers)));", to: "    const calling = Array.from(worn ?? []);", breaks: "A3" },
  { file: ACP, name: "it counts every piece", from: "    const pieces = d.perPiece ? calling.filter((p) => Math.abs(Number(p?.penalty ?? 0)) > 0).length : 1;", to: "    const pieces = calling.length;", breaks: "A3" },
  { file: ACP, name: "perPiece ignores the penalty", from: "    const pieces = d.perPiece ? calling.filter((p) => Math.abs(Number(p?.penalty ?? 0)) > 0).length : 1;", to: "    const pieces = d.perPiece ? calling.length : 1;", breaks: "A5" },
  { file: ACT, name: "the actor never reads it", from: "    if (reduction.amount > 0) total = Math.max(0, total - reduction.amount);", to: "    if (false) total = Math.max(0, total - reduction.amount);", breaks: "A6" },
  { file: ACT, name: "shields are measured", from: "      .filter((i) => i.type === \"armour\" && i.system?.equipped)\n      .map((i) => ({ name: i.name,", to: "      .filter((i) => i.system?.equipped)\n      .map((i) => ({ name: i.name,", breaks: "A7" },
  { file: ACT, name: "the Other table is not read", from: "acpReductionFor(declaredAcp, worn, OTHER_ARMOUR_TIERS)", to: "acpReductionFor(declaredAcp, worn, {})", breaks: "A7" },
  { file: CA, name: "whileConscious is truthy", from: "    whileConscious: kind === \"ally\" && raw.whileConscious === true,", to: "    whileConscious: kind === \"ally\" && Boolean(raw.whileConscious),", breaks: "B1" },
  { file: CA, name: "mustSee is never read", from: "    mustSee: kind === \"ally\" && raw.mustSee === true,", to: "    mustSee: false,", breaks: "B1" },
  { file: AA, name: "an unconscious source still emits", from: "        if (aura.whileConscious && !emitterConscious(emitter)) continue;", to: "", breaks: "B3" },
  { file: AA, name: "a blinded ally still sees", from: "        if (aura.mustSee && !canSeeEmitter(subject, emitter)) continue;", to: "", breaks: "B4" },
  { file: AA, name: "dying is conscious", from: "const NOT_CONSCIOUS = Object.freeze([\"unconscious\", \"dying\", \"dead\"]);", to: "const NOT_CONSCIOUS = Object.freeze([\"unconscious\", \"dead\"]);", breaks: "B3" },
  { file: AA, name: "blindness does not matter", from: "  if (statusList(subject?.statuses).includes(\"blinded\")) return false;", to: "", breaks: "B4" },
  { file: AA, name: "invisibility does not matter", from: "  return !statusList(emitter?.statuses).includes(\"invisible\");", to: "  return true;", breaks: "B4" },
  { file: AA, name: "every aura is gated", from: "        if (aura.whileConscious && !emitterConscious(emitter)) continue;", to: "        if (!emitterConscious(emitter)) continue;", breaks: "B5" },
  { file: AW, name: "the source's statuses are not carried", from: "    .map((e) => ({ ...e, statuses: statusesOf(e.token) }));", to: "    .map((e) => ({ ...e }));", breaks: "B6" },
  { file: AW, name: "the statuses are not watched", from: "const AURA_WATCHED_STATUSES = Object.freeze([\"unconscious\", \"dying\", \"dead\", \"blinded\", \"invisible\"]);", to: "const AURA_WATCHED_STATUSES = Object.freeze([]);", breaks: "B6" },
  // RE-ANCHORED AT 3.721.20 (R-0073, S2): the facts also say whether the Strike is thrown.
  { file: WE, name: "the Charge is not passed", from: "  const facts = Object.freeze({ charge: ctx?.charge === true, thrown: ctx?.thrown === true });", to: "  const facts = Object.freeze({ charge: false, thrown: ctx?.thrown === true });", breaks: "C1" },
  { file: WE, name: "the Charge is truthy", from: "  const facts = Object.freeze({ charge: ctx?.charge === true, thrown: ctx?.thrown === true });", to: "  const facts = Object.freeze({ charge: Boolean(ctx?.charge), thrown: ctx?.thrown === true });", breaks: "C1" },
  { file: WE, name: "the facts are not frozen", from: "  const facts = Object.freeze({ charge: ctx?.charge === true, thrown: ctx?.thrown === true });", to: "  const facts = { charge: ctx?.charge === true, thrown: ctx?.thrown === true };", breaks: "C1" },
  { file: WE, name: "base dice are dropped", from: "        out.baseDice += baseDice;", to: "", breaks: "C2" },
  { file: WE, name: "traits join twice", from: "        if (!trait || out.traits.some((x) => x.toLowerCase() === trait.toLowerCase())) continue;", to: "        if (!trait) continue;", breaks: "C3" },
  { file: WE, name: "the last multiple wins", from: "      if (Number.isFinite(mult) && mult > out.rangeMultiplier) {", to: "      if (Number.isFinite(mult) && mult > 0) {", breaks: "C3" },
  { file: ATK, name: "the hook does not say Charge", from: "      charge: Boolean(charge),", to: "      charge: false,", breaks: "C4" },
  { file: ATK, name: "the rules are asked without the Charge", from: "  const strikeEnhancement = weaponEnhancementsFor(weapon, actor, null, { charge: Boolean(charge) });", to: "  const strikeEnhancement = weaponEnhancementsFor(weapon, actor, null, {});", breaks: "C5" },
  { file: ATK, name: "their traits are not granted", from: "traitsWithGranted(grouped.traits, [...grantTraits, ...strikeEnhancement.traits]);", to: "traitsWithGranted(grouped.traits, grantTraits);", breaks: "C5" },
  { file: ATK, name: "their base dice are not rolled", from: " + runeBaseDice.dice + strikeEnhancement.baseDice),", to: " + runeBaseDice.dice),", breaks: "C6" },
  { file: ATK, name: "every ranged attack is multiplied", from: "    const throwMultiple = thrownAttack ? Math.max(1, Number(strikeEnhancement.rangeMultiplier) || 1) : 1;", to: "    const throwMultiple = Math.max(1, Number(strikeEnhancement.rangeMultiplier) || 1);", breaks: "C7" },
  { file: CH, name: "Charge does not say so", from: "    charge: true,", to: "    charge: false,", breaks: "C8" },
  { file: DT, name: "a waiver's price is ignored", from: "      const dc = row?.dc === undefined ? 0 : Math.max(0, Math.trunc(Number(row.dc) || 0));", to: "      const dc = 0;", breaks: "D1" },
  { file: DT, name: "a price goes below 0", from: "      const dc = row?.dc === undefined ? 0 : Math.max(0, Math.trunc(Number(row.dc) || 0));", to: "      const dc = row?.dc === undefined ? 0 : Math.trunc(Number(row.dc) || 0);", breaks: "D2" },
  { file: DT, name: "the last declaration wins", from: "      if (out[option] === undefined || dc < out[option].dc) out[option] = { dc };", to: "      out[option] = { dc };", breaks: "D2" },
  { file: DT, name: "an option ignores its actions", from: "      if (!key || !label || dc <= 0 || !actions.includes(wanted)) continue;", to: "      if (!key || !label || dc <= 0) continue;", breaks: "D3" },
  { file: DT, name: "a free option is added", from: "      if (!key || !label || dc <= 0 || !actions.includes(wanted)) continue;", to: "      if (!key || !label || !actions.includes(wanted)) continue;", breaks: "D3" },
  { file: DT, name: "a printed option is added again", from: "      if (printed.has(key) || out.some((o) => o.key === key)) continue;", to: "      if (out.some((o) => o.key === key)) continue;", breaks: "D4" },
  { file: DT, name: "the option is not offered", from: "  return Array.isArray(extra) && extra.length ? [...printed, ...extra] : printed;", to: "  return printed;", breaks: "D5" },
  { file: DTW, name: "the prompt drops the options", from: "  const options = tradeoffOptions(actionKey, extra);", to: "  const options = tradeoffOptions(actionKey);", breaks: "D6" },
  { file: ACW, name: "the action drops the options", from: "promptDifficultyTradeoffs(action.key, action.name, { waivers, extra: tradeoffExtra })", to: "promptDifficultyTradeoffs(action.key, action.name, { waivers })", breaks: "D6" },
  { file: RW, name: "the edge is ignored", from: "      if (out?.advantage) bias = biasWithAdvantage(bias);", to: "", breaks: "E1" },
  { file: API, name: "the API reference is silent", from: "## Added in 3.721.12", to: "## Added later", breaks: "F1" },
  { file: LOG, name: "the repair log is silent", from: "## R-0065", to: "## R-XXXX", breaks: "F2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.131\"", to: "\"version\": \"3.721.11\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.131\"", to: "\"version\": \"3.721.11\"", breaks: "Z" }
].filter((m) => !m.skip);

function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([ACP, ACT, CA, AA, AW, WE, ATK, CH, DT, DTW, ACW, RW, API, LOG, SJ, PJ, CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-12: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-12: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-12: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
