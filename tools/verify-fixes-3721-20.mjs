#!/usr/bin/env node
/**
 * verify-fixes-3721-20 — the openings Echoes of Steel's archetypes need (R-0073; Block 8's S1 to S5):
 *   A  AP declared for a surprise round (S1, Constable)
 *   B  firing-into-melee cover waived by declaration (S2, Hurling Master)
 *   C  improvised weapons counted in a weapon group (S3, Bruiser)
 *   D  a foe entering your reach, and a Shove or Trip as the answer to a Stride (S4, Longarm Disciple)
 *   E  rage's fatigue multiplied, and a rage begun by a module (S5, Furious Rager; Reactive Rage)
 *   F  a feat that changes its class's casting tradition is already read (S6, Dervish: no change needed)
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
const SYS = "trg-prime";
const carrier = (flags, extra = {}) => ({ name: "Carrier", flags: { [SYS]: flags }, ...extra });

/* A — S1 */
const S = await load("module", "combat", "surprise.mjs");
ok("A1 a declared number, or { value, label }; the largest holds; a disabled carrier is not read",
  S.declaredSurpriseRoundAP([carrier({ surpriseRoundAP: 1 })]).value === 1
  && same(S.declaredSurpriseRoundAP([carrier({ surpriseRoundAP: 1 }), carrier({ surpriseRoundAP: { value: 2, label: "Two" } })]), { value: 2, label: "Two" })
  && S.declaredSurpriseRoundAP([carrier({ surpriseRoundAP: 1 }, { disabled: true })]).value === 0
  && S.declaredSurpriseRoundAP([]).value === 0 && S.declaredSurpriseRoundAP([carrier({ surpriseRoundAP: -3 })]).value === 0);
ok("A2 a surprised creature that declares AP is not skipped; one that does not still is; nobody is outside the surprise round",
  S.shouldSkipSurprisedTurn(true, true, { declaredAP: 1 }) === false && S.shouldSkipSurprisedTurn(true, true, {}) === true
  && S.shouldSkipSurprisedTurn(true, true, { ambushAwareness: true }) === false && S.shouldSkipSurprisedTurn(true, false, {}) === false
  && S.shouldSkipSurprisedTurn(false, true, {}) === false);
ok("A3 surprised with 1 AP declared: 1 AP, never more than the turn gives",
  S.apForSurpriseTurn(3, true, { surprised: true, declaredAP: 1 }) === 1 && S.apForSurpriseTurn(0, true, { surprised: true, declaredAP: 1 }) === 0);
ok("A4 not surprised: the round's 2 AP as before, declared or not; outside the round, the turn's own",
  S.apForSurpriseTurn(3, true, { surprised: false, declaredAP: 1 }) === 2 && S.apForSurpriseTurn(3, true, {}) === S.apForTurn(3, true, false)
  && S.apForSurpriseTurn(3, false, { surprised: true, declaredAP: 1 }) === 3);
ok("A5 Ambush Awareness keeps its Full Defence cost beside a declaration", S.apForSurpriseTurn(3, true, { surprised: true, ambushAwareness: true, declaredAP: 1 }) === 3
  && S.apForSurpriseTurn(3, true, { surprised: true, ambushAwareness: true }) === S.apForTurn(3, true, true));
