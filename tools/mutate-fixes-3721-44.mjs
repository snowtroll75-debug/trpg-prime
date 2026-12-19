#!/usr/bin/env node
/**
 * mutate-fixes-3721-44 — each break of R-0105 (the sheet's to-do of
 * 12 December 2026) must fail verify-fixes-3721-44.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const VIEW = M("module", "sheets", "combat-matrix-view.mjs");
const HID = M("module", "sheets", "hidden-actions.mjs");
const GROUP = M("module", "effect-grouping.mjs");
const SHEET = M("module", "sheets", "actor-sheet.mjs");
const HBS = M("templates", "actor", "actor-sheet.hbs");
const FEATS = M("module", "feats-workflow.mjs");
const AW = M("module", "combat", "action-workflow.mjs");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const NOTES = M("Reports/release-notes-3.721.44.md");
const CHECK = M("tools", "verify-fixes-3721-44.mjs");
const REQ = M("module", "combat", "action-requirements.mjs");
const CDG = M("module", "combat", "coup-de-grace.mjs");
const DMG = M("module", "combat", "action-damage.mjs");
const TRIP = M("module", "combat", "trip-fall.mjs");

const MUTATIONS = [
  { file: VIEW, name: "THE OLD WAY: effects shown nowhere", from: "    if (!entry || entry.source === \"sheet\") continue;", to: "    if (!entry || entry.source !== \"sheet\") continue;", breaks: "M1-M3" },
  { file: VIEW, name: "a dodge bonus has no column", from: "    const column = COLUMN_OF_TYPE[entry.type] ?? \"other\";", to: "    const column = COLUMN_OF_TYPE[entry.type];\n    if (!column) continue;", breaks: "M2" },
  { file: VIEW, name: "a set-aside bonus counted", from: "    const counted = list.filter((e) => e.applied).reduce((s, e) => s + e.value, 0);", to: "    const counted = list.reduce((s, e) => s + e.value, 0);", breaks: "M5" },
  { file: VIEW, name: "the not-counted note dropped", from: "${e.applied ? \"\" : \" (does not stack: not counted)\"}", to: "", breaks: "M5" },
  { file: VIEW, name: "a target-scoped bonus read as standing", from: "    if (narrower) continue;", to: "", breaks: "M10, M11" },
  { file: VIEW, name: "an offered bonus read as automatic", from: "c.auto !== true", to: "c.auto === null", breaks: "M12" },
  { file: SHEET, name: "the defence row's breakdown not read", from: "defence: matrixEffectsRow(system.combat?.defence?.breakdown),", to: "defence: matrixEffectsRow(null),", breaks: "M14" },
  { file: HBS, name: "the tooltip raw", from: "data-tooltip=\"{{cell.tooltip}}\"", to: "data-tooltip=\"{{{cell.tooltip}}}\"", all: true, breaks: "M18" },
  { file: GROUP, name: "THE OLD WAY: a stance filed as Permanent", from: "  \"featStance\"\n]);", to: "]);", breaks: "S1" },
  { file: GROUP, name: "THE OLD WAY: a stance's bin warns", from: "  if (flags.featStance) return { deletable: true, warn: false, reason: null };\n", to: "", breaks: "S2" },
  { file: SHEET, name: "Leave keeps the stance", from: "    await effect.delete();", to: "", breaks: "S6" },
  { file: HBS, name: "no Leave button", from: "data-action=\"leaveStance\"", to: "data-action=\"noop\"", breaks: "S5" },
  { file: FEATS, name: "the card still says delete the effect", from: "(<em>Leave</em> on the Actions tab)", to: "(delete the effect)", breaks: "S7" },
  { file: HID, name: "toggling only ever hides", from: "  return list.includes(k) ? list.filter((x) => x !== k) : [...list, k];", to: "  return list.includes(k) ? list : [...list, k];", breaks: "H2" },
  { file: HID, name: "duplicates kept", from: "  return Array.isArray(raw) ? [...new Set(raw.map((k) => String(k ?? \"\").trim()).filter(Boolean))] : [];", to: "  return Array.isArray(raw) ? raw.map((k) => String(k ?? \"\").trim()).filter(Boolean) : [];", breaks: "H3" },
  { file: SHEET, name: "hidden actions still shown", from: "context.basicActions = choosing ? allBasic : allBasic.filter((a) => !a.hidden);", to: "context.basicActions = allBasic;", breaks: "H5" },
  { file: AW, name: "THE OLD WAY: Double Slice spends, then refuses", edit: (t) => t.replace(/      \{\n        const \{ doubleSliceRequirement \} = await import\("\.\/double-slice\.mjs"\);[\s\S]*?\n      \}\n      if \(!\(await ensureActionPoints\(actor, action\.apCost, action\.name/, "      if (!(await ensureActionPoints(actor, action.apCost, action.name"), breaks: "D1-D3" },
  { file: REQ, name: "Aim takes a thrown weapon", from: '=== "missile")', to: '!== "melee")', breaks: "Q3" },
  { file: REQ, name: "Crawl standing", from: '      if (!has(conditions, "prone")) return', to: '      if (false) return', breaks: "Q5" },
  { file: REQ, name: "Crawl at any Speed", from: "      if (Number(speed) < 10) return", to: "      if (false) return", breaks: "Q7" },
  { file: REQ, name: "no hand needed", from: "      if (freeHand) return null;", to: "      return null;", breaks: "Q8, Q11" },
  { file: REQ, name: "a trait weapon still needs a hand", from: "      if (equippedWeapons(items).some((w) => traitList(w).includes(trait))) return null;\n", to: "", breaks: "Q10" },
  { file: REQ, name: "Grapple ignores the held target", from: '      if (key === "grappleAttack" && (has(targetConditions, "grabbed") || has(targetConditions, "immobilised"))) return null;\n', to: "", breaks: "Q12, Q13" },
  { file: REQ, name: "Escape from nothing", from: '      return has(conditions, "grabbed") || has(conditions, "immobilised")\n        ? null', to: '      return true\n        ? null', breaks: "Q14" },
  { file: AW, name: "THE OLD WAY: the Requirements unchecked", from: "    if (refusal) {", to: "    if (false) {", breaks: "Q19" },
  { file: AW, name: "FOUND LIVE: the gate only on the no-check path", edit: (t) => { const a = t.indexOf("  // THE REQUIREMENTS LINES (3.721.44;"); const b = t.indexOf("  if (action.key === \"escape\" && !skipDialog(event)) {"); const block = t.slice(a, b); const u = t.slice(0, a) + t.slice(b); const c = u.indexOf("    let coupWeapon = null;"); return u.slice(0, c) + block + u.slice(c); }, breaks: "Q18" },
  { file: CDG, name: "Stunned counts as helpless", from: 'Object.freeze(["unconscious", "paralyzed", "petrified", "dying"])', to: 'Object.freeze(["unconscious", "paralyzed", "petrified", "dying", "stunned"])', breaks: "G2" },
  { file: CDG, name: "the immune target saves", from: "  if (critical?.injuryImmune) return { immune: true, save: false, reason: null };\n", to: "", breaks: "G5, G6" },
  { file: CDG, name: "the dead save", from: '  if (dead) return { immune: false, save: false, reason: "{target} does not survive the attack." };\n', to: "", breaks: "G7" },
  { file: AW, name: "THE OLD WAY: any target", from: "      if (!isHelpless(targetActor)) {", to: "      if (false) {", breaks: "G9" },
  { file: AW, name: "the Strike rolled, not preset", from: "        presetDice: COUP_DE_GRACE_DICE\n", to: "", breaks: "G11" },
  { file: DMG, name: "no DR met", from: "    dr: null,\n    naturalArmourDr: null,", to: "    dr: 0,\n    naturalArmourDr: 0,", breaks: "B1" },
  { file: AW, name: "THE OLD WAY: the bash rolled and not applied", edit: (t) => t.replace(/          if \(targetActor && bashType\) \{\n            const applied = await applyActionDamage\(actor, targetActor, \{\n              amount: damageResult\.total, type: bashType, isCritical, traits: \["attack"\]\n            \}\);\n            if \(applied\) lines\.push\(line\(applied\)\);\n          \} else /, "          "), breaks: "B5" },
  { file: TRIP, name: "the fall not stepped to Tiny", from: 'resizedNaturalDamage(unarmed.damage, unarmed.size, "tiny")', to: "null", breaks: "T1" },
  { file: AW, name: "THE OLD WAY: the critical trip deals nothing", from: '      if (action.key === "tripAttack" && targetActor && (degree === "critical" || degree === "heroic")) {', to: '      if (false) {', breaks: "T2" },
  { file: LOG, name: "the repair log has no entry", from: "## R-0105 ", to: "## R-9105 ", breaks: "R1" },
  { file: NOTES, name: "the release notes are silent on Leave", edit: (t) => t.replaceAll("Leave", "Exit"), breaks: "R2" }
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
    process.stderr.write("mutate-fixes-3721-44: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-44: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-44: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
