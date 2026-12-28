#!/usr/bin/env node
/**
 * mutate-fixes-3721-10 — can verify-fixes-3721-10 fail? NEW at 3.721.10: three seams for Echoes of Steel's Warmage (R-0063).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const RP = M("module", "magic", "repertoire.mjs");
const RW = M("module", "magic", "repertoire-workflow.mjs");
const CC = M("module", "magic", "class-casting.mjs");
const CW = M("module", "magic", "cast-workflow.mjs");
const CD = M("module", "magic", "casting-dc.mjs");
const SOF = M("module", "combat", "strike-secondary-offer.mjs");
const MA = M("module", "module-api.mjs");
const MAW = M("module", "module-api-workflow.mjs");
const AT = M("module", "combat", "attack-workflow.mjs");
const API = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-10.mjs");

const MUTATIONS = [
  { file: RP, name: "the class's schools are not read", from: "  const raw = actor?.flags?.[SYSTEM_ID]?.repertoire?.traitsAny ?? classItem?.flags?.[SYSTEM_ID]?.repertoire?.traitsAny;", to: "  const raw = null;", breaks: "A1" },
  { file: RP, name: "the class is read over the actor", from: "  const raw = actor?.flags?.[SYSTEM_ID]?.repertoire?.traitsAny ?? classItem?.flags?.[SYSTEM_ID]?.repertoire?.traitsAny;", to: "  const raw = classItem?.flags?.[SYSTEM_ID]?.repertoire?.traitsAny ?? actor?.flags?.[SYSTEM_ID]?.repertoire?.traitsAny;", breaks: "A4" },
  { file: RP, name: "an empty list closes every pick", from: "  return list.length ? Array.from(new Set(list)) : null;", to: "  return Array.from(new Set(list));", breaks: "A2" },
  { file: RP, name: "duplicates are kept", from: "  return list.length ? Array.from(new Set(list)) : null;", to: "  return list.length ? list : null;", breaks: "A3" },
  { file: RP, name: "case matters", from: "    .map((t) => String(t ?? \"\").trim().toLowerCase())\n    .filter(Boolean);\n  return list.length", to: "    .map((t) => String(t ?? \"\").trim())\n    .filter(Boolean);\n  return list.length", breaks: "A1" },
  { file: RP, name: "a trait matches by substring", from: "  return rule.some((t) => own.includes(t));", to: "  return rule.some((t) => own.some((o) => o.includes(t)));", breaks: "A5" },
  { file: RP, name: "no rule shuts everything", from: "  if (!Array.isArray(rule) || !rule.length) return true;", to: "  if (!Array.isArray(rule) || !rule.length) return false;", breaks: "A5" },
  { file: RP, name: "the pick ignores the schools", from: "  if (!spellHasAnyTrait(spell?.traits, traitsAny)) return false;\n", to: "", breaks: "A6" },
  { file: RP, name: "the title is silent", from: "  return `of the ${list} school`;", to: "  return \"\";", breaks: "A9" },
  { file: RP, name: "the title joins with and", from: "names.length > 1 ? `${names.slice(0, -1).join(\", \")} or ${names.at(-1)}`", to: "names.length > 1 ? `${names.slice(0, -1).join(\", \")} and ${names.at(-1)}`", breaks: "A9" },
  { file: RW, name: "the class's pick ignores the limit", from: "  // NAMED SCHOOLS ONLY (3.721.10, D26; the Warmage). See repertoireTraitRule.\n  const traitsAny = repertoireTraitRule(classItem, actor);", to: "  const traitsAny = null;", breaks: "A10" },
  { file: RW, name: "a track ignores the limit", from: "  const traitsAny = repertoireTraitRule(classItem, actor);\n  return (entry) =>\n    !alreadyKnownSpell(known, entry) &&\n    traditionAllowed(", to: "  const traitsAny = null;\n  return (entry) =>\n    !alreadyKnownSpell(known, entry) &&\n    traditionAllowed(", breaks: "A11" },
  { file: RW, name: "the spell's traits are not handed over", from: "        specialist: entry.system?.specialist,\n        traits: entry.system?.traits\n      },\n      { tradition: \"\", category, firstPick, casterLevel, traitsAny }\n    );\n}\n\nfunction describeFilter", to: "        specialist: entry.system?.specialist\n      },\n      { tradition: \"\", category, firstPick, casterLevel, traitsAny }\n    );\n}\n\nfunction describeFilter", breaks: "A12" },
  { file: RW, name: "the swap's index has no traits", from: "    fields: [\"system.tradition\", \"system.category\", \"system.ppCost\", \"system.specialist\", \"system.traits\"],\n    filter: outgoingTrack ?", to: "    fields: [\"system.tradition\", \"system.category\", \"system.ppCost\", \"system.specialist\"],\n    filter: outgoingTrack ?", breaks: "A13" },
  { file: RW, name: "the pick's index has no traits", from: "    fields: [\"system.tradition\", \"system.category\", \"system.ppCost\", \"system.specialist\", \"system.traits\"],\n    filter: track ? trackEligibilityFor", to: "    fields: [\"system.tradition\", \"system.category\", \"system.ppCost\", \"system.specialist\"],\n    filter: track ? trackEligibilityFor", breaks: "A13" },
  { file: RW, name: "the pick's words leave the schools out", from: "spell${rule === \"any\" ? \" of any tradition\" : \"\"}${schools ? ` ${schools}` : \"\"}`;", to: "spell${rule === \"any\" ? \" of any tradition\" : \"\"}`;", breaks: "A14" },
  { file: CC, name: "a disabled carrier still declares", from: "    if (!carrier || carrier.disabled) continue;", to: "    if (!carrier) continue;", breaks: "B2" },
  { file: CC, name: "a class-less declaration is read", from: "      if (!cls) continue;\n", to: "", breaks: "B2" },
  { file: CC, name: "any word is a tier", from: "        .map(lower).filter((t) => TIERS.includes(t));", to: "        .map(lower);", breaks: "B2" },
  { file: CC, name: "the focus is never needed", from: "        defensiveNeedsFocus: entry.defensiveNeedsFocus === true", to: "        defensiveNeedsFocus: false", breaks: "B1" },
  { file: CC, name: "an innate spell counts", from: "  if (system.innate) return false;\n", to: "", breaks: "B6" },
  { file: CC, name: "any grant of the class counts", from: "  if (flags.repertoirePick && lower(flags.grantedBy?.sourceName) === cls) return true;", to: "  if (lower(flags.grantedBy?.sourceName) === cls) return true;", breaks: "B6" },
  { file: CC, name: "another class's pick counts", from: "  if (flags.repertoirePick && lower(flags.grantedBy?.sourceName) === cls) return true;", to: "  if (flags.repertoirePick) return true;", breaks: "B4" },
  { file: CC, name: "a specialist of any class counts", from: "    if (classes.includes(cls)) return true;", to: "    if (classes.length) return true;", breaks: "B5" },
  { file: CC, name: "a specialist of two classes is missed", from: "    const classes = String(system.specialistClass ?? \"\").split(/[,;/]/).map(lower).filter(Boolean);", to: "    const classes = [lower(system.specialistClass)];", breaks: "B5" },
  { file: CC, name: "any spell is the class's", from: "  if (!classSpell || !cls) return none;", to: "  if (!cls) return none;", breaks: "B9" },
  { file: CC, name: "another class's rule applies", from: "  const mine = Array.from(declarations ?? []).filter((d) => d?.class === cls);", to: "  const mine = Array.from(declarations ?? []);", breaks: "B9" },
  { file: CC, name: "the focus is not asked", from: "(!d.defensiveNeedsFocus || focusInHand)", to: "(true)", breaks: "B8" },
  { file: CC, name: "the dearer price wins", from: "      if (!defensive || d.defensiveDcAdd < defensive.dcAdd) defensive", to: "      if (!defensive || d.defensiveDcAdd > defensive.dcAdd) defensive", breaks: "B10" },
  { file: CC, name: "tiers do not join", from: "      for (const t of d.armourAllowed) armour.add(t);", to: "      armour.clear(); for (const t of d.armourAllowed) armour.add(t);", breaks: "B10" },
  { file: CC, name: "an Other piece has no tier", from: "  if (category === \"other\") {", to: "  if (category === \"never\") {", breaks: "B11" },
  { file: CC, name: "the allowed pieces still penalise", from: "  return Array.from(pieces ?? []).filter((p) => !allowed.has(armourPieceTier(p, otherTiers)));", to: "  return Array.from(pieces ?? []);", breaks: "B12" },
  { file: CC, name: "the dearer of two prices", from: "  return Number(b.dcAdd) < Number(a.dcAdd) ? b : a;", to: "  return Number(b.dcAdd) > Number(a.dcAdd) ? b : a;", breaks: "B13" },
  { file: CW, name: "an item cast takes the class's rules", from: "    classSpell: !isItemCast && isClassSpell(spell, castClassName),", to: "    classSpell: isClassSpell(spell, castClassName),", breaks: "B14" },
  { file: CW, name: "the focus is assumed in hand", from: "    focusInHand: Boolean(system.magic?.focusCasting && system.magic?.focusReady)\n  });\n  const { OTHER", to: "    focusInHand: true\n  });\n  const { OTHER", breaks: "B14" },
  { file: CW, name: "the excused pieces still penalise", from: "    : classAllowedArmourItems.map((item) => item.system);", to: "    : equippedArmour;", breaks: "B15" },
  { file: CW, name: "Transcend Armour sees the excused pieces", from: "    ? classAllowedArmourItems\n      .filter((item) => !isProficientWith", to: "    ? equippedArmourItems\n      .filter((item) => !isProficientWith", breaks: "B15" },
  { file: CW, name: "the cheaper price without casting defensively", from: "defensive && classCast.defensive ? { label:", to: "classCast.defensive ? { label:", breaks: "B17" },
  { file: CW, name: "the +5 is added as well", from: "    defensive: defensive && !castDefensivePrice,", to: "    defensive,", breaks: "B17" },
  { file: CW, name: "the card is silent on the armour", from: "armourExcused: !highMagicArmour && classAllowedArmourItems.length < equippedArmourItems.length", to: "armourExcused: false && classAllowedArmourItems.length < equippedArmourItems.length", breaks: "B18" },
  { file: CW, name: "the prompt always says +5", from: "    if (rules.defensive && rules.defensive.dcAdd < 5) defensivePrice =", to: "    if (false) defensivePrice =", breaks: "B19" },
  { file: CD, name: "the excused armour is not said", from: "  if (String(armourExcused ?? \"\").trim()) parts.push({ label: String(armourExcused).trim(), value: 0 });\n", to: "", breaks: "B20" },
  { file: SOF, name: "a bad dice string passes", from: "    if (!DICE.test(dice) || !TYPE.test(type) || /^0d/i.test(dice)) continue;", to: "    if (!TYPE.test(type)) continue;", breaks: "C1" },
  { file: SOF, name: "no dice is a packet", from: "    if (!DICE.test(dice) || !TYPE.test(type) || /^0d/i.test(dice)) continue;", to: "    if (!DICE.test(dice) || !TYPE.test(type)) continue;", breaks: "C1" },
  { file: SOF, name: "every packet is mundane", from: "mundane: row?.mundane === true, offered: true", to: "mundane: true, offered: true", breaks: "C1" },
  { file: SOF, name: "the type keeps its case", from: "    const type = String(row?.type ?? \"\").trim().toLowerCase();", to: "    const type = String(row?.type ?? \"\").trim();", breaks: "C1" },
  { file: SOF, name: "asked with no damage taken", from: "  return Number(taken) > 0 && damageCase !== \"stasis\";", to: "  return damageCase !== \"stasis\";", breaks: "C3" },
  { file: SOF, name: "asked of a creature in stasis", from: "  return Number(taken) > 0 && damageCase !== \"stasis\";", to: "  return Number(taken) > 0;", breaks: "C3" },
  { file: MA, name: "the register takes anything", from: "  if (!k || typeof offer !== \"function\") { problem(`registerStrikeSecondaryOffer:", to: "  if (!k) { problem(`registerStrikeSecondaryOffer:", breaks: "C4" },
  { file: MAW, name: "modules cannot reach it", from: "    registerStrikeSecondaryOffer: (key, offer, moduleId) => registerStrikeSecondaryOffer(key, offer, moduleId),\n", to: "", breaks: "C5" },
  { file: AT, name: "the offer is asked before the damage lands", from: "    const offeredPackets = [];\n    {", to: "    const offeredPackets = [];\n    if (false) {", breaks: "C6" },
  { file: AT, name: "its packets never reach the loop", from: "...enhancementPackets, ...offeredPackets\n    ]) {", to: "...enhancementPackets\n    ]) {", breaks: "C6" },
  { file: AT, name: "asked on a flat replacement", from: "      if (!replacingFlat && strikeOffersAsked(", to: "      if (strikeOffersAsked(", breaks: "C7" },
  { file: AT, name: "a failing offer stops the Strike", from: "          } catch (err) {\n            console.error(`TRG Prime | strike secondary offer \"${key}\" failed`, err);\n          }", to: "          } finally {\n          }", breaks: "C7" },
  { file: AT, name: "the line is dropped", from: "            if (answer?.line) lines.push(line(String(answer.line)));\n", to: "", breaks: "C7" },
  { file: API, name: "the API reference is silent", from: "## Added in 3.721.10", to: "## Added later", breaks: "F1" },
  { file: LOG, name: "the repair is not logged", from: "## R-0063 — Three seams", to: "## Three seams", breaks: "F2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.108\"", to: "\"version\": \"3.721.9\"", breaks: "Z" },
  { file: PJ, name: "package.json is left behind", from: "\"version\": \"3.721.108\"", to: "\"version\": \"3.721.9\"", breaks: "Z" }
].filter((m) => !m.skip);


function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([RP, RW, CC, CW, CD, SOF, MA, MAW, AT, API, LOG, SJ, PJ, CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-10: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-10: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-10: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
