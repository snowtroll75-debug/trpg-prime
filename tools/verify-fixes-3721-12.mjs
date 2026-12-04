#!/usr/bin/env node
/**
 * verify-fixes-3721-12 — six openings for Echoes of Steel's racial feats (R-0065).
 *
 * Graham, 4 December 2026: "Yes" to the module's D32 to D35 and D37, and
 * "When you inflict a critical not receive" (D39):
 *   A  an armour check penalty reduction a feat declares (Armoured Grace);
 *   B  an ally aura held only while its source is conscious, and only for
 *      those who can see it (Beacon of Hope, Harmonious Aura);
 *   C  a Strike that knows it is a Charge, and a module's weapon rule that
 *      adds base dice, traits and a thrown range multiple (Minoth Horns,
 *      Minoth Charge, Giant's Reach, Mighty Throw);
 *   D  a trade-off's price lowered, and an option added, by a declaration
 *      (Imperial Grace, Noble Grace);
 *   E  an edge on a critical's injury roll for the one who scored it
 *      (Godly Bloodline).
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
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");
const load = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const carrier = (flags, disabled = false) => ({ disabled, flags: { "trg-prime": flags } });

/* ---- A. a declared ACP reduction ----------------------------------------- */
const acp = await load("module", "armour-check-reduction.mjs");
const grace = { amount: 1, categories: ["medium", "heavy"], label: "Armoured Grace" };
ok("A1 a declaration is read: a whole amount, known tiers, perPiece only when true", same(acp.declaredAcpReductions([carrier({ acpReduction: { amount: "1.8", categories: ["Medium", "huge", "heavy"], perPiece: "yes", label: "Armoured Grace" } })]), [{ amount: 1, categories: ["medium", "heavy"], perPiece: false, label: "Armoured Grace" }]));
ok("A2 one label counts once; a disabled carrier, a zero or a malformed row counts nothing", acp.declaredAcpReductions([carrier({ acpReduction: grace }), carrier({ acpReduction: grace })]).length === 1 && acp.declaredAcpReductions([carrier({ acpReduction: grace }, true), carrier({ acpReduction: { amount: 0 } }), carrier({ acpReduction: { amount: -2 } }), carrier({ acpReduction: 3 }), carrier({})]).length === 0 && acp.declaredAcpReductions([carrier({ acpReduction: grace }), carrier({ acpReduction: { amount: 1, label: "Other" } })]).length === 2);
const d = acp.declaredAcpReductions([carrier({ acpReduction: grace })]);
ok("A3 medium or heavy armour calls for it, once; light or none does not", same(acp.acpReductionFor(d, [{ name: "Chain", category: "medium", penalty: -3 }, { name: "Plate", category: "heavy", penalty: -5 }]), { amount: 1, labels: ["Armoured Grace"] }) && acp.acpReductionFor(d, [{ name: "Leather", category: "light", penalty: -1 }]).amount === 0 && acp.acpReductionFor(d, []).amount === 0);
const other = { light: [], medium: ["Steel Helm"], heavy: [] };
ok("A4 an Other-table piece is read at the tier the core gives it", acp.acpReductionFor(d, [{ name: "Steel Helm", category: "other", penalty: -1 }], other).amount === 1 && acp.acpReductionFor(d, [{ name: "Leather Cap", category: "other", penalty: 0 }], other).amount === 0);
const per = acp.declaredAcpReductions([carrier({ acpReduction: { amount: 1, perPiece: true, label: "Per piece" } })]);
ok("A5 no categories is any armour; perPiece counts each penalised piece", acp.acpReductionFor(per, [{ category: "light", penalty: -1 }, { category: "medium", penalty: -2 }, { category: "heavy", penalty: 0 }]).amount === 2);
const actorSrc = read("module", "documents", "actor.mjs");
const prep = actorSrc.slice(actorSrc.indexOf("function prepareArmourCheckPenalty("));
ok("A6 actor preparation reads it off the total, after Armour Exemplar, never below 0", /import \{ declaredAcpReductions, acpReductionFor \} from "\.\.\/armour-check-reduction\.mjs";/.test(actorSrc) && /import \{ declarationCarriers \} from "\.\.\/declaration-carriers\.mjs";/.test(actorSrc) && prep.indexOf("const declaredAcp = declaredAcpReductions(declarationCarriers(actor));") > prep.indexOf("total = Math.max(0, total - exemplar.acpReduction);") && /if \(reduction\.amount > 0\) total = Math\.max\(0, total - reduction\.amount\);/.test(prep) && prep.indexOf("const declaredAcp") < prep.indexOf("if (system.combat?.acp) system.combat.acp.total = total;"));
ok("A7 only worn armour is measured, with the core's Other-table tiers", /\.filter\(\(i\) => i\.type === "armour" && i\.system\?\.equipped\)/.test(prep) && /acpReductionFor\(declaredAcp, worn, OTHER_ARMOUR_TIERS\)/.test(prep));

