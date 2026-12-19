#!/usr/bin/env node
/** mutate-fixes-3721-91 — each break of R-0153 (Hunt Prey chooses its prey from a list) must fail verify-fixes-3721-91. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const WF = M("module", "feats-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-91.mjs");

const MUTATIONS = [
  { file: WF, name: "several targets taken as one", from: "      let targetToken = game.user?.targets?.size === 1 ? game.user.targets.first() : null;\n      if (!targetToken) {\n        const { promptTargetSelection } = await import(\"./combat/targeting.mjs\");\n        const chosen = await promptTargetSelection(actor, {\n          title: \"Hunt Prey", to: "      let targetToken = game.user?.targets?.first?.() ?? null;\n      if (!targetToken) {\n        const { promptTargetSelection } = await import(\"./combat/targeting.mjs\");\n        const chosen = await promptTargetSelection(actor, {\n          title: \"Hunt Prey", breaks: "A2" },
  { file: WF, name: "no picker", from: "        const chosen = await promptTargetSelection(actor, {\n          title: \"Hunt Prey — Choose Your Prey\",", to: "        const chosen = true; void ({\n          title: \"Hunt Prey — Choose Your Prey\",", breaks: "A3" },
  { file: WF, name: "a group accepted as prey", from: "          ui.notifications.warn(\"Hunt Prey: you designate a single creature as your prey — choose one.\");\n          return;\n", to: "", breaks: "A5" }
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
    process.stderr.write("mutate-fixes-3721-91: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-91: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-91: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
