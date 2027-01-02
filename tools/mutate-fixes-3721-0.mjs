#!/usr/bin/env node
/**
 * mutate-fixes-3721-0 — can verify-fixes-3721-0 fail? NEW at 3.721.0.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const UP = M("module", "combat", "unarmed-profile.mjs");
const STO = M("module", "combat", "strike-type-options.mjs");
const AW = M("module", "combat", "attack-workflow.mjs");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-0.mjs");

const MUTATIONS = [
  { file: UP, name: "the default is never read", from: "versatileDefault = row.versatileDefault === true;", to: "versatileDefault = false;", breaks: "A1" },
  { file: UP, name: "every Versatile fist deals its alternate by default", from: "versatileDefault = row.versatileDefault === true;", to: "versatileDefault = true;", breaks: "A2/B2" },
  { file: UP, name: "anything truthy declares it", from: "versatileDefault = row.versatileDefault === true;", to: "versatileDefault = Boolean(row.versatileDefault);", breaks: "A3" },
  { file: UP, name: "a default needs no letter", from: "  let versatileDefault = false;\n", to: "  let versatileDefault = rows.some((r) => r.versatileDefault === true);\n", breaks: "A4/A8/A9" },
  { file: UP, name: "the default outlives its letter", from: "versatileDefault = row.versatileDefault === true;", to: "versatileDefault = versatileDefault || row.versatileDefault === true;", breaks: "A9" },
  { file: UP, name: "the profile drops the default", from: "    damage, versatile, versatileDefault, flat,", to: "    damage, versatile, versatileDefault: false, flat,", breaks: "A1" },
  { file: UP, name: "the view is not marked", from: "    if (profile.versatileDefault) out.versatileDefault = true;\n", to: "", breaks: "A5/B1" },
  { file: UP, name: "the view is always marked", from: "    if (profile.versatileDefault) out.versatileDefault = true;", to: "    out.versatileDefault = true;", breaks: "A6/B2" },
  { file: UP, name: "a fist's own Versatile trait is reordered too", from: "    if (profile.versatileDefault) out.versatileDefault = true;\n  }\n", to: "  }\n  if (profile.versatileDefault) out.versatileDefault = true;\n", breaks: "A7" },
  { file: UP, name: "the fists are rewritten as bludgeoning", from: "    if (profile.versatileDefault) out.versatileDefault = true;", to: "    if (profile.versatileDefault) { out.versatileDefault = true; out.damageType = \"bludgeoning\"; }", breaks: "A5/B1" },
  { file: STO, name: "the order is never turned", from: "if (versatileAlternate && weaponSystem?.versatileDefault === true) {", to: "if (false) {", breaks: "B1" },
  { file: STO, name: "every Versatile weapon is turned", from: "if (versatileAlternate && weaponSystem?.versatileDefault === true) {", to: "if (versatileAlternate) {", breaks: "B2/B3" },
  { file: STO, name: "anything truthy is the mark", from: "weaponSystem?.versatileDefault === true) {", to: "weaponSystem?.versatileDefault) {", breaks: "B5" },
  { file: STO, name: "the mark alone turns the order", from: "if (versatileAlternate && weaponSystem?.versatileDefault === true) {", to: "if (weaponSystem?.versatileDefault === true) {", breaks: "B4" },
  { file: STO, name: "the turned types keep their old words", from: "    add(versatileAlternate, \"normal\");\n    add(normal, \"Versatile\");", to: "    add(versatileAlternate, \"Versatile\");\n    add(normal, \"normal\");", breaks: "B1" },
  { file: STO, name: "the fists' own type is no longer offered", from: "    add(versatileAlternate, \"normal\");\n    add(normal, \"Versatile\");", to: "    add(versatileAlternate, \"normal\");", breaks: "B1" },
  { file: AW, name: "the Strike asks from the bare fists", from: "const trainedFist = withUnarmedProfile(armouredFist.data, unarmedHere);", to: "const trainedFist = armouredFist.data;", breaks: "C1" },
  { file: AW, name: "the dialog ticks the last choice", from: "${i === 0 ? \" checked\" : \"\"}", to: "${i === choices.length - 1 ? \" checked\" : \"\"}", breaks: "C2" },
  { file: AW, name: "the damage button reads the bare fists", from: "const standaloneTrained = withUnarmedProfile(weaponData, unarmedProfileFor(actor, weaponData));", to: "const standaloneTrained = weaponData;", breaks: "C3" },
  { file: AW, name: "Fist of Rock loses to the trained fists on the damage button", from: "const standaloneTypeData = standaloneFist ? { ...standaloneTrained, ...standaloneFist } : standaloneTrained;", to: "const standaloneTypeData = standaloneTrained;", breaks: "C3" },
  { file: AW, name: "the damage button's abilities read the bare fists", from: "const standaloneAbilityData = abilityStrikeView(standaloneTypeData, ", to: "const standaloneAbilityData = abilityStrikeView(weaponData, ", breaks: "C3" },
  { file: AW, name: "a held blow falls back to subdual", from: "result.damageType || (standaloneTypeData.versatileDefault ? standaloneTypeChoices[0].type : null)\n", to: "result.damageType || null\n", breaks: "C4" },
  { file: AW, name: "every unchosen type is forced to the first choice", from: "result.damageType || (standaloneTypeData.versatileDefault ? standaloneTypeChoices[0].type : null)\n", to: "result.damageType || standaloneTypeChoices[0].type\n", breaks: "C4" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.137\"", to: "\"version\": \"3.720.1\"", breaks: "Z" },
  { file: PJ, name: "package.json is left behind", from: "\"version\": \"3.721.137\"", to: "\"version\": \"3.720.1\"", breaks: "Z" }
];

function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([UP, STO, AW, SJ, PJ, CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-0: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-0: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-0: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
