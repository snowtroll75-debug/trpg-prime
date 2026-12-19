#!/usr/bin/env node
/**
 * mutate-fixes-3721-46 — each break of R-0107 (the Dreamscape seams) must fail
 * verify-fixes-3721-46.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const ROUTES = M("module", "combat", "damage-routes.mjs");
const DYING = M("module", "combat", "dying-workflow.mjs");
const RELAY = M("module", "combat", "target-relay.mjs");
const RELAYW = M("module", "combat", "target-relay-workflow.mjs");
const HEAL = M("module", "magic", "spell-effects.mjs");
const MED = M("module", "dice", "check-card-interactions.mjs");
const ATTACK = M("module", "combat", "attack-workflow.mjs");
const API = M("module", "module-api.mjs");
const CONS = M("module", "consumable-use-workflow.mjs");
const HID = M("module", "sheets", "hidden-actions.mjs");
const SHEET = M("module", "sheets", "actor-sheet.mjs");
const REST = M("module", "rest", "rest-workflow.mjs");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const NOTES = M("Reports/release-notes-3.721.46.md");
const APIREF = M("TRG_CORE_API_REFERENCE.md");
const CHECK = M("tools", "verify-fixes-3721-46.mjs");

const MUTATIONS = [
  { file: ROUTES, name: "targets ignored", from: "    if (doc?.actor === actor || (doc?.actorId && doc.actorId === actor.id && doc.actorLink)) return String(doc.uuid ?? \"\");", to: "", breaks: "T1" },
  { file: ROUTES, name: "the viewed scene ignored", from: "const here = tokens.find((d) => (d?.parent ?? d?.scene) === viewed);", to: "const here = tokens[0];", breaks: "T2/T3" },
  { file: ROUTES, name: "every route claims", from: "      if (await route.claims?.(actor, ctx)) return route;", to: "      return route;", breaks: "A2" },
  { file: ROUTES, name: "a throwing route stops the search", from: "      console.warn(\"TRG Prime | a module's damage route failed to answer\", err);", to: "      return null;", breaks: "A1, A7" },
  { file: ROUTES, name: "a heal's amount ignored", from: "  return Math.max(0, Number(await route.heal(actor, amount, ctx)) || 0);", to: "  await route.heal(actor, amount, ctx); return amount;", breaks: "A3" },
  { file: ROUTES, name: "a death without handled counts", from: "  return out?.handled ? { handled: true, line: String(out.line ?? \"\") } : null;", to: "  return { handled: true, line: String(out?.line ?? \"\") };", breaks: "A8" },
  { file: API, name: "a route with no claims accepted", from: "if (!k || !route || typeof route.claims !== \"function\")", to: "if (!k || !route)", breaks: "A9" },
  { file: DYING, name: "THE PROBLEM: the share's place, after temporary HP", edit: (t) => {
      const block = t.slice(t.indexOf("  /*\n   * A ROUTE ANSWERS FOR THE BLOW"), t.indexOf("  // DAMAGE SINCE ITS LAST TURN (3.631.0)"));
      if (!block) return t;
      return t.replace(block, "").replace("  const absorbed = await spendTemporaryHP(actor, incoming);\n  let amount = absorbed.damageRemaining;\n", "  const absorbed = await spendTemporaryHP(actor, incoming);\n  let amount = absorbed.damageRemaining;\n" + block);
    }, breaks: "D2, D4" },
  { file: DYING, name: "a redirected wound routed", from: "  if (!redirected) {\n    const { routeDamage }", to: "  {\n    const { routeDamage }", breaks: "D5" },
  { file: DYING, name: "the token resolved again on the GM", from: "  if (tokenUuid === undefined) {\n    const { hitTokenUuid }", to: "  if (true) {\n    const { hitTokenUuid }", breaks: "D6" },
  { file: RELAYW, name: "the token dropped at the damage relay", from: "    tokenUuid: String(options?.tokenUuid ?? \"\")\n  });\n  if (reply.ok) return reply.result;", to: "  });\n  if (reply.ok) return reply.result;", breaks: "D7" },
  { file: DYING, name: "a routed blow runs the kill hook", from: "  if (result?.routed) return result;\n", to: "", breaks: "D8" },
  { file: HEAL, name: "healing not routed", from: "    const routed = await routeHeal(actor, amount, { tokenUuid: String(tokenUuid ?? \"\"), magical });", to: "    const routed = null;", breaks: "D9" },
  { file: RELAY, name: "the token dropped at the heal relay", from: "        tokenUuid: String(payload.tokenUuid ?? \"\")\n      });\n      return { ok: true, healed };", to: "      });\n      return { ok: true, healed };", breaks: "D11" },
  { file: MED, name: "Medicine not routed", from: "const routed = await routeHeal(target, Math.max(0, Number(raw.amount ?? 0)), { tokenUuid, magical: false });", to: "const routed = null;", breaks: "D12" },
  { file: ATTACK, name: "a routed Death still kills the body", from: "    if (targetActor && !routedDeath) {", to: "    if (targetActor) {", breaks: "D15" },
  { file: API, name: "a refusal's reason lost", from: "      if (reason) return String(reason);", to: "      if (reason) return \"\";", breaks: "I1" },
  { file: CONS, name: "a consumable not asked", from: "itemUseRefusal(actor, item, { kind: \"consumable\" })", to: "itemUseRefusal(actor, item, { kind: \"other\" })", breaks: "I4" },
  { file: HID, name: "shownWhen ignored", from: "    return action.shownWhen(actor) !== false;", to: "    return true;", breaks: "S2" },
  { file: HID, name: "a throwing predicate hides", from: "    console.warn(\"TRG Prime | an action's shownWhen failed\", err);\n    return true;", to: "    return false;", breaks: "S4" },
  { file: SHEET, name: "the skill chooser ignores it", from: "      actionShownFor(action, actor)\n      && meetsActionRequirement", to: "      meetsActionRequirement", breaks: "S6" },
  { file: REST, name: "the denial not spent", from: "  if (deniedEffect && actor?.effects?.get?.(deniedEffect.id)) await deniedEffect.delete();\n", to: "", breaks: "N2" },
  { file: REST, name: "a denied rest still heals", from: "  const benefitHoursBase = restDenied ? 0 : extraApplies ? hoursWithRestExtra(realHours, restExtra) : realHours;", to: "  const benefitHoursBase = extraApplies ? hoursWithRestExtra(realHours, restExtra) : realHours;", breaks: "N3" },
  { file: LOG, name: "no repair log entry", from: "## R-0107 ", to: "## R-9107 ", breaks: "R1" },
  { file: NOTES, name: "notes silent", edit: (t) => t.replaceAll("registerDamageRoute", "registerDamageWay"), breaks: "R2" },
  { file: APIREF, name: "API reference silent", edit: (t) => t.replaceAll("shownWhen", "showWhen"), breaks: "R3" }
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
    process.stderr.write("mutate-fixes-3721-46: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-46: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-46: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
