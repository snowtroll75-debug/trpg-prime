#!/usr/bin/env node
/** mutate-fixes-3721-56 — each break of R-0117 (the Wondrous Item Builder rebuilt) must fail verify-fixes-3721-56. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const BUILD = M("module", "wondrous-build.mjs");
const PRICE = M("module", "wondrous.mjs");
const FX = M("module", "wondrous-effects.mjs");
const USE = M("module", "wondrous-use.mjs");
const USEW = M("module", "wondrous-use-workflow.mjs");
const DAILY = M("module", "uses-workflow.mjs");
const ACTOR = M("module", "documents", "actor.mjs");
const DC = M("module", "combat", "defence-dc.mjs");
const SCREEN = M("module", "wondrous-build-workflow.mjs");
const SYS = M("system.json");
const REG = M("module", "conditions", "registry.mjs");
const HELP = M("module", "module-api-workflow.mjs");
const CHECK = M("tools", "verify-fixes-3721-56.mjs");

const MUTATIONS = [
  { file: REG, name: "Frightened not Mental", from: 'icon: "icons/svg/terror.svg", traits: ["mental"] }', to: 'icon: "icons/svg/terror.svg" }', breaks: "C1" },
  { file: REG, name: "Dazed not Mental", from: 'icon: "icons/svg/stoned.svg", traits: ["mental"] }', to: 'icon: "icons/svg/stoned.svg" }', breaks: "C1" },
  { file: REG, name: "Sickened made Mental", from: 'sickened: { label: "Sickened", valued: true, hud: true, icon: "icons/svg/poison.svg" }', to: 'sickened: { label: "Sickened", valued: true, hud: true, icon: "icons/svg/poison.svg", traits: ["mental"] }', breaks: "C1" },
  { file: REG, name: "the trait check case-sensitive", from: 'return traits.includes(String(trait ?? "").toLowerCase());', to: 'return traits.includes(String(trait ?? ""));', breaks: "C3" },
  { file: HELP, name: "modules cannot ask", from: "      conditionHasTrait,\n", to: "", breaks: "C4" },
  { file: BUILD, name: "one save not cheaper", from: 'if (line.saves.length === 1) out.push("oneSave");', to: 'if (false) out.push("oneSave");', breaks: "A1" },
  { file: BUILD, name: "two saves not cheaper", from: 'else if (line.saves.length === 2) out.push("twoSaves");', to: "", breaks: "A1" },
  { file: BUILD, name: "an item skill bonus priced as status", from: 'if (line.bonusType !== "status") out.push("offTypeSkill");', to: "", breaks: "A2" },
  { file: BUILD, name: "the extra stat charged once", from: 'for (let i = 1; i < line.stats.length; i += 1) out.push("extraEqualStat");', to: 'if (line.stats.length > 1) out.push("extraEqualStat");', breaks: "A4" },
  { file: BUILD, name: "limited use discounts a spell", from: 'line.usesPerDay = kind === "spell" ? 0 : usesPerDay;', to: "line.usesPerDay = usesPerDay;", breaks: "A5b" },
  { file: BUILD, name: "a restriction not discounted", from: 'if (line.restriction.kind) out.push("prerequisites");', to: "", breaks: "A5" },
  { file: BUILD, name: "Resistance (n) not the count", from: "line.value = line.types.length;", to: "line.value = 1;", breaks: "P9" },
  { file: BUILD, name: "a DB aspect pooled", from: "if (line.aspects.length) {\n        const rows", to: "if (false) {\n        const rows", breaks: "E3" },
  { file: BUILD, name: "Sneak pooled to the whole skill", from: "if (line.actions.length) {\n        const names", to: "if (false) {\n        const names", breaks: "E2" },
  { file: PRICE, name: "off the table clamped again", from: "const offTable = level < 1 || level > WONDROUS_COST_TABLE.length;", to: "const offTable = false;", breaks: "O1" },
  { file: FX, name: "limited use always on", from: "if (Number(ability?.usesPerDay) > 0 && !activations.has(`${itemKey}:${index}`)) {", to: "if (false) {", breaks: "E8" },
  { file: FX, name: "the narrow bonuses not offered", from: "        out.conditionals.push({\n          kind: \"modifier\"", to: "        void ({\n          kind: \"modifier\"", breaks: "E2" },
  { file: FX, name: "every save, whatever was ticked", from: "for (const save of ticked ?? [\"fortitude\", \"reflex\", \"will\"]) {", to: "for (const save of [\"fortitude\", \"reflex\", \"will\"]) {", breaks: "E1" },
  { file: FX, name: "a race restriction ignored", from: "if (String(race ?? \"\").trim().toLowerCase() !== String(ability.requiresRace).trim().toLowerCase()) return false;", to: "", breaks: "E6" },
  { file: FX, name: "works without investment ignored", from: "if (item?.flags?.[SYSTEM_ID]?.wondrous?.noInvestment) return carried || Boolean(item?.system?.equipped);", to: "", breaks: "E9" }, // re-anchored at 3.721.76 (R-0138)
  { file: USE, name: "uses not counted", from: "return [{ index, ability, perDay, used: spent, left: Math.max(0, perDay - spent), text: describe(ability) }];", to: "return [{ index, ability, perDay, used: spent, left: perDay, text: describe(ability) }];", breaks: "W5" },
  { file: USEW, name: "the activation never ends", from: "spellEffect: true, spellEffectEnd: now + ACTIVATION_SECONDS", to: "spellEffect: false", breaks: "W6" },
  { file: DAILY, name: "the uses never renew", from: "        if (owned.getFlag?.(SYSTEM_ID, \"wondrousUses\")) await owned.unsetFlag(SYSTEM_ID, \"wondrousUses\");\n", to: "", breaks: "W7" },
  { file: ACTOR, name: "the attribute pass without its context", from: "wondrousBonusesForActor(Array.from(actor.items ?? []), wondrousContextOf(actor, system)).bonuses) {", to: "wondrousBonusesForActor(Array.from(actor.items ?? [])).bonuses) {", breaks: "W1" },
  { file: ACTOR, name: "the tick-boxes not published", from: "...(wondrousEffects.conditionals ?? [])];", to: "];", breaks: "W2" },
  { file: DC, name: "the DB channel ignores them", from: "for (const raw of Array.from(actor?.system?.combat?.wondrousDefenceDC ?? [])) {", to: "for (const raw of []) {", breaks: "W3" },
  { file: SCREEN, name: "build allowed while unpriceable", from: "if (submit) submit.disabled = !priced.buildable;", to: "if (submit) submit.disabled = false;", breaks: "S4" },
  { file: SCREEN, name: "the restriction redrawn from the tidied line", from: "const restriction = raw.restriction?.kind ? { kind: String(raw.restriction.kind)", to: "const restriction = false ? { kind: String(raw.restriction.kind)", breaks: "S8" },
  { file: M("styles", "trg-prime.css"), name: "the footer floats again", from: ".trg-prime.trg-wondrous-builder .form-footer { position: static; flex: 0 0 auto; }", to: "", breaks: "S9" },
  { file: BUILD, name: "action keys lower-cased again", from: "line.actions = uniq((Array.isArray(raw.actions) ? raw.actions : []).map(clean).filter(Boolean));", to: "line.actions = uniq(list(raw.actions));", breaks: "S10" },
  { file: M("module", "magic-item-builder-workflow.mjs"), name: "no offer to keep a copy", from: "  // (found live, 15 December: the new route had returned before it).\n  await offerToSave(created);\n", to: "  // (found live, 15 December: the new route had returned before it).\n", breaks: "S11" },
  { file: SYS, name: "the version is not raised", from: "\"version\": \"3.721.114\"", to: "\"version\": \"3.721.55\"", breaks: "R3" }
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
    process.stderr.write("mutate-fixes-3721-56: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-56: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-56: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
