#!/usr/bin/env node
/** mutate-fixes-3721-48 — each break of R-0109 (seams D5, E2, E3) must fail verify-fixes-3721-48. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const RAP = M("module", "combat", "restricted-ap.mjs");
const SUR = M("module", "combat", "surprise.mjs");
const CMB = M("module", "documents", "combat.mjs");
const MOV = M("module", "combat", "movement.mjs");
const SOP = M("module", "combat", "strike-options.mjs");
const DRI = M("module", "combat", "damage-riders.mjs");
const ATK = M("module", "combat", "attack-workflow.mjs");
const CIW = M("module", "charged-items-workflow.mjs");
const API = M("module", "module-api.mjs");
const APW = M("module", "combat", "action-points-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-48.mjs");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const NOTES = M("Reports/release-notes-3.721.48.md");
const APIREF = M("TRG_CORE_API_REFERENCE.md");
const SYS = M("system.json");

const MUTATIONS = [
  { file: RAP, name: "an empty pool barred", from: "return need > 0 && Number(pool) >= need && Number(available) < need;", to: "return need > 0 && Number(available) < need;", breaks: "B1" },
  { file: RAP, name: "never barred", from: "return need > 0 && Number(pool) >= need && Number(available) < need;", to: "return false;", breaks: "B1" },
  { file: APW, name: "the Strike's gate never asks", from: "  if (!barredByRestriction(pool, apAvailable(actor, kinds), 1)) return true;\n", to: "  return true;\n", breaks: "B2" },
  { file: ATK, name: "the Strike never asks its gate", from: "    if (!(await ensureStrikeAP(actor, `${weapon.name} — Strike`))) return null;\n", to: "", breaks: "B3" },
  { file: RAP, name: "an Attack-trait action buys with it", from: 'if (!kinds.has("strike") && !/\\battack\\b/i.test(traitText)) add("nonattack");', to: 'if (!kinds.has("strike")) add("nonattack");', breaks: "P3" },
  { file: RAP, name: "a Strike buys with it", from: 'if (!kinds.has("strike") && !/\\battack\\b/i.test(traitText)) add("nonattack");', to: 'if (!/\\battack\\b/i.test(traitText)) add("nonattack");', breaks: "P2" },
  { file: RAP, name: "the kind is unknown", from: '"strike", "stride", "step", "move", "nonattack"]', to: '"strike", "stride", "step", "move"]', breaks: "P1" },
  { file: RAP, name: "the sheet cannot name it", from: 'nonattack: "an action without the Attack trait"', to: 'nonattack: ""', breaks: "P7" },
  { file: SUR, name: "a disabled carrier still declares", from: "    if (!carrier || carrier.disabled) continue;\n    const raw = carrier.flags?.[\"trg-prime\"]?.surpriseRoundBonusAP;", to: "    if (!carrier) continue;\n    const raw = carrier.flags?.[\"trg-prime\"]?.surpriseRoundBonusAP;", breaks: "S3" },
  { file: SUR, name: "the smallest holds", from: "if (n > best.value) {", to: "if (n > 0) {", breaks: "S3" },
  { file: SUR, name: "notAttack lost", from: 'notAttack: typeof raw === "object" && raw.notAttack === true };', to: "notAttack: false };", breaks: "S1" },
  { file: SUR, name: "granted every round", from: "if (!surpriseRoundActive || !add || !(Number(regained) > 0))", to: "if (!add || !(Number(regained) > 0))", breaks: "S6" },
  { file: SUR, name: "granted to a creature that cannot act", from: "if (!surpriseRoundActive || !add || !(Number(regained) > 0))", to: "if (!surpriseRoundActive || !add)", breaks: "S7" },
  { file: SUR, name: "replaces the round's AP", from: "return { ap: base + add, added: add };", to: "return { ap: Math.max(base, add), added: add };", breaks: "S4" },
  { file: CMB, name: "a surprised Explorer is skipped", from: "return Math.max(TRGCombat.#surpriseRoundAP(actor), TRGCombat.#surpriseBonusAP(actor).value);", to: "return TRGCombat.#surpriseRoundAP(actor);", breaks: "C1" },
  { file: CMB, name: "the bonus never reaches the pool", from: "const finalAP = bonused.ap;", to: "const finalAP = roundAP;", breaks: "C2" },
  { file: CMB, name: "the cap eats the bonus", from: "Math.max(0, grossPool - roundAP))", to: "Math.max(0, grossPool - finalAP))", breaks: "C3" },
  { file: CMB, name: "the point buys an Attack", from: 'actions: ["nonattack"], value: bonused.added });', to: 'actions: ["nonattack", "strike"], value: bonused.added });', breaks: "C4" },
  { file: CMB, name: "not counted in the turn's bonus", from: "grant.bonus + bonused.added : 0", to: "grant.bonus : 0", breaks: "C5" },
  { file: MOV, name: "a Step counts as a Stride", from: 'if (String(key).startsWith("stride:"))', to: "if (true)", breaks: "M1" },
  { file: SOP, name: "applies at range", from: 'if (!melee || usedThisTurn) return "";', to: 'if (usedThisTurn) return "";', breaks: "F2" },
  { file: SOP, name: "applies twice in a turn", from: 'if (!melee || usedThisTurn) return "";', to: 'if (!melee) return "";', breaks: "F2" },
  { file: SOP, name: "applies short of the distance", from: "if (need > 0 && Number(strideFeet) >= need)", to: "if (need > 0)", breaks: "F2" },
  { file: SOP, name: "the marker outlives its turn", from: "&& marker.round === turn.round && marker.turn === turn.turn);", to: "&& marker.round === turn.round);", breaks: "F4" },
  { file: ATK, name: "the marker is never burnt", from: '  if (strideMarkerTurn) await actor.setFlag?.(SYSTEM_ID, "strideFlatFootedUsed", strideMarkerTurn);\n', to: "", breaks: "F6" },
  { file: ATK, name: "the hook is silent", from: "      targetFlatFooted: Boolean(targetWasFlatFooted),\n", to: "", breaks: "F7" },
  { file: ATK, name: "a treated-as Flat-Footed target is not one", from: " || Boolean(surpriseAttackOn) || Boolean(treatAsFlatFooted);", to: " || Boolean(surpriseAttackOn);", breaks: "F7" },
  { file: ATK, name: "the riders are not told", from: "      targetFlatFooted: targetWasFlatFooted,\n", to: "", breaks: "D10" },
  { file: ATK, name: "the amount is not resolved", from: "actor.effects ?? []), flatRiderAmount),", to: "actor.effects ?? [])),", breaks: "D9" },
  { file: ATK, name: "precision defences ignored", from: "  formula += riderPrecisionFormula(damageRiders, { precisionImmune, precisionResisted });\n", to: "", breaks: "D11" },
  { file: DRI, name: "a flat rider is dropped", from: "        out.push(flatRow);\n", to: "", breaks: "D1" },
  { file: DRI, name: "a zero is a rider", from: "      if (amount > 0) {\n        const flatRow", to: "      if (amount >= 0) {\n        const flatRow", breaks: "D2" },
  { file: DRI, name: "against anyone", from: "  if (rider.targetFlatFooted && !targetFlatFooted) return false;\n", to: "", breaks: "D4" },
  { file: DRI, name: "precision flag lost", from: "precision: raw.precision === true, targetFlatFooted: raw.targetFlatFooted === true", to: "precision: false, targetFlatFooted: raw.targetFlatFooted === true", breaks: "D1" },
  { file: DRI, name: "immunity ignored", from: "if (!rider?.precision || precisionImmune) return 0;", to: "if (!rider?.precision) return 0;", breaks: "D6" },
  { file: DRI, name: "resistance ignored", from: "return precisionResisted ? Math.floor(amount / 2) : amount;", to: "return amount;", breaks: "D6" },
  { file: DRI, name: "a precision rider added twice", from: "filter((r) => !r.damageType && !r.precision).map(", to: "filter((r) => !r.damageType).map(", breaks: "D6" },
  { file: API, name: "a non-function kept", from: 'if (!k || typeof path !== "function") { problem(`registerItemReleasePath', to: 'if (!k) { problem(`registerItemReleasePath', breaks: "I1" },
  { file: API, name: "mixed into a scroll's paths", from: "  registry.itemReleasePaths.set(k, path);", to: "  registry.itemReleasePaths.set(k, path); registry.releasePaths.set(k, path);", breaks: "I2" },
  { file: CIW, name: "item paths never asked", from: ", ...registeredItemReleasePaths()];", to: "];", breaks: "I4" },
  { file: CIW, name: "the reader is not handed over", from: "...context, actor, chargedKind }))", to: "...context }))", breaks: "I5" },
  { file: LOG, name: "no repair log", from: "## R-0109 ", to: "## R-9109 ", breaks: "R1" },
  { file: NOTES, name: "notes silent", edit: (t) => t.replaceAll("registerItemReleasePath", "registerItemPath"), breaks: "R2" },
  { file: APIREF, name: "reference silent", edit: (t) => t.replaceAll("flatFootedAfterStride", "ffAfterStride"), breaks: "R3" },
  { file: SYS, name: "the version is not raised", from: '"version": "3.721.126"', to: '"version": "3.721.47"', breaks: "R4" }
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
    process.stderr.write("mutate-fixes-3721-48: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-48: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-48: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
