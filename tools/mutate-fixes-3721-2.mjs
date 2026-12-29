#!/usr/bin/env node
/**
 * mutate-fixes-3721-2 — can verify-fixes-3721-2 fail? NEW at 3.721.2.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const AA = M("module", "ally-aura-effects.mjs");
const WF = M("module", "ally-aura-effects-workflow.mjs");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-2.mjs");

const MUTATIONS = [
  { file: AA, name: "nothing is ever doubled", from: "    if (seen.has(key)) out.push(id);\n    else seen.add(key);", to: "    seen.add(key);", breaks: "A2" },
  { file: AA, name: "every grant is removed", from: "    if (seen.has(key)) out.push(id);\n    else seen.add(key);", to: "    out.push(id);", breaks: "A1" },
  { file: AA, name: "the first is removed and the last kept", from: "  for (const row of Array.isArray(held) ? held : []) {", to: "  for (const row of (Array.isArray(held) ? [...held] : []).reverse()) {", breaks: "A2/A4" },
  { file: AA, name: "only one double is removed", from: "    if (seen.has(key)) out.push(id);", to: "    if (seen.has(key) && !out.length) out.push(id);", breaks: "A2/A3" },
  { file: AA, name: "the enemy mirror is the same grant", from: "    if (seen.has(key)) out.push(id);\n    else seen.add(key);", to: "    const k = key.replace(/:enemy$/, \"\");\n    if (seen.has(k)) out.push(id);\n    else seen.add(k);", breaks: "A5" },
  { file: AA, name: "rows without a key are doubles of each other", from: "    if (!key || !id) continue;", to: "    if (!id) continue;", breaks: "A6" },
  { file: AA, name: "a row without an id is named", from: "    if (!key || !id) continue;", to: "    if (!key) continue;", breaks: "A6" },
  { file: AA, name: "any key is taken as text", from: "const key = typeof row?.key === \"string\" ? row.key : \"\";", to: "const key = String(row?.key ?? \"\");", breaks: "A7" },
  { file: AA, name: "any id is taken as text", from: "const id = typeof row?.id === \"string\" ? row.id : \"\";", to: "const id = String(row?.id ?? \"\");", breaks: "A6/A7" },
  { file: AA, name: "something that is not a list throws", from: "  for (const row of Array.isArray(held) ? held : []) {", to: "  for (const row of held) {", breaks: "A8" },
  { file: AA, name: "the list given is emptied", from: "  for (const row of Array.isArray(held) ? held : []) {", to: "  for (const row of Array.isArray(held) ? held.splice(0) : []) {", breaks: "A9" },
  { file: WF, name: "the pass never removes a double", from: "    if (doubled.length) await actor.deleteEmbeddedDocuments(\"ActiveEffect\", doubled);\n", to: "", breaks: "B1/B3" },
  { file: WF, name: "the doubles are read before the pass's own writes", from: "    const doubled = doubledAllyGrantIds(Array.from(actor.effects ?? [])\n      .filter((e) => e.getFlag?.(SYSTEM_ID, ALLY_GRANT_FLAG))\n      .map(", to: "    const doubled = doubledAllyGrantIds(existing\n      .map(", breaks: "B1/B2" },
  { file: WF, name: "every effect is offered, grant or not", from: "      .filter((e) => e.getFlag?.(SYSTEM_ID, ALLY_GRANT_FLAG))\n      .map((e) => ({ id: e.id,", to: "      .map((e) => ({ id: e.id,", breaks: "B1/B2" },
  { file: WF, name: "a delete is sent even when nothing is doubled", from: "    if (doubled.length) await actor.deleteEmbeddedDocuments(", to: "    await actor.deleteEmbeddedDocuments(", breaks: "B1/B3" },
  { file: WF, name: "every GM's client runs the pass", from: "  if (!isActingGM() || !canvas?.ready) return;", to: "  if (!canvas?.ready) return;", breaks: "B4" },
  { file: WF, name: "the helper is not imported", from: "allyGrantEffectData, doubledAllyGrantIds, wantedAllyGrants }", to: "allyGrantEffectData, wantedAllyGrants }", breaks: "B5" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.119\"", to: "\"version\": \"3.721.1\"", breaks: "Z" },
  { file: PJ, name: "package.json is left behind", from: "\"version\": \"3.721.119\"", to: "\"version\": \"3.721.1\"", breaks: "Z" }
];

function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([AA, WF, SJ, PJ, CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-2: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-2: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-2: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
