#!/usr/bin/env node
/**
 * verify-fixes-3721-3 — a sheet that cannot be edited can still be read.
 *
 * Found on 28 November 2026 during the companion-module spell sweep and
 * confirmed by Graham: an actor opened straight from a compendium showed
 * its Summary tab and no other, because Foundry disables every control
 * of a sheet its user may not edit, the tab buttons included.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
function ok(label, condition, detail = "") {
  checks += 1;
  if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
}
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");
const hbs = read("templates", "actor", "actor-sheet.hbs");
const mjs = read("module", "sheets", "actor-sheet.mjs");

// The opening tag of every element carrying a data-action.
const tags = [...hbs.matchAll(/<(button|a|input|select)\b[^>]*?data-action="([A-Za-z]+)"[^>]*>/gs)].map((m) => ({ action: m[2], tag: m[0] }));
const marked = tags.filter((t) => /\sdata-player-ok(\s|>)/.test(t.tag)).map((t) => t.action).sort();
// FIVE AT 3.721.74: the PC helper's list (showOutstanding) shows what is left
// to spend and opens a tab; it writes nothing (R-0136).
const VIEW_ONLY = ["selectTab", "showOutstanding", "showProficiencies", "toggleAttributeDetails", "toggleContainer", "toggleMagicCard", "togglePermanentEffects"];

ok("A1 the tab buttons are marked", tags.some((t) => t.action === "selectTab" && /\sdata-player-ok(\s|>)/.test(t.tag)));
// SEVEN AT 3.721.131: a container folds (R-0209).
// SIX AT 3.721.115: the Magic tab's seven cards open and close (R-0193).
ok("A2 the marked controls are exactly the seven that only change what is shown", JSON.stringify([...new Set(marked)]) === JSON.stringify(VIEW_ONLY), marked.join(","));
ok("A3 nothing else in the template carries the mark", (hbs.match(/data-player-ok/g) ?? []).length === marked.length && marked.length === 19);

// Each marked handler writes nothing: no update, create, delete, flag or roll.
for (const name of VIEW_ONLY) {
  const found = new RegExp(`\\n  static (async )?${name}\\(`).exec(mjs);
  const start = found ? found.index + 1 : -1;
  const body = start >= 0 ? mjs.slice(start, mjs.indexOf("\n  }\n", start)).replace("this.#openMagicCards.delete(key)", "") : "";
  ok(`B ${name} exists`, body.length > 0);
  ok(`B ${name} writes nothing`, body.length > 0 && !/\.update\(|\.create\(|\.delete\(|EmbeddedDocuments\(|setFlag\(|unsetFlag\(|rollCheck|\.roll\(/.test(body));
}

const at = mjs.indexOf("  _toggleDisabled(disabled) {");
const fn = at >= 0 ? mjs.slice(at, mjs.indexOf("\n  }\n", at)) : "";
ok("C1 the sheet has its own pass", fn.length > 0);
ok("C2 what the template disabled is remembered before Foundry's pass", /const marked = Array\.from\(this\.element\?\.querySelectorAll\("\[data-player-ok\]"\) \?\? \[\]\);\n    const offAlready = new Set\(marked\.filter\(\(el\) => el\.disabled\)\);\n    super\._toggleDisabled\(disabled\);/.test(fn));
ok("C3 an editable sheet is left exactly as Foundry leaves it", /super\._toggleDisabled\(disabled\);\n    if \(!disabled\) return;/.test(fn));
ok("C4 Limited is not enough", /if \(!this\.document\?\.testUserPermission\?\.\(game\.user, "OBSERVER"\)\) return;\n    for \(const el of marked\)/.test(fn));
ok("C5 only the marked controls are enabled, and not one the template disabled", /for \(const el of marked\) \{\n      if \(!offAlready\.has\(el\)\) el\.disabled = false;\n    \}/.test(fn));
ok("C6 nothing else is enabled", (fn.match(/\.disabled = false/g) ?? []).length === 1 && !/querySelectorAll\("(button|input|select|\*)/.test(fn));

const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.3 or later, in both files", atLeast(system.version, "3.721.3") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-3: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-3: OK — ${checks} checks.\n`);
