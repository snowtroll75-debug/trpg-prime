#!/usr/bin/env node
/** mutate-fixes-3721-76 — each break of R-0138 (a built wondrous item can be carried, not worn) must fail verify-fixes-3721-76. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const WE = M("module", "wondrous-effects.mjs");
const WB = M("module", "wondrous-build.mjs");
const WF = M("module", "wondrous-build-workflow.mjs");
const WU = M("module", "wondrous-use.mjs");
const SH = M("module", "sheets", "actor-sheet.mjs");
const HB = M("templates", "actor", "actor-sheet.hbs");
const MB = M("module", "magic-item-builder-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-76.mjs");

const MUTATIONS = [
  { file: WE, name: "carried is never read", from: "  const carried = Boolean(item?.flags?.[SYSTEM_ID]?.wondrous?.carried);", to: "  const carried = false;", breaks: "A2/A4/A7" },
  { file: WE, name: "carried lets an uninvested item work", from: "  if (!item?.system?.invested) return false;\n  const abilities", to: "  if (!item?.system?.invested && !carried) return false;\n  const abilities", breaks: "A2" },
  { file: WE, name: "every item works carried (R16 dropped)", from: "  return carried || carriedOnly || Boolean(item?.system?.equipped);", to: "  return true;", breaks: "A1/A5" },
  { file: WE, name: "no investment ignores carried", from: "return carried || Boolean(item?.system?.equipped);", to: "return Boolean(item?.system?.equipped);", breaks: "A4" },
  { file: WE, name: "the phrase for carried says wear", from: "  return w.carried ? \"invest it\" : \"invest and wear it\";", to: "  return \"invest and wear it\";", breaks: "C1" },
  { file: WB, name: "the build drops the box", from: "      base: name, tier: \"\", custom: true, noInvestment, carried,", to: "      base: name, tier: \"\", custom: true, noInvestment,", breaks: "B1/A2" },
  { file: WB, name: "the build for editing forgets it", from: "noInvestment, carried, lines }", to: "noInvestment, lines }", breaks: "B1" },
  { file: WB, name: "the description never says carried", from: "(carried ? \"Invested (carried; need not be worn)\" : \"Invested\")", to: "\"Invested\"", breaks: "B4" },
  { file: WF, name: "the builder never reads the box", from: "    carried: Boolean(root.querySelector(\".wb-carried\")?.checked),\n", to: "", breaks: "B6" },
  { file: WF, name: "the box opens unticked on an edit", from: "class=\"wb-carried\"${start.carried ? \" checked\" : \"\"}>", to: "class=\"wb-carried\">", breaks: "B5" },
  { file: WU, name: "the refusal still says invested and worn", from: "reason: `works only once you ${wondrousNeeds(item)}`", to: "reason: \"works only while invested and worn\"", breaks: "C2" },
  { file: SH, name: "the sheet row has no phrase", from: "          row.wondrousNeeds = wondrousNeeds(item);\n", to: "", breaks: "C3" },
  { file: HB, name: "the tooltip back to invest and wear", from: "{{else}}To gain these: {{item.wondrousNeeds}}{{/if}}", to: "{{else}}Invest and wear the item to gain these{{/if}}", breaks: "C3" },
  { file: MB, name: "the build card ignores carried", from: "\"invest it\": \"Invest it for it to work; it need not be worn.\"", to: "\"invest it\": \"Invest and wear it for it to work.\"", breaks: "C4" }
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
    process.stderr.write("mutate-fixes-3721-76: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-76: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-76: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
