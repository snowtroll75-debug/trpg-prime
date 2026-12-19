#!/usr/bin/env node
/**
 * verify-fixes-3721-46 — Dreams & Shadows Block 2a's core seams (R-0107).
 * Graham's rulings, 12 December 2026: the dream form is a LINKED token with
 * Dream HP (seams D1 and D2); Dream Defeat or Nightmare Backlash denies the
 * rest (Q6); a dream form may not use consumables, charged items or
 * limited-use activations (Q7, D10); the Dream actions show only in a
 * Dreamscape (D9).
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
function ok(label, condition, detail = "") {
  checks += 1;
  if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
}
const eq = (label, actual, expected) => ok(label, JSON.stringify(actual) === JSON.stringify(expected), `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const load = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);
const strip = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/[^\n]*/g, "$1 ");

const R = await load("module", "combat", "damage-routes.mjs");
const API = await load("module", "module-api.mjs");
const H = await load("module", "sheets", "hidden-actions.mjs");

/* T — the token hit, on the applying client */
{
  const scene = { id: "s1" };
  const other = { id: "s2" };
  const dreamTok = { uuid: "Scene.s1.Token.d", parent: scene, actorLink: true, actorId: "a" };
  const bodyTok = { uuid: "Scene.s2.Token.b", parent: other, actorLink: true, actorId: "a" };
  const actor = { id: "a", getActiveTokens: () => [bodyTok, dreamTok] };
  dreamTok.actor = actor; bodyTok.actor = actor;
  eq("T1 a targeted token is the one hit", R.hitTokenUuid(actor, { targets: [{ document: bodyTok }], scene }), "Scene.s2.Token.b");
  eq("T2 untargeted: the creature's token on the viewed scene", R.hitTokenUuid(actor, { targets: [], scene }), "Scene.s1.Token.d");
  eq("T3 and on the other scene, the other token", R.hitTokenUuid(actor, { targets: [], scene: other }), "Scene.s2.Token.b");
  eq("T4 nothing known: empty", R.hitTokenUuid(actor, { targets: [], scene: null }), "");
  eq("T5 another creature's target is not this one's", R.hitTokenUuid(actor, { targets: [{ document: { uuid: "x", actor: {}, actorId: "z" } }], scene: null }), "");
}

/* A — the route answers, or nothing does */
{
  const calls = [];
  const dream = {
    claims: (actor, ctx) => ctx.tokenUuid === "dream",
    damage: (actor, amount, ctx) => { calls.push(["damage", amount, ctx.tokenUuid]); return { newHP: 7, case: "dream-hit" }; },
    heal: (actor, amount) => { calls.push(["heal", amount]); return 4; },
    death: () => ({ handled: true, line: "Dream Defeat" })
  };
  const thrower = { claims: () => { throw new Error("boom"); } };
  const routes = [thrower, dream];
  const warn = console.warn; console.warn = () => {};
  eq("A1 a claimed blow is the route's", await R.routeDamage({}, 5, { tokenUuid: "dream" }, routes), { case: "dream-hit", routed: true, newHP: 7 });
  eq("A2 an unclaimed blow is the core's", await R.routeDamage({}, 5, { tokenUuid: "body" }, routes), null);
  eq("A3 a claimed heal returns what it healed", await R.routeHeal({}, 6, { tokenUuid: "dream" }, routes), 4);
  eq("A4 an unclaimed heal is the core's", await R.routeHeal({}, 6, { tokenUuid: "" }, routes), null);
  eq("A5 a claimed Death critical is handled", await R.routeDeath({}, { tokenUuid: "dream" }, routes), { handled: true, line: "Dream Defeat" });
  eq("A6 an unclaimed one is not", await R.routeDeath({}, { tokenUuid: "body" }, routes), null);
  eq("A7 a route that throws does not stop the next", calls.length, 2);
  eq("A8 a route that does not say handled does not handle it", await R.routeDeath({}, { tokenUuid: "x" }, [{ claims: () => true, death: () => ({ handled: false, line: "no" }) }]), null);
  console.warn = warn;
  ok("A9 registerDamageRoute refuses a route with no claims", API.registerDamageRoute("bad", {}) === false);
}

