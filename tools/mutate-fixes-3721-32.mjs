#!/usr/bin/env node
/**
 * mutate-fixes-3721-32 — can verify-fixes-3721-32 fail? NEW at 3.721.32: a specific item is read for every Spell Effect it prints, and a specific shield at all (R-0088).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const SE = M("module", "rune-spell-effect.mjs");
const WF = M("module", "rune-spell-workflow.mjs");
const REF = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const CL = M("CHANGELOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-32.mjs");

const READ = "  for (const parameter of specific ? parameters : parameters.slice(0, 1)) {\n";
const GATE = "  if (![\"weapon\", \"armour\"].includes(kind) && !(specific && kind === \"shield\")) return [];\n";
const MUTATIONS = [
  { file: SE, name: "THE OLD READING: one spell an item", from: READ, to: "  for (const parameter of parameters.slice(0, 1)) {\n", breaks: "S1, S3, S9" },
  { file: SE, name: "every item is read for every spell", from: READ, to: "  for (const parameter of parameters) {\n", breaks: "S2" },
  { file: SE, name: "a specific item is read for all but the first", from: READ, to: "  for (const parameter of specific ? parameters.slice(1) : parameters.slice(0, 1)) {\n", breaks: "S1, S3, S5" },
  { file: SE, name: "THE OLD READING: no shield is read", from: GATE, to: "  if (![\"weapon\", \"armour\"].includes(kind)) return [];\n", breaks: "S3, S9" },
  { file: SE, name: "any shield is read", from: GATE, to: "  if (![\"weapon\", \"armour\", \"shield\"].includes(kind)) return [];\n", breaks: "S4" },
  { file: SE, name: "any item at all is read when it is specific", from: GATE, to: "  if (![\"weapon\", \"armour\"].includes(kind) && !specific) return [];\n", breaks: "S8" },
  { file: SE, name: "the flag is not read", from: "  const specific = Boolean(item?.flags?.[SYSTEM_ID]?.specificItem);\n", to: "  const specific = false;\n", breaks: "S1, S3, S14" },
  { file: SE, name: "every item is specific", from: "  const specific = Boolean(item?.flags?.[SYSTEM_ID]?.specificItem);\n", to: "  const specific = true;\n", breaks: "S2, S4, S14" },
  { file: SE, name: "a shield's spells are priced as a shield's", from: "kind: kind === \"shield\" ? \"armour\" : kind });", to: "kind });", breaks: "S3" },
  { file: SE, name: "a weapon's spells are priced as armour's", from: "kind: kind === \"shield\" ? \"armour\" : kind });", to: "kind: \"armour\" });", breaks: "S5" },
  { file: SE, name: "a rune with no spell is a rune", from: "    if (!spell) continue;\n    out.push({ key: \"spellEffect\", spell, frequency, kind:", to: "    out.push({ key: \"spellEffect\", spell, frequency, kind:", breaks: "S6" },
  { file: SE, name: "a bracket anywhere is a spell", from: "/Spell\\s*Effect[^,(]*\\(([^)]*)\\)/gi", to: "/[^,(]*\\(([^)]*)\\)/gi", breaks: "S7" },
  { file: SE, name: "the rune need not be among the item's runes", from: "  if (!parseRunes(field).some((entry) => /^spell\\s*effect$/i.test(String(entry.label ?? \"\").trim()))) return [];\n", to: "", breaks: "S15" },
  { file: SE, name: "every spell takes the first's frequency", from: "    const { spell, frequency } = parseSpellEffect(parameter);\n", to: "    const { spell } = parseSpellEffect(parameter);\n    const { frequency } = parseSpellEffect(parameters[0]);\n", breaks: "S1, S3" },
  { file: WF, name: "a shield's runes are passed over", from: "    if (!runesCountFor(item, items)) continue;\n", to: "    if (!runesCountFor(item, items) || item.type === \"shield\") continue;\n", breaks: "S9, S10" },
  { file: WF, name: "the item's printed activation is not carried", from: "        ...(activationAP > 0 ? { castAP: activationAP } : {})\n", to: "", breaks: "S9" },
  { file: WF, name: "two spells of one item sign alike", from: "return `${grant?.itemId ?? \"\"}|${String(grant?.spell ?? \"\").toLowerCase()}|${grant?.frequency ?? \"\"}${fixed}`;", to: "return `${grant?.itemId ?? \"\"}|${grant?.frequency ?? \"\"}${fixed}`;", breaks: "S10, S13" },
  { file: REF, name: "the API reference has no heading", from: "## Changed in 3.721.32", to: "## Changed later", breaks: "R1" },
  { file: LOG, name: "the repair log has no entry", from: "## R-0088 ", to: "## R-9088 ", breaks: "R2" },
  { file: CL, name: "the changelog has no entry", from: "## 3.721.32 — 8 December 2026", to: "## Later", breaks: "R3" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.135\"", to: "\"version\": \"3.721.31\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.135\"", to: "\"version\": \"3.721.31\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-32: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-32: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-32: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
