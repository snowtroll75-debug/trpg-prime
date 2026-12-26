#!/usr/bin/env node
/**
 * verify-fixes-3721-98 — four fixes asked for by Graham on 24 December 2026:
 *   R-0163  a creature that is down is not offered an Attack of Opportunity
 *   R-0164  Kip Up removes Prone
 *   R-0165  Unyielding Tenacity is asked at the moment it answers
 *   R-0166  Cutting Words is offered when an enemy attacks, as Stone Shield is
 *   R-0167  Kip Up charges a Failure's Stand and a Fumble's wasted AP
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const load = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// A. R-0163: down creatures and the Attack of Opportunity.
{
  const R = await load("module", "combat", "opportunity-rules.mjs");
  ok("A1 Dead, Dying, Unconscious and Petrified are down", R.downReason({ dead: true }) === "Dead" && R.downReason({ dying: true }) === "Dying"
    && R.downReason({ unconscious: true }) === "Unconscious" && R.downReason({ petrified: true }) === "Petrified");
  ok("A2 a creature that is up is not", R.downReason({}) === "" && R.downReason() === "");
  ok("A3 the worst state names it", R.downReason({ dead: true, dying: true, unconscious: true }) === "Dead" && R.downReason({ dying: true, unconscious: true }) === "Dying");
  const op = read("module", "combat", "opportunity.mjs");
  ok("A4 read off the creature: its death, and three conditions", /function downStateOf\(actor\) \{\s*return downReason\(\{\s*dead: isDead\(actor\),\s*dying: Boolean\(actor\?\.hasCondition\?\.\("dying"\)\),\s*unconscious: Boolean\(actor\?\.hasCondition\?\.\("unconscious"\)\),\s*petrified: Boolean\(actor\?\.hasCondition\?\.\("petrified"\)\)/.test(op));
  ok("A5 a down creature is not among those who threaten", /\(t\) => t\?\.id !== provokerToken\?\.id && !downStateOf\(t\?\.actor\) && t\?\.actor && !nonCreatureToken\(t\) && keepByDisposition\(/.test(op));
  ok("A6 nor may it answer a card posted before it fell", /function eligibleReactor\(token\) \{\s*const actor = token\?\.actor;\s*if \(!actor\) return null;[\s\S]{0,140}if \(downStateOf\(actor\)\) return null;/.test(op));
  ok("A7 and the refusal says why", (op.match(/downStateOf\(reactor\) \|\| \(actorReactionBlock\(reactor\) \?\? "no reaction available"\)/g) ?? []).length === 2);
}

// B. R-0164: Kip Up.
{
  const C = await load("module", "combat", "basic-action-conditions.mjs");
  const off = [{ target: "self", conditionKey: "prone", active: false }];
  ok("B1 a Success removes Prone", same(C.basicActionConditionEffects("kipUp", "success"), off));
  ok("B2 a Failure removes Prone (\"You stand normally\")", same(C.basicActionConditionEffects("kipUp", "failure"), off));
  ok("B3 a Fumble leaves it (\"You freeze failing to move\")", same(C.basicActionConditionEffects("kipUp", "fumble"), []));
  ok("B4 Stand unchanged", same(C.basicActionConditionEffects("stand", "success"), off) && same(C.basicActionConditionEffects("stand", "failure"), []));
  const { SKILL_ACTIONS } = await load("module", "data", "skill-actions.mjs");
  const kip = SKILL_ACTIONS.find((a) => a.key === "kipUp");
  ok("B5 the rows are the degrees the action prints", Boolean(kip?.outcomes?.success) && Boolean(kip?.outcomes?.failure) && Boolean(kip?.outcomes?.fumble) && !kip?.outcomes?.critical);
}

// B2. R-0167: what a Kip Up that did not succeed costs.
{
  const C = await load("module", "combat", "basic-action-conditions.mjs");
  const k = C.kipUpAftermath;
  ok("E1 a Success costs nothing", k("success", { inCombat: true, ap: 3 }) === null && k("critical", { inCombat: true, ap: 3 }) === null);
  ok("E2 a Failure in an encounter is the Stand: 1 AP, and you stand", same([k("failure", { inCombat: true, ap: 2 }).ap, k("failure", { inCombat: true, ap: 2 }).stays], [1, false]));
  ok("E3 a Failure with no AP left still stands (R-0169 corrected R-0167's reading)", same([k("failure", { inCombat: true, ap: 0 }).ap, k("failure", { inCombat: true, ap: 0 }).stays], [0, false]));
  ok("E4 a Fumble wastes 1 AP and you stay down", same([k("fumble", { inCombat: true, ap: 3 }).ap, k("fumble", { inCombat: true, ap: 3 }).stays], [1, true]) && k("fumble", { inCombat: true, ap: 0 }).ap === 0);
  ok("E5 out of an encounter nothing is counted, and a Failure still stands", same([k("failure", { ap: 3 }).ap, k("failure", { ap: 3 }).stays, k("fumble", { ap: 3 }).ap], [0, false, 0]));
  const wf = read("module", "combat", "action-workflow.mjs");
  ok("E6 charged for Kip Up only, read off the character's AP", /const kipUp = action\.key === "kipUp"\s*\? kipUpAftermath\(degree, \{ inCombat: actorInCombat\(actor\), ap: Number\(actor\.system\?\.resources\?\.ap\?\.value \?\? 0\) \}\)\s*: null;/.test(wf));
  ok("E7 the AP is spent, the card says so, and Prone goes only if the character stands", /if \(kipUp\?\.ap\) await spendActionCost\(actor, String\(kipUp\.ap\), "Stand", \{ traits: "Movement" \}\);\s*if \(kipUp\?\.line\) lines\.push\(line\(kipUp\.line\)\);/.test(wf) && /await applyBasicActionConditionEffects\(kipUp\?\.stays \? \[\] : applied, actor, targetActor,/.test(wf));
}

// C. R-0165: Unyielding Tenacity as a death guard.
{
  const G = await load("module", "combat", "death-guard.mjs");
  const feat = (name, id) => ({ id, type: "feat", name, system: {} });
  const daily = G.featDeathGuardCarriers([feat("Unyielding Tenacity", "ut1"), { id: "x", type: "spell", name: "Unyielding Tenacity" }]);
  const spec = G.declaredDeathGuards(daily)[0];
  ok("C1 the feat is a guard: offered, a reaction, asked of its player, not against an outright kill", daily.length === 1 && spec?.label === "Unyielding Tenacity"
    && spec.offer === true && spec.reaction === true && spec.askOwner === true && spec.notOutright === true && (spec.trigger ?? "zeroHp") === "zeroHp");
  ok("C2 it costs Injured 1 and reads the feat's own uses", spec?.injured === 1 && spec?.usesItemId === "ut1" && /recurring damage or bleed/.test(spec?.note ?? ""));
  ok("C3 no feat, no guard; a spell of the name is not the feat", G.featDeathGuardCarriers([feat("Toughness", "t")]).length === 0 && G.featDeathGuardCarriers([{ id: "x", type: "spell", name: "Unyielding Tenacity" }]).length === 0);
  ok("C4 with a use left it answers; with none it does not", G.deathGuardExcepted(spec, { itemUses: { ut1: 1 } }) === null && G.deathGuardExcepted(spec, { itemUses: { ut1: 0 } }) === "no uses remain today" && G.deathGuardExcepted(spec, {}) === "no uses remain today");
  ok("C5 not against a blow that kills outright", /kills outright/.test(G.deathGuardExcepted(spec, { itemUses: { ut1: 1 }, massive: true }) ?? ""));
  const hourly = G.declaredDeathGuards(G.featDeathGuardCarriers([feat("Unyielding Tenacity", "ut1"), feat("Incredible Tenacity", "it1")]))[0];
  ok("C6 Incredible Tenacity: no daily counter read", hourly && !hourly.usesItemId && G.deathGuardExcepted(hourly, { itemUses: { ut1: 0 } }) === null && /every hour/.test(hourly.note ?? ""));
  ok("C7 it leaves 1 HP", G.deathGuardHealTo(spec, 40, { level: 5 }) === 1);
  const old = G.declaredDeathGuards([{ flags: { "trg-prime": { deathGuard: { label: "Karmic Resilience", offer: true, reaction: true, askOwner: true, frequency: "1/day", notOutright: true } } } }])[0];
  ok("C8 an older guard reads as it did", old && !("injured" in old) && !("usesItemId" in old) && !("note" in old) && G.deathGuardExcepted(old, {}) === null);
  const wf = read("module", "combat", "death-guard-workflow.mjs");
  ok("C9 the 0-HP moment asks the feat's guard beside the effects' and the runes'", /\.\.\.runeDeathGuardCarriers\(Array\.from\(actor\?\.items \?\? \[\]\)\)\];\s*effects\.push\(\.\.\.featDeathGuardCarriers\(Array\.from\(actor\?\.items \?\? \[\]\)\)\);\s*const itemUses/.test(wf) && wf.indexOf("effects.push(...featDeathGuardCarriers(") < wf.indexOf("if (!declaredDeathGuards(effects).length) return null;")
    && /noDeathState, itemUses \}\);/.test(wf));
  ok("C10 holding spends the feat's use and lays Injured", /if \(spec\.usesItemId\) \{\s*const item = actor\.items\?\.get\?\.\(spec\.usesItemId\);\s*const left = Math\.max\(0, Number\(item\?\.system\?\.usesValue \?\? 0\) - 1\);\s*if \(item\) await item\.update\(\{ "system\.usesValue": left \}\);/.test(wf)
    && /if \(spec\.injured\) \{\s*const injured = Number\(actor\.getConditionValue\?\.\("injured"\) \?\? 0\) \+ spec\.injured;\s*await actor\.toggleStatusEffect\("injured", \{ active: true, value: injured \}\);/.test(wf));
  ok("C11 after the yes and the reaction, with the HP", wf.indexOf("if (spec.usesItemId) {") > wf.indexOf("spendReaction(actor, spec.label)") && wf.indexOf("if (spec.usesItemId) {") > wf.indexOf('await actor.update({ "system.resources.hp.value": healTo });'));
  ok("C12 the Use button stays", /"unyielding tenacity": \{\s*hint: "Reaction when you would gain Dying/.test(read("module", "feats-workflow.mjs")));
}

// D. R-0166: Cutting Words offered when an enemy attacks.
{
  const W = await load("module", "magic", "cutting-words.mjs");
  const r = W.cuttingWordsOfferRefusal;
  ok("D1 offered when nothing forbids it", r({ pp: 3, ppCost: 1 }) === null);
  ok("D2 not when the spell cannot be cast today", r({ blocked: "not prepared today", pp: 3, ppCost: 1 }) === "not prepared today");
  ok("D3 not without the PP", r({ pp: 0, ppCost: 1 }) === "needs 1 PP");
  ok("D4 not twice on one attacker", /already carries/.test(r({ pp: 3, ppCost: 1, pending: true }) ?? ""));
  ok("D5 not at an ally, nor out of range", r({ pp: 3, ppCost: 1, targetReason: "is not an enemy" }) === "the attacker is not an enemy");
  const D = await load("module", "combat", "defence-offer.mjs");
  const wfSrc = read("module", "magic", "cutting-words-workflow.mjs");
  ok("D6 two offers registered: for the one attacked, and for an ally who stays where it is", /registerDefenceOffer\(CUTTING_WORDS, shared\);\s*registerDefenceOffer\(`\$\{CUTTING_WORDS\} \(for an ally\)`, \{ \.\.\.shared, forAlly: true, protects: true, reachFeet: 100000 \}\);/.test(wfSrc));
  ok("D7 against any attack, found as the caster's own spell", /against: "attack",\s*find: \(actor\) => cuttingWordsSpellOwnedBy\(actor\),/.test(wfSrc) && /i\.type === "spell"\s*&& String\(i\.name \?\? ""\)\.trim\(\)\.toLowerCase\(\) === CUTTING_WORDS\.toLowerCase\(\)/.test(wfSrc));
  ok("D8 held to the spell's own gate: an enemy, in range, castable, paid for, not already carried", /return cuttingWordsOfferRefusal\(\{\s*blocked: spellCastBlocked\(item\) \|\| "",\s*pp: Number\(actor\?\.system\?\.resources\?\.pp\?\.value \?\? 0\),\s*ppCost: Number\(item\?\.system\?\.ppCost \?\? 0\),\s*pending: Boolean\(token\?\.actor && pendingCuttingWords\(token\.actor\)\),\s*targetReason: !token \? "has no token on this scene" : \(ask \? ask\(token\) : null\)/.test(wfSrc));
  ok("D9 a yes is the ordinary cast, aimed at the attacker", /return castAsReaction\(caster, spell, \[token\.id\]\);/.test(wfSrc));
  ok("D10 registered at ready, beside Stone Shield", /\n  registerCuttingWordsOffers\(\);\n  registerStoneShieldOffer\(\);/.test(read("scripts", "trg-prime.mjs")));
  // The registry's own reading of the two shapes.
  D.registerDefenceOffer("Zz Test Words", { against: "attack", find: () => null });
  D.registerDefenceOffer("Zz Test Words (for an ally)", { against: "attack", forAlly: true, protects: true, reachFeet: 100000 });
  const mine = D.registeredDefenceOffers().filter((s) => s.key.startsWith("zz test words"));
  ok("D11 the ally's offer protects without stepping in, at any distance from the one attacked", mine.length === 2 && mine[1].forAlly && mine[1].protects && D.defenceOfferReaches(mine[1], { allyDistance: 90 }) && !D.takenStepsIn([mine[1].key], mine));
  ok("D12 the penalty still waits on the attacker and is taken by its next attack", /export async function recordCuttingWords\(/.test(wfSrc) && /async #takeCuttingWords\(\)/.test(read("module", "dice", "check.mjs")));
}

{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.98 or later, in both places", v(sys.version) >= v("3.721.98") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  const notes = read("Reports", "release-notes-3.721.98.md"); const log = read("TRG_PRIME_REPAIR_LOG.md");
  ok("Z2 changelog, notes (in Reports/) and repair log", /## 3\.721\.98/.test(read("CHANGELOG.md")) && ["R-0163", "R-0164", "R-0165", "R-0166", "R-0167"].every((r) => notes.includes(r) && log.includes(`## ${r}`)));
}

if (failures.length) { console.log(`verify-fixes-3721-98: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-98: ${checks} checks — all green.`);
