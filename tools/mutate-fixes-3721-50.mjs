#!/usr/bin/env node
/** mutate-fixes-3721-50 — each break of R-0111 (seams D7, D9, D10, D11, E5) must fail verify-fixes-3721-50. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const PO = M("module", "progression-override.mjs");
const CD = M("module", "class-derive.mjs");
const COND = M("module", "conditionals.mjs");
const CC = M("module", "dice", "conditional-costs.mjs");
const DLG = M("module", "apps", "check-dialog.mjs");
const OFF = M("module", "dice", "offered-conditionals.mjs");
const PR = M("module", "proficiency-rules.mjs");
const MA = M("module", "combat", "melee-ability.mjs");
const ATK = M("module", "combat", "attack-workflow.mjs");
const CW = M("module", "magic", "cast-workflow.mjs");
const SLOT = M("module", "magic", "slot-choice.mjs");
const SB = M("module", "magic", "scaled-bonus.mjs");
const SE = M("module", "magic", "spell-effects.mjs");
const MM = M("module", "magic", "module-metamagic-workflow.mjs");
const API = M("module", "module-api.mjs");
const APIW = M("module", "module-api-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-50.mjs");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const NOTES = M("Reports/release-notes-3.721.50.md");
const APIREF = M("TRG_CORE_API_REFERENCE.md");
const SYS = M("system.json");

const MUTATIONS = [
  { file: API, name: "the second registration replaces the first", from: "registry.featAutomation.set(key, existing ? mergeFeatAutomation(existing, incoming) : (incoming.passive ? { ...incoming, variants: [incoming] } : incoming));", to: "registry.featAutomation.set(key, incoming);", /* re-anchored at 3.721.74 */ breaks: "C4" },
  { file: API, name: "the class ignored", from: "  return exact ?? list.filter(", to: "  return list.filter(", breaks: "C1" },
  { file: API, name: "a declared entry preferred over an undeclared one for another class", from: "?? list.filter((v) => !String(v.sourceClass ?? \"\").trim()).at(-1) ?? list.at(-1) ?? null;", to: "?? list.at(-1) ?? null;", breaks: "C1" },
  { file: APIW, name: "a flushed entry never replaced", from: "if (FEAT_AUTOMATION[key]?.module && entry.variants) FEAT_AUTOMATION[key] =", to: "if (false) FEAT_AUTOMATION[key] =", breaks: "C4" },
  { file: SLOT, name: "Body asks which saving throw", from: "  if (text(chooseFrom) === \"physical\") {", to: "  if (text(chooseFrom) === \"physicalX\") {", breaks: "A1b" },
  { file: MM, name: "a surcharge ignored", from: "    if (delta > 0) { surcharge += delta;", to: "    if (delta > 999) { surcharge += delta;", breaks: "B3" },
  { file: MM, name: "a surcharge not added", from: "payable: whole(base.payable) + add,", to: "payable: whole(base.payable),", breaks: "B1" },
  { file: MM, name: "a negative surcharge subtracts", from: "const add = Math.max(0, Math.trunc(Number(surcharge) || 0));", to: "const add = Math.trunc(Number(surcharge) || 0);", breaks: "B2" },
  { file: SLOT, name: "no physical list", from: "physical: PHYSICAL_ATTRIBUTE_SLOTS, ", to: "", breaks: "A1" },
  { file: SLOT, name: "the physical list holds Charisma", from: "Object.freeze([\"strength\", \"dexterity\", \"constitution\"])", to: "Object.freeze([\"strength\", \"dexterity\", \"charisma\"])", breaks: "A1" },
  { file: SB, name: "the multiplier dropped", from: "return total * scaling.times;", to: "return total;", breaks: "A2" },
  { file: SB, name: "an unknown ability read as 0", from: "  if (!ABILITIES.has(ability)) return null;\n", to: "", breaks: "A2" },
  { file: SE, name: "the applier ignores valueFrom", from: "warpedBonusValue(scaledBonusValue(effect, caster?.system?.attributes ?? {}), warpBonus, warpBonusMax)", to: "warpedBonusValue(Number(effect.value) || 0, warpBonus, warpBonusMax)", breaks: "A3" },
  { file: PO, name: "any class", from: "    if (forClass && forClass !== want) continue;\n", to: "", breaks: "P1" },
  { file: PO, name: "an inactive ability overrides", from: "    if (item.type === \"ability\" && item.system?.active === false) continue;\n", to: "", breaks: "P1" },
  { file: PO, name: "nothing replaced", from: "    out[column] = Math.trunc(n);\n    replaced.push(column);", to: "    replaced.push(column);", breaks: "P2" },
  { file: PO, name: "the lowest row past the end", from: "(Number(b.level) > Number(a.level) ? b : a)", to: "(Number(b.level) < Number(a.level) ? b : a)", breaks: "P3" },
  { file: CD, name: "never applied", from: "    if (override && system.progression) system.progression = applyProgressionOverride(system.progression, override, system.identity?.level ?? 1);", to: "    if (false) system.progression = applyProgressionOverride(system.progression, override, system.identity?.level ?? 1);", breaks: "P5" },
  { file: COND, name: "a paid row automatic", from: "auto: Boolean(raw.auto) && !conditionalCost(raw),", to: "auto: Boolean(raw.auto),", breaks: "C1" },
  { file: COND, name: "the cost dropped", from: "    ...(conditionalCost(raw) ? { cost: conditionalCost(raw) } : {}),", to: "", breaks: "C1" },
  { file: COND, name: "unaffordable rows taken", from: "    if (cost > budget) { refused.push({ label: String(row.label ?? \"\"), pp: cost }); return false; }", to: "", breaks: "C3" },
  { file: COND, name: "nothing paid", from: "    paid += cost;\n", to: "", breaks: "C3" },
  { file: COND, name: "a free row costs", from: "  return pp > 0 ? { pp } : null;", to: "  return { pp: Math.max(1, pp) };", breaks: "C2" },
  { file: CC, name: "the pool not charged", from: "Math.max(0, ppAvailable(actor) - paid)", to: "ppAvailable(actor)", breaks: "C5" },
  { file: DLG, name: "the dialog charges nobody", from: "    await payConditionalCosts(actor, selection);\n", to: "", breaks: "C6" },
  { file: OFF, name: "the prompt charges nobody", from: "  await payConditionalCosts(check.actor, taken);\n", to: "", breaks: "C7" },
  { file: PR, name: "an inactive ability grants", from: "    if (doc.type === \"ability\" && doc.system?.active === false) continue;\n    const raw = doc.flags?.[SYSTEM_ID]?.proficiencyGrant;", to: "    const raw = doc.flags?.[SYSTEM_ID]?.proficiencyGrant;", breaks: "F1" },
  { file: PR, name: "the grant never reaches the profile", from: "    for (const value of grant.weaponCategories) profile.weaponCategories.add(value);\n", to: "", breaks: "F2" },
  { file: MA, name: "any word an ability", from: "  if (!ABILITIES.includes(ability)) return null;\n  return { ability, value:", to: "  return { ability, value:", breaks: "D1" },
  { file: ATK, name: "the weapon's ability ignored", from: "    declaredDamageAbility = weaponDamageAbility(weapon, system.attributes ?? {});\n", to: "", breaks: "D2" },
  { file: CW, name: "the suppressor not told the cast", from: "      cast: modifiers?.cast ?? null,\n", to: "", breaks: "E1" },
  { file: CW, name: "a Chaos result not said", from: "modifiers: resonanceContext, trigger: \"chaos\" });\n  }", to: "modifiers: resonanceContext });\n  }", breaks: "E2" },
  { file: LOG, name: "no repair log", from: "## R-0111 ", to: "## R-9111 ", breaks: "R1" },
  { file: NOTES, name: "notes silent", edit: (t) => t.replaceAll("progressionOverride", "progOverride"), breaks: "R2" },
  { file: APIREF, name: "reference silent", edit: (t) => t.replaceAll("proficiencyGrant", "profGrant"), breaks: "R3" },
  { file: SYS, name: "the version is not raised", from: "\"version\": \"3.721.109\"", to: "\"version\": \"3.721.49\"", breaks: "R4" }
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
    process.stderr.write("mutate-fixes-3721-50: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-50: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-50: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
