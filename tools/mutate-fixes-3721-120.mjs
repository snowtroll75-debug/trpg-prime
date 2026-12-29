#!/usr/bin/env node
/** mutate-fixes-3721-120 — each break of R-0198 must fail verify-fixes-3721-120. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const SS = M("module", "combat", "standing-strike.mjs");
const CS = M("module", "sheets", "condition-strip.mjs");
const LF = M("module", "sheets", "list-filters.mjs");
const WF = M("module", "combat", "attack-workflow.mjs");
const CSS = M("styles", "trg-prime.css");
const SHEET = M("module", "sheets", "actor-sheet.mjs");
const HBS = M("templates", "actor", "actor-sheet.hbs");
const CHECK = M("tools", "verify-fixes-3721-120.mjs");
const MUTATIONS = [
  { file: SS, name: "THE DEFECT: the printed damage, no BAB", from: "const quality = { bab, quality", to: "const quality = { bab: 0, quality", breaks: "A1" },
  { file: SS, name: "two hands count as one", from: "handAndAHalfStrengthBonus(twoHanded, picked.value)", to: "handAndAHalfStrengthBonus(false, picked.value)", breaks: "A1" },
  { file: SS, name: "a bow keeps Strength", from: "rangedAbilityAdjustment(true, ability, dexterity)", to: "0", breaks: "A3" },
  { file: SS, name: "a stowed weapon is listed", from: "if (!weapon || !(weapon.system?.equipped || row.alwaysReady || weapon.system?.natural)) continue;", to: "if (!weapon) continue;", breaks: "A5" },
  { file: SS, name: "the weapon's own rows are dropped", from: "rows.push(...weaponManeuverModifiers(actor, weapon).filter((r) => !/^Finesse \\(Dexterity\\)/.test(r.label)));", to: "weaponManeuverModifiers(actor, weapon);", breaks: "A6" },
  { file: SS, name: "Potency is dropped", from: "add(\"Potency\", potency);", to: "", breaks: "A7" },
  { file: SS, name: "the second damage is not said", from: "    ...creatureSecondaryPackets(weapon).filter((r) => r.applies),\n", to: "", breaks: "A8" },
  { file: WF, name: "the damage gains an addition the card was not asked about", from: "  if (coatItemDamage) formula += ` + ${coatItemDamage}`;", to: "  if (coatItemDamage) formula += ` + ${coatItemDamage}`;\n  if (coatItemDamage) formula += ` + 0`;", breaks: "B2" },
  { file: CS, name: "a switched-off condition is shown", from: "if (!row || row.disabled) continue;", to: "if (!row) continue;", breaks: "C1" },
  { file: CS, name: "Prone is missed (found live)", from: "row.statusLabels ?? []", to: "[]", breaks: "C3" },
  { file: CS, name: "the first value stands", from: "Math.max(Number(held.value ?? 0), Number(row.value ?? 0)) || held.value", to: "held.value", breaks: "C1" },
  { file: LF, name: "any word will do", from: ".filter(Boolean).every((word)", to: ".filter(Boolean).some((word)", breaks: "D1" },
  { file: LF, name: "typing saves the sheet", from: "input.addEventListener(\"change\", (event) => event.stopPropagation());", to: "input.addEventListener(\"change\", () => {});", breaks: "D2" },
  { file: HBS, name: "a fold is always open", from: "{{#unless cardOpen.combatSaves}} hidden{{/unless}}", to: "", breaks: "E2" },
  { file: HBS, name: "no conditions in the header", from: "{{#each activeConditions}}", to: "{{#each nothing}}", breaks: "F1" },
  { file: SHEET, name: "the sheet hands no conditions over", from: "context.activeConditions = conditionStrip(Array.from(actor.appliedEffects ?? [])", to: "context.activeConditions = conditionStrip(Array.from([])", breaks: "G1" },
  { file: CSS, name: "ten columns again", from: "    grid-auto-columns: minmax(0, 1fr);\n    grid-auto-flow: column;", to: "    grid-template-columns: repeat(10, minmax(0, 1fr));", breaks: "H1" },
  { file: CSS, name: "the window's width again", from: "@container trg-actor-sheet (max-width: 900px)", to: "@media (max-width: 900px)", breaks: "H2" }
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
    process.stderr.write("mutate-fixes-3721-120: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-120: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-120: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
