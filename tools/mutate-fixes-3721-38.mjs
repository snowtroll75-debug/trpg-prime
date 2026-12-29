#!/usr/bin/env node
/**
 * mutate-fixes-3721-38 — can verify-fixes-3721-38 fail? NEW at 3.721.38: consumables stack (R-0095), and an alchemical item is asked its level when added (R-0096).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const STK = M("module", "item-stacking.mjs");
const LVL = M("module", "alchemical-levels.mjs");
const ADD = M("module", "item-add-workflow.mjs");
const PICK = M("module", "picker-workflow.mjs");
const AW = M("module", "alchemical-workflow.mjs");
const SHEET = M("module", "sheets", "actor-sheet.mjs");
const PARTY = M("module", "sheets", "party-sheet.mjs");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const CLG = M("CHANGELOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-38.mjs");

const MUTATIONS = [
  { file: STK, name: "THE OLD WAY: nothing stacks", from: "  if (!incoming || !isStackable(incoming)) return null;", to: "  return null;", breaks: "S1, S3, S4, S9" },
  { file: STK, name: "matched by name alone", from: "  const want = stackFingerprint(incoming);\n  return Array.from(existing ?? []).find((item) => isStackable(item) && stackFingerprint(item) === want) ?? null;", to: "  return Array.from(existing ?? []).find((item) => isStackable(item) && String((item._source ?? item).name) === String(incoming.name)) ?? null;", breaks: "S2, S5, S6" },
  { file: STK, name: "the picker's addedFrom keeps rows apart", from: "    delete flags[SYSTEM_ID].addedFrom;", to: "    void 0;", breaks: "S3" },
  { file: STK, name: "carry state keeps rows apart", from: "  delete system.equipped;", to: "", breaks: "S4" },
  { file: STK, name: "gear stacks too", from: 'export const STACKABLE_ITEM_TYPES = Object.freeze(["consumable", "ammunition"]);', to: 'export const STACKABLE_ITEM_TYPES = Object.freeze(["consumable", "ammunition", "gear", "weapon"]);', breaks: "S8, S10" },
  { file: STK, name: "ammunition does not stack", from: 'export const STACKABLE_ITEM_TYPES = Object.freeze(["consumable", "ammunition"]);', to: 'export const STACKABLE_ITEM_TYPES = Object.freeze(["consumable"]);', breaks: "S9, S10" },
  { file: STK, name: "key order decides", from: "  return JSON.stringify(sortedKeys({", to: "  return JSON.stringify(({", breaks: "S11" },
  { file: STK, name: "prepared data is compared", from: "  return item?._source ?? item ?? {};", to: "  return item ?? {};", breaks: "S12" },
  { file: STK, name: "the stack is replaced, not added to", from: "  return have + incomingQuantity(incoming);", to: "  return incomingQuantity(incoming);", breaks: "S13" },
  { file: STK, name: "a nonsense quantity is taken as given", from: "  return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1;", to: "  return raw;", breaks: "S14" },
  { file: LVL, name: "nothing is asked its level", from: '  return item?.type === "consumable" && Boolean(alchemicalOf(item)?.scaling);', to: "  return false;", breaks: "L1" },
  { file: LVL, name: "every alchemical item is asked", from: '  return item?.type === "consumable" && Boolean(alchemicalOf(item)?.scaling);', to: '  return item?.type === "consumable" && Boolean(alchemicalOf(item));', breaks: "L1, L2" },
  { file: LVL, name: "the price is the base level's", from: "        price: alchemicalPrice(level),\n        plan: null,", to: "        price: alchemicalPrice(baseLevel),\n        plan: null,", breaks: "L3, L8" },
  { file: LVL, name: "THE OLD WAY: every level is listed", from: "  return improvingLevels(all, Number(item?.system?.itemLevel ?? baseLevel)).map(({ does, ...choice }) => choice);", to: "  return all.map(({ does, ...choice }) => choice);", breaks: "L3, L5, L6" },
  { file: LVL, name: "the level it is at is dropped", from: "    || choice.level === keepLevel);", to: "    || false);", breaks: "L6e, L6g" },
  { file: LVL, name: "an unreadable ladder is cut to the base", from: "  if (all.every((choice) => choice.does === all[0].does)) return all;", to: "", breaks: "L6f" },
  { file: LVL, name: "a bomb is compared by its label alone", from: "        ? JSON.stringify([bomb.damage, bomb.persistent, bomb.splash, bomb.bleed])", to: "        ? JSON.stringify([bomb.damage])", breaks: "L5b" },
  { file: LVL, name: "levels below the base are offered", from: "    .filter((level) => level >= baseLevel)", to: "    .filter((level) => level >= 1)", breaks: "L6" },
  { file: LVL, name: "Speed's plans are lost", from: "  if (isSpeed(item)) {", to: "  if (false) {", breaks: "L7" },
  { file: LVL, name: "the data handed in is changed", from: "  const out = JSON.parse(JSON.stringify(data ?? {}));", to: "  const out = data ?? {};", breaks: "L8" },
  { file: LVL, name: "made at a level, priced at the old one", from: "  out.system = { ...(out.system ?? {}), itemLevel: choice.level, price: choice.price };", to: "  out.system = { ...(out.system ?? {}), itemLevel: choice.level };", breaks: "L8, L13" },
  { file: LVL, name: "Speed's plan is not carried", from: "  if (choice.plan) {\n    out.flags ??= {};", to: "  if (false) {\n    out.flags ??= {};", breaks: "L9" },
  { file: LVL, name: "the list opens on the base", from: "  return choices.find((choice) => choice.level === level", to: "  return choices.find((choice) => choice.level === -1", breaks: "L11" },
  { file: SHEET, name: "THE OLD WAY: the character sheet uses Foundry's drop", from: "    return dropItemOntoActor(this.actor, item, () => super._onDropItem(event, item));\n  }\n\n  static async itemCreate", to: "    return super._onDropItem(event, item);\n  }\n\n  static async itemCreate", breaks: "W1" },
  { file: PARTY, name: "THE OLD WAY: the party sheet uses Foundry's drop", from: "    return dropItemOntoActor(this.actor, item, () => super._onDropItem(event, item));", to: "    return super._onDropItem(event, item);", breaks: "W2" },
  { file: ADD, name: "a re-sort is treated as a new item", from: "  if (actor.uuid === item?.parent?.uuid) return foundryDrop();", to: "", breaks: "W3" },
  { file: ADD, name: "an item from another character is asked its level again", from: '  if (!fromActor && asksLevelOnAdd(item)) {', to: "  if (asksLevelOnAdd(item)) {", breaks: "W5" },
  { file: ADD, name: "cancelling adds it anyway", from: "    if (!choice) return null;\n    data = withAlchemicalLevel(data, choice);", to: "    data = withAlchemicalLevel(data, choice);", breaks: "W5" },
  { file: ADD, name: "a drop never stacks", from: "  const target = findStackTarget(Array.from(actor?.items ?? []), data);", to: "  const target = null;", breaks: "W6" },
  { file: PICK, name: "THE OLD WAY: Buy charges the base price", from: "  const finalPrice = customisation?.price ?? levelChoice?.price ?? Number(document.system?.price ?? 0);", to: "  const finalPrice = customisation?.price ?? Number(document.system?.price ?? 0);", breaks: "W7" },
  { file: PICK, name: "the picker never asks", from: "  if (asksLevelOnAdd(document)) {", to: "  if (false) {", breaks: "W7" },
  { file: PICK, name: "the picker never stacks", from: "  if (stack) {\n    await stack.update(", to: "  if (false) {\n    await stack.update(", breaks: "W8" },
  { file: AW, name: "Craft at Level writes its own update", from: "  await item.update(alchemicalLevelUpdate(choice, item));", to: '  await item.update({ "system.itemLevel": level });', breaks: "W9" },
  { file: LOG, name: "the repair log has no entry", from: "## R-0096 ", to: "## R-9096 ", breaks: "R1" },
  { file: CLG, name: "the changelog has no entry", from: "## 3.721.38 — 10 December 2026", to: "## Later", breaks: "R2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.113\"", to: "\"version\": \"3.721.37\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.113\"", to: "\"version\": \"3.721.37\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-38: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-38: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-38: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
