#!/usr/bin/env node
/**
 * mutate-fixes-3721-3 — can verify-fixes-3721-3 fail? NEW at 3.721.3: a read-only sheet's tabs.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const MJS = M("module", "sheets", "actor-sheet.mjs");
const HBS = M("templates", "actor", "actor-sheet.hbs");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-3.mjs");

const MUTATIONS = [
  { file: HBS, name: "the tab buttons lose the mark", from: "data-action=\"selectTab\"\n        data-player-ok", to: "data-action=\"selectTab\"", breaks: "A1/A2/A3" },
  { file: HBS, name: "the Attributes button loses the mark", from: "data-action=\"toggleAttributeDetails\" data-player-ok", to: "data-action=\"toggleAttributeDetails\"", breaks: "A2/A3" },
  { file: HBS, name: "the Proficiencies button loses the mark", from: "data-action=\"showProficiencies\" data-player-ok", to: "data-action=\"showProficiencies\"", breaks: "A2/A3" },
  { file: HBS, name: "the permanent-effects button loses the mark", from: "data-action=\"togglePermanentEffects\" data-player-ok", to: "data-action=\"togglePermanentEffects\"", breaks: "A2/A3" },
  { file: HBS, name: "a button that writes the actor is marked", from: "data-action=\"toggleShieldArm\"", to: "data-action=\"toggleShieldArm\" data-player-ok", breaks: "A2/A3" },
  { file: MJS, name: "a marked handler writes the actor", from: "    this._attributesExpanded = expanded;\n", to: "    this._attributesExpanded = expanded;\n    this.actor.update({});\n", breaks: "B" },
  { file: MJS, name: "the sheet has no pass of its own", from: "  _toggleDisabled(disabled) {", to: "  _toggleDisabledOff(disabled) {", breaks: "C1" },
  { file: MJS, name: "what the template disabled is read after Foundry's pass", from: "    const offAlready = new Set(marked.filter((el) => el.disabled));\n    super._toggleDisabled(disabled);\n", to: "    super._toggleDisabled(disabled);\n    const offAlready = new Set(marked.filter((el) => el.disabled));\n", breaks: "C2" },
  { file: MJS, name: "Foundry's pass is skipped", from: "    super._toggleDisabled(disabled);\n    if (!disabled) return;", to: "    if (!disabled) return;", breaks: "C2/C3" },
  { file: MJS, name: "an editable sheet is touched too", from: "    super._toggleDisabled(disabled);\n    if (!disabled) return;\n", to: "    super._toggleDisabled(disabled);\n", breaks: "C3" },
  { file: MJS, name: "Limited is enough", from: "    if (!this.document?.testUserPermission?.(game.user, \"OBSERVER\")) return;\n", to: "", breaks: "C4" },
  { file: MJS, name: "the permission asked is Limited", from: "testUserPermission?.(game.user, \"OBSERVER\")", to: "testUserPermission?.(game.user, \"LIMITED\")", breaks: "C4" },
  { file: MJS, name: "a control the template disabled is enabled", from: "      if (!offAlready.has(el)) el.disabled = false;", to: "      el.disabled = false;", breaks: "C5" },
  { file: MJS, name: "every button is enabled", from: "    for (const el of marked) {\n      if (!offAlready.has(el)) el.disabled = false;", to: "    for (const el of this.element.querySelectorAll(\"button\")) {\n      if (!offAlready.has(el)) el.disabled = false;", breaks: "C4/C5/C6" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.130\"", to: "\"version\": \"3.721.2\"", breaks: "Z" },
  { file: PJ, name: "package.json is left behind", from: "\"version\": \"3.721.130\"", to: "\"version\": \"3.721.2\"", breaks: "Z" }
];

function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([MJS, HBS, SJ, PJ, CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-3: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-3: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-3: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
