#!/usr/bin/env node
/**
 * mutate-fixes-3721-30 — can verify-fixes-3721-30 fail? NEW at 3.721.30: a rune's own item DR (R-0085); a thrown shield (R-0086).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const RD = M("module", "rune-declarations.mjs");
const IT = M("module", "items.mjs");
const SB = M("module", "combat", "shield-bash.mjs");
const AW = M("module", "combat", "action-workflow.mjs");
const REF = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const CL = M("CHANGELOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-30.mjs");

const MUTATIONS = [
  { file: IT, name: "THE DEFECT: the armour's DR does not read its rune", from: "  const baseDR = Math.max(0, Number(item.system?.dr) || 0) + runeItemDR(item);", to: "  const baseDR = Math.max(0, Number(item.system?.dr) || 0);", breaks: "D5" },
  { file: IT, name: "THE DEFECT: the shield's DR does not read its rune", from: " + mods.drBonus + runeItemDR(item));", to: " + mods.drBonus);", breaks: "D6" },
  { file: RD, name: "the tier is not read: every tier gives the first figure", from: "    const amount = Math.max(0, Math.trunc(tierNumber(spec.amount, d.entry.tier)));\n    if (!amount) continue;\n    if (Array.isArray(spec.categories)) {", to: "    const amount = Math.max(0, Math.trunc(tierNumber(spec.amount, 1)));\n    if (!amount) continue;\n    if (Array.isArray(spec.categories)) {", breaks: "D1" },
  { file: RD, name: "a bare number or list is not taken as the amount", from: "typeof d.spec === \"object\" && !Array.isArray(d.spec) ? d.spec : { amount: d.spec };", to: "typeof d.spec === \"object\" ? d.spec : { amount: d.spec };", breaks: "D1" },
  { file: RD, name: "a tier's categories are not asked", from: "      if (allowed.length && !allowed.includes(String(item?.system?.category ?? \"\").trim().toLowerCase())) continue;", to: "", breaks: "D2" },
  { file: RD, name: "the wrong tier's categories are asked", from: "      const at = Math.min(Math.max(1, Math.floor(Number(d.entry.tier) || 1)), spec.categories.length) - 1;", to: "      const at = 0;", breaks: "D2" },
  { file: RD, name: "two runes on one item: only the last counts", from: "    total += amount;\n  }\n  return total;\n}\n\n/**\n * A SHIELD THAT MAY BE THROWN", to: "    total = amount;\n  }\n  return total;\n}\n\n/**\n * A SHIELD THAT MAY BE THROWN", breaks: "D4" },
  { file: RD, name: "a negative figure lowers the item's DR", from: "    const amount = Math.max(0, Math.trunc(tierNumber(spec.amount, d.entry.tier)));\n    if (!amount) continue;\n    if (Array.isArray(spec.categories)) {", to: "    const amount = Math.trunc(tierNumber(spec.amount, d.entry.tier)) + 1;\n    if (!amount) continue;\n    if (Array.isArray(spec.categories)) {", breaks: "D1" },
  { file: IT, name: "a destroyed shield keeps its rune's DR", from: "  if (status === \"destroyed\") return 0;\n  return status === \"broken\" ? brokenArmourDR(dr) : dr;\n}\n\n/**\n * The BASE shield DR", to: "  if (status === \"destroyed\") return runeItemDR(item);\n  return status === \"broken\" ? brokenArmourDR(dr) : dr;\n}\n\n/**\n * The BASE shield DR", breaks: "D7" },
  { file: RD, name: "every shield may be thrown", from: "    if (range > 0) return { range, returns: spec.returns !== false, label: d.entry.label };\n  }\n  return null;", to: "    if (range > 0) return { range, returns: spec.returns !== false, label: d.entry.label };\n  }\n  return { range: 20, returns: true, label: \"\" };", breaks: "T1" },
  { file: RD, name: "the declared range is not read", from: "    const range = Math.max(0, Math.trunc(Number(spec.range) || 0));", to: "    const range = 10;", breaks: "T1" },
  { file: RD, name: "the rune's name is lost", from: "returns: spec.returns !== false, label: d.entry.label };", to: "returns: spec.returns !== false, label: \"\" };", breaks: "T1" },
  { file: SB, name: "a thrown bash is never out of range", from: "    outOfRange: range.outOfRange,\n", to: "    outOfRange: false,\n", breaks: "T2" },
  { file: SB, name: "a thrown bash takes no range penalty", from: "    row: !range.outOfRange && range.penalty ? {", to: "    row: false ? {", breaks: "T2" },
  { file: SB, name: "an unmeasured throw is refused", from: "return { increments: 1, outOfRange: false, row: null };\n  const range", to: "return { increments: 1, outOfRange: true, row: null };\n  const range", breaks: "T3" },
  { file: SB, name: "THE DEFECT: a thrown bash fumbles on the melee table", from: "  return thrown ? FUMBLE_TABLES.thrown : FUMBLE_TABLES.melee;", to: "  return FUMBLE_TABLES.melee;", breaks: "T4" },
  { file: SB, name: "the fumble roll ignores the table chosen", from: "  const row = lookupTableRow(shieldBashFumbleTable(thrown), roll.total);", to: "  const row = lookupTableRow(FUMBLE_TABLES.melee, roll.total);", breaks: "T5" },
  { file: AW, name: "every Shield Bash is asked", from: "    const spec = carried ? runeThrownBash(carried) : null;\n    if (spec) {", to: "    const spec = carried ? (runeThrownBash(carried) ?? { range: 20, returns: true, label: \"\" }) : null;\n    if (spec) {", breaks: "T6" },
  { file: AW, name: "a cancelled choice goes on to bash", from: "      if (!choice || choice === \"cancel\") return null;\n      if (choice === \"thrown\") {", to: "      if (choice === \"thrown\") {", breaks: "T6" },
  { file: AW, name: "THE DEFECT: a thrown bash is still refused by reach", from: "  if (ACTION_REACH[action.key] && !reachExempt && !thrownBash) {", to: "  if (ACTION_REACH[action.key] && !reachExempt) {", breaks: "T7" },
  { file: AW, name: "a throw beyond its range goes ahead", from: "          if (range.outOfRange) {\n            ui.notifications.warn(`${action.name}: ${targetActor?.name ?? \"the target\"} is beyond", to: "          if (false) {\n            ui.notifications.warn(`${action.name}: ${targetActor?.name ?? \"the target\"} is beyond", breaks: "T7" },
  { file: AW, name: "the range row is dropped", from: "          if (range.row) actionReachRows.push(range.row);", to: "", breaks: "T7" },
  { file: AW, name: "the choice does not reach the outcome", from: "    bashShield,\n    thrownBash,\n    repairTarget,", to: "    bashShield,\n    repairTarget,", breaks: "T8" },
  { file: AW, name: "the choice is lost on a held card", from: "    thrownBash: ctx.thrownBash ?? null,\n", to: "", breaks: "T8" },
  { file: AW, name: "the choice is not restored from a held card", from: "      thrownBash: stored?.thrownBash ?? null,\n", to: "", breaks: "T8" },
  { file: AW, name: "a thrown bash provokes nothing", from: "            import(\"./opportunity.mjs\").then((m) => m.detectStationaryAoO(actor, \"ranged\")).catch(() => {});", to: "", breaks: "T9" },
  { file: AW, name: "the fumble is not told it was thrown", from: "rollShieldBashFumble(actor, bashShield, { thrown: Boolean(thrownBash) });", to: "rollShieldBashFumble(actor, bashShield);", breaks: "T9" },
  { file: REF, name: "the API reference has no heading", from: "## Added in 3.721.30", to: "## Added later", breaks: "R1" },
  { file: LOG, name: "the repair log lacks the DR entry", from: "## R-0085 ", to: "## R-00850 ", breaks: "R2" },
  { file: LOG, name: "the repair log lacks the thrown entry", from: "## R-0086 ", to: "## R-00860 ", breaks: "R2" },
  { file: CL, name: "the changelog has no entry", from: "## 3.721.30 — 8 December 2026", to: "## Later", breaks: "R3" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.30\"", to: "\"version\": \"3.721.29\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.30\"", to: "\"version\": \"3.721.29\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-30: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-30: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-30: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
