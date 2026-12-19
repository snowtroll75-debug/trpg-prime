#!/usr/bin/env node
/**
 * mutate-fixes-3721-45 — each break of R-0106 must fail verify-fixes-3721-45.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const HID = M("module", "sheets", "hidden-actions.mjs");
const SHEET = M("module", "sheets", "actor-sheet.mjs");
const HBS = M("templates", "actor", "actor-sheet.hbs");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const NOTES = M("Reports/release-notes-3.721.45.md");
const API = M("TRG_CORE_API_REFERENCE.md");
const CHECK = M("tools", "verify-fixes-3721-45.mjs");

const MUTATIONS = [
  { file: HBS, name: "THE OLD WAY: the bare round button", edit: (t) => t.replace(/            <div class="button-group compact">\n              <button type="button" data-action="chooseActions"/, "            <button type=\"button\" data-action=\"chooseActions\""), breaks: "B1, B2" },
  { file: M("styles", "trg-prime.css"), name: "the hint flush to the edge", from: "    margin: 6px 11px 0;\n", to: "", breaks: "B4" },
  { file: HID, name: "THE OLD WAY: no default", from: "  return action?.hiddenByDefault === true ? !shown.has(key) : hidden.has(key);", to: "  return hidden.has(key);", breaks: "D1" },
  { file: HID, name: "a shown firearm action stays hidden", from: "? !shown.has(key)", to: "? true", breaks: "D2" },
  { file: HID, name: "the hidden list governs a default", from: "  return action?.hiddenByDefault === true ? !shown.has(key) : hidden.has(key);", to: "  return hidden.has(key) || (action?.hiddenByDefault === true && !shown.has(key));", breaks: "D4" },
  { file: HID, name: "showing writes the hidden list", from: "? SHOWN_ACTIONS_FLAG : HIDDEN_ACTIONS_FLAG;", to: "? HIDDEN_ACTIONS_FLAG : HIDDEN_ACTIONS_FLAG;", breaks: "D5" },
  { file: SHEET, name: "the sheet ignores the shown list", from: "hidden: isActionHidden(action, hidden, shown)", to: "hidden: hidden.has(action.key)", breaks: "D8" },
  { file: SHEET, name: "the toggle always writes the hidden list", from: "    const flag = toggleFlagFor(action);", to: "    const flag = \"hiddenActions\";", breaks: "D9" },
  { file: HBS, name: "the hint is silent", from: " Firearm actions start hidden: click one to show it.", to: "", breaks: "D10" },
  { file: LOG, name: "no repair log entry", from: "## R-0106 ", to: "## R-9106 ", breaks: "R1" },
  { file: NOTES, name: "notes silent", edit: (t) => t.replaceAll("hiddenByDefault", "hiddenDefault"), breaks: "R2" },
  { file: API, name: "API reference silent", edit: (t) => t.replaceAll("hiddenByDefault", "hiddenDefault"), breaks: "R3" }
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
    process.stderr.write("mutate-fixes-3721-45: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-45: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-45: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
