#!/usr/bin/env node
/**
 * mutate-fixes-3721-27 — can verify-fixes-3721-27 fail? NEW at 3.721.27: a weapon in more than one group (R-0080);
 * a material's weight on a weapon (R-0081).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const WG = M("module", "weapon-groups.mjs");
const CO = M("module", "conditionals.mjs");
const PR = M("module", "proficiency-rules.mjs");
const DA = M("module", "divine-aspect.mjs");
const FI = M("module", "fighter.mjs");
const FE = M("module", "feats.mjs");
const BC = M("module", "bow-casting.mjs");
const IQ = M("module", "item-quality.mjs");
const AW = M("module", "combat", "attack-workflow.mjs");
const AT = M("module", "combat", "attack.mjs");
const MA = M("module", "combat", "melee-ability.mjs");
const SH = M("module", "combat", "sheathed.mjs");
const FR = M("module", "combat", "fumble-riders-workflow.mjs");
const UP = M("module", "combat", "unarmed-profile.mjs");
const AF = M("module", "combat", "action-feats-workflow.mjs");
const REF = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const RN = M("Reports/release-notes-3.721.27.md");
const CL = M("CHANGELOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-27.mjs");

const MUTATIONS = [
  { file: WG, name: "a group string is not split", from: "  for (const part of String(group ?? \"\").split(\"/\")) {", to: "  for (const part of [String(group ?? \"\")]) {", breaks: "G1" },
  { file: WG, name: "groups keep their case", from: "    const g = part.trim().toLowerCase();\n    if (g && !seen.includes(g)) seen.push(g);", to: "    const g = part.trim();\n    if (g && !seen.includes(g)) seen.push(g);", breaks: "G1" },
  { file: WG, name: "an empty part is a group", from: "    if (g && !seen.includes(g)) seen.push(g);", to: "    if (!seen.includes(g)) seen.push(g);", breaks: "G2" },
  { file: WG, name: "a group named twice is two", from: "    if (g && !seen.includes(g)) seen.push(g);", to: "    if (g) seen.push(g);", breaks: "G2" },
  { file: WG, name: "only the first group counts", from: "  return Boolean(want) && weaponGroupsOf(group).includes(want);", to: "  return Boolean(want) && weaponGroupsOf(group)[0] === want;", breaks: "G3" },
  { file: WG, name: "the wanted group's case matters", from: "  const want = String(wanted ?? \"\").trim().toLowerCase();\n  return Boolean(want)", to: "  const want = String(wanted ?? \"\").trim();\n  return Boolean(want)", breaks: "G3" },
  { file: WG, name: "a group is matched by a part of its name", from: "  return Boolean(want) && weaponGroupsOf(group).includes(want);", to: "  return Boolean(want) && weaponGroupsOf(group).some((g) => g.includes(want));", breaks: "G3" },
  { file: WG, name: "any-of needs every group", from: "  return Array.from(wanted ?? []).some((w) => own.includes(String(w ?? \"\").trim().toLowerCase()));", to: "  return Array.from(wanted ?? []).every((w) => own.includes(String(w ?? \"\").trim().toLowerCase()));", breaks: "G4" },
  { file: CO, name: "conditionals read the group string whole", from: "  const attackGroups = weaponGroupsOf(context.attackGroup);", to: "  const attackGroups = [String(context.attackGroup ?? \"\").trim().toLowerCase()].filter(Boolean);", breaks: "G5" },
  { file: PR, name: "group proficiency compares the string whole", from: "    const knownGroup = weaponGroupsOf(system.group).find((g) => profile.weaponGroups.has(norm(g)));", to: "    const knownGroup = [system.group].find((g) => profile.weaponGroups.has(norm(g)));", breaks: "G7" },
  { file: PR, name: "the reason names the printed pair", from: "      return { proficient: true, why: `proficiency with the ${weaponGroupsOf(system.group).length > 1 ? knownGroup : system.group} group` };", to: "      return { proficient: true, why: `proficiency with the ${system.group} group` };", breaks: "G7" },
  { file: PR, name: "the reason loses the item's own spelling", from: "      return { proficient: true, why: `proficiency with the ${weaponGroupsOf(system.group).length > 1 ? knownGroup : system.group} group` };", to: "      return { proficient: true, why: `proficiency with the ${knownGroup} group` };", breaks: "G8" },
  { file: PR, name: "a group rule compares the string whole", from: "      return weaponGroupsOf(system.group).map(norm).includes(norm(rule.value));", to: "      return norm(system.group) === norm(rule.value);", breaks: "G9" },
  { file: PR, name: "a group-and-size rule compares the string whole", from: "      const own = weaponGroupsOf(system.group).map(norm);", to: "      const own = [norm(system.group)];", breaks: "G9" },
  { file: PR, name: "a favoured group compares the string whole", from: "        weaponGroupsOf(system.group).some((g) => favouredWeaponMatches(rule.value, g));", to: "        favouredWeaponMatches(rule.value, system.group);", breaks: "G10" },
  { file: FI, name: "Weapon Exemplar compares the string whole", from: "  const wanted = weaponGroupsOf(group);\n  if (!wanted.length) return 0;", to: "  const wanted = [String(group ?? \"\").trim().toLowerCase()].filter(Boolean);\n  if (!wanted.length) return 0;", breaks: "G11" },
  { file: DA, name: "a favoured group compares the aspect's string whole", from: "  return Boolean(want) && weaponGroupsOf(weaponGroup).some((g) => plain(g) === want);", to: "  return Boolean(want) && plain(weaponGroup) === want;", breaks: "G12" },
  { file: BC, name: "bow-casting compares the string whole", from: "  const own = weaponGroupsOf(weapon?.system?.group);", to: "  const own = [String(weapon?.system?.group ?? \"\").trim().toLowerCase()].filter(Boolean);", breaks: "G13" },
  { file: MA, name: "a ranged ability compares the string whole", from: "  const own = weaponGroupsOf(weaponSystem?.group);", to: "  const own = [String(weaponSystem?.group ?? \"\").trim().toLowerCase()];", breaks: "G14" },
  { file: SH, name: "sheathed weapons compare the string whole", from: "    && (!g || inWeaponGroup(item.system?.group, g)));", to: "    && (!g || lower(item.system?.group) === g));", breaks: "G15" },
  { file: SH, name: "sheathed groups list the printed pair", from: "  return [...new Set(sheathedWeapons(items).flatMap((w) => weaponGroupsOf(w.system?.group)))];", to: "  return [...new Set(sheathedWeapons(items).map((w) => lower(w.system?.group)).filter(Boolean))];", breaks: "G15" },
  { file: UP, name: "unarmed-ability weapons compare the string whole", from: "  const groups = weaponGroupsOf(weapon.system?.group);", to: "  const groups = [String(weapon.system?.group ?? \"\").trim().toLowerCase()].filter(Boolean);", breaks: "G16" },
  { file: AT, name: "The Bigger They Are compares the string whole", from: "  if (!inWeaponGroup(weaponGroup, \"sling\")) return 0;", to: "  if (String(weaponGroup ?? \"\").trim().toLowerCase() !== \"sling\") return 0;", breaks: "G17" },
  { file: FE, name: "racial bonuses compare the string whole", from: "    if (bonus.groups && !bonus.groups.some((g) => groups.includes(g))) continue;", to: "    if (bonus.groups && !bonus.groups.includes(String(weapon.group ?? \"\").trim().toLowerCase())) continue;", breaks: "G18" },
  { file: AW, name: "Improved Critical compares the string whole", from: "    inAnyWeaponGroup(weaponData.group, improvedCriticalGroups);", to: "    improvedCriticalGroups.includes(String(weaponData.group ?? \"\").trim().toLowerCase());", breaks: "G20/G22" },
  { file: AW, name: "Weapon Specialisation compares the string whole", from: "  if (inAnyWeaponGroup(weaponData.group, specGroups)) {", to: "  if (specGroups.includes(String(weaponData.group ?? \"\").trim().toLowerCase())) {", breaks: "G20/G22" },
  { file: AW, name: "Weapon Mastery compares the string whole", from: "    if (inAnyWeaponGroup(weapon.system?.group, focusedGroups)) {", to: "    if (focusedGroups.includes(String(weapon.system?.group ?? \"\").trim().toLowerCase())) {", breaks: "G20/G22" },
  { file: AW, name: "Skewering Strikes compares the string whole", from: "inWeaponGroup(weapon?.system?.group, \"spear\")", to: "String(weapon?.system?.group ?? \"\").trim().toLowerCase() === \"spear\"", breaks: "G21/G22" },
  { file: AW, name: "the bow's fumble compares the string whole", from: "inWeaponGroup(swung.group, \"bow\")", to: "String(swung.group ?? \"\").trim().toLowerCase() === \"bow\"", breaks: "G21/G22" },
  { file: AW, name: "the helper is not imported in the Strike", from: "import { weaponGroupsOf, inWeaponGroup, inAnyWeaponGroup } from \"../weapon-groups.mjs\";\n", to: "", breaks: "G23" },
  { file: FR, name: "the fumble's bow compares the string whole", from: "  if (groups.length) return groups.includes(\"bow\");", to: "  if (groups.length) return groups.join(\"/\") === \"bow\";", breaks: "G24" },
  { file: AF, name: "Knife Fighter compares the string whole", from: "    knife: equipped.some((w) => inWeaponGroup(w.system?.group, \"knife\")),", to: "    knife: equipped.some((w) => String(w.system?.group ?? \"\").trim().toLowerCase() === \"knife\"),", breaks: "G24" },
  { file: IQ, name: "a weapon's modifiers carry no weight percentage", from: "    weightPercent: Number(mat?.weightPercent) || 0,\n    grantedTraits: [],", to: "    grantedTraits: [],", breaks: "W1" },
  { file: IQ, name: "a weapon takes armour's weight percentage too", from: "    weightPercent: Number(mat?.weightPercent) || 0,\n    grantedTraits: [],", to: "    weightPercent: (Number(mat?.weightPercent) || 0) + (Number(mat?.armourWeightPercent) || 0),\n    grantedTraits: [],", breaks: "W3" },
  { file: IQ, name: "every weapon is lighter", from: "    weightPercent: Number(mat?.weightPercent) || 0,\n    grantedTraits: [],", to: "    weightPercent: -50,\n    grantedTraits: [],", breaks: "W2" },
  { file: IQ, name: "a weapon's weight percentage is doubled", from: "    weightPercent: Number(mat?.weightPercent) || 0,\n    grantedTraits: [],", to: "    weightPercent: (Number(mat?.weightPercent) || 0) * 2,\n    grantedTraits: [],", breaks: "W1/W6" },
  { file: LOG, name: "the repair log does not record the groups", from: "## R-0080 \u2014 A weapon in more than one group", to: "## R-0080", breaks: "R1" },
  { file: LOG, name: "the repair log does not record the weight", from: "## R-0081 \u2014 A material's weight did not reach weapons", to: "## R-0081", breaks: "R1" },
  { file: REF, name: "the API reference has no section for it", from: "## Added in 3.721.27", to: "## Added later", breaks: "R2" },
  { file: RN, name: "the release notes do not name the helper", from: "`module/weapon-groups.mjs`", to: "a helper", breaks: "R3" },
  { file: CL, name: "the changelog has no entry", from: "## 3.721.27 \u2014 7 December 2026", to: "## Later", breaks: "R3" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.136\"", to: "\"version\": \"3.721.26\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.136\"", to: "\"version\": \"3.721.26\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-27: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-27: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-27: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