/* D — where the core asks */
{
  const dying = strip(read("module", "combat", "dying-workflow.mjs"));
  const direct = dying.slice(dying.indexOf("async function applyDamageDirect("));
  const routeAt = direct.indexOf("routeDamage(actor, incoming,");
  ok("D1 the blow is routed in the shared primitive", routeAt > 0);
  ok("D2 BEFORE temporary HP — the body's pool is untouched", routeAt > 0 && routeAt < direct.indexOf("spendTemporaryHP(actor, incoming)"));
  ok("D3 after the declared reduction (\"after all normal damage mitigation\")", routeAt > direct.indexOf("damageReductionSplit(carrier.record, incoming)"));
  ok("D4 and before the regeneration record, Sacrificing Shield and the shares", routeAt < direct.indexOf("damageSinceTurn") && routeAt < direct.indexOf("registeredDamageShares"));
  ok("D5 not for a redirected wound", /if \(!redirected\) \{\s*const \{ routeDamage \}/.test(direct));
  ok("D6 the token is worked out once, on the applying client", /if \(tokenUuid === undefined\) \{\s*const \{ hitTokenUuid \} = await import\("\.\/damage-routes\.mjs"\);\s*tokenUuid = hitTokenUuid\(actor\);/.test(dying));
  ok("D7 and crosses the relay", /sourceName: String\(options\?\.sourceName \?\? ""\),\s*\/\/[^\n]*\n\s*tokenUuid: String\(options\?\.tokenUuid \?\? ""\)\s*\}\);\s*if \(reply\.ok\) return reply\.result;/.test(read("module", "combat", "target-relay-workflow.mjs"))
    && /tokenUuid: String\(payload\.tokenUuid \?\? ""\)\s*\}\);\s*return \{ ok: true, result \};/.test(read("module", "combat", "target-relay.mjs")));
  ok("D8b the damage hook says which token and whether a route took it", /tokenUuid: String\(tokenUuid \?\? ""\), routed: Boolean\(result\?\.routed\) \}\);/.test(dying));
  ok("D8 a routed blow skips the heal-after-damage and kill hooks", /if \(result\?\.routed\) return result;/.test(dying));
  const heal = strip(read("module", "magic", "spell-effects.mjs"));
  const healBody = heal.slice(heal.indexOf("export async function healActor("));
  const hr = healBody.indexOf("routeHeal(actor, amount,");
  ok("D9 healing is routed in healActor", hr > 0);
  ok("D10 after the relay, before the Dying rules", hr > healBody.indexOf("relayHeal(actor, amount,") && hr < healBody.indexOf("actor.hasCondition?.(\"dying\")"));
  ok("D11 the token healed crosses the heal relay", /tokenUuid: String\(payload\.tokenUuid \?\? ""\)\s*\}\);\s*return \{ ok: true, healed \};/.test(read("module", "combat", "target-relay.mjs")));
  const med = strip(read("module", "dice", "check-card-interactions.mjs"));
  ok("D12 Medicine's healing is routed too", /routeHeal\(target, Math\.max\(0, Number\(raw\.amount \?\? 0\)\), \{ tokenUuid, magical: false \}\)/.test(med));
  ok("D13 and Medicine's relay carries the token", /tokenUuid: raw\?\.tokenUuid \?\? \(await import\("\.\/damage-routes\.mjs"\)\)\.hitTokenUuid\(target\)/.test(read("module", "combat", "target-relay-workflow.mjs")));
  const aw = strip(read("module", "combat", "attack-workflow.mjs"));
  const rd = aw.indexOf("routedDeath = await routeDeath(targetActor,");
  ok("D14 a Death critical asks the route first", rd > 0 && rd < aw.indexOf("await applyDamageAndCheckDying(targetActor, currentHP, { isCritical: true });"));
  ok("D15 and a handled one neither zeroes the body nor rolls the save", /if \(targetActor && !routedDeath\) \{/.test(aw));
}

