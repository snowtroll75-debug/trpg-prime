#!/usr/bin/env node
/**
 * mutate-fixes-3721-29 — can verify-fixes-3721-29 fail? NEW at 3.721.29: a module's forced save is rolled where the creature is owned (R-0083); a save a card cannot name (R-0084).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const CM = M("module", "dice", "check-modifiers.mjs");
const WF = M("module", "module-api-workflow.mjs");
const RELAY = M("module", "combat", "target-relay-workflow.mjs");
const SR = M("module", "magic", "save-reaction-spells.mjs");
const SW = M("module", "magic", "save-reaction-spells-workflow.mjs");
const REF = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const RN = M("Reports/release-notes-3.721.29.md");
const CL = M("CHANGELOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-29.mjs");

const MUTATIONS = [
  { file: WF, name: "THE DEFECT: another's save is rolled on this client", from: "        if (savesElsewhere(full, game.user)) {\n          const { rollSaveFor } = await import(\"./combat/target-relay-workflow.mjs\");\n          return rollSaveFor(full.actor, full);\n        }\n", to: "", breaks: "R7" },
  { file: WF, name: "the relay is handed the config without the sheet's modifiers", from: "          return rollSaveFor(full.actor, full);", to: "          return rollSaveFor(full.actor, config);", breaks: "R7" },
  { file: WF, name: "the relay is asked without the user", from: "        if (savesElsewhere(full, game.user)) {", to: "        if (savesElsewhere(full)) {", breaks: "R7" },
  { file: WF, name: "everything else is rolled without the sheet's modifiers", from: "        return (await import(\"./dice/check.mjs\")).TRGCheck.roll(full);", to: "        return (await import(\"./dice/check.mjs\")).TRGCheck.roll(config);", breaks: "R7" },
  { file: CM, name: "a skill check is relayed too", from: "  if (lower(config?.type) !== \"save\") return false;\n  const actor = config?.actor;", to: "  const actor = config?.actor;", breaks: "R4" },
  { file: CM, name: "the save's type is read by its letter case", from: "  if (lower(config?.type) !== \"save\") return false;\n  const actor = config?.actor;", to: "  if (config?.type !== \"save\") return false;\n  const actor = config?.actor;", breaks: "R1" },
  { file: CM, name: "the GM's client relays to itself", from: "  if (user?.isGM) return false;\n  return actor.isOwner === false;", to: "  return actor.isOwner === false;", breaks: "R3" },
  { file: CM, name: "a save with no creature is relayed", from: "  if (!actor) return false;\n  if (user?.isGM) return false;", to: "  if (!actor) return true;\n  if (user?.isGM) return false;", breaks: "R5" },
  { file: CM, name: "the user's own creature's save is relayed", from: "  return actor.isOwner === false;", to: "  return true;", breaks: "R2" },
  { file: CM, name: "a creature that does not say who owns it is relayed", from: "  return actor.isOwner === false;", to: "  return !actor.isOwner;", breaks: "R5" },
  { file: CM, name: "nothing is ever relayed", from: "  return actor.isOwner === false;", to: "  return false;", breaks: "R1" },
  { file: CM, name: "a forced save brings no modifiers", from: "      if (!Array.isArray(out.modifiers)) out.modifiers = saveCheckModifiers(system, save);", to: "", breaks: "R6" },
  { file: RELAY, name: "rollSaveFor never asks the GM", from: "  const reply = await ask(RELAY_ACTIONS.SAVE, target, { params: plain });", to: "  const reply = { ok: false };", breaks: "R8" },
  { file: RELAY, name: "rollSaveFor relays from the GM's own client", from: "  if (!target || !needsRelay(target) || game.user?.isGM) return rollSaveHere(target, params);", to: "  if (!target || !needsRelay(target)) return rollSaveHere(target, params);", breaks: "R8" },
  { file: SR, name: "THE DEFECT: an unnamed save is a Saving save", from: "  return name ? `${name.charAt(0).toUpperCase()}${name.slice(1)} save` : \"saving throw\";", to: "  return `${(name || \"saving\").charAt(0).toUpperCase()}${(name || \"saving\").slice(1)} save`;", breaks: "W1" },
  { file: SR, name: "a named save loses its capital", from: "  return name ? `${name.charAt(0).toUpperCase()}${name.slice(1)} save` : \"saving throw\";", to: "  return name ? `${name} save` : \"saving throw\";", breaks: "W1" },
  { file: SR, name: "a save of blanks is named", from: "  const name = String(subject ?? \"\").trim();", to: "  const name = String(subject ?? \"\");", breaks: "W1" },
  { file: SW, name: "Fateful Temptation names the save itself", from: "  const saveName = saveWording(check.subject);\n  const against", to: "  const saveName = String(check.subject || \"saving\").replace(/^./, (c) => c.toUpperCase());\n  const against", breaks: "W2" },
  { file: SW, name: "Fateful Temptation says save twice", from: "must attempt a ${esc(saveName)}${against}.</p>", to: "must attempt a ${esc(saveName)} save${against}.</p>", breaks: "W2" },
  { file: SW, name: "Lucky Break says save twice", from: "<p><strong>${esc(actor.name)}</strong>'s ${esc(saveName)} is a <strong>", to: "<p><strong>${esc(actor.name)}</strong>'s ${esc(saveName)} save is a <strong>", breaks: "W2" },
  { file: SW, name: "Unity's question says Save save", from: "must attempt a ${esc(saveWording(subject))}${against}.</p>", to: "must attempt a ${esc(saveName)} save${against}.</p>", breaks: "W3" },
  { file: REF, name: "the API reference has no heading", from: "## Changed in 3.721.29", to: "## Changed later", breaks: "D1" },
  { file: LOG, name: "the repair log lacks the relay's entry", from: "## R-0083 ", to: "## R-00830 ", breaks: "D2" },
  { file: LOG, name: "the repair log lacks the wording's entry", from: "## R-0084 ", to: "## R-00840 ", breaks: "D2" },
  { file: CL, name: "the changelog has no entry", from: "## 3.721.29 — 8 December 2026", to: "## Later", breaks: "D3" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.101\"", to: "\"version\": \"3.721.28\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.101\"", to: "\"version\": \"3.721.28\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-29: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-29: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-29: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
