#!/usr/bin/env node
/** mutate-fixes-3721-112 — each break of R-0186 must fail verify-fixes-3721-112. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const HC = M("module", "combat", "held-change.mjs");
const WF = M("module", "combat", "held-change-workflow.mjs");
const AW = M("module", "combat", "action-workflow.mjs");
const SHEET = M("module", "sheets", "actor-sheet.mjs");
const ICONS = M("module", "sourcebook-icons.mjs");
const REP = M("module", "magic", "repertoire.mjs");
const HBS = M("templates", "actor", "actor-sheet.hbs");
const CHECK = M("tools", "verify-fixes-3721-112.mjs");
const MUTATIONS = [
  { file: HC, name: "the grip does not move", from: "const twoHanded = gripAfterChange(item);", to: "const twoHanded = !gripAfterChange(item);", breaks: "A1" },
  { file: WF, name: "a full hand is not refused", from: "if (!hands.allowed) {", to: "if (false) {", breaks: "B2" },
  { file: WF, name: "in combat it is Release", from: "BASIC_ACTIONS.find((a) => a.key === \"interact\"), { heldChange: { item, equip: true, regrip", to: "BASIC_ACTIONS.find((a) => a.key === \"release\"), { heldChange: { item, equip: true, regrip", breaks: "B3" },
  { file: AW, name: "the card says it was drawn", from: "line(heldChange.line ?? heldChangeLine(", to: "line(heldChangeLine(", breaks: "C1" },
  { file: SHEET, name: "every weapon shows it", from: "gripChangeCandidates([item]).length > 0;", to: "true;", breaks: "D2" },
  { file: HBS, name: "the button says the other grip", from: "then Interact, 1 AP)\">\n                  <span>{{#if item.system.twoHandedGrip}}2H{{else}}1H", to: "then Interact, 1 AP)\">\n                  <span>{{#if item.system.twoHandedGrip}}1H{{else}}2H", breaks: "D3" },
  { file: ICONS, name: "a chosen picture is replaced", from: " && PLACEHOLDER.test(held) ? img", to: " ? img", breaks: "E2" },
  { file: ICONS, name: "every client writes it", from: "    if (!isActingGM()) return;\n", to: "", breaks: "E3" },
  { file: HC, name: "every change is free", from: "String(record.combatId) !== String(combat.id) || Number(record.round) !== Number(combat.round)", to: "true", breaks: "A3" },
  { file: WF, name: "the free change is not remembered", from: "if (inFight && free) {", to: "if (false) {", breaks: "B4" },
  { file: SHEET, name: "THE DEFECT: the column shows the full Class Bonus", from: "Number(system.skills?.[key]?.classSkillValue ?? 0)", to: "Number(system.identity?.classBonus ?? 0) * (system.skills?.[key]?.classSkillSources?.length ?? 0)", breaks: "F2" },
  { file: REP, name: "a grant-only spell is offered", from: "?.grantOnly === true", to: "?.grantOnly === 1", breaks: "G1" }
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
    process.stderr.write("mutate-fixes-3721-112: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-112: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-112: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