/* ---- B. an ally aura held while conscious, for those who see it ---------- */
const ca = await load("module", "creature-auras.mjs");
const aa = await load("module", "ally-aura-effects.mjs");
const norm = (extra) => ca.normaliseAura({ kind: "ally", radius: 10, allyEffect: { changes: [{ key: "system.combat.db.status", value: 1 }] }, ...extra }, { id: "f", name: "Beacon" }, 0, 5);
ok("B1 the two conditions are read, only as true and only on an ally aura", norm({ whileConscious: true, mustSee: true }).whileConscious === true && norm({ whileConscious: true, mustSee: true }).mustSee === true && norm({ whileConscious: "yes", mustSee: 1 }).whileConscious === false && norm({}).mustSee === false);
const aura = norm({ whileConscious: true, mustSee: true });
const emitter = (statuses = [], a = aura) => ({ id: "E", name: "Ast", centreFeet: { x: 0, y: 0 }, widthFeet: 5, disposition: 1, auras: [a], statuses, states: [] });
const subject = (statuses = []) => ({ id: "S", centreFeet: { x: 5, y: 0 }, widthFeet: 5, disposition: 1, statuses });
const held = (e, s) => (aa.wantedAllyGrants({ subjects: [s], emitters: [e] }).get("S") ?? []).length;
ok("B2 a conscious source's aura reaches its ally", held(emitter(), subject()) === 1);
ok("B3 not while the source is Unconscious, Dying or Dead", ["unconscious", "dying", "dead"].every((st) => held(emitter([st]), subject()) === 0) && held(emitter(["prone"]), subject()) === 1);
ok("B4 not to a Blinded ally, nor while the source is Invisible", held(emitter(), subject(["blinded"])) === 0 && held(emitter(["invisible"]), subject()) === 0);
const plain = norm({});
ok("B5 an aura that declares neither is unchanged", held(emitter(["unconscious", "invisible"], plain), subject(["blinded"])) === 1);
const wf = read("module", "ally-aura-effects-workflow.mjs");
ok("B6 the sync hands both sides their statuses, and redraws when those statuses change", /\.map\(\(e\) => \(\{ \.\.\.e, statuses: statusesOf\(e\.token\) \}\)\)/.test(wf) && /statuses: statusesOf\(t\) \}\)\);/.test(wf) && /const AURA_WATCHED_STATUSES = Object\.freeze\(\["unconscious", "dying", "dead", "blinded", "invisible"\]\);/.test(wf) && /for \(const hook of \["createActiveEffect", "updateActiveEffect", "deleteActiveEffect"\]\)/.test(wf));

