#!/usr/bin/env node
/** mutate-fixes-3721-86 — each break of R-0148 (awareness-based target selection) must fail verify-fixes-3721-86. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const RU = M("module", "combat", "target-eligibility.mjs");
const WF = M("module", "combat", "target-eligibility-workflow.mjs");
const TG = M("module", "combat", "targeting.mjs");
const AW = M("module", "combat", "action-workflow.mjs");
const AT = M("module", "combat", "attack-workflow.mjs");
const CW = M("module", "magic", "cast-workflow.mjs");
const CX = M("module", "codex-actions-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-86.mjs");

const MUTATIONS = [
  { file: RU, name: "an unknown creature outside combat is offered", from: '  return { eligible: false, aware, why: "unaware" };', to: '  return { eligible: true, aware, why: "unaware" };', breaks: "A4" },
  { file: RU, name: "a combatant the actor does not know is left out", from: '  if (inCombat) return { eligible: true, aware, why: "combat" };\n', to: "", breaks: "A3" },
  { file: RU, name: "anyone's detection counts for everyone", from: 'else if (observerKey && detectedByList(detectedBy).includes(String(observerKey))) why = "detected";', to: 'else if (detectedByList(detectedBy).length) why = "detected";', breaks: "A5" },
  { file: RU, name: "the actor drops out of its own list", from: '  if (isSelf) return { eligible: true, aware: true, why: "self" };\n', to: "", breaks: "A6" },
  { file: RU, name: "neutrals are allies", from: '  return (x === FRIENDLY && y === FRIENDLY) || (x === HOSTILE && y === HOSTILE);', to: '  return x === y;', breaks: "A7" },
  { file: RU, name: "a GM-hidden combatant shown to a player", from: '  if (gmHiddenFromUser) return { eligible: false, aware: false, why: "hidden by the GM" };\n', to: "", breaks: "A8" },
  { file: RU, name: "Hidden made unknown", from: 'export const UNSEEN_CONDITIONS = Object.freeze(["undetected", "unnoticed"]);', to: 'export const UNSEEN_CONDITIONS = Object.freeze(["undetected", "unnoticed", "hidden"]);', breaks: "A10" },
  { file: WF, name: "combat on any scene counts", from: "    if (combat.scene && combat.scene.id !== sceneId) continue;\n", to: "", breaks: "B3" },
  { file: WF, name: "a hidden combatant counts for players", from: "      if (!gm && c.hidden) continue;\n", to: "", breaks: "B3" },
  { file: WF, name: "a linked character not matched by its actor", from: "      if (linkedActorId && c.actorId === linkedActorId) return true;\n", to: "", breaks: "B6" },
  { file: TG, name: "the picker lists every token again", from: "    return canvas.tokens.placeables.filter((t) => eligible.has(t.id) || manual.has(t.id));", to: "    return canvas.tokens.placeables;", breaks: "C1" },
  { file: TG, name: "a hand-targeted token taken out of the list", from: "    return canvas.tokens.placeables.filter((t) => eligible.has(t.id) || manual.has(t.id));", to: "    return canvas.tokens.placeables.filter((t) => eligible.has(t.id));", breaks: "C1" },
  { file: TG, name: "no check on confirm", from: "  const selectedIds = new Set(result.filter(stillEligible));", to: "  const selectedIds = new Set(result);", breaks: "C2" },
  { file: TG, name: "a hand-targeted tick refused on confirm", from: "(currentlyTargeted.has(id) || tokenEligibility(actor, token).eligible)", to: "tokenEligibility(actor, token).eligible", breaks: "C2" },
  { file: WF, name: "T-key targeting refused again", from: "  Hooks.on(\"renderTokenHUD\"", to: "  Hooks.on(\"targetToken\", () => {});\n  Hooks.on(\"renderTokenHUD\"", breaks: "C3" },
  { file: AW, name: "an action drops the user's targets", from: "  const { DialogV2 } = foundry.applications.api;\n  let invokedSkillKey = requestedSkillKey;", to: "  const { DialogV2 } = foundry.applications.api;\n  (await import(\"./target-eligibility-workflow.mjs\"));\n  let invokedSkillKey = requestedSkillKey;", breaks: "C4" },
  { file: WF, name: "the list survives the creature being seen", from: "    if (doc?.getFlag?.(SYSTEM_ID, DETECTED_BY_FLAG)) await doc.unsetFlag(SYSTEM_ID, DETECTED_BY_FLAG);\n", to: "", breaks: "D1" },
  { file: RU, name: "every NPC starts hidden, not only hostile ones", from: 'actorType === "npc" && Number(disposition) === HOSTILE;', to: 'actorType === "npc";', breaks: "E1" },
  { file: RU, name: "the setting ignored", from: "  return Boolean(enabled) && !keepRevealed", to: "  return !keepRevealed", breaks: "E1" },
  { file: WF, name: "not GM-hidden", from: "if (newTokenStartsHidden(tokenDocument, options)) tokenDocument.updateSource({ hidden: true });", to: "if (newTokenStartsHidden(tokenDocument, options)) void 0;", breaks: "E2" },
  { file: WF, name: "not Undetected", from: '      await actor.toggleStatusEffect("undetected", { active: true });\n', to: "", breaks: "E3" },
  { file: WF, name: "the setting off by default", from: "    type: Boolean,\n    default: true", to: "    type: Boolean,\n    default: false", breaks: "E4" },
  { file: CX, name: "a split twin hidden mid-fight", from: 'await token.parent.createEmbeddedDocuments("Token", placements, { trgKeepRevealed: true });', to: 'await token.parent.createEmbeddedDocuments("Token", placements);', breaks: "E5" },
  { file: WF, name: "the Detected by button shown to players", from: "    if (!game.user?.isGM) return;\n    const token = hud?.object;", to: "    const token = hud?.object;", breaks: "D2" }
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
    process.stderr.write("mutate-fixes-3721-86: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-86: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-86: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
