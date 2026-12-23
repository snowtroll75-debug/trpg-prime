#!/usr/bin/env node
/** mutate-baked-traits — the mutation half of verify-baked-traits. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const m = (...p) => path.join(SYSTEM_ROOT, "module", ...p);
const DL = m("defence-lists.mjs"), ACT = m("documents", "actor.mjs"), SH = m("sheets", "actor-sheet.mjs"), MG = m("migration.mjs");
const HBS = path.join(SYSTEM_ROOT, "templates", "actor", "actor-sheet.hbs");
const MUTATIONS = [
  { name: "an effect on any field counts as adding a trait", file: DL, from: "  if (String(change?.key ?? \"\") !== \"system.details.traits\") return [];\n", to: "", breaks: "A2" },
  { name: "a trait change adds nothing", file: DL, from: "  if (String(change?.key ?? \"\") !== \"system.details.traits\") return [];\n  return defenceListEntries(change?.value);", to: "  return [];", breaks: "A1" },
  { name: "VALMORIUS: the tidy keeps repeats", file: DL, from: "    if (seen.has(key)) continue;\n", to: "", breaks: "A3/A6" },
  { name: "every line is treated as baked", file: DL, from: "  if (new Set(keys).size === keys.length) return null;\n", to: "", breaks: "A5" },
  { name: "a baked line keeps the effects' traits", file: DL, from: ".filter((entry) => !fromEffects.has(norm(entry)));\n  return cleaned", to: ";\n  return cleaned", breaks: "A3/A4" },
  { name: "granted counts what was typed too", file: DL, from: "filter((entry) => !typed.has(norm(entry)));", to: "filter(() => true);", breaks: "A7" },
  { name: "the derived traits line keeps repeats", file: ACT, from: "system.details.traits = tidyDefenceList(system.details.traits);", to: "system.details.traits = String(system.details.traits);", breaks: "B1" },
  { name: "THE COMPOUNDING: the sheet reads the derived line again", file: SH, from: "const storedTraits = actor._source?.system?.details?.traits;", to: "const storedTraits = system.details?.traits;", breaks: "C1" },
  { name: "nothing granted is worked out", file: SH, from: "context.traitsGranted = grantedDefenceEntries(system.details?.traits, storedTraits).join(\", \");", to: "context.traitsGranted = \"\";", breaks: "C2" },
  { name: "the box is filled from the derived line", file: HBS, from: "value=\"{{traitsStored}}\"", to: "value=\"{{system.details.traits}}\"", breaks: "C3" },
  { name: "the granted traits are not shown", file: HBS, from: "Also from effects: {{traitsGranted}}", to: "", breaks: "C4" },
  { name: "the migration reads the derived line", file: MG, from: "    const stored = actor?._source?.system?.details?.traits;", to: "    const stored = actor?.system?.details?.traits;", breaks: "D1" },
  { name: "a disabled effect still counts as granting", file: MG, from: "      .filter((e) => !e?.disabled)\n      .flatMap((e) => Array.from(e?.changes ?? []).flatMap((c) => traitEntriesAddedBy(c)));", to: "      .flatMap((e) => Array.from(e?.changes ?? []).flatMap((c) => traitEntriesAddedBy(c)));", breaks: "D1" },
  { name: "every line is rewritten", file: MG, from: "    if (cleaned === null || cleaned === stored) continue;\n", to: "", breaks: "D2" },
  { name: "the pass is never run", file: MG, from: "    () => migrateBakedTraits(actors, tokenActors))) ?? [];", to: "    () => [])) ?? [];", breaks: "D3" },
  { name: "the stamp stays where it was", file: MG, from: "export const TRG_SCHEMA_VERSION = \"3.721.95\";", to: "export const TRG_SCHEMA_VERSION = \"3.721.85\";", breaks: "D4" }
];
function run() { try { execFileSync(process.execPath, [path.join(SYSTEM_ROOT, "tools", "verify-baked-traits.mjs")], { stdio: ["ignore", "pipe", "pipe"] }); return true; } catch { return false; } }
const guard = guardFiles([...new Set(MUTATIONS.map((x) => x.file))]);
const results = [];
try {
  if (!run()) { process.stderr.write("mutate-baked-traits: verify already fails on an unmodified tree.\n"); guard.release(); process.exit(2); }
  for (const mu of MUTATIONS) {
    const original = fs.readFileSync(mu.file, "utf8");
    const n = original.split(mu.from).length - 1;
    if (n !== 1) { results.push({ name: mu.name, state: n === 0 ? "ANCHOR MISSING" : `ANCHOR AMBIGUOUS (${n})` }); continue; }
    fs.writeFileSync(mu.file, original.replace(mu.from, mu.to));
    const survived = run();
    fs.writeFileSync(mu.file, original);
    results.push({ name: mu.name, state: survived ? "SURVIVED" : "caught", breaks: mu.breaks });
  }
} finally { guard.restore(); guard.release(); }
const bad = results.filter((r) => r.state !== "caught");
for (const r of results) { process.stdout.write(`  ${r.state === "caught" ? "caught  " : r.state.padEnd(8)}  ${r.name}\n`); if (r.state === "SURVIVED") process.stdout.write(`            should have broken: ${r.breaks}\n`); }
process.stdout.write(bad.length ? `\nmutate-baked-traits: FAILED — ${bad.length} of ${results.length} not caught.\n` : `\nmutate-baked-traits: OK — all ${results.length} mutations caught, tree restored.\n`);
if (bad.length) process.exitCode = 1;
