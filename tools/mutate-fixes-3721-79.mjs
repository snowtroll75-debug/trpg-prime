#!/usr/bin/env node
/** mutate-fixes-3721-79 — each break of R-0141 (Sunlight Weakness is the In Sunlight condition) must fail verify-fixes-3721-79. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const SW = M("module", "sunlight-workflow.mjs");
const RG = M("module", "conditions", "registry.mjs");
const TW = M("module", "creature-turn-start-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-79.mjs");

const MUTATIONS = [
  { file: RG, name: "the condition is gone", from: '  inSunlight: { label: "In Sunlight", valued: false, hud: true, icon: "icons/svg/light.svg" },\n', to: "", breaks: "A1" },
  { file: RG, name: "the condition is valued", from: 'inSunlight: { label: "In Sunlight", valued: false,', to: 'inSunlight: { label: "In Sunlight", valued: true,', breaks: "A1" },
  { file: SW, name: "ticking applies to any creature", from: "  if (!found || actor.getFlag?.(SYSTEM_ID, SUNLIGHT_STATE_FLAG)?.active) return false;", to: "  if (actor.getFlag?.(SYSTEM_ID, SUNLIGHT_STATE_FLAG)?.active) return false;", breaks: "B2" },
  { file: SW, name: "ticking is run on every client", from: "    if (userId !== game.user?.id || !isInSunlightStatus(effect?.statuses)) return;\n    const actor = actorOf(effect);\n    if (actor) applySunlight", to: "    if (!isInSunlightStatus(effect?.statuses)) return;\n    const actor = actorOf(effect);\n    if (actor) applySunlight", breaks: "B1" },
  { file: SW, name: "unticking lifts while another tick remains", from: "    if (actor && !inSunlight(actor)) liftSunlight(actor)", to: "    if (actor) liftSunlight(actor)", breaks: "C1" },
  { file: SW, name: "Weakness alone damages", from: '  if (announcement?.severity !== "vulnerability" || !(announcement.amount > 0)) return false;', to: '  if (!(announcement?.amount > 0)) return false;', breaks: "D2" },
  { file: SW, name: "Vulnerability damages out of the sun", from: "  if (!actor || !inSunlight(actor)) return false;", to: "  if (!actor) return false;", breaks: "D2" },
  { file: M("module", "sunlight.mjs"), name: "the sun's share is never taken off (the old rule only)", from: "    if (after) {", to: "    if (false) {", breaks: "C4" },
  { file: M("module", "sunlight.mjs"), name: "everything since is taken off too", from: "      const target = Math.max(0, now - share);", to: "      const target = Math.max(0, n(before, key));", breaks: "C5" },
  { file: SW, name: "what it held after is not recorded", from: "{ active: true, before, after, source: found.ability }", to: "{ active: true, before, source: found.ability }", breaks: "C7" },
  { file: TW, name: "the old card comes back", from: "      await sunlightVulnerabilityAtTurnStart(actor, a);\n      continue;\n", to: "      await sunlightVulnerabilityAtTurnStart(actor, a);\n", breaks: "D1" }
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
    process.stderr.write("mutate-fixes-3721-79: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-79: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-79: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
