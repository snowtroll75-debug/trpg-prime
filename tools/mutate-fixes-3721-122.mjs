#!/usr/bin/env node
/** mutate-fixes-3721-122 — each break of R-0200 must fail verify-fixes-3721-122. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const IM = M("module", "item-moves.mjs");
const PT = M("module", "party-transfers.mjs");
const SH = M("module", "sheets", "actor-sheet.mjs");
const AD = M("module", "item-add-workflow.mjs");
const PH = M("templates", "actor", "party-sheet.hbs");
const CHECK = M("tools", "verify-fixes-3721-122.mjs");
const MUTATIONS = [
  { file: IM, name: "THE DEFECT: no row can be picked up", from: 'row.classList.add("draggable");', to: "{}", breaks: "A1" },
  { file: IM, name: "every row can be, spells too", from: "if (isLootItem(actor?.items?.get?.(row.dataset.itemId)))", to: "if (true)", breaks: "A2" },
  { file: IM, name: "a drop from another actor copies again", from: 'if (source?.documentName !== "Actor" ||', to: "if (true ||", breaks: "B3" },
  { file: IM, name: "a player may copy", from: "canCopy: isGM === true", to: "canCopy: true", breaks: "B4" },
  { file: IM, name: "a player may take from anybody", from: "if (!isGM && !source.isOwner)", to: "if (false)", breaks: "B5" },
  { file: IM, name: "granted goods may be moved off", from: "canMove: !kept", to: "canMove: true", breaks: "B6" },
  { file: PT, name: "a player's deposit can be silent", from: "if (!(request.quiet && requesterIsGM))", to: "if (!request.quiet)", breaks: "C2" },
  { file: SH, name: "the rows are marked too late", from: "    markDraggable(this.element, this.actor);\n    super._onRender?.(context, options);", to: "    super._onRender?.(context, options);\n    markDraggable(this.element, this.actor);", breaks: "C3" },
  { file: SH, name: "anyone who can look can drag", from: "    return this.document.isOwner;\n  }\n\n  async _onFirstRender", to: "    return true;\n  }\n\n  async _onFirstRender", breaks: "C4" },
  { file: SH, name: "the sheet jumps to the top after every item", from: 'scrollable: [".sheet-tab-panel.active"]', to: "scrollable: []", breaks: "C9" },
  { file: PH, name: "the party's rows cannot be picked up", from: "loot-row draggable", to: "loot-row", breaks: "C6" },
  { file: AD, name: "the drop is not asked about", from: "if (await moveDroppedItem(actor, item, meaning)) return null;", to: "", breaks: "C8" }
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
    process.stderr.write("mutate-fixes-3721-122: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-122: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-122: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
