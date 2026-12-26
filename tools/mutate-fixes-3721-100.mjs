#!/usr/bin/env node
/** mutate-fixes-3721-100 — each break of R-0169 (standing up provokes, and a failed Kip Up always stands) must fail verify-fixes-3721-100. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const BC = M("module", "combat", "basic-action-conditions.mjs");
const WA = M("module", "combat", "action-workflow.mjs");
const OP = M("module", "combat", "opportunity.mjs");
const CHECK = M("tools", "verify-fixes-3721-100.mjs");
const MUTATIONS = [
  { file: BC, name: "a Failure with no AP stays down", from: "      : { ap: 0, stays: false, provokes: true, line: \"The Stand action is forced on you: no AP left to spend. Standing can provoke.\" };", to: "      : { ap: 0, stays: true, provokes: true, line: \"\" };", breaks: "A2" },
  { file: BC, name: "a Failure's Stand is free", from: "      ? { ap: 1, stays: false, provokes: true, line: \"The Stand action is forced on you: <strong>1 AP</strong> spent, and standing can provoke.\" }", to: "      ? { ap: 0, stays: false, provokes: true, line: \"The Stand action is forced on you\" }", breaks: "A1" },
  { file: BC, name: "a failed Kip Up provokes nothing", from: "      ? { ap: 1, stays: false, provokes: true, line:", to: "      ? { ap: 1, stays: false, provokes: false, line:", breaks: "A1, B4" },
  { file: BC, name: "a Fumble stands", from: "      ? { ap: 1, stays: true, provokes: false, line: \"<strong>1 AP</strong> is wasted.\" }", to: "      ? { ap: 1, stays: false, provokes: false, line: \"<strong>1 AP</strong> is wasted.\" }", breaks: "A3" },
  { file: BC, name: "the Stand action does not provoke", from: "  if (actionKey === \"stand\") return true;\n", to: "", breaks: "B1" },
  { file: BC, name: "standing provokes when not Prone", from: "  if (!inCombat || !wasProne) return false;", to: "  if (!inCombat) return false;", breaks: "B2" },
  { file: BC, name: "standing provokes out of an encounter", from: "  if (!inCombat || !wasProne) return false;", to: "  if (!wasProne) return false;", breaks: "B3" },
  { file: BC, name: "a Kip Up Success provokes", from: "  if (actionKey === \"kipUp\") return Boolean(kipUp?.provokes && !kipUp?.stays);", to: "  if (actionKey === \"kipUp\") return true;", breaks: "B5" },
  { file: BC, name: "every action provokes", from: "  return false;\n}\n\nexport function basicActionConditionEffects", to: "  return true;\n}\n\nexport function basicActionConditionEffects", breaks: "B6" },
  { file: WA, name: "the Stand action's offer not raised", from: "    if (standingProvokes({ actionKey: action.key, wasProne: Boolean(actor.hasCondition?.(\"prone\")), inCombat: actorInCombat(actor) })) {\n      import(\"./opportunity.mjs\").then((m) => m.detectStationaryAoO(actor, \"stand\")).catch(() => {});\n    }\n", to: "", breaks: "C1" },
  { file: WA, name: "the failed Kip Up's offer not raised", from: "      if (standingProvokes({ actionKey: action.key, wasProne: Boolean(actor.hasCondition?.(\"prone\")), inCombat: actorInCombat(actor), kipUp })) {\n        import(\"./opportunity.mjs\").then((m) => m.detectStationaryAoO(actor, \"stand\")).catch(() => {});\n      }\n", to: "", breaks: "C2" },
  { file: OP, name: "the card cannot name it", from: "  stand: \"standing up in your reach\",\n", to: "", breaks: "C3" }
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
    process.stderr.write("mutate-fixes-3721-100: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-100: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-100: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