/* ---- C. the Charge, base dice, traits and thrown range ------------------- */
const we = await load("module", "weapon-enhancements.mjs");
let seen = null;
const providers = [
  { key: "horns", fn: (w, a, ctx) => { seen = ctx; return ctx.charge ? { label: "Minoth Horns", baseDice: 2 } : null; } },
  { key: "reach", fn: () => [{ label: "Giant's Reach", traits: ["Reach", " reach "] }, { label: "Twice", traits: ["Reach"] }] },
  { key: "throw", fn: () => [{ label: "Mighty Throw", rangeMultiplier: 2 }, { label: "Less", rangeMultiplier: 0.5 }] }
];
const charged = we.weaponEnhancementsFor({ id: "w" }, {}, providers, { charge: true });
ok("C1 the provider is asked with the Charge, frozen", seen?.charge === true && Object.isFrozen(seen) && we.weaponEnhancementsFor({ id: "w" }, {}, providers, { charge: "yes" }) && seen.charge === false && (we.weaponEnhancementsFor({ id: "w" }, {}, providers) && seen.charge === false));
ok("C2 base dice add up, and are said", charged.baseDice === 2 && /Minoth Horns: \+2 dice of the weapon's base damage/.test(charged.baseDiceLabels.join(" ")) && we.weaponEnhancementsFor({ id: "w" }, {}, providers).baseDice === 0);
ok("C3 traits join once; the largest range multiple holds, never below 1", same(charged.traits, ["Reach"]) && charged.rangeMultiplier === 2 && we.weaponEnhancementsFor({ id: "w" }, {}, [{ key: "x", fn: () => ({ rangeMultiplier: 0.5 }) }]).rangeMultiplier === 1);
const aw = read("module", "combat", "attack-workflow.mjs");
ok("C4 a Strike may be a Charge's, and says so to the hook", /\n  charge = false,\n/.test(aw) && /      charge: Boolean\(charge\),\n/.test(aw));
ok("C5 the Strike asks the weapon rules once, with the Charge, and grants their traits", /const strikeEnhancement = weaponEnhancementsFor\(weapon, actor, null, \{ charge: Boolean\(charge\) \}\);\n  const grantedTraits = traitsWithGranted\(grouped\.traits, \[\.\.\.grantTraits, \.\.\.strikeEnhancement\.traits\]\);/.test(aw));
ok("C6 their base dice join the hit's, and are said on the card", /extraBaseDiceOverride\(weaponData\.damage, extraBaseDice \+ \(brace\?\.extraDice \?\? 0\) \+ runeBaseDice\.dice \+ strikeEnhancement\.baseDice\)/.test(aw) && /\.\.\.strikeEnhancement\.baseDiceLabels\]/.test(aw));
ok("C7 the range multiple is for a thrown attack only", /const throwMultiple = thrownAttack \? Math\.max\(1, Number\(strikeEnhancement\.rangeMultiplier\) \|\| 1\) : 1;/.test(aw) && /\* farShot \* throwMultiple;/.test(aw));
ok("C8 Charge says its Strike is a Charge's", /    charge: true,\n/.test(read("module", "combat", "charge-workflow.mjs")));