const combat = read("module", "documents", "combat.mjs");
ok("A6 the combat asks it at the three places a surprised turn is decided, and when AP is granted",
  (combat.match(/TRGCombat\.#surpriseRoundAP\(/g) ?? []).length === 4 && /shouldSkipSurprisedTurn\(/.test(combat) && /\? apForSurpriseTurn\(regain\.ap, surpriseRoundActive, \{\n        surprised: Boolean\(combatant\.getFlag\(SYSTEM_ID, "surprised"\)\),/.test(combat)
  && /return declaredSurpriseRoundAP\(declarationCarriers\(actor\)\)\.value;/.test(combat));

/* B — S2 */
const R = await load("module", "combat", "ranged.mjs");
const thrownOnly = [carrier({ intoMeleeCoverWaived: { kinds: ["thrown"], label: "Hurling Master" } })];
ok("B1 waived for a thrown attack, not for a bow's", same(R.intoMeleeCoverWaiver(thrownOnly, { thrown: true }), { waived: true, label: "Hurling Master" }) && R.intoMeleeCoverWaiver(thrownOnly, { thrown: false }).waived === false);
ok("B2 \"missile\" is the other half and \"ranged\" both; an unknown kind or none waives nothing",
  R.intoMeleeCoverWaiver([carrier({ intoMeleeCoverWaived: { kinds: ["missile"] } })], { thrown: false }).waived && !R.intoMeleeCoverWaiver([carrier({ intoMeleeCoverWaived: { kinds: ["missile"] } })], { thrown: true }).waived
  && R.intoMeleeCoverWaiver([carrier({ intoMeleeCoverWaived: { kinds: ["ranged"] } })], { thrown: true }).waived && R.intoMeleeCoverWaiver([carrier({ intoMeleeCoverWaived: { kinds: ["ranged"] } })], {}).waived
  && !R.intoMeleeCoverWaiver([carrier({ intoMeleeCoverWaived: { kinds: ["melee"] } })], { thrown: true }).waived && !R.intoMeleeCoverWaiver([carrier({ intoMeleeCoverWaived: {} })], { thrown: true }).waived
  && !R.intoMeleeCoverWaiver([{ ...thrownOnly[0], disabled: true }], { thrown: true }).waived);
const aw = read("module", "combat", "attack-workflow.mjs");
ok("B3 the Strike asks it where Precise Shot is asked, with whether this attack is thrown",
  /coverBonus = ownsFeat\("precise shot"\) \|\| intoMeleeCoverWaiver\(declarationCarriersOf\(actor\), \{ thrown: Boolean\(thrownAttack\) \}\)\.waived\n        \? 0 : COVER_TYPES\[FIRING_INTO_MELEE_COVER\]\.bonus;/.test(aw));

const WE = await load("module", "weapon-enhancements.mjs");
const hurl = [{ key: "t", fn: (w, a, facts) => (facts.thrown ? { label: "Hurling", attack: 1, attackType: "class", damage: 1, damageType: "untyped" } : null) }];
ok("B4 a weapon enhancement is told whether the Strike is thrown: its rows and damage only then", WE.weaponEnhancementsFor({ id: "w", system: {} }, {}, hurl, { thrown: true }).attackRows.length === 1 && WE.weaponEnhancementsFor({ id: "w", system: {} }, {}, hurl, { thrown: true }).flatDamage === 1
  && WE.weaponEnhancementsFor({ id: "w", system: {} }, {}, hurl, {}).attackRows.length === 0 && WE.weaponEnhancementsFor({ id: "w", system: {} }, {}, hurl, { charge: true }).flatDamage === 0);
ok("B5 the attack roll and the damage roll both say so", /weaponEnhancementsFor\(weapon, actor, null, \{ thrown: Boolean\(thrownAttack\) \}\)\.attackRows/.test(aw) && /thrownStrike: Boolean\(thrownAttack\),/.test(aw) && /const enhancement = weaponEnhancementsFor\(weapon, actor, null, \{ thrown: thrownStrike === true \}\);/.test(aw));

/* C — S3 */
const G = await load("module", "goods.mjs");
const bruiser = [carrier({ improvisedAsGroup: { group: "Brawling", label: "Bruiser" } })];
const club = G.improvisedWeaponProfile({ system: {}, flags: {} });
const inGroup = G.improvisedProfileInGroup(club, G.declaredImprovisedGroup(bruiser));
ok("C1 the declaration is read; none declared is null", same(G.declaredImprovisedGroup(bruiser), { group: "Brawling", label: "Bruiser" }) && G.declaredImprovisedGroup([]) === null && G.declaredImprovisedGroup([{ ...bruiser[0], disabled: true }]) === null);
ok("C2 an improvised weapon is of no group and takes -4; declared, it is of the group and takes none",
  club.group === "" && G.improvisedAttackModifier(club)?.value === -4 && inGroup.group === "Brawling" && G.improvisedAttackModifier(inGroup) === null && inGroup.improvised === true && inGroup.damage === club.damage);
ok("C3 an item's own heavier penalty keeps what it has beyond the standard -4; nothing becomes a bonus",
  G.improvisedProfileInGroup({ ...club, improvisedPenalty: -10 }, { group: "Brawling" }).improvisedPenalty === -6 && G.improvisedProfileInGroup({ ...club, improvisedPenalty: -2 }, { group: "Brawling" }).improvisedPenalty === 0);
ok("C4 with nothing declared the profile is untouched; a real weapon is never touched", G.improvisedProfileInGroup(club, null) === club && same(G.improvisedProfileInGroup({ group: "Sword" }, { group: "Brawling" }), { group: "Sword" }));
const gw = read("module", "goods-workflow.mjs");
ok("C5 the improvised attack is built through it", /const profile = improvisedProfileInGroup\(\n    improvisedWeaponProfile\(chosen\.item, \{ damageType: chosen\.damageType \}\),\n    declaredImprovisedGroup\(declarationCarriers\(actor\)\)\n  \);/.test(gw));

/* D — S4 */
const O = await load("module", "combat", "opportunity-rules.mjs");
ok("D1 entering a reach: began outside it, a later square within it", O.entersReach([15, 10, 5], 10) === true && O.entersReach([10, 5], 10) === false && O.entersReach([20, 15], 10) === false && O.entersReach([15], 10) === false && O.entersReach([null, 5], 10) === false && O.entersReach([10, 5], 5) === true);
ok("D2 the entering-reach declaration: its label and weapon trait, full damage", same(O.declaredReachEntryOpportunity([carrier({ opportunityOnEnteringReach: { label: "Longarm Disciple", weaponTrait: "Reach" } })]), { label: "Longarm Disciple", weaponTrait: "reach", damageMode: "normal" })
  && O.declaredReachEntryOpportunity([]) === null && O.declaredReachEntryOpportunity([carrier({ opportunityOnEnteringReach: { label: "x" } }, { disabled: true })]) === null && O.opportunityRuleWithholds(O.declaredReachEntryOpportunity([carrier({ opportunityOnEnteringReach: {} })])) === false);
const answers = [carrier({ opportunityAnswers: { actions: ["shoveAttack", "tripAttack", "disarmAttack"], strideOnly: true, weaponTrait: "reach", label: "Longarm Disciple" } })];
ok("D3 the other answers: only Shove and Trip, only to a Stride when it says so", same(O.declaredOpportunityAnswers(answers, { stride: true }), { actions: ["shoveAttack", "tripAttack"], label: "Longarm Disciple", weaponTrait: "reach" })
  && O.declaredOpportunityAnswers(answers, { stride: false }) === null && O.declaredOpportunityAnswers([carrier({ opportunityAnswers: { actions: ["disarmAttack"] } })], { stride: true }) === null
  && O.declaredOpportunityAnswers([carrier({ opportunityAnswers: { actions: ["tripAttack"] } })], {})?.actions.join() === "tripAttack");
ok("D4 a weapon's trait line: the trait itself, with or without a figure", O.traitLineHas("AR 2, Reach, Trip", "reach") && O.traitLineHas("Reach 15", "Reach") && !O.traitLineHas("Backswing, Disarm", "reach") && !O.traitLineHas("Far-Reaching", "reach") && O.traitLineHas("anything", ""));
const op = read("module", "combat", "opportunity.mjs");
ok("D5 entering reach is asked of every permitted move, beside D41, and only of those holding the named weapon",
  /const entered = reachEntryReactors\(moverToken, movement, \{ excludeTokenIds: found\.reactors\.map\(\(r\) => r\.token\?\.id\) \}\);\n    if \(entered\.reactors\.length\) await offerAttacksOfOpportunity\(moverToken, entered, "enterReach"\);/.test(op)
  && /if \(rule\.weaponTrait && !meleeWeaponsWithTrait\(enemy\.actor, rule\.weaponTrait\)\.length\) continue;\n    if \(!entersReach\(centres\.map\(\(p\) => feetFromPointToToken\(p, enemy\)\), opportunityReachOf\(enemy\)\)\) continue;/.test(op));
ok("D6 the Strike of a rule that names a trait is made with such a weapon", /if \(opportunityRule\?\.weaponTrait\) \{\n    const fitting = meleeWeaponsWithTrait\(reactor, opportunityRule\.weaponTrait\);\n    if \(!fitting\.length\) \{/.test(op) && /    weapon = fitting\[0\];/.test(op));
ok("D7 the ordinary movement offer gains the other answers, for a Stride", /const answers = declaredOpportunityAnswers\(declarationCarriers\(actor\), \{ stride \}\);/.test(op) && /data-action="takeAoOAnswer" data-reactor="\$\{actor\.id\}" data-answer="\$\{key\}"/.test(op)
  && /\.then\(\(m\) => m\.detectMovementAoO\(tokenDocument, movement, \{ exemptTokenIds, stride: !armedKey \|\| armedKey === "stride" \}\)\)/.test(read("module", "combat", "movement-workflow.mjs")));
ok("D8 the other answer spends the reaction, costs no AP, and gives the reaction back when nothing is rolled",
  /await spendReaction\(reactor, `\$\{entry\.answers\.label\} \(\$\{action\.name\}\)`, \{ traits: "Attack" \}\);/.test(op) && /result = await resolveAction\(reactor, \{ \.\.\.action, apCost: "0", name: `\$\{action\.name\} \(\$\{entry\.answers\.label\}\)` \}, \{ reachExempt: true \}\);/.test(op)
  && /if \(!result\) \{\n    const current = Number\(reactor\.system\?\.resources\?\.reactions\?\.value \?\? 0\);\n    const max = Number\(reactor\.system\?\.resources\?\.reactions\?\.max \?\? 1\);\n    await reactor\.update\(\{ "system\.resources\.reactions\.value": Math\.min\(max, current \+ 1\) \}\);\n    ui\.notifications\.info\(`\$\{reactor\.name\} kept their reaction — nothing was rolled\.`\);/.test(op)
  && /if \(!entry \|\| !\(entry\.answers\?\.actions \?\? \[\]\)\.includes\(actionKey\)\) return null;/.test(op));
const BA = await load("module", "data", "basic-actions.mjs");
ok("D9 the answers are the core's own Shove and Trip", ["shoveAttack", "tripAttack"].every((k) => BA.BASIC_ACTIONS.some((a) => a.key === k)));

/* E — S5 */
const Rg = await load("module", "combat", "rage.mjs");
const furious = [carrier({ rageRules: { fatigueMultiplier: 2, label: "Furious Rager" } })];
ok("E1 the multiplier is read: the largest declared, never below 1; the other rage rules are as before",
  Rg.declaredRageRules(furious).fatigueMultiplier === 2 && Rg.declaredRageRules([]).fatigueMultiplier === 1 && Rg.declaredRageRules([carrier({ rageRules: { fatigueMultiplier: 0 } })]).fatigueMultiplier === 1
  && Rg.declaredRageRules([...furious, carrier({ rageRules: { fatigueMultiplier: 3, label: "x" } })]).fatigueMultiplier === 3
  && Rg.declaredRageRules([carrier({ rageRules: { revokeApReduction: 1, fatigueSeconds: 600, label: "y" } })]).fatigueSeconds === 600 && Rg.declaredRageRules(furious).fatigueSeconds === Rg.RAGE_FATIGUE_SECONDS);
ok("E2 Fatigued 1 becomes 2, a rage ridden out 4; none owed stays none", Rg.rageFatigueOwed(1, 2) === 2 && Rg.rageFatigueOwed(2, 2) === 4 && Rg.rageFatigueOwed(0, 2) === 0 && Rg.rageFatigueOwed(1, 1) === 1 && Rg.rageFatigueOwed(1) === 1 && Rg.rageFatigueOwed(1, 0) === 1);
const rw = read("module", "combat", "rage-workflow.mjs");
ok("E3 settled where a rage ends, by Revoke or expiry and by its effect switched off", /export async function endRage\(actor, \{ fatigue = 1 \} = \{\}\) \{\n(?:  \/\/[^\n]*\n)+  fatigue = rageFatigueFor\(actor, fatigue\);/.test(rw)
  && /const owed = rageFatigueFor\(actor, fatigue === null \? \(state\.mustRideOut \? 2 : 1\) : Number\(fatigue\)\);/.test(rw));
const apiFlow = read("module", "module-api-workflow.mjs");
ok("E4 a module may begin a rage, and ask why Invoke Rage would refuse", /rageRefusal: async \(actor\) => \{ const r = \(await import\("\.\/combat\/rage-workflow\.mjs"\)\)\.canInvokeRage\(actor\); return r\.allowed \? "" : String\(r\.reason \?\? "cannot rage"\); \},/.test(apiFlow)
  && /beginRage: async \(actor, opts = \{\}\) => \(await import\("\.\/combat\/rage-workflow\.mjs"\)\)\.beginRage\(actor, \{ degree: String\(opts\?\.degree \?\? "success"\), confused: opts\?\.confused === true \}\),/.test(apiFlow));

/* F — S6: nothing to build */
const CM = await load("module", "magic", "class-magic.mjs");
const bard = { type: "class", name: "Bard", system: { magicalTradition: "ethereal", magicalAbility: "charisma" }, flags: {} };
const dervish = { type: "feat", name: "Dervish", flags: { [SYS]: { classMagic: { tradition: "divinity" } } } };
const prog = CM.applyClassMagic({ tradition: "ethereal", magicalAbility: "charisma" }, CM.classMagicOf(bard, [dervish]));
ok("F1 a feat that declares classMagic.tradition changes its class's tradition and keeps the casting ability (3.680.0)", prog.tradition === "divinity" && prog.magicalAbility === "charisma");
ok("F2 without the feat the class's own stands", CM.applyClassMagic({ tradition: "ethereal", magicalAbility: "charisma" }, CM.classMagicOf(bard, [])).tradition === "ethereal");

ok("R1 the repair log records R-0073", /## R-0073/.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the API reference names each opening", ["surpriseRoundAP", "intoMeleeCoverWaived", "improvisedAsGroup", "opportunityOnEnteringReach", "opportunityAnswers", "fatigueMultiplier", "beginRage"].every((w) => read("TRG_CORE_API_REFERENCE.md").includes(w)));
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.20 or later, in both files", atLeast(system.version, "3.721.20") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-20: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-20: OK — ${checks} checks.\n`);
