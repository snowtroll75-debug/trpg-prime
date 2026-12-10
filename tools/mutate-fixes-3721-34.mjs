#!/usr/bin/env node
/**
 * mutate-fixes-3721-34 — can verify-fixes-3721-34 fail? NEW at 3.721.34: Healing Channel's PP and bonus asked at the Medicine check (R-0090).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const HC = M("module", "magic", "healing-channel.mjs");
const AW = M("module", "combat", "action-workflow.mjs");
const FW = M("module", "feats-workflow.mjs");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const CL = M("CHANGELOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-34.mjs");

const MUTATIONS = [
  { file: AW, name: "THE LIVE-TEST FAULT: the queue is read after the dialog spent it", edit: (t) => t.replace("  const healingChannelPrebought = healingChannelQueued(pendingModifiers(actor));\n", "").replace("  let healingChannelSpend = 0;\n", "  let healingChannelSpend = 0;\n  const healingChannelPrebought = healingChannelQueued(pendingModifiers(actor));\n"), breaks: "W4" },
  { file: HC, name: "First Aid is offered too", from: 'Object.freeze(["treatWounds", "treatInjury"])', to: 'Object.freeze(["treatWounds", "treatInjury", "firstAid"])', breaks: "H1, H4" },
  { file: HC, name: "Treat Injury is left out", from: 'Object.freeze(["treatWounds", "treatInjury"])', to: 'Object.freeze(["treatWounds"])', breaks: "H1, H2" },
  { file: HC, name: "offered without the feat", from: "  return Boolean(hasFeat)\n    && HEALING_CHANNEL_ACTIONS", to: "  return true\n    && HEALING_CHANNEL_ACTIONS", breaks: "H3" },
  { file: HC, name: "any skill will do", from: '    && String(skillKey ?? "").toLowerCase() === "medicine";', to: "    && true;", breaks: "H5" },
  { file: HC, name: "half rounded down", from: "const half = Math.ceil(", to: "const half = Math.floor(", breaks: "H6" },
  { file: HC, name: "the full caster level", from: "Number(casterLevel) || 0)) / 2);", to: "Number(casterLevel) || 0)) / 1);", breaks: "H6" },
  { file: HC, name: "no cap of 5", from: "Math.min(HEALING_CHANNEL_CAP, half, pool)", to: "Math.min(half, pool)", breaks: "H7" },
  { file: HC, name: "the pool is not a limit", from: "Math.min(HEALING_CHANNEL_CAP, half, pool)", to: "Math.min(HEALING_CHANNEL_CAP, half)", breaks: "H8" },
  { file: HC, name: "the row is circumstance", from: 'value: n, type: "class" }', to: 'value: n, type: "circumstance" }', breaks: "H10" },
  { file: HC, name: "the row is +1 whatever was spent", from: 'value: n, type: "class" }', to: 'value: 1, type: "class" }', breaks: "H10" },
  { file: HC, name: "nothing spent still gives a row", from: "  return n ? { label:", to: "  return true ? { label:", breaks: "H11" },
  { file: HC, name: "a queued row is never seen", from: "    .some((e) => /^healing channel\\b/i.test(", to: "    .some((e) => /^never$/i.test(", breaks: "H12" },
  { file: AW, name: "THE OLD WAY: the check never asks", from: "  if (!presetDice && !skipDialog(event)\n      && healingChannelOffered(", to: "  if (false\n      && healingChannelOffered(", breaks: "W5" },
  { file: AW, name: "asked again after the button", from: "      && !healingChannelPrebought) {", to: "      ) {", breaks: "W4" },
  { file: AW, name: "Cancel does not call the action back", from: "      if (asked === null) return null;\n      healingChannelSpend = asked;", to: "      healingChannelSpend = asked ?? 0;", breaks: "W7" },
  { file: AW, name: "THE OLD WAY: the bonus never reaches the roll", from: "      ...(healingChannelModifier ? [healingChannelModifier] : [])\n", to: "\n", breaks: "W8" },
  { file: AW, name: "THE OLD WAY: no PP is spent", from: '    await applyPowerPointCost(actor, healingChannelSpend, "Healing Channel");\n', to: "", breaks: "W9" },
  { file: AW, name: "the spend is not said", from: '    await postCard(actor, "Healing Channel", [\n      line(`<strong>${healingChannelSpend} PP</strong> spent', to: '    await postCard(actor, "Healing Channel", [\n      line(`<strong>${healingChannelSpend}</strong> gone', breaks: "W10" },
  { file: AW, name: "the prompt is not clamped", from: "  return Math.max(0, Math.min(most, n));", to: "  return n;", breaks: "W11" },
  { file: AW, name: "the most is from the pool alone", from: "healingChannelMaxSpend(actor.system?.magic?.casterLevelValue, actor.system?.resources?.pp?.value)", to: "healingChannelMaxSpend(99, actor.system?.resources?.pp?.value)", breaks: "W6" },
  { file: FW, name: "THE OLD WAY: the button's row arrives unticked", from: "        auto: true, actions: [...HEALING_CHANNEL_ACTIONS]\n", to: "        actions: [...HEALING_CHANNEL_ACTIONS]\n", breaks: "B1" },
  { file: FW, name: "THE OLD WAY: the button's row is offered on every roll", from: "        auto: true, actions: [...HEALING_CHANNEL_ACTIONS]\n", to: "        auto: true\n", breaks: "B1" },
  { file: FW, name: "the button spends nothing", from: '      await actor.update({ "system.resources.pp.value": pp - spend });\n      // PRE-TICKED', to: "      // PRE-TICKED", breaks: "B2" },
  { file: LOG, name: "the repair log has no entry", from: "## R-0090 ", to: "## R-9090 ", breaks: "R1" },
  { file: CL, name: "the changelog has no entry", from: "## 3.721.34 — 10 December 2026", to: "## Later", breaks: "R2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.34\"", to: "\"version\": \"3.721.33\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.34\"", to: "\"version\": \"3.721.33\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-34: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-34: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-34: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
