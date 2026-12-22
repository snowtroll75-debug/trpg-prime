#!/usr/bin/env node
/** mutate-cp8-chaos-seam — each break of CP-8 (R-0154, a seam for Codex Chapter 28 Chaos Results) must fail verify-cp8-chaos-seam. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const API = M("module", "module-api.mjs");
const CK = M("module", "dice", "check.mjs");
const AW = M("module", "combat", "attack-workflow.mjs");
const CHECK = M("tools", "verify-cp8-chaos-seam.mjs");

const MUTATIONS = [
  { file: API, name: "any truthy answer turns the rules on", from: "try { if (spec.active() === true) return true; }", to: "try { if (spec.active()) return true; }", breaks: "A6" },
  { file: API, name: "a module's throwing answer stops every check", from: "    try { if (spec.active() === true) return true; } catch { /* off */ }", to: "    if (spec.active() === true) return true;", breaks: "A7" },
  { file: API, name: "a registration with no active() is accepted", from: "if (!k || typeof spec?.active !== \"function\") { problem(`registerChaosRules", to: "if (!k) { problem(`registerChaosRules", breaks: "A2" },
  { file: API, name: "one module in force is not enough", from: "    try { if (spec.active() === true) return true; } catch { /* off */ }\n  }\n  return false;", to: "    try { if (spec.active() !== true) return false; } catch { return false; }\n  }\n  return registry.chaosRules.size > 0;", breaks: "A8" },
  { file: CK, name: "a spell check that is Chaos becomes a Success too", from: "    if (![\"skill\", \"save\"].includes(this.type)) return;\n", to: "", breaks: "B3" },
  { file: CK, name: "a caller cannot opt out", from: " || this.chaosSuccess === false) return;", to: ") return;", breaks: "B2" },
  { file: CK, name: "Chaos is a Success with no module's rules in force", from: "    if (!chaosRulesActive()) return;\n    args.auto = \"success\";", to: "    args.auto = \"success\";", breaks: "B4" },
  { file: CK, name: "Chaos is a failure", from: "    args.auto = \"success\";\n    this.#sayOnce(said);", to: "    args.auto = \"failure\";\n    this.#sayOnce(said);", breaks: "B5" },
  { file: CK, name: "the first roll is never asked", from: "    await this.#chaosIsSuccess();\n\n    this.outcome = this.#conditionForced(", to: "    this.outcome = this.#conditionForced(", breaks: "B7" },
  { file: CK, name: "the reroll in place is never asked", from: "    await this.#chaosIsSuccess();\n    this.outcome = this.#conditionForced(", to: "    this.outcome = this.#conditionForced(", breaks: "B7" },
  { file: CK, name: "a reroll keeps the first throw's automatic result", from: "      auto: DIFFICULTY_BY_KEY[this.difficulty]?.auto ?? null\n    };\n    await this.#chaosIsSuccess();", to: "    };\n    await this.#chaosIsSuccess();", breaks: "B8" },
  { file: AW, name: "a non-proficient 2 can be Chaos", from: "if (check && attackFace === 1 && Number(check.dice?.unmodified) === 1 && chaosRulesActive()) {", to: "if (check && Number(check.dice?.unmodified) === 1 && chaosRulesActive()) {", breaks: "C2" },
  { file: AW, name: "Chaos replaces the fumble with no module's rules in force", from: "Number(check.dice?.unmodified) === 1 && chaosRulesActive()) {", to: "Number(check.dice?.unmodified) === 1) {", breaks: "C2" },
  { file: AW, name: "Chaos, and the fumble table as well", from: "melee: Boolean(melee), thrown: Boolean(thrown) });\n    return false;", to: "melee: Boolean(melee), thrown: Boolean(thrown) });\n    return true;", breaks: "C3" },
  { file: AW, name: "modules are not told", from: "    Hooks.callAll(\"trgPrimeAttackChaos\", { attacker: actor, weapon, trigger: \"fumble-check\", melee: Boolean(melee), thrown: Boolean(thrown) });\n", to: "", breaks: "C3" },
  { file: AW, name: "the early confirmation forgets the attack's die", from: "{ dcHalved, weaponData, attackFace: face, melee: !isRanged, thrown: thrownAttack }", to: "{ dcHalved, weaponData, melee: !isRanged, thrown: thrownAttack }", breaks: "C6" },
  { file: AW, name: "the Strike's own Fumble Check forgets the attack's die", from: "confirmed: fumbleConfirmedEarly, attackFace: Math.floor(Number(check?.dice?.unmodified ?? 0) || 0), melee: !isRanged });", to: "confirmed: fumbleConfirmedEarly, melee: !isRanged });", breaks: "C5" }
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
    process.stderr.write("mutate-cp8-chaos-seam: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-cp8-chaos-seam: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-cp8-chaos-seam: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
