#!/usr/bin/env node
/**
 * mutate-fixes-3721-20 — can verify-fixes-3721-20 fail? NEW at 3.721.20: the five openings for Echoes of Steel's archetypes (R-0073).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const SUR = M("module", "combat", "surprise.mjs");
const COMBAT = M("module", "documents", "combat.mjs");
const RANGED = M("module", "combat", "ranged.mjs");
const AW = M("module", "combat", "attack-workflow.mjs");
const GOODS = M("module", "goods.mjs");
const GW = M("module", "goods-workflow.mjs");
const OR = M("module", "combat", "opportunity-rules.mjs");
const OP = M("module", "combat", "opportunity.mjs");
const MW = M("module", "combat", "movement-workflow.mjs");
const RAGE = M("module", "combat", "rage.mjs");
const RW = M("module", "combat", "rage-workflow.mjs");
const APIF = M("module", "module-api-workflow.mjs");
const CM = M("module", "magic", "class-magic.mjs");
const API = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-20.mjs");

const MUTATIONS = [
  { file: SUR, name: "a declaration read from a disabled carrier", from: "    if (!carrier || carrier.disabled) continue;\n    const raw = carrier.flags?.[\"trg-prime\"]?.surpriseRoundAP;", to: "    if (!carrier) continue;\n    const raw = carrier.flags?.[\"trg-prime\"]?.surpriseRoundAP;", breaks: "A1" },
  { file: SUR, name: "the smallest declared holds", from: "    if (n > best) {\n      best = n;", to: "    if (n > 0 && (best === 0 || n < best)) {\n      best = n;", breaks: "A1" },
  { file: SUR, name: "declared AP does not stop the skip", from: "  if (Math.trunc(Number(declaredAP) || 0) > 0) return false;\n  return shouldSkipWithAmbushAwareness", to: "  return shouldSkipWithAmbushAwareness", breaks: "A2" },
  { file: SUR, name: "a surprised creature gets the round's 2 AP", from: "  return Math.min(normal, Math.max(declared, aware));", to: "  return Math.min(normal, Math.max(declared, aware, 2));", breaks: "A3" },
  { file: SUR, name: "declared AP above what the turn gives", from: "  return Math.min(normal, Math.max(declared, aware));", to: "  return Math.max(declared, aware);", breaks: "A3" },
  { file: SUR, name: "a creature not surprised is capped at the declaration", from: "  if (!surprised) return apForTurn(normal, true, ambushAwareness);", to: "  if (!surprised && !declaredAP) return apForTurn(normal, true, ambushAwareness);", breaks: "A4" },
  { file: SUR, name: "the declaration replaces Ambush Awareness", from: "  const aware = ambushAwareness ? FULL_DEFENCE_AP : 0;", to: "  const aware = ambushAwareness && !declaredAP ? FULL_DEFENCE_AP : 0;", breaks: "A5" },
  { file: COMBAT, name: "the turn start does not ask for declared AP", from: "      && TRGCombat.#surprisedActsWith(combatant.actor) <= 0\n    ) return;", to: "    ) return;", breaks: "A6" },
  { file: COMBAT, name: "the grant ignores surprise", from: "        surprised: Boolean(combatant.getFlag(SYSTEM_ID, \"surprised\")),", to: "        surprised: false,", breaks: "A6" },
  { file: RANGED, name: "waived for every ranged attack", from: "    if (kinds.includes(\"ranged\") || kinds.includes(thrown ? \"thrown\" : \"missile\")) {\n      return { waived: true,", to: "    if (kinds.length) {\n      return { waived: true,", breaks: "B1" }, // re-anchored at 3.721.22 (R-0075): `rangedStrikeProvokes` reads its kinds the same way
  { file: RANGED, name: "thrown and missile swapped", from: "kinds.includes(thrown ? \"thrown\" : \"missile\")) {\n      return { waived: true,", to: "kinds.includes(thrown ? \"missile\" : \"thrown\")) {\n      return { waived: true,", breaks: "B1" }, // re-anchored at 3.721.22 (R-0075)
  { file: RANGED, name: "a disabled waiver still waives", from: "    if (!carrier || carrier.disabled) continue;\n    const raw = carrier.flags?.[\"trg-prime\"]?.intoMeleeCoverWaived;", to: "    if (!carrier) continue;\n    const raw = carrier.flags?.[\"trg-prime\"]?.intoMeleeCoverWaived;", breaks: "B2" },
  { file: AW, name: "the Strike does not ask the waiver", from: "      coverBonus = ownsFeat(\"precise shot\") || intoMeleeCoverWaiver(declarationCarriersOf(actor), { thrown: Boolean(thrownAttack) }).waived\n        ? 0", to: "      coverBonus = ownsFeat(\"precise shot\")\n        ? 0", breaks: "B3" },
  { file: M("module", "weapon-enhancements.mjs"), name: "the thrown fact is never true", from: "thrown: ctx?.thrown === true });", to: "thrown: false });", breaks: "B4" },
  { file: AW, name: "the attack roll does not say it is thrown", from: "weaponEnhancementsFor(weapon, actor, null, { thrown: Boolean(thrownAttack) }).attackRows", to: "weaponEnhancementsFor(weapon, actor).attackRows", breaks: "B5" },
  { file: AW, name: "the damage roll does not say it is thrown", from: "const enhancement = weaponEnhancementsFor(weapon, actor, null, { thrown: thrownStrike === true });", to: "const enhancement = weaponEnhancementsFor(weapon, actor);", breaks: "B5" },
  { file: GOODS, name: "the group is not set", from: "    group: declared.group,\n    improvisedPenalty:", to: "    improvisedPenalty:", breaks: "C2" },
  { file: GOODS, name: "the -4 stays", from: "    improvisedPenalty: Number.isFinite(penalty) ? Math.min(0, penalty - IMPROVISED_PENALTY) : 0,", to: "    improvisedPenalty: penalty,", breaks: "C2" },
  { file: GOODS, name: "every penalty is lifted whole", from: "    improvisedPenalty: Number.isFinite(penalty) ? Math.min(0, penalty - IMPROVISED_PENALTY) : 0,", to: "    improvisedPenalty: 0,", breaks: "C3" },
  { file: GOODS, name: "a lighter penalty becomes a bonus", from: "Math.min(0, penalty - IMPROVISED_PENALTY)", to: "penalty - IMPROVISED_PENALTY", breaks: "C3" },
  { file: GOODS, name: "a real weapon is regrouped", from: "  if (!profile?.improvised || !declared?.group) return profile;", to: "  if (!declared?.group) return profile;", breaks: "C4" },
  { file: GW, name: "the improvised attack ignores the declaration", from: "    declaredImprovisedGroup(declarationCarriers(actor))\n  );", to: "    null\n  );", breaks: "C5" },
  { file: OR, name: "already in reach counts as entering", from: "  if (!known(pathFeet[0]) || Number(pathFeet[0]) <= reach) return false;\n  return pathFeet.slice(1).some((d) => known(d) && Number(d) <= reach);", to: "  if (!known(pathFeet[0])) return false;\n  return pathFeet.slice(1).some((d) => known(d) && Number(d) <= reach);", breaks: "D1" },
  { file: OR, name: "never reaching it counts as entering", from: "  return pathFeet.slice(1).some((d) => known(d) && Number(d) <= reach);", to: "  return pathFeet.length > 1;", breaks: "D1" },
  { file: OR, name: "the entering Strike deals no damage", from: "      weaponTrait: traitKey(raw.weaponTrait),\n      damageMode: \"normal\"", to: "      weaponTrait: traitKey(raw.weaponTrait),\n      damageMode: \"none\"", breaks: "D2" },
  { file: OR, name: "any action may be an answer", from: "filter((a) => ANSWER_ACTIONS.includes(a));", to: "filter(Boolean);", breaks: "D3" },
  { file: OR, name: "strideOnly is not read", from: "    if (raw.strideOnly === true && !stride) continue;", to: "", breaks: "D3" },
  { file: OR, name: "a trait matched anywhere in a word", from: "  return String(traits ?? \"\").split(\",\").some((t) => traitKey(t).split(/\\s+/)[0] === want);", to: "  return traitKey(traits).includes(want);", breaks: "D4" },
  { file: OP, name: "entering reach is never asked", from: "    if (entered.reactors.length) await offerAttacksOfOpportunity(moverToken, entered, \"enterReach\");", to: "", breaks: "D5" },
  { file: OP, name: "the weapon is not required", from: "    if (rule.weaponTrait && !meleeWeaponsWithTrait(enemy.actor, rule.weaponTrait).length) continue;\n    if (!entersReach", to: "    if (!entersReach", breaks: "D5" },
  { file: OP, name: "the Strike takes any weapon", from: "    weapon = fitting[0];", to: "    weapon = bestMeleeWeapon(reactor);", breaks: "D6" },
  { file: MW, name: "the offer is never told of a Stride", from: "{ exemptTokenIds, stride: !armedKey || armedKey === \"stride\" }", to: "{ exemptTokenIds }", breaks: "D7" },
  { file: OP, name: "the other answer costs its AP", from: "{ ...action, apCost: \"0\", name: `${action.name} (${entry.answers.label})` }, { reachExempt: true }", to: "{ ...action, name: `${action.name} (${entry.answers.label})` }, { reachExempt: true }", breaks: "D8" },
  { file: OP, name: "an answer the card never offered is taken", from: "  if (!entry || !(entry.answers?.actions ?? []).includes(actionKey)) return null;", to: "  if (!entry) return null;", breaks: "D8" },
  { file: OP, name: "the other answer keeps the reaction when nothing is rolled", from: "    await returnReaction(reactor);\n    ui.notifications.info(`${reactor.name} kept their reaction — nothing was rolled.`);", to: "    ui.notifications.info(`${reactor.name} kept their reaction — nothing was rolled.`);", breaks: "D8" },
  { file: RAGE, name: "the multiplier is not read", from: "    if (times > fatigueMultiplier) {", to: "    if (times > fatigueMultiplier && false) {", breaks: "E1" },
  { file: RAGE, name: "fatigue is added, not multiplied", from: "  return owed * Math.max(1, Math.trunc(Number(multiplier) || 1));", to: "  return owed + Math.max(1, Math.trunc(Number(multiplier) || 1)) - 1;", breaks: "E2" },
  { file: RAGE, name: "a multiplier below 1 removes fatigue", from: "  return owed * Math.max(1, Math.trunc(Number(multiplier) || 1));", to: "  return owed * Math.trunc(Number(multiplier) || 0);", breaks: "E2" },
  { file: RW, name: "Revoke Rage's end is not multiplied", from: "  fatigue = rageFatigueFor(actor, fatigue);\n", to: "", breaks: "E3" },
  { file: RW, name: "the switched-off rage is not multiplied", from: "  const owed = rageFatigueFor(actor, fatigue === null ? (state.mustRideOut ? 2 : 1) : Number(fatigue));", to: "  const owed = fatigue === null ? (state.mustRideOut ? 2 : 1) : Number(fatigue);", breaks: "E3" },
  { file: APIF, name: "beginRage always Confused", from: "{ degree: String(opts?.degree ?? \"success\"), confused: opts?.confused === true }", to: "{ degree: String(opts?.degree ?? \"success\"), confused: true }", breaks: "E4" },
  { file: CM, name: "a feat's classMagic is not read", from: "    (item?.type === \"ability\" || item?.type === \"feat\") &&", to: "    (item?.type === \"ability\") &&", breaks: "F1" },
  { file: LOG, name: "the repair log is silent", from: "## R-0073", to: "## R-XXXX", breaks: "R1" },
  { file: API, name: "the API reference omits an opening", from: "**`flags.trg-prime.improvisedAsGroup", to: "**`flags.trg-prime.improvisedGroup", breaks: "R2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.127\"", to: "\"version\": \"3.721.19\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.127\"", to: "\"version\": \"3.721.19\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-20: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-20: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-20: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
