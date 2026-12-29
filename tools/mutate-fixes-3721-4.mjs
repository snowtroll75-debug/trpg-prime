#!/usr/bin/env node
/**
 * mutate-fixes-3721-4 — can verify-fixes-3721-4 fail? NEW at 3.721.4: Release changes a grip (R-0057).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const GRIP = M("module", "combat", "grip-change.mjs");
const HIW = M("module", "held-items-workflow.mjs");
const AW = M("module", "combat", "action-workflow.mjs");
const API = M("module", "module-api.mjs");
const MAW = M("module", "module-api-workflow.mjs");
const FW = M("module", "feats-workflow.mjs");
const BA = M("module", "data", "basic-actions.mjs");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-4.mjs");

const MUTATIONS = [
  { file: GRIP, name: "a sheathed weapon can be regripped", from: "item?.type === \"weapon\" && Boolean(item.system?.equipped) && hasHandAndAHalfTrait(item)", to: "item?.type === \"weapon\" && hasHandAndAHalfTrait(item)", breaks: "A1/A2" },
  { file: GRIP, name: "any held weapon can be regripped", from: "Boolean(item.system?.equipped) && hasHandAndAHalfTrait(item)", to: "Boolean(item.system?.equipped)", breaks: "A1/A3" },
  { file: GRIP, name: "a held item that is not a weapon can be regripped", from: "item?.type === \"weapon\" && Boolean(", to: "Boolean(", breaks: "A1" },
  { file: GRIP, name: "the change leaves the grip as it is", from: "  return !item?.system?.twoHandedGrip;", to: "  return Boolean(item?.system?.twoHandedGrip);", breaks: "A5/A6/A7/A9" },
  { file: GRIP, name: "the change always goes to two hands", from: "  return !item?.system?.twoHandedGrip;", to: "  return true;", breaks: "A6/A9" },
  { file: GRIP, name: "the weapon asked about keeps its old grip", from: "system: { ...item.system, twoHandedGrip: gripAfterChange(item) } };", to: "system: { ...item.system } };", breaks: "A7/B1" },
  { file: GRIP, name: "asking changes the weapon itself", from: "export function asRegripped(item) {\n", to: "export function asRegripped(item) {\n  item.system.twoHandedGrip = gripAfterChange(item);\n", breaks: "A8" },
  { file: GRIP, name: "the label gives the grips the wrong way round", from: "${gripName(Boolean(item?.system?.twoHandedGrip))} → ${gripName(gripAfterChange(item))}", to: "${gripName(gripAfterChange(item))} → ${gripName(Boolean(item?.system?.twoHandedGrip))}", breaks: "A9" },
  { file: HIW, name: "any item can be regripped by the write", from: "  if (!item || !gripChangeCandidates([item]).length) {", to: "  if (!item) {", breaks: "C2" },
  { file: HIW, name: "the hand budget is not asked", from: "  if (!result.allowed) return { changed: false, twoHanded: current, reason: result.reason };\n", to: "", breaks: "C3" },
  { file: HIW, name: "the hand budget is asked about the old grip", from: "  const result = canEquip(actor, asRegripped(item));", to: "  const result = canEquip(actor, item);", breaks: "C3" },
  { file: HIW, name: "the grip is written before the budget is asked", from: "  const result = canEquip(actor, asRegripped(item));\n  if (!result.allowed) return { changed: false, twoHanded: current, reason: result.reason };\n  const twoHanded = gripAfterChange(item);\n  await item.update({ \"system.twoHandedGrip\": twoHanded });\n", to: "  const twoHanded = gripAfterChange(item);\n  await item.update({ \"system.twoHandedGrip\": twoHanded });\n  const result = canEquip(actor, asRegripped(item));\n  if (!result.allowed) return { changed: false, twoHanded: current, reason: result.reason };\n", breaks: "C3/C4" },
  { file: HIW, name: "nothing is written", from: "  await item.update({ \"system.twoHandedGrip\": twoHanded });\n", to: "", breaks: "C4/C5" },
  { file: HIW, name: "the change also unequips the weapon", from: "  await item.update({ \"system.twoHandedGrip\": twoHanded });", to: "  await item.update({ \"system.twoHandedGrip\": twoHanded, \"system.equipped\": false });", breaks: "C5" },
  { file: HIW, name: "the equip prompt still says to re-equip", from: "To change grip later, use the 1H/2H button on the weapon's row: free once a round in combat, then an Interact action.", to: "You can change grip by re-equipping.", breaks: "C6" },
  { file: AW, name: "Release lists every held weapon's grip even when a module has taken it over", from: "const regrips = takenOver.length ? [] : gripChangeCandidates(actor.items);", to: "const regrips = gripChangeCandidates(actor.items);", breaks: "D2/E5" },
  { file: AW, name: "Release never lists a grip", from: "const regrips = takenOver.length ? [] : gripChangeCandidates(actor.items);", to: "const regrips = [];", breaks: "D2/E5" },
  { file: AW, name: "the rows do not say which way the grip goes", from: "          <span>${gripChangeLabel(item)}</span>", to: "          <span>${item.name}</span>", breaks: "D3" },
  { file: AW, name: "the rows are built and never shown", from: "        ${gripBlock}\n", to: "", breaks: "D4" },
  { file: AW, name: "the Change Grip button is always there", from: "      ...(regrips.length\n        ? [\n            {\n              action: \"grip\",", to: "      ...(true\n        ? [\n            {\n              action: \"grip\",", breaks: "D5" },
  { file: AW, name: "the button returns no weapon", from: "                return `grip:${new FDE(form).object.regripped}`;", to: "                return \"none\";", breaks: "D6" },
  { file: AW, name: "the chosen weapon is thrown away", from: "    return weapon ? { item: null, grip: weapon } : { item: null };", to: "    return { item: null };", breaks: "D6" },
  { file: AW, name: "the button that changes nothing claims to change grip again", from: "label: \"Release Hold Only\"", to: "label: \"Release Hold / Change Grip Only\"", breaks: "D7" },
  { file: AW, name: "the action never changes the grip", from: "      const regrip = await changeWeaponGrip(actor, releaseChoice.grip);", to: "      const regrip = { changed: true, grip: \"two-handed\", twoHanded: true };", breaks: "D9" },
  { file: AW, name: "a refused change is reported as done", from: "        : `<em>The grip is not changed: ${regrip.reason}</em>`));", to: "        : `<em>${releaseChoice.grip.name} changes grip.</em>`));", breaks: "D10" },
  { file: AW, name: "dropping an item no longer unequips it", from: "      await releaseChoice.item.update({ \"system.equipped\": false });\n      lines.push(line(`<em>${releaseChoice.item.name} is dropped", to: "      lines.push(line(`<em>${releaseChoice.item.name} is dropped", breaks: "D11" },
  { file: AW, name: "Release stops reading the register", from: "  const takenOver = registeredGripChangeRules();", to: "  const takenOver = [];", breaks: "E5" },
  { file: AW, name: "Release does not name the module's action", from: "      ? `<hr><p class=\"hint\">To change a weapon's grip, use ${takenOver.map((r) => r.label).join(\" or \")}.</p>`", to: "      ? \"\"", breaks: "E6" },
  { file: API, name: "a rule without a label is kept", from: "  if (!k || !label) { problem(`registerGripChangeRule:", to: "  if (!k) { problem(`registerGripChangeRule:", breaks: "E2" },
  { file: API, name: "a registered rule is not kept", from: "  registry.gripChangeRules.set(k, { key: k, label });\n", to: "", breaks: "E3/E4" },
  { file: API, name: "the same rule registered twice is kept twice", from: "  registry.gripChangeRules.set(k, { key: k, label });", to: "  registry.gripChangeRules.set(`${k}-${registry.gripChangeRules.size}`, { key: k, label });", breaks: "E4" },
  { file: API, name: "the register reads as empty", from: "  return Array.from(registry.gripChangeRules?.values?.() ?? []);", to: "  return [];", breaks: "E3/E4" },
  { file: MAW, name: "the register is not on the module API", from: "    registerGripChangeRule: (key, spec, moduleId) => registerGripChangeRule(key, spec, moduleId),\n", to: "", breaks: "E7" },
  { file: FW, name: "a module cannot change a grip", from: "  changeWeaponGrip: async (actor, item) => (await import(\"./held-items-workflow.mjs\")).changeWeaponGrip(actor, item),\n", to: "", breaks: "E8" },
  { file: FW, name: "a module cannot ask which weapons can be regripped", from: "  gripChangeCandidates: async (actor) => (await import(\"./combat/grip-change.mjs\")).gripChangeCandidates(actor?.items ?? []),\n", to: "", breaks: "E9" },
  { file: BA, name: "Release provokes", from: "    apCost: \"Free\",\n    checkType: \"none\",\n    provokeExempt: true,\n    description: \"Drop an item", to: "    apCost: \"Free\",\n    checkType: \"none\",\n    description: \"Drop an item", breaks: "D12" },
  { file: BA, name: "Release costs an action point", from: "    traits: \"Manipulate\",\n    apCost: \"Free\",\n    checkType: \"none\",\n    provokeExempt: true,", to: "    traits: \"Manipulate\",\n    apCost: \"1\",\n    checkType: \"none\",\n    provokeExempt: true,", breaks: "D12" },
  { file: BA, name: "the description does not say the picker changes grip", from: " (a Hand & a Half weapon you hold is offered there, and choosing it changes the weapon's grip)", to: "", breaks: "D13" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.115\"", to: "\"version\": \"3.721.3\"", breaks: "Z" },
  { file: PJ, name: "package.json is left behind", from: "\"version\": \"3.721.115\"", to: "\"version\": \"3.721.3\"", breaks: "Z" }
];

function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([GRIP, HIW, AW, API, MAW, FW, BA, SJ, PJ, CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-4: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-4: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-4: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
