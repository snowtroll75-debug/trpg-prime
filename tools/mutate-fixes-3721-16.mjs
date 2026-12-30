#!/usr/bin/env node
/**
 * mutate-fixes-3721-16 — can verify-fixes-3721-16 fail? NEW at 3.721.16: eleven openings for Echoes of Steel's feats of the core's archetypes (R-0069, D51 to D61).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const MA = M("module", "combat", "mounted-ap.mjs");
const MW = M("module", "combat", "mounted-workflow.mjs");
const APW = M("module", "combat", "action-points-workflow.mjs");
const CMB = M("module", "documents", "combat.mjs");
const AA = M("module", "combat", "armour-amendment.mjs");
const SB = M("module", "combat", "shield-bonus.mjs");
const SBK = M("module", "combat", "shield-block.mjs");
const SBW = M("module", "combat", "shield-block-workflow.mjs");
const ACT = M("module", "documents", "actor.mjs");
const ITM = M("module", "items.mjs");
const FA = M("module", "combat", "forbidden-actions.mjs");
const TW = M("module", "traits-workflow.mjs");
const MOV = M("module", "combat", "movement-workflow.mjs");
const CR = M("module", "combat", "critical-resistance-against.mjs");
const DD = M("module", "combat", "defence-dc.mjs");
const OA = M("module", "combat", "one-attack.mjs");
const REL = M("module", "combat", "target-relay.mjs");
const OR = M("module", "combat", "opportunity-rules.mjs");
const OPP = M("module", "combat", "opportunity.mjs");
const MAB = M("module", "combat", "melee-ability.mjs");
const RW = M("module", "reactions", "reactions-workflow.mjs");
const ATK = M("module", "combat", "attack-workflow.mjs");
const API = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-16.mjs");

const MUTATIONS = [
  // D51
  { file: MA, name: "the smallest pool holds", from: "if (!best || pool > best.pool) best = { pool, perCreature, label };", to: "if (!best || pool < best.pool) best = { pool, perCreature, label };", breaks: "A2" },
  { file: MA, name: "the cap may pass the pool", from: "const perCreature = Math.min(pool, whole(raw.perCreature) || pool);", to: "const perCreature = whole(raw.perCreature) || pool;", breaks: "A2" },
  { file: MA, name: "a disabled carrier declares", from: "    if (!c || c.disabled) continue;\n    if (c.type === \"ability\" && c.system?.active === false) continue;\n    const raw = c.flags?.[SYSTEM_ID]?.[MOUNTED_AP_FLAG];", to: "    if (!c) continue;\n    const raw = c.flags?.[SYSTEM_ID]?.[MOUNTED_AP_FLAG];", breaks: "A2" },
  { file: MA, name: "only the rider declares", from: "  if (!a) return b;", to: "  if (!a) return null;", breaks: "A3" },
  { file: MA, name: "spending is never per round", from: "  if (String(record.combatId ?? \"\") !== String(combatId ?? \"\") || Number(record.round) !== Number(round)) return 0;\n", to: "", breaks: "A4" },
  { file: MA, name: "no share", from: "  return Math.min(pool, Math.max(0, whole(rule.perCreature) - whole(usedThisRound)));", to: "  return pool;", breaks: "A5" },
  { file: MW, name: "the declared pool at any sync", from: "const rule = turnStart ? pairMountedActionPoints(carriersOf(actor), carriersOf(partner)) : null;", to: "const rule = pairMountedActionPoints(carriersOf(actor), carriersOf(partner));", breaks: "A6" },
  { file: M("module", "combat", "action-workflow.mjs"), name: "mounting mid-turn takes the declared pool", from: "const pool = await syncSharedAP(actor, null, { turnStart: false });", to: "const pool = await syncSharedAP(actor);", breaks: "A6" },
  { file: APW, name: "the gate asks no share", from: "const share = mountedApAvailable(currentAP, pair.rule, spent);", to: "const share = currentAP;", breaks: "A7" },
  { file: APW, name: "the refund keeps the old ceiling", from: ", pair ? pair.rule.pool : 0);", to: ", 0);", breaks: "A7" },
  // D52
  { file: AA, name: "rounded up", from: "  return Math.floor(d * (1 - rule.reduction));", to: "  return Math.ceil(d * (1 - rule.reduction));", breaks: "B1" },
  { file: AA, name: "more than all", from: "const reduction = Math.min(1, Math.max(0, Number(raw.reduction) || 0));", to: "const reduction = Math.max(0, Number(raw.reduction) || 0);", breaks: "B2" },
  { file: ATK, name: "the amendment ignores it", from: "applyItemDamage(hp.value, armourTakes, itemDR)", to: "applyItemDamage(hp.value, armourDamage, itemDR)", breaks: "B3" },
  // D53
  { file: SB, name: "a label counted twice", from: "    if (!had || db + dr > had.db + had.dr) byLabel.set(label, { db, dr });", to: "    byLabel.set(`${label}${byLabel.size}`, { db, dr });", breaks: "C1" },
  { file: SBK, name: "a shield with no DR gains it", from: "const dr = effectiveDR(base > 0 ? base + Math.trunc(Number(drRise) || 0) : base, bdb);", to: "const dr = effectiveDR(base + Math.trunc(Number(drRise) || 0), bdb);", breaks: "C2" },
  { file: SBK, name: "the block ignores it", from: "const dr = effectiveDR(base > 0 ? base + Math.trunc(Number(drRise) || 0) : base, bdb);", to: "const dr = effectiveDR(base, bdb);", breaks: "C2" },
  { file: ACT, name: "the DB ignores it", from: " + shieldFocus + shieldAlly + declaredShield.db", to: " + shieldFocus + shieldAlly", breaks: "C3" },
  { file: ITM, name: "the sheet's block DR ignores it", from: "return effectiveDR(base > 0 ? base + Math.trunc(Number(baseRise) || 0) : base, bdb);", to: "return effectiveDR(base, bdb);", breaks: "C3" },
  // D54
  { file: FA, name: "case kept", from: "      const key = norm(a);", to: "      const key = String(a ?? \"\").trim();", breaks: "D1" },
  { file: TW, name: "the gate does not ask", from: "  if (forbidden) {\n    ui.notifications.warn(`${actionName}: ${forbidden}.`);\n    return false;\n  }", to: "", breaks: "D2" },
  { file: MOV, name: "a drag is a Step", from: "armedAs ?? \"stride\");", to: "armedAs ?? \"step\");", breaks: "D2" },
  // D55
  { file: CR, name: "any mode", from: "      if (modes.length && !modes.includes(mode)) continue;\n", to: "", breaks: "E1" },
  { file: CR, name: "a label counted twice", from: "      if (value > (byLabel.get(label) ?? 0)) byLabel.set(label, value);", to: "      byLabel.set(`${label}${byLabel.size}`, value);", breaks: "E1" },
  { file: ATK, name: "the outcome ignores it", from: "criticalResistance: Number(targetActor?.system?.combat?.criticalResistance ?? 0) + crAgainst.value,", to: "criticalResistance: Number(targetActor?.system?.combat?.criticalResistance ?? 0),", breaks: "E2" },
  // D56
  { file: DD, name: "a mode is no scope", from: "  if (!stanceGated && !attackModes.length && !actions.length", to: "  if (!stanceGated && !actions.length", breaks: "F1" },
  { file: DD, name: "every row is for every attacker", from: "const kindScoped = (kindIsScope || raw.when?.anyAttacker === true) && attackKinds.length > 0;", to: "const kindScoped = attackKinds.length > 0;", breaks: "F1" },
  { file: DD, name: "the mode is not matched", from: "    if ((entry.attackModes ?? []).length && !entry.attackModes.includes(mode)) return false;\n", to: "", breaks: "F2" },
  { file: ATK, name: "the Strike names no mode", from: "{ attackKind: \"weapon\", attackMode: isRanged ? \"ranged\" : \"melee\" })", to: "{ attackKind: \"weapon\" })", breaks: "F3" },
  // D57
  { file: OA, name: "melee is any weapon", from: "  if (spec.against === \"melee\") return kind === \"weapon\" && event.melee === true;", to: "  if (spec.against === \"melee\") return kind === \"weapon\";", breaks: "G1" },
  { file: OA, name: "melee unknown", from: "    : declared === \"melee\" ? \"melee\"\n", to: "", breaks: "G1" },
  // Re-anchored 23 December 2026: 3.721.53 added a second call (a Strike a flat check ends early). Each must say; G2 now refuses a call that does not.
  { file: ATK, name: "the Strike does not say", from: "{ kind: \"weapon\", melee: !isRanged, attackerUuid: actor?.uuid ?? \"\" });\n  }\n  // A STRIKE RESOLVED", to: "{ kind: \"weapon\", attackerUuid: actor?.uuid ?? \"\" });\n  }\n  // A STRIKE RESOLVED", breaks: "G2" },
  { file: ATK, name: "the Strike a flat check ends does not say", from: "{ kind: \"weapon\", melee: !isRanged, attackerUuid: actor?.uuid ?? \"\" });\n      return null;", to: "{ kind: \"weapon\", attackerUuid: actor?.uuid ?? \"\" });\n      return null;", breaks: "G2" },
  { file: REL, name: "the relay drops it", from: "...(payload.event?.melee === true ? { melee: true } : {})", to: "", breaks: "G2" },
  // D58
  { file: OR, name: "any mover", from: "    if (only.length && !only.includes(String(moverUuid ?? \"\"))) continue;\n", to: "", breaks: "H1" },
  { file: OR, name: "any direction", from: "    if (raw.awayOnly === true && movedAway !== true) continue;\n", to: "", breaks: "H1" },
  { file: OR, name: "closer counts as away", from: "  return Number.isFinite(first) && Number.isFinite(last) && last > first;", to: "  return Number.isFinite(first) && Number.isFinite(last) && last !== first;", breaks: "H3" },
  { file: OPP, name: "the offer is not told", from: "{ moverUuid: moverToken?.actor?.uuid ?? null, movedAway: movementEndsFarther(pathFeet) });", to: "{});", breaks: "H4" },
  // D59
  { file: SBW, name: "a second reaction spent", from: "  if (forAlly) await actor.deleteEmbeddedDocuments(\"ActiveEffect\", [forAlly.id]);\n  else await spendReaction(", to: "  if (forAlly) await actor.deleteEmbeddedDocuments(\"ActiveEffect\", [forAlly.id]);\n  await spendReaction(", breaks: "I1" },
  { file: SBW, name: "the ally not named", from: "${esc(ally?.allyName || actor.name)}</strong> takes <strong>${outcome.toCharacter}</strong>.`)", to: "${esc(actor.name)}</strong> takes <strong>${outcome.toCharacter}</strong>.`)", breaks: "I1" },
  // D60
  { file: MAB, name: "a crossbow too", from: "    if (not.some((t) => traits.includes(t))) continue;\n", to: "", breaks: "J1" },
  { file: MAB, name: "any group", from: "    if (groups.length && !groups.some((g) => own.includes(g))) continue;\n", to: "", breaks: "J1" }, // re-seated at 3.721.27 (R-0080)
  { file: ATK, name: "the Strike does not ask", from: "const declared = declaredRangedAbilities([...Array.from(actor.items ?? []), ...Array.from(actor.appliedEffects ?? [])], weaponData);", to: "const declared = [];", breaks: "J3" },
  // D61
  { file: RW, name: "the redirect dropped", from: "lines, ...(redirect ? { redirect } : {}) };", to: "lines };", breaks: "K1" },
  { file: RW, name: "the critical untold", from: "    critical: verdict?.critical ?? check?.strikeCritical ?? null,\n", to: "", breaks: "K1" },
  { file: ATK, name: "the roll not kept", from: "redirectMove = { tokenUuid: answered.redirect, label: answered.missedBy, dice: check.dice, modifiers: check.modifiers ?? [] };", to: "void 0;", breaks: "K2" },
  { file: ATK, name: "the moved roll never resolved", from: "  if (redirectMove) {\n    const doc = await fromUuid(redirectMove.tokenUuid)", to: "  if (false) {\n    const doc = await fromUuid(redirectMove.tokenUuid)", breaks: "K3" },
  { file: ATK, name: "the moved roll is a fresh one", from: "presetDice: redirectMove.dice, mapFrozen: true, mapOverride: mapOfCheck(redirectMove.modifiers)", to: "mapFrozen: true, mapOverride: mapOfCheck(redirectMove.modifiers)", breaks: "K3" },
  // records
  { file: API, name: "the API reference is silent", from: "## Added in 3.721.16", to: "## Added later", breaks: "R1" },
  { file: LOG, name: "the repair log is silent", from: "## R-0069", to: "## R-XXXX", breaks: "R2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.135\"", to: "\"version\": \"3.721.15\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.135\"", to: "\"version\": \"3.721.15\"", breaks: "Z" }
].filter((m) => !m.skip);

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
    process.stderr.write("mutate-fixes-3721-16: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-16: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-16: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
