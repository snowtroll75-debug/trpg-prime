#!/usr/bin/env node
/**
 * mutate-fixes-3721-26 — can verify-fixes-3721-26 fail? NEW at 3.721.26: gear a table prints (R-0079).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const API = M("module", "module-api.mjs");
const IQ = M("module", "item-quality.mjs");
const IT = M("module", "items.mjs");
const SB = M("module", "combat", "shield-bash.mjs");
const ACT = M("module", "combat", "action-workflow.mjs");
const AW = M("module", "combat", "attack-workflow.mjs");
const REF = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const RN = M("Reports/release-notes-3.721.26.md");
const CL = M("CHANGELOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-26.mjs");

const MUTATIONS = [
  { file: IQ, name: "typed DR keeps a zero or negative figure", from: "    if (key && Number.isFinite(n) && n > 0) out[key] = n;", to: "    if (key && Number.isFinite(n)) out[key] = n;", breaks: "D1" },
  { file: IQ, name: "typed DR keeps the key's case", from: "    const key = String(type ?? \"\").trim().toLowerCase();\n    const n = Math.trunc(Number(value));", to: "    const key = String(type ?? \"\").trim();\n    const n = Math.trunc(Number(value));", breaks: "D1" },
  { file: IQ, name: "typed DR keeps a fraction", from: "    const n = Math.trunc(Number(value));\n    if (key && Number.isFinite(n) && n > 0) out[key] = n;", to: "    const n = Number(value);\n    if (key && Number.isFinite(n) && n > 0) out[key] = n;", breaks: "D1" },
  { file: IQ, name: "typed DR reads an array", from: "  if (!raw || typeof raw !== \"object\" || Array.isArray(raw)) return out;", to: "  if (!raw || typeof raw !== \"object\") return out;", breaks: "D2" },
  { file: IT, name: "an armour's own typed DR is not read", from: "  const typedBonus = (damageType ? (mods.drByType[damageType] ?? 0) : 0) + own;", to: "  const typedBonus = (damageType ? (mods.drByType[damageType] ?? 0) : 0);", breaks: "D3" },
  { file: IT, name: "an armour's own typed DR counts against every type", from: "  const own = damageType ? (typedDR(item.flags?.[\"trg-prime\"]?.drByType)[String(damageType).trim().toLowerCase()] ?? 0) : 0;", to: "  const own = damageType ? Object.values(typedDR(item.flags?.[\"trg-prime\"]?.drByType)).reduce((a, b) => a + b, 0) : 0;", breaks: "D3" },
  { file: IT, name: "an armour's own typed DR joins its plain DR", from: "  const own = damageType ? (typedDR(item.flags?.[\"trg-prime\"]?.drByType)[String(damageType).trim().toLowerCase()] ?? 0) : 0;", to: "  const own = Object.values(typedDR(item.flags?.[\"trg-prime\"]?.drByType))[0] ?? 0;", breaks: "D3" },
  { file: IT, name: "the damage type's case is not folded", from: "[String(damageType).trim().toLowerCase()] ?? 0) : 0;", to: "[String(damageType)] ?? 0) : 0;", breaks: "D5" },
  { file: IT, name: "the item's typed DR replaces the others", from: "  const typedBonus = (damageType ? (mods.drByType[damageType] ?? 0) : 0) + own;", to: "  const typedBonus = own || (damageType ? (mods.drByType[damageType] ?? 0) : 0);", breaks: "D6" },
  { file: IQ, name: "a material's typed DR is not read", from: "    for (const [type, value] of Object.entries(typedDR(mat.armourDrByType))) {", to: "    for (const [type, value] of Object.entries(typedDR(null))) {", breaks: "D7" },
  { file: IQ, name: "a material's typed DR joins plain DR", from: "      modifiers.drByType[type] = (modifiers.drByType[type] ?? 0) + value;\n    }\n    if (mat.armourSpeedPenaltyReduction) {", to: "      modifiers.drBonus += value;\n    }\n    if (mat.armourSpeedPenaltyReduction) {", breaks: "D7" },
  { file: IQ, name: "the shield multiplier is not read", from: "    if (Number(mat.shieldHpMultiplier) > 0) modifiers.hpMultiplier *= Number(mat.shieldHpMultiplier);", to: "", breaks: "H1" },
  { file: IQ, name: "the shield multiplier is added, not multiplied", from: "    if (Number(mat.shieldHpMultiplier) > 0) modifiers.hpMultiplier *= Number(mat.shieldHpMultiplier);", to: "    if (Number(mat.shieldHpMultiplier) > 0) modifiers.hpMultiplier += Number(mat.shieldHpMultiplier) - 1;", breaks: "H3" },
  { file: IQ, name: "the shield multiplier reaches armour", from: "    if (mat.hpMultiplier) modifiers.hpMultiplier *= mat.hpMultiplier;\n    if (mat.hpPercent) modifiers.hpPercent += mat.hpPercent;", to: "    if (mat.hpMultiplier || mat.shieldHpMultiplier) modifiers.hpMultiplier *= (mat.hpMultiplier || mat.shieldHpMultiplier);\n    if (mat.hpPercent) modifiers.hpPercent += mat.hpPercent;", breaks: "H2" },
  { file: IQ, name: "the material's AR is always 1", from: "  return Number.isFinite(n) && n > 0 ? n : 0;\n}\n\nexport function computeArmourModifiers", to: "  return 1;\n}\n\nexport function computeArmourModifiers", breaks: "A1" },
  { file: IQ, name: "a negative AR is taken", from: "  return Number.isFinite(n) && n > 0 ? n : 0;\n}\n\nexport function computeArmourModifiers", to: "  return Number.isFinite(n) ? n : 0;\n}\n\nexport function computeArmourModifiers", breaks: "A2" },
  { file: IQ, name: "the material's AR is read from another property", from: "  const n = Math.trunc(Number(materialOf(materialKey)?.weaponArmourRending));", to: "  const n = Math.trunc(Number(materialOf(materialKey)?.levelDelta));", breaks: "A1" },
  { file: AW, name: "a Strike does not add the material's AR", from: "\"standard\") + materialArmourRending(weaponData.material),", to: "\"standard\"),", breaks: "A3" },
  { file: AW, name: "the material's AR is scaled by quality", from: "      armourRendingValue(weaponData.traits, weaponData.quality || \"standard\") + materialArmourRending(weaponData.material),", to: "      armourRendingValue(weaponData.traits + `, AR ${materialArmourRending(weaponData.material)}`, weaponData.quality || \"standard\") + materialArmourRending(weaponData.material),", breaks: "A3" },
  { file: SB, name: "a declared type is not offered", from: "  if (versatileType) types.push(versatileType);", to: "", breaks: "V2" },
  { file: SB, name: "any word is a damage type", from: "  const versatileType = [\"bludgeoning\", \"piercing\", \"slashing\"].includes(extra) && !types.includes(extra) ? extra : \"\";", to: "  const versatileType = extra && !types.includes(extra) ? extra : \"\";", breaks: "V3" },
  { file: SB, name: "the shield's own type is offered twice", from: "  const versatileType = [\"bludgeoning\", \"piercing\", \"slashing\"].includes(extra) && !types.includes(extra) ? extra : \"\";", to: "  const versatileType = [\"bludgeoning\", \"piercing\", \"slashing\"].includes(extra) ? extra : \"\";", breaks: "V3/V4" },
  { file: SB, name: "the declared type's case is kept", from: "  const extra = String(versatile ?? \"\").trim().toLowerCase();", to: "  const extra = String(versatile ?? \"\").trim();", breaks: "V2" },
  { file: SB, name: "the declared type replaces the shield's own", from: "  if (versatileType) types.push(versatileType);", to: "  if (versatileType) types.splice(0, types.length, versatileType);", breaks: "V2" },
  { file: SB, name: "the profile does not say it is versatile", from: "  return { damage, types, boss, spikes, versatile: versatileType };", to: "  return { damage, types, boss, spikes, versatile: \"\" };", breaks: "V1/V2" },
  { file: SB, name: "the roll does not read the shield's flag", from: "  const profile = shieldBashProfile(shield.system, { versatile: shield.flags?.[\"trg-prime\"]?.bashVersatile });", to: "  const profile = shieldBashProfile(shield.system);", breaks: "V6" },
  { file: SB, name: "the roll does not hand the choice on", from: "  return { total: roll.total, formula, roll, types: profile.types, spikes: profile.spikes, versatile: profile.versatile };", to: "  return { total: roll.total, formula, roll, types: profile.types };", breaks: "V6" },
  { file: ACT, name: "the card always says Spikes", from: "          const why = damageResult.versatile && !damageResult.spikes ? bashShield.name : \"Spikes\";", to: "          const why = \"Spikes\";", breaks: "V7" },
  { file: ACT, name: "the card drops the reason", from: "            lines.push(line(`<em>${why}: choose ${damageResult.types.join(\" or \")} damage (Versatile).</em>`));", to: "            lines.push(line(`<em>Choose ${damageResult.types.join(\" or \")} damage (Versatile).</em>`));", breaks: "V7" },
  { file: LOG, name: "the repair log does not record it", from: "## R-0079 \u2014 Gear a table prints", to: "## R-0079", breaks: "R1" },
  { file: REF, name: "the API reference has no section for it", from: "## Added in 3.721.26", to: "## Added later", breaks: "R2" },
  { file: REF, name: "the API reference omits the shield's flag", from: "`flags.trg-prime.bashVersatile = \"slashing\"`", to: "a flag", breaks: "R2" },
  { file: API, name: "the register's comment omits a property", from: " * (a shield's HP alone), weaponArmourRending (added to the weapon's AR) \u2014", to: " * (a shield's HP alone) \u2014", breaks: "R3" },
  { file: RN, name: "the release notes omit the shield multiplier", from: "`shieldHpMultiplier: 2` is read for shields only.", to: "A new property is read for shields only.", breaks: "R4" },
  { file: CL, name: "the changelog has no entry", from: "## 3.721.26 \u2014 7 December 2026: gear a table prints", to: "## Later", breaks: "R4" },
  { file: IQ, name: "a core material declares one", from: "  adamantine: {\n    label: \"Adamantine\",", to: "  adamantine: {\n    weaponArmourRending: 1,\n    label: \"Adamantine\",", breaks: "R5/A1" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.103\"", to: "\"version\": \"3.721.25\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.103\"", to: "\"version\": \"3.721.25\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-26: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-26: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-26: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
