#!/usr/bin/env node
/**
 * verify-fixes-3721-5 — a sourcebook can add basic actions (D15), set what
 * an attempt costs, and is told which ladder rung was chosen (D14).
 *
 * Asked for by Graham on 30 November 2026 ("Yes on the decision"), for
 * Echoes of Steel's Change Grip, Defensive Stance, Offensive Stance and
 * Dirty Trick, which belong to no skill, and for its Tactics.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
function ok(label, condition, detail = "") {
  checks += 1;
  if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
}
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");
const load = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);
const quietly = (fn) => { const w = console.warn; console.warn = () => {}; try { return fn(); } finally { console.warn = w; } };

/* ---- A. the table, run -------------------------------------------- */
const ba = await load("module", "data", "basic-actions.mjs");
const coreCount = ba.BASIC_ACTIONS.length;
ok("A1 with nothing added, every basic action is the core's table itself", ba.allBasicActions() === ba.BASIC_ACTIONS);
ok("A2 the core's table is still frozen", Object.isFrozen(ba.BASIC_ACTIONS));
const first = ba.addBasicActions([{ key: "zzGrip", name: "ZZ Grip", apCost: "Free", checkType: "none" }, { key: "zzTrick", name: "ZZ Trick", apCost: "1", checkType: "attack", against: "reflexDC" }]);
ok("A3 two are added", JSON.stringify(first) === JSON.stringify({ added: ["zzGrip", "zzTrick"], skipped: [] }));
ok("A4 the core's come first, then the module's, in order", ba.allBasicActions().length === coreCount + 2 && ba.allBasicActions()[0] === ba.BASIC_ACTIONS[0] && ba.allBasicActions().slice(-2).map((a) => a.key).join() === "zzGrip,zzTrick");
ok("A5 the core's table is not grown", ba.BASIC_ACTIONS.length === coreCount);
ok("A6 a module's action is known as one, and the core's are not", ba.isModuleBasicAction("zzGrip") && !ba.isModuleBasicAction("release") && !ba.isModuleBasicAction("nope"));
ok("A7 what is added is frozen and marked", Object.isFrozen(ba.allBasicActions().at(-1)) && ba.allBasicActions().at(-1).moduleAction === true);
ok("A8 a core key is refused", JSON.stringify(ba.addBasicActions([{ key: "release", name: "Mine", apCost: "1", checkType: "none" }])) === JSON.stringify({ added: [], skipped: ["release"] }) && ba.allBasicActions().find((a) => a.key === "release").name === "Release");
ok("A9 a key already added is refused", ba.addBasicActions([{ key: "zzGrip", name: "Again", apCost: "1", checkType: "none" }]).skipped.join() === "zzGrip" && ba.allBasicActions().length === coreCount + 2);
ok("A10 a key a skill action holds is refused", ba.addBasicActions([{ key: "treatWounds", name: "X", apCost: "1", checkType: "none" }], ["treatWounds"]).skipped.join() === "treatWounds");
ok("A11 an action with no key is refused", ba.addBasicActions([{ name: "X" }]).skipped.join() === "?");

/* ---- B. the register, run ------------------------------------------ */
const api = await load("module", "module-api.mjs");
const good = { key: "eosChangeGrip", name: "Change Grip", apCost: "Free", checkType: "none" };
ok("B1 nothing queued by default", api.queuedBasicActions().length === 0);
ok("B2 an action with no check is queued", api.queueBasicActions([good], "t") === 1 && api.queuedBasicActions().length === 1);
ok("B3 an Attack action needs what it rolls against", quietly(() => api.queueBasicActions([{ key: "a", name: "A", apCost: "1", checkType: "attack" }], "t")) === 0 && api.queueBasicActions([{ key: "a", name: "A", apCost: "1", checkType: "attack", against: "reflexDC" }], "t") === 1);
ok("B4 a skill check is not a basic action here", quietly(() => api.queueBasicActions([{ key: "b", name: "B", apCost: "1", checkType: "skill", against: "fixed" }], "t")) === 0);
ok("B5 an action listing skills is refused", quietly(() => api.queueBasicActions([{ key: "c", name: "C", apCost: "1", checkType: "none", skills: ["athletics"] }], "t")) === 0);
ok("B6 a missing name, key, cost or check type is refused", quietly(() => api.queueBasicActions([{ key: "d", apCost: "1", checkType: "none" }, { name: "E", apCost: "1", checkType: "none" }, { key: "f", name: "F", checkType: "none" }, { key: "g", name: "G", apCost: "1" }], "t")) === 0);
ok("B7 the same key twice is queued once", api.queueBasicActions([good], "t") === 0 && api.queuedBasicActions().filter((a) => a.key === "eosChangeGrip").length === 1);
ok("B8 what is queued is a copy", api.queuedBasicActions().find((a) => a.key === "eosChangeGrip") !== good);
ok("B9 one action, not in a list, is taken", api.queueBasicActions({ key: "h", name: "H", apCost: "1", checkType: "none" }, "t") === 1);

