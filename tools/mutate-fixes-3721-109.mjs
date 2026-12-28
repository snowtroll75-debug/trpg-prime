#!/usr/bin/env node
/** mutate-fixes-3721-109 — each break of R-0182 must fail verify-fixes-3721-109. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const AC = M("module", "magic", "archetype-casting.mjs");
const CHECK = M("tools", "verify-fixes-3721-109.mjs");
const MUTATIONS = [
  { file: AC, name: "THE DEFECT: only the core's four", from: ": REGISTERED_CASTING.get(key)) ?? null;", to: ": null) ?? null;", breaks: "B1" },
  { file: AC, name: "a core archetype can be replaced", from: "if (Object.hasOwn(ARCHETYPE_CASTING, key)) return", to: "if (false) return", breaks: "A3" },
  { file: AC, name: "a missing tradition is taken", from: "if (!anyTradition && !Object.hasOwn(TRADITIONS, tradition))", to: "if (false)", breaks: "A3" },
  { file: AC, name: "'any' offers nothing", from: "return source?.anyTradition ? printed.length > 0 : printed.includes(wanted);", to: "return printed.includes(wanted);", breaks: "B3" },
  { file: AC, name: "'any' is cast on no ability", from: "  if (source?.anyTradition) return anyTraditionAbility(item, ownCastingAbility, caster);\n", to: "", breaks: "C2" },
  { file: AC, name: "the worst ability is used", from: "score(key) > score(best)", to: "score(key) < score(best)", breaks: "C2" },
  { file: AC, name: "the caster's own is dropped", from: " || (tradition && abilities.includes(String(ownCastingAbility ?? \"\").trim().toLowerCase()))", to: "", breaks: "C3" },
  { file: AC, name: "a Fighter's default ability is taken for their own", from: "(tradition && abilities", to: "(abilities", breaks: "C3b" },
  { file: AC, name: "it claims a BSB", from: "if (archetype?.registered) return", to: "if (false) return", breaks: "D1" }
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
    process.stderr.write("mutate-fixes-3721-109: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-109: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-109: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
