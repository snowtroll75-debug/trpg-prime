#!/usr/bin/env node
/** mutate-fixes-3721-99 — each break of R-0168 (a proficiency feat that would give nothing is not offered) must fail verify-fixes-3721-99. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const PR = M("module", "proficiency-rules.mjs");
const PF = M("module", "picker-filters.mjs");
const CHECK = M("tools", "verify-fixes-3721-99.mjs");
const MUTATIONS = [
  { file: PR, name: "every armour feat is held", from: "      return grants.length > 0 && grants.every((category) => held.has(norm(category)));", to: "      return grants.length > 0;", breaks: "A2, A3" },
  { file: PR, name: "no armour feat is ever held", from: "      return grants.length > 0 && grants.every((category) => held.has(norm(category)));", to: "      return grants.length > 0 && grants.every((category) => held.has(category));", breaks: "A1" },
  { file: PR, name: "Medium read as Light", from: "    .map((category) => `armour proficiency, ${category}`)", to: "    .map(() => `armour proficiency, light`)", breaks: "A1" },
  { file: PR, name: "a light shield alone is Light shields", from: "      return grants.length > 0 && grants.every((c) => held.has(norm(c)));", to: "      return grants.length > 0 && grants.some((c) => held.has(norm(c)));", breaks: "A7" },
  { file: PR, name: "shields left out", from: "  return [...heldArmourProficiencyFeats(profile), ...heldShieldProficiencyFeats(profile)];", to: "  return [...heldArmourProficiencyFeats(profile)];", breaks: "A1" },
  { file: PR, name: "armour left out", from: "  return [...heldArmourProficiencyFeats(profile), ...heldShieldProficiencyFeats(profile)];", to: "  return [...heldShieldProficiencyFeats(profile)];", breaks: "A1" },
  { file: PF, name: "the picker still offers them", from: "    if (heldProficiency.has(String(entry?.name ?? \"\").trim().toLowerCase())) return false;\n", to: "", breaks: "B1, C1" },
  { file: PF, name: "every feat hidden", from: "    if (heldProficiency.has(String(entry?.name ?? \"\").trim().toLowerCase())) return false;", to: "    if (heldProficiency.size) return false;", breaks: "B4" },
  { file: PF, name: "the prerequisite still wants the feat", from: "  for (const name of heldProficiencyFeats(proficiencyProfile(actor))) ownedNames.add(prerequisiteNameKey(name));\n", to: "", breaks: "B6, C2" },
  { file: PF, name: "every prerequisite name counted as held", from: "  for (const name of heldProficiencyFeats(proficiencyProfile(actor))) ownedNames.add(prerequisiteNameKey(name));", to: "  for (const name of [\"armour proficiency, light\", \"armour proficiency, medium\", \"armour proficiency, heavy\"]) ownedNames.add(prerequisiteNameKey(name));", breaks: "B7" }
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
    process.stderr.write("mutate-fixes-3721-99: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-99: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-99: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
