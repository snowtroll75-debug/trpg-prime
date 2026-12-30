#!/usr/bin/env node
/**
 * mutate-fixes-3721-5 — can verify-fixes-3721-5 fail? NEW at 3.721.5: a sourcebook's basic actions (R-0058).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const BA = M("module", "data", "basic-actions.mjs");
const API = M("module", "module-api.mjs");
const MAW = M("module", "module-api-workflow.mjs");
const SHEET = M("module", "sheets", "actor-sheet.mjs");
const AW = M("module", "combat", "action-workflow.mjs");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-5.mjs");

const MUTATIONS = [
  { file: BA, name: "a module's action is pushed into the core's table", from: "    MODULE_BASIC_ACTIONS.push(Object.freeze({ ...action, moduleAction: true }));", to: "    MODULE_BASIC_ACTIONS.push(Object.freeze({ ...action, moduleAction: true }));\n    try { BASIC_ACTIONS.push(action); } catch { /* frozen */ }\n    Object.defineProperty(BASIC_ACTIONS, 'length', { writable: false });", breaks: "A", skip: true },
  { file: BA, name: "the modules' actions come first", from: "? [...BASIC_ACTIONS, ...MODULE_BASIC_ACTIONS] : BASIC_ACTIONS;", to: "? [...MODULE_BASIC_ACTIONS, ...BASIC_ACTIONS] : BASIC_ACTIONS;", breaks: "A4" },
  { file: BA, name: "the modules' actions are left out", from: "? [...BASIC_ACTIONS, ...MODULE_BASIC_ACTIONS] : BASIC_ACTIONS;", to: "? [...BASIC_ACTIONS] : BASIC_ACTIONS;", breaks: "A4" },
  { file: BA, name: "a copy of the core's table is handed out when nothing is added", from: "return MODULE_BASIC_ACTIONS.length ? [...BASIC_ACTIONS, ...MODULE_BASIC_ACTIONS] : BASIC_ACTIONS;", to: "return [...BASIC_ACTIONS, ...MODULE_BASIC_ACTIONS];", breaks: "A1" },
  { file: BA, name: "every action counts as a module's", from: "  return MODULE_BASIC_ACTIONS.some((a) => a.key === key);", to: "  return allBasicActions().some((a) => a.key === key);", breaks: "A6" },
  { file: BA, name: "no action counts as a module's", from: "  return MODULE_BASIC_ACTIONS.some((a) => a.key === key);", to: "  return false;", breaks: "A6" },
  { file: BA, name: "what is added is not frozen", from: "MODULE_BASIC_ACTIONS.push(Object.freeze({ ...action, moduleAction: true }));", to: "MODULE_BASIC_ACTIONS.push({ ...action, moduleAction: true });", breaks: "A7" },
  { file: BA, name: "what is added is not marked", from: "Object.freeze({ ...action, moduleAction: true })", to: "Object.freeze({ ...action })", breaks: "A7" },
  { file: BA, name: "a core key can be taken", from: "takenKeys.includes(key) || allBasicActions().some((a) => a.key === key)", to: "takenKeys.includes(key) || MODULE_BASIC_ACTIONS.some((a) => a.key === key)", breaks: "A8" },
  { file: BA, name: "a key can be added twice", from: "takenKeys.includes(key) || allBasicActions().some((a) => a.key === key)", to: "takenKeys.includes(key) || BASIC_ACTIONS.some((a) => a.key === key)", breaks: "A9" },
  { file: BA, name: "a skill action's key can be taken", from: "if (!key || takenKeys.includes(key) || ", to: "if (!key || ", breaks: "A10" },
  { file: BA, name: "an action with no key is added", from: "if (!key || takenKeys.includes(key) || ", to: "if (takenKeys.includes(key) || ", breaks: "A11" },
  { file: API, name: "an Attack action may name nothing to roll against", from: "    if (action.checkType === \"attack\" && !String(action.against ?? \"\").trim()) { problem(`registerBasicActions: \"${label}\" rolls an Attack check and needs \"against\"`); continue; }\n", to: "", breaks: "B3" },
  { file: API, name: "any check type is taken", from: "    if (!BASIC_ACTION_CHECKS.includes(action.checkType)) {", to: "    if (false) {", breaks: "B4" },
  { file: API, name: "an Attack check is not allowed", from: "const BASIC_ACTION_CHECKS = [\"none\", \"attack\"];", to: "const BASIC_ACTION_CHECKS = [\"none\"];", breaks: "B3" },
  { file: API, name: "a skill action is taken as a basic one", from: "    if (action.skills !== undefined) { problem(`registerBasicActions: \"${label}\" lists skills; register it with registerSkillActions`); continue; }\n", to: "", breaks: "B5" },
  { file: API, name: "an action with no cost is taken", from: "const BASIC_ACTION_REQUIRED = [\"key\", \"name\", \"apCost\", \"checkType\"];", to: "const BASIC_ACTION_REQUIRED = [\"key\", \"name\", \"checkType\"];", breaks: "B6" },
  { file: API, name: "an action with no name is taken", from: "const BASIC_ACTION_REQUIRED = [\"key\", \"name\", \"apCost\", \"checkType\"];", to: "const BASIC_ACTION_REQUIRED = [\"key\", \"apCost\", \"checkType\"];", breaks: "B6" },
  { file: API, name: "the same key is queued twice", from: "    if (registry.basicActions.some((a) => a.key === action.key)) continue;\n", to: "", breaks: "B7" },
  { file: API, name: "what is queued is the module's own object", from: "    registry.basicActions.push({ ...action });", to: "    registry.basicActions.push(action);", breaks: "B8" },
  { file: API, name: "nothing is queued", from: "    registry.basicActions.push({ ...action });\n", to: "", breaks: "B2" },
  { file: API, name: "the queue reads as empty", from: "  return (registry.basicActions ?? []).slice();", to: "  return [];", breaks: "B2" },
  { file: MAW, name: "the register is not on the module API", from: "    registerBasicActions: (actions, moduleId) => queueBasicActions(actions, moduleId),\n", to: "", breaks: "C1" },
  { file: MAW, name: "queued basic actions are never pushed", from: "    const { added, skipped } = addBasicActions(pendingBasic, SKILL_ACTIONS.map((a) => a.key));", to: "    const { added, skipped } = { added: [], skipped: [] };", breaks: "C2" },
  { file: MAW, name: "the skill actions' keys are not held against them", from: "addBasicActions(pendingBasic, SKILL_ACTIONS.map((a) => a.key));", to: "addBasicActions(pendingBasic);", breaks: "C2" },
  { file: MAW, name: "basic actions are pushed on every pass", from: "    for (const key of [...added, ...skipped]) flushed.basicActions.add(key);\n", to: "", breaks: "C2" },
  { file: MAW, name: "a clash is silent", from: "      console.warn(`TRG Prime | module basic action \"${key}\" clashes with an action that exists and was not added.`);\n", to: "", breaks: "C3" },
  { file: SHEET, name: "the sheet lists only the core's", from: "    const allBasic = allBasicActions().filter((action) => actionShownFor(action, this.actor)).map((action) => ({", to: "    const allBasic = BASIC_ACTIONS.filter((action) => actionShownFor(action, this.actor)).map((action) => ({", breaks: "D1" }, // re-anchored 23 December 2026: the grid filters by actionShownFor
  { file: SHEET, name: "the sheet's button cannot find a module's action", from: "const registry = source === \"special\" ? SPECIAL_ACTIONS : allBasicActions();", to: "const registry = source === \"special\" ? SPECIAL_ACTIONS : BASIC_ACTIONS;", breaks: "D2" },
  { file: AW, name: "Ready's prompt leaves a module's actions out", from: "    ...allBasicActions().map((a) => ({ ...a, invokedSkillKey: null })),\n    ...SKILL_ACTIONS.flatMap", to: "    ...BASIC_ACTIONS.map((a) => ({ ...a, invokedSkillKey: null })),\n    ...SKILL_ACTIONS.flatMap", breaks: "D3" },
  { file: AW, name: "a held card cannot find a module's action", from: "? [...allBasicActions(), ...SKILL_ACTIONS].find(", to: "? [...BASIC_ACTIONS, ...SKILL_ACTIONS].find(", breaks: "D4" },
  { file: AW, name: "a refusal is ignored", from: "  if (globalThis.Hooks?.call?.(\"trgPrimeActionAttempt\", attempt) === false) return null;", to: "  globalThis.Hooks?.call?.(\"trgPrimeActionAttempt\", attempt);", breaks: "E1" },
  { file: AW, name: "the cost a listener sets is ignored", from: "    action = { ...action, apCost: String(attempt.apCost).trim() };", to: "    void attempt.apCost;", breaks: "E2/E3" },
  { file: AW, name: "an unset cost blanks the action's own", from: "  if (attempt.apCost !== null && attempt.apCost !== undefined && String(attempt.apCost).trim() !== \"\") {", to: "  if (true) {", breaks: "E2" },
  { file: AW, name: "a module's no-check action is not announced", from: "    if (isModuleBasicAction(action.key)) {\n      Hooks.callAll(", to: "    if (false) {\n      Hooks.callAll(", breaks: "E4/E5" },
  { file: AW, name: "every no-check action is announced", from: "    if (isModuleBasicAction(action.key)) {\n      Hooks.callAll(", to: "    if (true) {\n      Hooks.callAll(", breaks: "E4/E5" },
  { file: AW, name: "the no-check announcement does not say so", from: "total: null, timeOption: null, noCheck: true });", to: "total: null, timeOption: null });", breaks: "E4/E5" },
  { file: AW, name: "the card is not posted before the module is told", from: "    const posted = await postCard(actor, action.name, lines);\n    if (isModuleBasicAction(action.key)) {", to: "    const posted = null;\n    if (isModuleBasicAction(action.key)) {", breaks: "E4" },
  { file: AW, name: "the chosen rung is thrown away", from: "    chosenTimeOption = { key: timeOption.key, label: timeOption.label, modifier: timeOption.modifier, apCost: timeOption.apCost };\n", to: "", breaks: "E6" },
  { file: AW, name: "the rung does not reach the outcome", from: "    timeOption: chosenTimeOption,\n", to: "", breaks: "E7" },
  { file: AW, name: "a held card forgets the rung", from: "    timeOption: ctx.timeOption ?? null,\n", to: "", breaks: "E8" },
  { file: AW, name: "a resumed card does not restore the rung", from: "      timeOption: stored?.timeOption ?? null,\n", to: "", breaks: "E8" },
  { file: AW, name: "the result hook does not hand the rung on", from: "total: checkTotal, timeOption: chosenTimeOption });", to: "total: checkTotal });", breaks: "E9" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.134\"", to: "\"version\": \"3.721.4\"", breaks: "Z" },
  { file: PJ, name: "package.json is left behind", from: "\"version\": \"3.721.134\"", to: "\"version\": \"3.721.4\"", breaks: "Z" }
].filter((m) => !m.skip);

function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([BA, API, MAW, SHEET, AW, SJ, PJ, CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-5: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-5: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-5: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
