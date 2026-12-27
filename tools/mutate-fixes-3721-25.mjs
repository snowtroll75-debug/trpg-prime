#!/usr/bin/env node
/**
 * mutate-fixes-3721-25 — can verify-fixes-3721-25 fail? NEW at 3.721.25: a cast refused for the targets chosen (R-0078).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const API = M("module", "module-api.mjs");
const WF = M("module", "module-api-workflow.mjs");
const CH = M("module", "magic", "cast-hooks.mjs");
const CW = M("module", "magic", "cast-workflow.mjs");
const REF = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const RN = M("Reports/release-notes-3.721.25.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-25.mjs");

const MUTATIONS = [
  { file: API, name: "target refusals are filed with the earlier ones", from: "  registry.castTargetRefusals.set(k, refuse);", to: "  registry.castRefusals.set(k, refuse);", breaks: "T1/T3" },
  { file: API, name: "anything is taken as a refusal", from: "registerCastTargetRefusal: \"${key}\" needs a key and a refuse(ctx) function`); return false; }", to: "registerCastTargetRefusal: \"${key}\" needs a key and a refuse(ctx) function`); }", breaks: "T2" },
  { file: API, name: "a bad registration is not reported", from: "  if (!k || typeof refuse !== \"function\") { problem(`registerCastTargetRefusal:", to: "  if (!k || typeof refuse !== \"function\") { void (`registerCastTargetRefusal:", breaks: "T2" },
  { file: CH, name: "the earlier refusals are asked again", from: "  for (const refuse of registeredCastTargetRefusals()) {", to: "  for (const refuse of registeredCastRefusals()) {", breaks: "T5" },
  { file: CH, name: "the reason is not trimmed", from: "      const reason = await refuse(settled);\n      if (typeof reason === \"string\" && reason.trim()) return reason.trim();", to: "      const reason = await refuse(settled);\n      if (typeof reason === \"string\" && reason.trim()) return reason;", breaks: "T5" },
  { file: CH, name: "any answer is a reason", from: "      const reason = await refuse(settled);\n      if (typeof reason === \"string\" && reason.trim()) return reason.trim();", to: "      const reason = await refuse(settled);\n      if (reason) return String(reason).trim();", breaks: "T10" },
  { file: CH, name: "the targets are handed over as given, gaps and all", from: "  const settled = { ...ctx, targets: Array.from(ctx?.targets ?? []).filter(Boolean) };", to: "  const settled = { ...ctx };", breaks: "T6/T7" },
  { file: CH, name: "the targets are dropped", from: "  const settled = { ...ctx, targets: Array.from(ctx?.targets ?? []).filter(Boolean) };", to: "  const settled = { ...ctx, targets: [] };", breaks: "T5" },
  { file: CH, name: "a refusal that throws ends the asking", from: "      console.error(\"TRG Prime | a module's cast target refusal failed\", err);", to: "      return \"\";", breaks: "T9" },
  { file: CH, name: "the last reason wins", from: "      const reason = await refuse(settled);\n      if (typeof reason === \"string\" && reason.trim()) return reason.trim();", to: "      const reason = await refuse(settled);\n      if (typeof reason === \"string\" && reason.trim()) last = reason.trim();", breaks: "T5/T8" },
  { file: CW, name: "the refusal is not asked by the cast", from: "    const refusedAtTargets = await castTargetRefusalFrom({", to: "    const refusedAtTargets = await (async () => \"\")({", breaks: "T11" },
  { file: CW, name: "a reason does not end the cast", from: "      ui.notifications.warn(refusedAtTargets);\n      return null;", to: "      ui.notifications.warn(refusedAtTargets);", breaks: "T12" },
  { file: CW, name: "a reason is not shown", from: "      ui.notifications.warn(refusedAtTargets);\n      return null;", to: "      return null;", breaks: "T12" },
  { file: CW, name: "it is handed tokens, not Actors", from: "      actor, spell, spellData, targets: Array.from(game.user?.targets ?? []).map((t) => t?.actor).filter(Boolean),", to: "      actor, spell, spellData, targets: Array.from(game.user?.targets ?? []),", breaks: "T12" },
  { file: CW, name: "an area spell is asked", from: "  if (!storingNow && !drunkPotion && !isAreaSpell(castShape)) {\n    const { castTargetRefusalFrom }", to: "  if (!storingNow && !drunkPotion) {\n    const { castTargetRefusalFrom }", breaks: "T13" },
  { file: CW, name: "a spell being stored is asked", from: "  if (!storingNow && !drunkPotion && !isAreaSpell(castShape)) {\n    const { castTargetRefusalFrom }", to: "  if (!drunkPotion && !isAreaSpell(castShape)) {\n    const { castTargetRefusalFrom }", breaks: "T13" },
  { file: WF, name: "the API does not offer it", from: "    registerCastTargetRefusal: (key, refuse, moduleId) => registerCastTargetRefusal(key, refuse, moduleId),\n", to: "", breaks: "T14" },
  { file: WF, name: "the API hands it to the earlier register", from: "    registerCastTargetRefusal: (key, refuse, moduleId) => registerCastTargetRefusal(key, refuse, moduleId),", to: "    registerCastTargetRefusal: (key, refuse, moduleId) => registerCastRefusal(key, refuse, moduleId),", breaks: "T14" },
  { file: LOG, name: "the repair log does not record it", from: "## R-0078 — A cast refused for the targets chosen (3.721.25)", to: "## R-0078", breaks: "R1" },
  { file: REF, name: "the API reference's table omits it", from: "| `registerCastTargetRefusal` | `key, refuse, moduleId = null` | A CASTING REFUSED FOR ITS TARGETS (3.721.25; Echoes of Steel's Armour Lock). |\n", to: "", breaks: "R2" },
  { file: REF, name: "the API reference has no section for it", from: "## Added in 3.721.25", to: "## Added later", breaks: "R2" },
  { file: RN, name: "the release notes do not name it", from: "`registerCastTargetRefusal(key, refuse, moduleId)`: `refuse(ctx)` is awaited once the target set is final", to: "A refusal is awaited once the target set is final", breaks: "R3" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.102\"", to: "\"version\": \"3.721.24\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.102\"", to: "\"version\": \"3.721.24\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-25: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-25: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-25: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
