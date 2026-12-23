#!/usr/bin/env node
/** mutate-fixes-3721-64 — each break of R-0125 (1/minute and 1/hour clocks; an unknown frequency refused) must fail verify-fixes-3721-64. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const RD = M("module", "rune-declarations.mjs");
const WU = M("module", "wondrous-use.mjs");
const WF = M("module", "wondrous-use-workflow.mjs");
const RA = M("module", "rune-actions.mjs");
const RW = M("module", "rune-actions-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-64.mjs");

const MUTATIONS = [
  { file: RD, name: "1/hour unknown to the rune clock", from: ', hour: 3600, "1/hour": 3600 }', to: " }", breaks: "A2" },
  { file: RD, name: "an unknown frequency runs unlimited again", from: "  if (!span) return false;", to: "  if (!span) return true;", breaks: "A4" },
  { file: WU, name: "the wondrous clock never counts", from: 'Object.freeze({ "1/minute": 60, minute: 60, "1/hour": 3600, hour: 3600 })', to: "Object.freeze({})", breaks: "B2" },
  { file: WU, name: "an unknown wondrous frequency allowed", from: '  if (use.kind !== "activate" && !knownFrequency(use.frequency)) {', to: '  if (false) {', breaks: "B4" },
  { file: WU, name: "1/day not read as daily", from: '  if (f === "1/day" || f === "day") return "daily";', to: "", breaks: "B5" },
  { file: WU, name: "the clock refusal dropped", from: "  if (wait > 0) {\n    return { ok: false, reason:", to: "  if (false) {\n    return { ok: false, reason:", breaks: "B2" },
  { file: WF, name: "the use never stamped", from: "  if (wondrousClockSpan(fk) > 0) await item.setFlag(SYSTEM_ID, WONDROUS_USED_AT_FLAG, Number(game.time?.worldTime ?? 0));", to: "", breaks: "C2" },
  { file: WF, name: "the gate asked at time zero", from: "wondrousUseRefusal(item, Number(game.time?.worldTime ?? 0))", to: "wondrousUseRefusal(item)", breaks: "C1" },
  { file: RA, name: "rune action has no clock", from: 'clockFrequency: ["1/minute", "1/hour"].includes(frequency.trim().toLowerCase())', to: 'clockFrequency: [].includes(frequency.trim().toLowerCase())', breaks: "C5" },
  { file: M("module", "module-api.mjs"), name: "a Partial never asked for", from: ", partial: Boolean(after) && spec?.partial === true }", to: " }", breaks: "D1" },
  { file: M("module", "reactions", "reactions-workflow.mjs"), name: "a Partial put to every reaction", from: "const asking = partial ? specs.filter((s) => s.partial === true) : specs;", to: "const asking = specs;", breaks: "D3" },
  { file: M("module", "reactions", "reactions-workflow.mjs"), name: "a Partial dropped again", from: "  if (!succeeded && !failed && !partial) return { check, rerolled: false, lines };", to: "  if (!succeeded && !failed) return { check, rerolled: false, lines };", breaks: "D2" },
  { file: M("module", "feats-workflow.mjs"), name: "Death Mark asks for a typed name again", from: "      if (!markedToken) {\n        const { promptTargetSelection }", to: "      if (false) {\n        const { promptTargetSelection }", breaks: "E2" },
  { file: M("module", "feats-workflow.mjs"), name: "Death Mark takes the first of several targets", from: "let markedToken = game.user?.targets?.size === 1 ? game.user.targets.first() : null;", to: "let markedToken = game.user?.targets?.first?.() ?? null;", breaks: "E1" }, // re-anchored 23 December 2026: Hunt Prey reads its target the same way
  { file: M("module", "feats-workflow.mjs"), name: "Death Mark marks two", from: "        if (picked.length > 1) {\n          ui.notifications.warn(\"Death Mark:", to: "        if (false) {\n          ui.notifications.warn(\"Death Mark:", breaks: "E4" }, // re-anchored 23 December 2026: Hunt Prey has the same guard
  { file: RW, name: "rune action stamped never", from: "  if (clock) {\n    const marks = clock.runeUseUpdates(", to: "  if (false) {\n    const marks = clock.runeUseUpdates(", breaks: "C7" }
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
    process.stderr.write("mutate-fixes-3721-64: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-64: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-64: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