/* ---- D. a trade-off's price lowered, an option added --------------------- */
const dt = await load("module", "difficulty-tradeoffs.mjs");
const imperial = carrier({ tradeoffWaivers: [{ actions: ["command"], option: "doubleTargets", dc: 1, label: "Imperial Grace" }] });
ok("D1 a waiver may name a lower price; without one it is free, as before", same(dt.declaredTradeoffWaivers([imperial], "command"), { doubleTargets: { dc: 1 } }) && same(dt.declaredTradeoffWaivers([carrier({ tradeoffWaivers: { actions: ["highJump"], option: "forOneAp" } })], "highJump"), { forOneAp: { dc: 0 } }) && dt.resolveTradeoffs("command", { doubleTargets: 2 }, { waivers: dt.declaredTradeoffWaivers([imperial], "command") }).dcIncrease === 2);
ok("D2 the cheapest declaration holds; never below 0", same(dt.declaredTradeoffWaivers([imperial, carrier({ tradeoffWaivers: [{ actions: ["command"], option: "doubleTargets", dc: -3 }] })], "command"), { doubleTargets: { dc: 0 } }) && same(dt.declaredTradeoffWaivers([carrier({ tradeoffWaivers: [{ actions: ["command"], option: "doubleTargets" }] }), imperial], "command"), { doubleTargets: { dc: 0 } }));
const noble = carrier({ tradeoffOptions: [{ actions: ["makeAnImpression", "request"], key: "nobleGraceTarget", label: "An additional target (Noble Grace)", dc: 1, repeatable: true, effect: { kind: "extra", noun: "target" } }] });
const extra = dt.declaredTradeoffOptions([noble], "request");
ok("D3 an option is added to the actions it names, for its carrier", extra.length === 1 && extra[0].key === "nobleGraceTarget" && extra[0].repeatable === true && extra[0].dc === 1 && dt.declaredTradeoffOptions([noble], "command").length === 0 && dt.declaredTradeoffOptions([carrier({ tradeoffOptions: [{ actions: ["request"], key: "k", label: "L", dc: 0 }] })], "request").length === 0 && dt.declaredTradeoffOptions([{ ...noble, disabled: true }], "request").length === 0);
ok("D4 a printed option is not added twice", dt.declaredTradeoffOptions([carrier({ tradeoffOptions: [{ actions: ["command"], key: "doubleTargets", label: "x", dc: 1 }] })], "command").length === 0);
ok("D5 the added option is offered and priced", dt.hasTradeoffs("request") === false && dt.hasTradeoffs("request", extra) === true && dt.resolveTradeoffs("request", { nobleGraceTarget: 3 }, { extra }).dcIncrease === 3 && dt.tradeoffOptions("command").length === dt.tradeoffOptions("command", []).length);
const tw = read("module", "difficulty-tradeoffs-workflow.mjs");
const ac = read("module", "combat", "action-workflow.mjs");
ok("D6 the prompt and the action carry the added options", /const options = tradeoffOptions\(actionKey, extra\);/.test(tw) && /return resolveTradeoffs\(actionKey, result, \{ waivers, extra \}\);/.test(tw) && /const tradeoffExtra = declaredTradeoffOptions\(/.test(ac) && /if \(hasTradeoffs\(action\.key, tradeoffExtra\) && !ownJump/.test(ac) && /promptDifficultyTradeoffs\(action\.key, action\.name, \{ waivers, extra: tradeoffExtra \}\)/.test(ac));

/* ---- E. an edge on the injury roll --------------------------------------- */
const rw = read("module", "reactions", "reactions-workflow.mjs");
ok("E1 a critical reaction may answer advantage, read as a Harmony Edge is", /if \(out\?\.advantage\) bias = biasWithAdvantage\(bias\);/.test(rw) && /import \{ biasWithAdvantage \} from "\.\.\/rune-declarations\.mjs";/.test(rw));
const api = await load("module", "module-api.mjs");
const rwm = await load("module", "reactions", "reactions-workflow.mjs");
api.registerCriticalReaction("verify-3721-12-edge", async (ctx) => (ctx.attacker === "A" ? { advantage: true } : null));
const biasFor = async (bias) => (await rwm.criticalReactionsFor({ attacker: "A", target: "T", bias })).bias;
ok("E2 serious becomes advantage; minor's disadvantage cancels; deadly keeps it", (await biasFor("normal")) === "advantage" && (await biasFor("disadvantage")) === "normal" && (await biasFor("advantage")) === "advantage");

/* ---- F. the record -------------------------------------------------------- */
const ref = read("TRG_CORE_API_REFERENCE.md");
ok("F1 the API reference says all six", /## Added in 3\.721\.12/.test(ref) && /acpReduction/.test(ref) && /whileConscious/.test(ref) && /mustSee/.test(ref) && /charge: true/.test(ref) && /rangeMultiplier/.test(ref) && /tradeoffOptions/.test(ref) && /advantage: true/.test(ref));
const log = read("TRG_PRIME_REPAIR_LOG.md");
ok("F2 the repair log records R-0065", /## R-0065/.test(log) && /3\.721\.12/.test(log));

/* ---- Z ------------------------------------------------------------------- */
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.12 or later, in both files", atLeast(system.version, "3.721.12") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-12: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-12: OK — ${checks} checks.\n`);
