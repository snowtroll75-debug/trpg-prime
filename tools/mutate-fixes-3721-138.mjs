#!/usr/bin/env node
/** mutate-fixes-3721-138 — each break of R-0216 must fail verify-fixes-3721-138. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const CHECK = M("tools", "verify-fixes-3721-138.mjs");
const RP = M("module", "rune-purchase.mjs");
const WF = M("module", "rune-purchase-workflow.mjs");
const RT = M("module", "rune-transfer.mjs");
const TW = M("module", "rune-transfer-workflow.mjs");
const DI = M("module", "documents", "item.mjs");
const MUTATIONS = [
  { file: RP, name: "the Potency it stands on is charged for", from: 'sum.price - (rune.potency ? 0 : runePrice(kind, "potency", 1))', to: "sum.price", breaks: "A1" },
  { file: RP, name: "a spell's level is lost", from: "Math.max(Number(tier.level) || 0, sum.minimumLevel)", to: "Number(tier.level) || 0", breaks: "A4" },
  { file: RP, name: "a blank creature kind is sold", from: '!String(entry.parameter ?? "").trim()', to: "false", breaks: "A3" },
  { file: RP, name: "one energy type does for two", from: "types.length < allowed", to: "types.length < 1", breaks: "A3" },
  { file: RP, name: "a cracked stone is offered", from: "!isCracked(i)", to: "true", breaks: "B1" },
  { file: RP, name: "a full stone is offered", from: '&& !splitRuneEntries(i.system?.runes ?? "").length);', to: ");", breaks: "B1" },
  { file: RP, name: "the wrong kind of item takes it", from: "if (!homes.includes(kind)) return", to: "if (false) return", breaks: "D1" },
  { file: RP, name: "a cheap Potency goes on a shield", from: 'return worth(bought) === worth(kind) ? ""', to: 'return true ? ""', breaks: "D2" },
  { file: RP, name: "the old Potency stays", from: "before.filter((e) => entryKey(e) === key)", to: "[]", breaks: "D4" },
  { file: RP, name: "a stone keeps its rune's price", from: "- (Number(stored.price) || 0)", to: "", breaks: "B5" },
  { file: WF, name: "nothing is paid", from: 'if (action === "buy") {', to: "if (false) {", breaks: "C1" },
  { file: WF, name: "a stone used meanwhile is still written on", from: "if (stoneId && !own) {", to: "if (false) {", breaks: "C5" },
  { file: WF, name: "a whole stack is inscribed", from: "if (own && stack === 1) {", to: "if (own) {", breaks: "C4" },
  { file: RT, name: "arrows give up their Potency", from: 'if (item?.type === "ammunition") continue;', to: "", breaks: "D6" },
  { file: TW, name: "two Potency stones read alike", from: "${esc(item.name)}${madeFor(item)}", to: "${esc(item.name)}", breaks: "E5" },
  { file: TW, name: "the transfer does not ask", from: "  if (misfit) {", to: "  if (false) {", breaks: "E2" },
  { file: DI, name: "the stone is never set back", from: "      if (emptied) {", to: "      if (false) {", breaks: "E3" }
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
    process.stderr.write("mutate-fixes-3721-138: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-138: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-138: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