/* ---- C. the workflow ----------------------------------------------- */
const maw = read("module", "module-api-workflow.mjs");
ok("C1 the register is on the API a module is handed", /registerBasicActions: \(actions, moduleId\) => queueBasicActions\(actions, moduleId\),/.test(maw));
ok("C2 queued actions are pushed once, after the skill actions, sharing their key namespace", /const pendingBasic = queuedBasicActions\(\)\.filter\(\(a\) => !flushed\.basicActions\.has\(a\.key\)\);\n  if \(pendingBasic\.length\) \{\n    const \{ added, skipped \} = addBasicActions\(pendingBasic, SKILL_ACTIONS\.map\(\(a\) => a\.key\)\);\n    for \(const key of \[\.\.\.added, \.\.\.skipped\]\) flushed\.basicActions\.add\(key\);/.test(maw) && maw.indexOf("addSkillActions(pendingActions)") < maw.indexOf("addBasicActions(pendingBasic"));
ok("C3 a clash is reported", /module basic action "\$\{key\}" clashes with an action that exists and was not added\./.test(maw));

/* ---- D. the readers ------------------------------------------------- */
const sheet = read("module", "sheets", "actor-sheet.mjs");
// RE-PINNED 3.721.44 (R-0105): the grid is built from every basic action and
// then leaves out the ones this character chose to hide.
ok("D1 the sheet's Basic Actions grid lists every basic action", /const allBasic = allBasicActions\(\)(?:\.filter\(\(action\) => actionShownFor\(action, this\.actor\)\))?\.map\(\(action\) => \(\{/.test(sheet) && /context\.basicActions = choosing \? allBasic : allBasic\.filter/.test(sheet));
ok("D2 the sheet's button finds a module's action", /const registry = source === "special" \? SPECIAL_ACTIONS : allBasicActions\(\);/.test(sheet));
const aw = read("module", "combat", "action-workflow.mjs");
ok("D3 Ready offers a module's basic actions, in both places", (aw.match(/\.\.\.allBasicActions\(\)\.map\(\(a\) => \(\{ \.\.\.a, invokedSkillKey: null \}\)\),/g) ?? []).length === 2);
ok("D4 a held card finds a module's basic action", /\? \[\.\.\.allBasicActions\(\), \.\.\.SKILL_ACTIONS\]\.find\(\(a\) => a\.key === stored\.actionKey\) \?\? null/.test(aw));

/* ---- E. the hooks ---------------------------------------------------- */
ok("E1 an attempt can be refused, as before", /const attempt = \{ actor, action, targetActor, invokedSkillKey: requestedSkillKey, apCost: null(?: \}|,\n    heldChange: [^\n]+ \});\n  if \(globalThis\.Hooks\?\.call\?\.\("trgPrimeActionAttempt", attempt\) === false\) return null;/.test(aw));
ok("E2 a cost a listener sets is the cost of this attempt", /if \(attempt\.apCost !== null && attempt\.apCost !== undefined && String\(attempt\.apCost\)\.trim\(\) !== ""\) \{\n    action = \{ \.\.\.action, apCost: String\(attempt\.apCost\)\.trim\(\) \};\n  \}/.test(aw));
ok("E3 the cost is set before anything is charged", aw.indexOf("action = { ...action, apCost: String(attempt.apCost).trim() };") < aw.indexOf("ensureActionPoints(actor, action.apCost, action.name"));
ok("E4 a module's action with no check tells its module it was used", /const posted = await postCard\(actor, action\.name, lines\);\n    if \(isModuleBasicAction\(action\.key\)\) \{\n      Hooks\.callAll\("trgPrimeActionResolved", \{ actor, action, degree: null, resolvedDegree: null, targetActor, invokedSkillKey: null, total: null, timeOption: null, noCheck: true \}\);\n    \}\n    return posted;/.test(aw));
ok("E5 a core action with no check is not announced", (aw.match(/, noCheck: true \}/g) ?? []).length === 1 && /if \(isModuleBasicAction\(action\.key\)\) \{\n      Hooks\.callAll/.test(aw));
ok("E6 the chosen rung is kept", /let chosenTimeOption = null;\n  if \(actionLadder\) \{\n    const timeOption = await promptTimeLadder\(actionLadder\);\n    if \(!timeOption\) return null;\n    chosenTimeOption = \{ key: timeOption\.key, label: timeOption\.label, modifier: timeOption\.modifier, apCost: timeOption\.apCost \};/.test(aw));
ok("E7 it rides the outcome context", /const outcomeContext = \{\n[^\n]*\n    timeOption: chosenTimeOption,/.test(aw));
ok("E8 a held card keeps it, and a resumed one restores it", /timeOption: ctx\.timeOption \?\? null,/.test(aw) && /timeOption: stored\?\.timeOption \?\? null,/.test(aw));
ok("E9 the result hook hands it on", /Hooks\.callAll\("trgPrimeActionResolved", \{ actor, action, degree: rawDegree \?\? degree, resolvedDegree: degree, targetActor, invokedSkillKey, total: checkTotal, timeOption: chosenTimeOption \}\);/.test(aw) && /timeOption: chosenTimeOption = null,/.test(aw));

/* ---- Z ---------------------------------------------------------------- */
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.5 or later, in both files", atLeast(system.version, "3.721.5") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-5: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-5: OK — ${checks} checks.\n`);
