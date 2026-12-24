#!/usr/bin/env node
/** mutate-fixes-3721-97 — each break of R-0160 and R-0161 (Charge and the other targeted basic actions choose their target from a list) must fail verify-fixes-3721-97. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const WF = M("module", "combat", "action-workflow.mjs");
const CH = M("module", "combat", "charge.mjs");
const AC = M("module", "combat", "action.mjs");
const CHECK = M("tools", "verify-fixes-3721-97.mjs");

const MUTATIONS = [
  { file: CH, name: "several targets taken as the first", from: "  if (others.length === 1 && (asked ? ids.length === 1 : true)) return { id: others[0] };", to: "  if (others.length >= 1 && (asked ? ids.length === 1 : true)) return { id: others[0] };", breaks: "A3" },
  { file: CH, name: "a group chosen in the picker accepted", from: "(asked ? ids.length === 1 : true)", to: "(true)", breaks: "A10" },
  { file: CH, name: "the picker asked again for ever", from: "  if (!asked) return { ask: true };", to: "  if (ids.length !== 1) return { ask: true };", breaks: "A7, A8" },
  { file: CH, name: "the charger charges itself", from: "  const others = ids.filter((id) => id !== selfId);", to: "  const others = ids;", breaks: "A4, A9" },
  { file: CH, name: "self chosen reported as nothing chosen", from: "  if (ids.length === 1) return { reason: \"Charge: you cannot charge yourself.\" };\n", to: "", breaks: "A9" },
  { file: WF, name: "the old stop back", from: "        let choice = chargeTargetChoice(targetedIds(), selfId);\n        if (choice.ask) {", to: "        let choice = chargeTargetChoice(targetedIds(), selfId);\n        if (choice.ask) { ui.notifications.warn(\"Charge: target the creature you are charging first.\"); return null; }\n        if (choice.ask) {", breaks: "B2, B4" },
  { file: WF, name: "no picker", from: "          const chosen = await promptTargetSelection(actor, {\n            title: \"Charge — Choose Your Target\",", to: "          const chosen = true; void ({\n            title: \"Charge — Choose Your Target\",", breaks: "B4" },
  { file: WF, name: "a cancelled picker charges anyway", from: "          if (!chosen) return null;\n          choice = chargeTargetChoice(targetedIds(), selfId, { asked: true });", to: "          choice = chargeTargetChoice(targetedIds(), selfId, { asked: true });", breaks: "B5" },
  { file: WF, name: "a refusal ignored", from: "        if (choice.reason) {\n          ui.notifications.warn(choice.reason);\n          return null;\n        }\n", to: "", breaks: "B6" },
  { file: WF, name: "the first target armed, not the chosen one", from: "        const targetToken = Array.from(game.user?.targets ?? []).find((t) => (t.document?.id ?? t.id) === choice.id) ?? null;", to: "        const targetToken = game.user?.targets?.first?.() ?? null;", breaks: "B7" },
  { file: AC, name: "every action with a check asks", from: "  return [].concat(against ?? \"none\").some((key) => ![\"none\", \"selfLevelDC\", \"fixed\"].includes(String(key ?? \"none\")));", to: "  return [].concat(against ?? \"none\").some((key) => ![\"none\"].includes(String(key ?? \"none\")));", breaks: "C7" },
  { file: AC, name: "Coup de Grace not asked", from: "const TARGETED_WITHOUT_A_DC = Object.freeze([\"coupDeGrace\"]);", to: "const TARGETED_WITHOUT_A_DC = Object.freeze([]);", breaks: "C1" },
  { file: AC, name: "asked with a target already set", from: "  if (Number(targeted) > 0) return false;\n", to: "", breaks: "C2" },
  { file: AC, name: "a reaction asked", from: "  if (!(basic || SKILL_ACTIONS_ON_ONE_CREATURE.includes(key)) || programmatic || skip) return false;", to: "  if (!(basic || SKILL_ACTIONS_ON_ONE_CREATURE.includes(key)) || skip) return false;", breaks: "C3" },
  { file: AC, name: "the modifier key no longer skips", from: "  if (!(basic || SKILL_ACTIONS_ON_ONE_CREATURE.includes(key)) || programmatic || skip) return false;", to: "  if (!(basic || SKILL_ACTIONS_ON_ONE_CREATURE.includes(key)) || programmatic) return false;", breaks: "C4" },
  { file: AC, name: "every action with a target number asked", from: "  if (!(basic || SKILL_ACTIONS_ON_ONE_CREATURE.includes(key)) || programmatic || skip) return false;", to: "  if (programmatic || skip) return false;", breaks: "C5, D1" },
  { file: WF, name: "a cancelled list rolls on", from: "      prompt: `Choose the creature ${action.name} is used on.`\n    });\n    if (!chosen) return null;\n", to: "      prompt: `Choose the creature ${action.name} is used on.`\n    });\n    void chosen;\n", breaks: "C9" },
  { file: WF, name: "the target read before the list", from: "  if (!presetDispel && basicActionAsksForTarget({", to: "  const targetActorEarly = presetDispel ? null : firstTargetActor(); void targetActorEarly;\n  if (false && basicActionAsksForTarget({", breaks: "C8" },
  { file: WF, name: "reactions asked by the workflow", from: "    programmatic: Boolean(reachExempt) || presetDice !== null || dcOverride !== null,", to: "    programmatic: false,", breaks: "C8" },
  { file: WF, name: "the Coup de Grace stop tells you to target first again", from: "Coup de Grace needs a target: the helpless opponent.", to: "Coup de Grace needs a target — select the helpless opponent's token first.", breaks: "C11" },
  { file: AC, name: "skill actions not asked", from: "  if (!(basic || SKILL_ACTIONS_ON_ONE_CREATURE.includes(key)) || programmatic || skip) return false;", to: "  if (!basic || programmatic || skip) return false;", breaks: "D1" },
  { file: AC, name: "Feint dropped from the list", from: "  \"aggravate\", \"feint\", \"command\",", to: "  \"aggravate\", \"command\",", breaks: "D1" },
  { file: AC, name: "Hide added to the list", from: "  \"aggravate\", \"feint\", \"command\",", to: "  \"aggravate\", \"hide\", \"feint\", \"command\",", breaks: "D1, D3" },
  { file: M("module", "data", "basic-actions.mjs"), name: "the Coup de Grace description says target first again", from: "(your target, or chosen from the list when you have none)", to: "(target their token first)", breaks: "C11" },
  { file: WF, name: "the answer after the picker read as a first look", from: "          choice = chargeTargetChoice(targetedIds(), selfId, { asked: true });", to: "          choice = chargeTargetChoice(targetedIds(), selfId);", breaks: "B5" }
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
    process.stderr.write("mutate-fixes-3721-97: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-97: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-97: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
