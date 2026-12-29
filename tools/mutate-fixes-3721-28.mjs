#!/usr/bin/env node
/**
 * mutate-fixes-3721-28 — can verify-fixes-3721-28 fail? NEW at 3.721.28: the openings firearms need (R-0082).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const RL = M("module", "combat", "reload.mjs");
const RW = M("module", "combat", "reload-workflow.mjs");
const WO = M("module", "combat", "weapon-openings.mjs");
const AM = M("module", "combat", "ammunition.mjs");
const AMW = M("module", "combat", "ammunition-workflow.mjs");
const AW = M("module", "combat", "attack-workflow.mjs");
const HL = M("module", "combat", "hit-location.mjs");
const WE = M("module", "weapon-enhancements.mjs");
const API = M("module", "module-api.mjs");
const WF = M("module", "module-api-workflow.mjs");
const FRW = M("module", "combat", "fumble-riders-workflow.mjs");
const FRR = M("module", "combat", "fumble-riders.mjs");
const REF = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const RN = M("Reports/release-notes-3.721.28.md");
const CL = M("CHANGELOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-28.mjs");

const MUTATIONS = [
  { file: RL, name: "THE DEFECT: a magazine with a Load still takes the flat full round", from: "  return load > 0 ? load : MAGAZINE_RELOAD_AP;", to: "  return MAGAZINE_RELOAD_AP;", breaks: "L1" },
  { file: RL, name: "a weapon with no magazine is given a magazine's cost", from: "  if (extractMagazine(traits) <= 0) return 0;\n  const load", to: "  const load", breaks: "L1" },
  { file: RL, name: "THE DEFECT: a magazine weapon with a Load loads each shot", from: "  return needsReloading(traits) && extractMagazine(traits) <= 0;", to: "  return needsReloading(traits);", breaks: "L2" },
  { file: RL, name: "half the cost is rounded down", from: "  const ap = Math.ceil(full / 2);", to: "  const ap = Math.floor(full / 2);", breaks: "L3" },
  { file: RL, name: "half the rounds are rounded up", from: "  const rounds = Math.max(1, Math.floor(cap / 2));", to: "  const rounds = Math.max(1, Math.ceil(cap / 2));", breaks: "L3" },
  { file: RL, name: "half a reload may put in no round", from: "  const rounds = Math.max(1, Math.floor(cap / 2));", to: "  const rounds = Math.floor(cap / 2);", breaks: "L4" },
  { file: RL, name: "half is offered where it costs no less", from: "  if (ap >= full || have + rounds >= cap) return null;", to: "  if (have + rounds >= cap) return null;", breaks: "L4" },
  { file: RL, name: "half is offered where it would fill the magazine", from: "  if (ap >= full || have + rounds >= cap) return null;", to: "  if (ap >= full) return null;", breaks: "L5" },
  { file: API, name: "a refusal is filed without a function", from: "  if (!k || typeof refuse !== \"function\") { problem(`registerWeaponRefusal:", to: "  if (!k) { problem(`registerWeaponRefusal:", breaks: "U1" },
  { file: API, name: "a refusal is not filed", from: "  registry.weaponRefusals.set(k, refuse);", to: "", breaks: "U1" },
  { file: WO, name: "the reason is not trimmed", from: "    const text = typeof reason === \"string\" ? reason.trim() : \"\";", to: "    const text = typeof reason === \"string\" ? reason : \"\";", breaks: "U2" },
  { file: WO, name: "a non-string is a reason", from: "    const text = typeof reason === \"string\" ? reason.trim() : \"\";", to: "    const text = String(reason ?? \"\").trim();", breaks: "U3" },
  { file: WO, name: "the last reason wins", from: "    if (text) return text;\n  }\n  return null;\n}\n\n/**\n * What the reload puts in", to: "    if (text) last = text;\n  }\n  return last;\n}\n\n/**\n * What the reload puts in", breaks: "U3" },
  { file: WO, name: "a refusal that throws stops the asking", from: "      console.error(`TRG Prime | weapon refusal \"${key}\" failed`, err);\n      continue;", to: "      console.error(`TRG Prime | weapon refusal \"${key}\" failed`, err);\n      return null;", breaks: "U4" },
  { file: API, name: "a reload step is filed without a function", from: "  if (!k || typeof step !== \"function\") { problem(`registerReloadStep:", to: "  if (!k) { problem(`registerReloadStep:", breaks: "S1" },
  { file: WO, name: "a step may raise the rounds", from: "    if (Number.isFinite(n)) out = Math.max(0, Math.min(out, Math.floor(n)));", to: "    if (Number.isFinite(n)) out = Math.max(0, Math.floor(n));", breaks: "S2" },
  { file: WO, name: "a step may take the rounds below nothing", from: "    if (Number.isFinite(n)) out = Math.max(0, Math.min(out, Math.floor(n)));", to: "    if (Number.isFinite(n)) out = Math.min(out, Math.floor(n));", breaks: "S2" },
  { file: WO, name: "blank lines are kept", from: "      if (clean) lines.push(clean);", to: "      lines.push(clean);", breaks: "S3" },
  { file: WO, name: "a step is not told what the one before left", from: "      const answer = await step({ ...ctx, rounds });", to: "      const answer = await step({ ...ctx });", breaks: "S4" },
  { file: WO, name: "a step's answer is dropped", from: "      answers.push(answer);", to: "", breaks: "S4" },
  { file: AM, name: "the loaded stack is not looked for", from: "  return { declared: true, ammo: Array.from(options ?? []).find((item) => item?.id === id) ?? null };", to: "  return { declared: true, ammo: Array.from(options ?? [])[0] ?? null };", breaks: "A1/A2" },
  { file: AM, name: "a blank declaration counts", from: "  if (!id) return { declared: false, ammo: null };", to: "  if (weaponFlags?.loadedAmmunition === undefined) return { declared: false, ammo: null };", breaks: "A3" },
  { file: AM, name: "every round is found again", from: "  return ammoFlags?.noRecovery !== true;", to: "  return true;", breaks: "A4" },
  { file: AMW, name: "THE DEFECT: the loaded stack is not read at the shot", from: "  if (loaded.declared) return loaded.ammo ? { ...none, ammo: loaded.ammo } : { ...none, blocked: true };", to: "", breaks: "A5" },
  { file: AMW, name: "a loaded stack that is gone falls to another", from: "  if (loaded.declared) return loaded.ammo ? { ...none, ammo: loaded.ammo } : { ...none, blocked: true };", to: "  if (loaded.declared && loaded.ammo) return { ...none, ammo: loaded.ammo };", breaks: "A5" },
  { file: AMW, name: "the loaded stack is looked for only among rounds that fit", from: "  const loaded = loadedAmmunitionOf(weapon.flags?.[SYSTEM_ID], carried);", to: "  const loaded = loadedAmmunitionOf(weapon.flags?.[SYSTEM_ID], options);", breaks: "A5" },
  { file: AMW, name: "an empty stack still counts as carried", from: "item?.type === \"ammunition\" && roundsRemaining(item.system) > 0);\n  const loaded", to: "item?.type === \"ammunition\");\n  const loaded", breaks: "A5" },
  { file: AMW, name: "a round not found again is counted for recovery", from: "    if (!isRecoverable(item?.flags?.[SYSTEM_ID])) return;", to: "", breaks: "A6" },
  { file: API, name: "a table with a gap is filed", from: "  if (!k || typeof spec?.applies !== \"function\" || !whole) {", to: "  if (!k || typeof spec?.applies !== \"function\") {", breaks: "T2" },
  { file: API, name: "a table with no test is filed", from: "  if (!k || typeof spec?.applies !== \"function\" || !whole) {", to: "  if (!k || !whole) {", breaks: "T2" },
  { file: API, name: "a blank row counts", from: "row.min >= 1 && row.max >= row.min && row.effect);", to: "row.min >= 1 && row.max >= row.min);", breaks: "T2" },
  { file: API, name: "a table is not filed", from: "  registry.fumbleTables.set(k, Object.freeze({", to: "  registry.reloadSteps.set(k, Object.freeze({", breaks: "T1" },
  { file: API, name: "the table's rows are not frozen", from: "    rows: Object.freeze(rows.map((row) => Object.freeze(row))),", to: "    rows: rows,", breaks: "T7" },
  { file: API, name: "a row's manual mark is lost", from: "manual: row?.manual === true", to: "manual: false", breaks: "T4" },
  { file: API, name: "the roll-twice test is dropped", from: "    rollTwice: typeof spec.rollTwice === \"function\" ? spec.rollTwice : null", to: "    rollTwice: null", breaks: "T5" },
  { file: WO, name: "a table applies to everything", from: "      if (table.applies(weaponSystem ?? {}, ctx) === true) return table;", to: "      return table;", breaks: "T3" },
  { file: WO, name: "a truthy answer is a yes", from: "      if (table.applies(weaponSystem ?? {}, ctx) === true) return table;", to: "      if (table.applies(weaponSystem ?? {}, ctx)) return table;", breaks: "T6" },
  { file: WO, name: "the row is read one off", from: "  return (table?.rows ?? []).find((row) => n >= row.min && n <= row.max) ?? null;", to: "  return (table?.rows ?? []).find((row) => n > row.min && n <= row.max) ?? null;", breaks: "T4" },
  { file: WO, name: "every table rolls twice", from: "    return table.rollTwice(ctx) === true;", to: "    return true;", breaks: "T5" },
  { file: WE, name: "a raise is counted as a cut", from: "      if (fumbleDc > 0) { out.fumbleDcRaise += fumbleDc;", to: "      if (fumbleDc > 0) { out.fumbleDcCut += fumbleDc;", breaks: "E1" },
  { file: WE, name: "a cut is not counted", from: "      if (fumbleDc < 0) { out.fumbleDcCut += -fumbleDc;", to: "      if (fumbleDc < 0) { out.fumbleDcCut += 0;", breaks: "E1" },
  { file: WE, name: "a truthy engagedDisadvantage counts", from: "      if (e.engagedDisadvantage === true && !out.engagedDisadvantage) {", to: "      if (e.engagedDisadvantage && !out.engagedDisadvantage) {", breaks: "E4" },
  { file: WE, name: "the last to say it is named", from: "      if (e.engagedDisadvantage === true && !out.engagedDisadvantage) {", to: "      if (e.engagedDisadvantage === true) {", breaks: "E4" },
  { file: WE, name: "the smallest multiplier holds", from: "      if (Number.isFinite(versus) && versus >= 2 && versus > out.rendingVersusNonRigid) {", to: "      if (Number.isFinite(versus) && versus >= 2 && out.rendingVersusNonRigid === 1) {", breaks: "E5" },
  { file: WE, name: "a multiplier of 1 is taken", from: "      if (Number.isFinite(versus) && versus >= 2 && versus > out.rendingVersusNonRigid) {", to: "      if (Number.isFinite(versus) && versus >= 1 && versus >= out.rendingVersusNonRigid) {", breaks: "E5/E6" },
  { file: WE, name: "the multiplier's label is lost", from: "        out.rendingVersusNonRigidLabel = label;", to: "", breaks: "E5" },
  { file: HL, name: "a helmet makes a jerkin rigid", from: "  const judged = body.length ? body : worn;", to: "  const judged = worn;", breaks: "E7" },
  { file: HL, name: "only the torso is ever read", from: "  const judged = body.length ? body : worn;", to: "  const judged = body;", breaks: "E8" },
  { file: HL, name: "unequipped armour is worn", from: "item?.type === \"armour\" && Boolean(item.system?.equipped));\n  const body", to: "item?.type === \"armour\");\n  const body", breaks: "E8" },
  { file: HL, name: "THE DEFECT: rigid armour is rended as much", from: "  if (times < 2 || !rigidity?.worn || rigidity.rigid) return ar;", to: "  if (times < 2 || !rigidity?.worn) return ar;", breaks: "E9" },
  { file: HL, name: "no armour is rended as much", from: "  if (times < 2 || !rigidity?.worn || rigidity.rigid) return ar;", to: "  if (times < 2 || rigidity?.rigid) return ar;", breaks: "E9" },
  { file: WO, name: "advantage and disadvantage do not cancel", from: "  if (advantage && !disadvantage) return \"advantage\";", to: "  if (advantage) return \"advantage\";", breaks: "E10" },
  { file: WO, name: "disadvantage is never the start", from: "  if (disadvantage && !advantage) return \"disadvantage\";", to: "", breaks: "E10" },
  { file: AW, name: "THE DEFECT: a Strike does not ask the refusals", from: "  if (refusedUse) {\n    ui.notifications.warn(refusedUse);\n    return null;\n  }", to: "  if (refusedUse) {\n    ui.notifications.warn(refusedUse);\n  }", breaks: "W1" },
  { file: AW, name: "a magazine weapon must be loaded shot by shot", from: "  if (!shotPaid && loadsEachShot(weapon.system.traits) && !weapon.system.loaded) {", to: "  if (!shotPaid && needsReloading(weapon.system.traits) && !weapon.system.loaded) {", breaks: "W2" },
  { file: AW, name: "a round spent is not announced", from: "    Hooks.callAll(\"trgPrimeAmmunitionSpent\", { actor, weapon, ammunition: ammo, remaining: ammoRemaining });\n", to: "", breaks: "W3" },
  { file: AW, name: "a paid shot reports a count it does not have", from: "    spent.push(shotPaid ? \"— the same shot.\" : `— <strong>${ammoRemaining}</strong> left.`);", to: "    spent.push(`— <strong>${ammoRemaining}</strong> left.`);", breaks: "W3b" },
  { file: AW, name: "a paid shot provokes a second time", from: "  if (!shotPaid && isRanged && !isReaction && game.combat?.started && rangedStrikeProvokes(", to: "  if (isRanged && !isReaction && game.combat?.started && rangedStrikeProvokes(", breaks: "W3b" },
  { file: AW, name: "a paid shot spends its round again", from: "  if (ammo && !shotPaid) {", to: "  if (ammo) {", breaks: "W3" },
  { file: AW, name: "a paid shot empties the magazine again", from: "  if (magazineCapacity > 0 && !shotPaid) {", to: "  if (magazineCapacity > 0) {", breaks: "W3" },
  { file: AMW, name: "a paid shot is asked for ammunition", from: "  if (preset) return { ...none, ammo: preset };", to: "", breaks: "W3" },
  { file: AW, name: "the round already spent is not handed to the choice", from: "{ skipPrompt: skipDialog(event), preset: presetAmmunition });", to: "{ skipPrompt: skipDialog(event) });", breaks: "W3" },
  { file: AW, name: "fired engaged does not reach the check", from: "    ...(firedEngagedLabel ? { bias: startingBias(Boolean(conditionTerms?.advantage) || Boolean(riderFold?.advantage), true) ?? undefined } : {}),\n", to: "", breaks: "W4" },
  { file: AW, name: "fired engaged overrides advantage", from: "{ bias: startingBias(Boolean(conditionTerms?.advantage) || Boolean(riderFold?.advantage), true) ?? undefined }", to: "{ bias: \"disadvantage\" }", breaks: "W4" },
  { file: AW, name: "fired engaged is not marked", from: "    if (attackerEngaged && strikeEnhancement.engagedDisadvantage) firedEngagedLabel = strikeEnhancement.engagedDisadvantage;", to: "", breaks: "W4" },
  { file: AW, name: "the raise does not reach the fumble check", from: "Math.floor(Number(swung.fumbleDC ?? 5)) + enhancedFumble.fumbleDcRaise, {", to: "Math.floor(Number(swung.fumbleDC ?? 5)), {", breaks: "W5" },
  { file: AW, name: "the cut does not reach the fumble check", from: "    floored: masteryReduction + balancedReduction + enhancedFumble.fumbleDcCut", to: "    floored: masteryReduction + balancedReduction", breaks: "W5" },
  { file: AW, name: "THE DEFECT: a fumble is rolled on the core table", from: "  const moduleTable = moduleFumbleTableFor(weapon?.system ?? null, { thrown: category === \"thrown\", weapon, actor });", to: "  const moduleTable = null;", breaks: "W6" },
  { file: AW, name: "the lower of two rolls is kept", from: "    rolled = Math.max(roll.total, second.total);", to: "    rolled = Math.min(roll.total, second.total);", breaks: "W6" },
  { file: AW, name: "a manual row is read", from: "  if (printed.manual === true) {\n    await postCard(actor, \"Fumble!\", lines, rolls);\n    return printed;\n  }", to: "  if (printed.manual === true) {\n    await postCard(actor, \"Fumble!\", lines, rolls);\n  }", breaks: "W7" },
  { file: AW, name: "the wording to read is ignored", from: "  const row = typeof printed.reads === \"string\" && printed.reads.trim() ? { ...printed, effect: printed.reads.trim() } : printed;", to: "  const row = printed;", breaks: "T10" },
  { file: AW, name: "the card shows the wording read", from: "${printed.name}.</strong> ` : \"\"}${printed.effect}</em>`)", to: "${printed.name}.</strong> ` : \"\"}${(printed.reads ?? printed.effect)}</em>`)", breaks: "T10" },
  { file: FRW, name: "THE DEFECT: the ally is always looked for within six increments", from: "    const rangeFeet = allyRangeFeet(attackRangeFeet(actor, weapon), weapon?.system, row);", to: "    const rangeFeet = attackRangeFeet(actor, weapon);", breaks: "T11" },
  { file: FRR, name: "a row with no range of its own is cut to one increment", from: "  if (!Number.isFinite(n) || n < 1 || increment <= 0 ||", to: "  if (increment <= 0 ||", breaks: "T11" },
  { file: FRR, name: "a melee weapon is given a range increment's reach", from: " || (mode !== \"missile\" && mode !== \"thrown\")) return feet;", to: ") return feet;", breaks: "T11" },
  { file: FRR, name: "the increments are not used", from: "  return increment * n;", to: "  return increment;", breaks: "T11" },
  { file: AW, name: "half damage is not handed to the damage step", from: "      halfDamage: Boolean(halfDamage),\n", to: "", breaks: "W17" },
  { file: AW, name: "half damage is not halved", from: "  if (halfDamage) total = Math.ceil(total / 2);", to: "  if (halfDamage) total = total;", breaks: "W17" },
  { file: AW, name: "half damage is rounded down", from: "  if (halfDamage) total = Math.ceil(total / 2);", to: "  if (halfDamage) total = Math.floor(total / 2);", breaks: "W17" },
  { file: AW, name: "the card does not say half damage", from: "${halfDamage ? \", half damage\" : \"\"}", to: "", breaks: "W17" },
  { file: AW, name: "Chaos reads the core table", from: "  const row = (moduleTable ? moduleFumbleRow(moduleTable, roll.total) : null) ?? lookupTableRow(FUMBLE_TABLES[category], roll.total);", to: "  const row = lookupTableRow(FUMBLE_TABLES[category], roll.total);", breaks: "W8" },
  { file: AW, name: "the worn pool keeps the plain value", from: "    const rendedDr = drAfterRendingAndPenetrating(dr, armourAr, penetrating);", to: "    const rendedDr = drAfterRendingAndPenetrating(dr, arValue, penetrating);", breaks: "W9" },
  { file: RW, name: "THE DEFECT: a reload does not ask the refusals", from: "  if (refused) {\n    ui.notifications.warn(refused);\n    return null;\n  }", to: "  if (refused) {\n    ui.notifications.warn(refused);\n  }", breaks: "W10" },
  { file: RW, name: "a magazine always takes the full round", from: "  const printedCost = magazineReloadAp(weaponData.traits) || MAGAZINE_RELOAD_AP;", to: "  const printedCost = MAGAZINE_RELOAD_AP;", breaks: "W11" },
  { file: RW, name: "a module's reduction does not reach a magazine", from: "  const fullCost = ownLoad ? enhancedLoad(printedCost, weaponEnhancementsFor(weapon, actor).reloadReduction) : printedCost;", to: "  const fullCost = printedCost;", breaks: "W11" },
  { file: RW, name: "the Repeater's full round is reduced too", from: "  const fullCost = ownLoad ? enhancedLoad(", to: "  const fullCost = true ? enhancedLoad(", breaks: "W11" },
  { file: RW, name: "half is offered on every weapon", from: "weapon.getFlag?.(SYSTEM_ID, \"partialReload\") === true ? halfReload(printedCost, capacity, held) : null;", to: "true ? halfReload(printedCost, capacity, held) : null;", breaks: "W12" },
  { file: RW, name: "half is offered where a reduced full reload costs no more", from: "  const halfOption = halfPrinted && halfPrinted.ap < fullCost ? halfPrinted : null;", to: "  const halfOption = halfPrinted;", breaks: "W12" },
  { file: RW, name: "half fills the magazine", from: "  const target = half ? Math.min(capacity, held + halfOption.rounds) : capacity;", to: "  const target = capacity;", breaks: "W12" },
  { file: RW, name: "the magazine ignores what went in", from: "  if (result.complete) updates[\"system.magazine\"] = now;", to: "  if (result.complete) updates[\"system.magazine\"] = target;", breaks: "W13" },
  { file: RW, name: "a Load weapon is loaded with nothing", from: "  const nowLoaded = result.complete && put.rounds > 0;", to: "  const nowLoaded = result.complete;", breaks: "W14" },
  { file: RW, name: "a magazine's reload is not announced", from: "  if (result.complete && put.rounds > 0) Hooks.callAll(\"trgPrimeWeaponReloaded\", { actor, weapon, rounds: put.rounds, capacity });", to: "", breaks: "W15" },
  { file: RW, name: "a Load weapon's reload is not announced", from: "  if (nowLoaded) Hooks.callAll(\"trgPrimeWeaponReloaded\", { actor, weapon, rounds: 1, capacity: 1 });", to: "", breaks: "W15" },
  { file: WF, name: "a module cannot reach the fumble table register", from: "    registerFumbleTable: (key, spec, moduleId) => registerFumbleTable(key, spec, moduleId),\n", to: "", breaks: "W16" },
  { file: WF, name: "a module cannot reach the refusal register", from: "    registerWeaponRefusal: (key, refuse, moduleId) => registerWeaponRefusal(key, refuse, moduleId),\n", to: "", breaks: "W16" },
  { file: REF, name: "the API reference has no heading", from: "## Added in 3.721.28", to: "## Added later", breaks: "D1" },
  { file: REF, name: "the API reference does not name the paid shot", from: "{ presetAmmunition })`**", to: "{ options })`**", breaks: "D1" },
  { file: LOG, name: "the repair log has no entry", from: "## R-0082 \u2014 Openings for firearms", to: "## Openings for firearms", breaks: "D2" },
  { file: RN, name: "the release notes do not name the table register", from: "`registerFumbleTable(key, { label, applies, rows, rollTwice })`. A confirmed", to: "A register. A confirmed", breaks: "D3" },
  { file: CL, name: "the changelog has no entry", from: "## 3.721.28 \u2014 7 December 2026", to: "## Later", breaks: "D3" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.119\"", to: "\"version\": \"3.721.27\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.119\"", to: "\"version\": \"3.721.27\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-28: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-28: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-28: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
