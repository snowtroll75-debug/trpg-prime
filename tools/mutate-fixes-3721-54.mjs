#!/usr/bin/env node
/** mutate-fixes-3721-54 — each break of R-0115 (Dreams & Shadows Block 7a's seams) must fail verify-fixes-3721-54. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const API = M("module", "module-api.mjs");
const APIW = M("module", "module-api-workflow.mjs");
const PF = M("module", "picker-filters.mjs");
const ZH = M("module", "combat", "zero-hp-moment.mjs");
const ZW = M("module", "combat", "zero-hp-moment-workflow.mjs");
const SYS = M("system.json");
const WE = M("module", "weapon-enhancements.mjs");
const AW = M("module", "combat", "attack-workflow.mjs");
const MW = M("module", "combat", "movement-workflow.mjs");
const OP = M("module", "combat", "opportunity.mjs");
const CHECK = M("tools", "verify-fixes-3721-54.mjs");

const MUTATIONS = [
  { file: API, name: "any pack hidden", from: "return /^(?:Compendium\\.)?trg-prime\\./.test(from);", to: "return true;", breaks: "S1d" },
  { file: API, name: "an entry with no pack hidden", from: "const from = String(entry?._pack ?? entry?.pack ?? entry?.uuid ?? \"\");", to: "const from = String(entry?._pack ?? entry?.pack ?? entry?.uuid ?? \"trg-prime.feats\");", breaks: "S1e" },
  { file: API, name: "an empty registration accepted", from: "if (!names.length) {\n    problem(`registerSupersededFeats", to: "if (false) {\n    problem(`registerSupersededFeats", breaks: "S1c" },
  { file: PF, name: "the pickers do not ask", from: "    if (supersededCoreFeat(entry)) return false;\n", to: "", breaks: "S1f" },
  { file: APIW, name: "not on the API", from: "    registerSupersededFeats: (names, moduleId) => registerSupersededFeats(names, moduleId),\n", to: "", breaks: "S1g" },
  { file: ZH, name: "held ignored", from: "return Number(hp) > 0 || answer?.held === true;", to: "return Number(hp) > 0;", breaks: "S2a" },
  { file: ZH, name: "any truthy held", from: "answer?.held === true", to: "Boolean(answer?.held)", breaks: "S2a" },
  { file: ZW, name: "the answer not passed", from: "if (unconsciousOfferHeld(hp, answer)) {", to: "if (unconsciousOfferHeld(hp)) {", breaks: "S2b" },
  { file: WE, name: "precision dropped", from: "out.precision.push({ label, flat: precision });", to: "", breaks: "S3a" },
  { file: WE, name: "precision once per round", from: "precision: true, targetFlatFooted: false\n  }));", to: "precision: true, targetFlatFooted: false, oncePerRound: true\n  }));", breaks: "S3c" },
  { file: AW, name: "the Strike ignores it", from: "  damageRiders.push(...enhancementPrecisionRiders(weaponEnhancementsFor(", to: "  void ((", breaks: "S3d" }, // re-anchored at 3.721.57: a rider's flat precision uses the same push
  { file: API, name: "a non-creature claim not honoured", from: "try { if (claims(doc) === true) return true; }", to: "try { if (claims(doc) === \"yes\") return true; }", breaks: "S4c" },
  { file: API, name: "a throwing claim stops the asking", from: "catch (err) { console.error(`TRG Prime | non-creature token \"${key}\" failed`, err); }", to: "catch (err) { return false; }", breaks: "S4d" },
  { file: MW, name: "the shadow judged as striding", from: "  if (nonCreatureToken(tokenDocument)) return true;\n", to: "", breaks: "S4e" },
  { file: MW, name: "the shadow blocks", from: "      if (nonCreatureToken(other)) return false;\n", to: "", breaks: "S4f" },
  { file: OP, name: "the shadow threatens", from: "t?.actor && !nonCreatureToken(t) && keepByDisposition", to: "t?.actor && keepByDisposition", breaks: "S4g" },
  { file: AW, name: "the shadow flanks", from: "        .filter((token) => !nonCreatureToken(token))\n", to: "", breaks: "S4h" },
  { file: SYS, name: "the version is not raised", from: "\"version\": \"3.721.134\"", to: "\"version\": \"3.721.53\"", breaks: "R3" }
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
    process.stderr.write("mutate-fixes-3721-54: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-54: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-54: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
