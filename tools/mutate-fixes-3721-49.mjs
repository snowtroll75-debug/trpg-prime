#!/usr/bin/env node
/** mutate-fixes-3721-49 — each break of R-0110 (seams D3, D4, E4) must fail verify-fixes-3721-49. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const CM = M("module", "magic", "class-magic.mjs");
const RW = M("module", "magic", "repertoire-workflow.mjs");
const CW = M("module", "magic", "cast-workflow.mjs");
const CG = M("module", "magic", "component-gate.mjs");
const CI = M("module", "charged-items.mjs");
const CIW = M("module", "charged-items-workflow.mjs");
const CS = M("module", "class-skills.mjs");
const CD = M("module", "class-derive.mjs");
const ACT = M("module", "documents", "actor.mjs");
const AW = M("module", "combat", "action-workflow.mjs");
const DP = M("module", "combat", "declared-precision.mjs");
const ATK = M("module", "combat", "attack-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-49.mjs");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const NOTES = M("Reports/release-notes-3.721.49.md");
const APIREF = M("TRG_CORE_API_REFERENCE.md");
const SYS = M("system.json");
const MCP = M("module", "magic", "mind-component.mjs");
const CRW = M("module", "magic", "casting-restriction-workflow.mjs");

const MUTATIONS = [
  { file: CM, name: "High Magic admitted", from: "if (magic.noHighMagic && /", to: "if (false && /", breaks: "E4" },
  { file: CM, name: "the cap counts cantrips", from: "const leveled = known.filter((k) => !k.cantrip);", to: "const leveled = known;", breaks: "E5" },
  { file: CM, name: "the cap off by one", from: "if (!printed.some((t) => count(t) < cap))", to: "if (!printed.some((t) => count(t) <= cap))", breaks: "E5" },
  { file: CM, name: "two traditions must both be under the cap", from: "if (!printed.some((t) => count(t) < cap))", to: "if (!printed.every((t) => count(t) < cap))", breaks: "E6" },
  { file: CM, name: "the 1st-level picks may share a tradition", from: "if (firstPick && magic.distinctFirstPicks) {", to: "if (false) {", breaks: "E7" },
  { file: CM, name: "the cantrips may share a tradition", from: "    if (!magic.distinctCantrips) return \"\";\n", to: "    return \"\";\n", breaks: "E8" },
  { file: CM, name: "a tradition used twice", from: "      if (used.has(t)) continue;\n", to: "", breaks: "E3" },
  { file: CM, name: "the declaration not read", from: "    perTradition: whole(cls.perTradition, 1),", to: "    perTradition: null,", breaks: "E1" },
  { file: CM, name: "every class has no home tradition", from: "    traditionPerSpell: cls.traditionPerSpell === true,", to: "    traditionPerSpell: true,", breaks: "E2" },
  { file: CM, name: "a spell's rule reads the caster", from: "  if (magic?.traditionPerSpell) return printedTraditions(spellTradition).join(\", \");", to: "  if (false) return \"\";", breaks: "T1" },
  { file: CM, name: "cantrips count as the caster's traditions", from: "  return [...new Set(picks.filter((p) => !p.cantrip).flatMap(", to: "  return [...new Set(picks.flatMap(", breaks: "T2" },
  { file: CI, name: "the caster's traditions read as one", from: "  const sameTradition = spellTraditions.some((t) => casterKeys.includes(t))", to: "  const sameTradition = spellTraditions.includes(casterKeys.join(\", \"))", breaks: "T4" },
  { file: CW, name: "a warp reads the home tradition", from: "warpTraditionRefusals(warpMods?.onlyTradition ?? [], actorCastTradition(actor, spellData.tradition))", to: "warpTraditionRefusals(warpMods?.onlyTradition ?? [], system.magic?.tradition ?? \"\")", breaks: "T5" },
  { file: CG, name: "the sheet's waiver reads the home tradition", from: "spellData, actorCastTradition(actor, spellData?.tradition));", to: "spellData, actor?.system?.magic?.tradition ?? \"\");", breaks: "T6" },
  { file: CIW, name: "an item reads the home tradition", from: "    casterTradition: actorCasterTraditions(actor),", to: "    casterTradition: String(system.magic?.tradition ?? \"\"),", breaks: "T7" },
  { file: RW, name: "the picker ignores Eclectic Magic", from: "    !eclecticRefusal(magic, { candidate: { tradition: entry.system?.tradition, traits: entry.system?.traits }, known: held, firstPick }) &&\n", to: "", breaks: "P1" },
  { file: RW, name: "a swap counts the outgoing spell", from: "eligibilityFor(actor, classItem, { firstPick: false, excludeId: outgoing.id })", to: "eligibilityFor(actor, classItem, { firstPick: false })", breaks: "P2" },
  { file: RW, name: "the cantrip picker ignores it", from: "      && !eclecticRefusal(magic, { candidate: { tradition: entry.system?.tradition, traits: entry.system?.traits }, known: held, cantrip: true })\n", to: "", breaks: "P4" },
  { file: CS, name: "\"All\" not read", from: "    if (printed.length === 1 && /^all(\\s+skills)?$/i.test(printed[0])) {", to: "    if (false) {", breaks: "S1" },
  { file: CS, name: "an inactive ability reduces", from: ".filter((item) => (item?.type === \"feat\" || item?.type === \"ability\") && !(item.type === \"ability\" && item.system?.active === false))", to: ".filter((item) => (item?.type === \"feat\" || item?.type === \"ability\"))", breaks: "S3" },
  { file: CS, name: "below the minimum", from: "    const next = Math.max(adj.min, value + adj.value);", to: "    const next = value + adj.value;", breaks: "S4" },
  { file: CS, name: "an exempt skill reduced", from: "    if (adj.exempt.includes(key)) continue;\n", to: "", breaks: "S4" },
  { file: CS, name: "every source reduced", from: "    const own = classAdjusted && String(source.id ?? \"\").startsWith(\"class:\");", to: "    const own = Boolean(classAdjusted);", breaks: "S5" },
  { file: CD, name: "not applied to class skills", from: "    for (const bonus of classSkillBonuses(sources, classBonus, adjusted)) {", to: "    for (const bonus of classSkillBonuses(sources, classBonus)) {", breaks: "S7" },
  { file: ACT, name: "not applied to specialist skills", from: "    if (classAdjustments.length) skill.class = adjustedClassBonus(skill.class, classAdjustments, key).value;\n", to: "", breaks: "S8" },
  { file: AW, name: "\"*\" opens nothing", from: "return list.includes(\"*\") || list.includes(", to: "return list.includes(", breaks: "S9" },
  { file: DP, name: "the dice step every 3", from: "const steps = ranks >= per.from ? 1 + Math.floor((ranks - per.from) / per.every) : 0;", to: "const steps = Math.floor(ranks / 3);", breaks: "D2" },
  { file: DP, name: "no cap on the dice", from: "  return decl.base + Math.min(per.max, steps);", to: "  return decl.base + steps;", breaks: "D2" },
  { file: DP, name: "any range band", from: "  return String(rangeBand ?? \"\").trim().toLowerCase() === \"first\";", to: "  return true;", breaks: "D3" },
  { file: DP, name: "against any target", from: "  if (!targetQualifies) return [];\n", to: "", breaks: "D5" },
  { file: DP, name: "every Strike in a round", from: "    if (decl.oncePerRound && roundKey && used?.[decl.key] === roundKey) continue;\n", to: "", breaks: "D6" },
  { file: DP, name: "an inactive ability declares", from: "    if (c.type === \"ability\" && c.system?.active === false) continue;\n", to: "", breaks: "D1" },
  { file: ATK, name: "the flank never asked", from: "const rogueAsks = hasSneakDice(actor) || declaredPrecisionList.length > 0 ||", to: "const rogueAsks = hasSneakDice(actor) ||", breaks: "D8" },
  { file: ATK, name: "the dice never rolled", from: "precisionDice: precisionDice + compoundPrecision + ambushDice + declaredPrecisionDiceTotal + (riderFold?.precisionDice ?? 0),", to: "precisionDice: precisionDice + compoundPrecision + ambushDice + (riderFold?.precisionDice ?? 0),", breaks: "D10" },
  { file: ATK, name: "the round never burnt", from: "    const burnt = declaredPrecision.filter((p) => p.roundKey);", to: "    const burnt = [];", breaks: "D11" },
  { file: MCP, name: "any tradition passes", from: "printed.some((t) => d.traditions.includes(t))", to: "true", breaks: "M2" },
  { file: MCP, name: "a barred caster passes", from: "if (!hasVerbal || innate || barred) return null;", to: "if (!hasVerbal || innate) return null;", breaks: "M2" },
  { file: MCP, name: "an inactive ability declares", from: "    if (c.type === \"ability\" && c.system?.active === false) continue;\n", to: "", breaks: "M1" },
  { file: CRW, name: "the lockout ignores the Mind component", from: " && !isInnate && !actorMindComponent(actor, spellData, isInnate)) {", to: " && !isInnate) {", breaks: "M3" },
  { file: CRW, name: "Fixated does not bar it", from: "const barred = Boolean(actor?.hasCondition?.(\"fixated\")) || isRaging(actor);", to: "const barred = isRaging(actor);", breaks: "M3" },
  { file: CW, name: "held breath lost anyway", from: "if (spellData?.components?.verbal && !isInnate && !actorMindComponent(actor, spellData, isInnate)) {\n    const { loseAirToEvent }", to: "if (spellData?.components?.verbal && !isInnate) {\n    const { loseAirToEvent }", breaks: "M4" },
  { file: CS, name: "the tooltip ignores the reduction", from: "if (classAdjusted && sources.some(", to: "if (false && sources.some(", breaks: "K1" },
  { file: ACT, name: "the sheet does not pass it", from: "classSkillTooltip(sources, classBonus, tipAdjustments.length ? adjustedClassBonus(classBonus, tipAdjustments, key) : null)", to: "classSkillTooltip(sources, classBonus, null)", breaks: "K2" },
  { file: LOG, name: "no repair log", from: "## R-0110 ", to: "## R-9110 ", breaks: "R1" },
  { file: NOTES, name: "notes silent", edit: (t) => t.replaceAll("classSkillBonusAdjust", "classBonusAdjust"), breaks: "R2" },
  { file: APIREF, name: "reference silent", edit: (t) => t.replaceAll("precisionDice", "precDice"), breaks: "R3" },
  { file: SYS, name: "the version is not raised", from: "\"version\": \"3.721.104\"", to: "\"version\": \"3.721.48\"", breaks: "R4" }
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
    process.stderr.write("mutate-fixes-3721-49: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-49: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-49: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
