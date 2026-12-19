#!/usr/bin/env node
/** mutate-fixes-3721-88 — each break of R-0150 (the chat keeps hidden creatures hidden) must fail verify-fixes-3721-88. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const RU = M("module", "chat-secrecy.mjs");
const WF = M("module", "chat-secrecy-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-88.mjs");

const MUTATIONS = [
  { file: RU, name: "a private message whispered again", from: "  return !(Array.isArray(whisper) && whisper.length);", to: "  return true;", breaks: "A1" },
  { file: RU, name: "a visible creature's shared name hidden too", from: "    if (n.length < 2 || shown.has(n.toLowerCase())) continue;", to: "    if (n.length < 2) continue;", breaks: "A2" },
  { file: RU, name: "names replaced inside longer words", from: "(?![\\\\p{L}\\\\p{N}_])", to: "", breaks: "A3" },
  { file: WF, name: "a hidden combatant not counted", from: "  return (combatantIds ?? hiddenCombatantTokenIds(doc.parent?.id)).has(doc.id);", to: "  return false;", breaks: "B1" },
  { file: WF, name: "never whispered", from: "      if (gms.length) message.updateSource({ whisper: gms });", to: "      void gms;", breaks: "B3" },
  { file: WF, name: "the GM's chat redacted too", from: "    if (game.user?.isGM) return;\n    try {\n      redactRendered", to: "    try {\n      redactRendered", breaks: "B4" },
  { file: WF, name: "pictures kept", from: "      if (imgs.has(src) || [...imgs].some((i) => src.endsWith(i))) img.remove();", to: "      void src;", breaks: "B5" },
  { file: WF, name: "no redraw on reveal", from: '  Hooks.on("updateToken", (doc, change) => { if ("hidden" in (change ?? {})) queueRedraw(); });\n', to: "", breaks: "B6" }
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
    process.stderr.write("mutate-fixes-3721-88: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-88: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-88: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