/* I — item use refused */
{
  const warn = console.warn; console.warn = () => {};
  API.registerItemUseRefusal("verify-3721-46", (actor, item, ctx) => (actor?.dreaming && ctx.kind !== "goods" ? "not in a dream" : ""));
  API.registerItemUseRefusal("verify-3721-46-throws", () => { throw new Error("x"); });
  eq("I1 a refusal gives its reason", await API.itemUseRefusal({ dreaming: true }, {}, { kind: "consumable" }), "not in a dream");
  eq("I2 no refusal: empty", await API.itemUseRefusal({ dreaming: false }, {}, { kind: "consumable" }), "");
  eq("I3 the kind reaches the refusal", await API.itemUseRefusal({ dreaming: true }, {}, { kind: "goods" }), "");
  console.warn = warn;
  for (const [file, kind, fn] of [["consumable-use-workflow.mjs", "consumable", "useConsumable"], ["magic-items-workflow.mjs", "activate", "activateItem"], ["goods-workflow.mjs", "goods", "useGoodsItem"]]) {
    const src = strip(read("module", file));
    const body = src.slice(src.indexOf(`export async function ${fn}(`));
    const at = body.indexOf(`itemUseRefusal(actor, item, { kind: "${kind}" })`);
    ok(`I4 ${fn} asks before anything is spent`, at > 0 && at < 600, `at ${at}`);
  }
  const wf = read("module", "module-api-workflow.mjs");
  ok("I5 both registers are on the API", /registerDamageRoute: \(key, route, moduleId\) => registerDamageRoute\(key, route, moduleId\)/.test(wf)
    && /registerItemUseRefusal: \(key, refuse, moduleId\) => registerItemUseRefusal\(key, refuse, moduleId\)/.test(wf));
}

/* S — actions shown where they can be taken */
{
  const warn = console.warn; console.warn = () => {};
  ok("S1 no predicate: shown", H.actionShownFor({ key: "a" }, {}));
  ok("S2 a false predicate: not shown", !H.actionShownFor({ key: "a", shownWhen: () => false }, {}));
  ok("S3 a true one: shown", H.actionShownFor({ key: "a", shownWhen: (actor) => actor.inDream }, { inDream: true }));
  ok("S4 one that throws: shown", H.actionShownFor({ key: "a", shownWhen: () => { throw new Error("x"); } }, {}));
  console.warn = warn;
  const sheet = strip(read("module", "sheets", "actor-sheet.mjs"));
  ok("S5 the Actions tab leaves them off", /const allBasic = allBasicActions\(\)\.filter\(\(action\) => actionShownFor\(action, this\.actor\)\)/.test(sheet));
  ok("S6 and the skill chooser", /actionShownFor\(action, actor\)\s*&& meetsActionRequirement/.test(sheet)
    && /#chooseSkillAction\(event, key, label, skill, this\.actor\.system, featNames, abilityNames, this\.actor\)/.test(sheet));
}

/* N — no rest benefit */
{
  const rest = strip(read("module", "rest", "rest-workflow.mjs"));
  ok("N1 the rest finds the denying effect", /const deniedEffect = Array\.from\(actor\?\.effects \?\? \[\]\)\.find\(\(e\) => !e\.disabled && e\.flags\?\.\["trg-prime"\]\?\.restDenied\);/.test(rest));
  ok("N2 and spends it", /if \(deniedEffect && actor\?\.effects\?\.get\?\.\(deniedEffect\.id\)\) await deniedEffect\.delete\(\);/.test(rest));
  ok("N3 no hours give benefit", /const benefitHoursBase = restDenied \? 0 : (?:extraApplies \? hoursWithRestExtra\(realHours, restExtra\) : )?realHours;/.test(rest)
    && /const wholeHours = Math\.floor\(benefitHoursBase \* trance\);/.test(rest)
    && /advanceInjuryRest\(actor, \{ hours: benefitHoursBase \}\)/.test(rest));
  ok("N4 the table's clock still moves", /hours: tableHours,/.test(rest));
  ok("N5 the card says why", /if \(summary\.restDenied\) \{/.test(rest) && /restDenied,\n/.test(rest));
}

/* R — records */
ok("R1 the repair log names it", /## R-0107 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the release notes say registerDamageRoute", /registerDamageRoute/.test(read("Reports/release-notes-3.721.46.md")));
ok("R3 the API reference documents both registers", /registerDamageRoute/.test(read("TRG_CORE_API_REFERENCE.md")) && /registerItemUseRefusal/.test(read("TRG_CORE_API_REFERENCE.md")) && /shownWhen/.test(read("TRG_CORE_API_REFERENCE.md")));

if (failures.length) {
  console.log(`verify-fixes-3721-46: FAILED ${failures.length} of ${checks}`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`verify-fixes-3721-46: OK — ${checks} checks.`);
