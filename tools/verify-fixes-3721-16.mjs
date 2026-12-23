#!/usr/bin/env node
/**
 * verify-fixes-3721-16 — eleven openings for Echoes of Steel's feats of the
 * core's archetypes (R-0069; seams D51 to D61).
 *
 * Graham, 4 December 2026: "Go ahead" (D51 to D58), "Core change" (D59),
 * "Yes to both" (D60, D61).
 *   A  D51 a declared mounted AP pool (Ride Like the Wind)
 *   B  D52 the armour's damage for reducing a critical, lowered (Hardened by Experience)
 *   C  D53 a declared rise of the shield's DB and DR (Bulwark Stance)
 *   D  D54 actions a declaration forbids (Ironwall and Valor Stance)
 *   E  D55 Critical Resistance against melee or ranged attacks (Iron Crossguard)
 *   F  D56 defence rows scoped to melee or ranged; every attacker of a kind (Evasive Layering)
 *   G  D57 a one-attack effect spent by a melee Strike (Ironwall Stance)
 *   H  D58 a movement opportunity for one creature moving away (Knight's Challenge)
 *   I  D59 Shield Block for an interposed ally (Shielded Interpose)
 *   J  D60 a declared ability for a ranged weapon group (Strongbow)
 *   K  D61 a hit moved onto another creature by a reaction (Legendary Defender)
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
const carrier = (flags, disabled = false, name = "") => ({ disabled, name, flags: { "trg-prime": flags } });
const atk = read("module", "combat", "attack-workflow.mjs");

/* ---- A. D51 the mounted pool ---------------------------------------------- */
const MA = await load("module", "combat", "mounted-ap.mjs");
const wind = carrier({ mountedActionPoints: { pool: 4, perCreature: 3, label: "Ride Like the Wind" } });
const rule = MA.declaredMountedActionPoints([wind]);
ok("A1 declared: pool 4, 3 each, its label", rule?.pool === 4 && rule?.perCreature === 3 && rule?.label === "Ride Like the Wind");
ok("A2 not from a disabled carrier or a pool of 0; the cap never above the pool; the largest pool holds", MA.declaredMountedActionPoints([carrier({ mountedActionPoints: { pool: 4, perCreature: 3 } }, true)]) === null && MA.declaredMountedActionPoints([carrier({ mountedActionPoints: { pool: 0 } })]) === null && MA.declaredMountedActionPoints([carrier({ mountedActionPoints: { pool: 3, perCreature: 9 } })]).perCreature === 3 && MA.declaredMountedActionPoints([carrier({ mountedActionPoints: { pool: 3 } }), wind]).pool === 4);
ok("A3 either half of the pair declares it", MA.pairMountedActionPoints([], [wind])?.pool === 4 && MA.pairMountedActionPoints([wind], [])?.pool === 4 && MA.pairMountedActionPoints([], []) === null);
const when = { combatId: "c1", round: 2 };
ok("A4 a half's spending this round, and none from another round", MA.mountedApUsedThisRound({ combatId: "c1", round: 2, value: 2 }, when) === 2 && MA.mountedApUsedThisRound({ combatId: "c1", round: 1, value: 2 }, when) === 0 && MA.nextMountedApRecord({ combatId: "c1", round: 2, value: 1 }, 2, when).value === 3 && MA.nextMountedApRecord({ combatId: "c1", round: 1, value: 3 }, 1, when).value === 1);
ok("A5 what a half may still draw: the pool, but no more than its share", MA.mountedApAvailable(4, rule, 0) === 3 && MA.mountedApAvailable(4, rule, 2) === 1 && MA.mountedApAvailable(1, rule, 0) === 1 && MA.mountedApAvailable(4, rule, 3) === 0 && MA.mountedApAvailable(3, null, 0) === 3);
const mw = read("module", "combat", "mounted-workflow.mjs");
const apw = read("module", "combat", "action-points-workflow.mjs");
const cmb = read("module", "documents", "combat.mjs");
ok("A6 the pool at the pair's turn start only", /const rule = turnStart \? pairMountedActionPoints\(carriersOf\(actor\), carriersOf\(partner\)\) : null;/.test(mw) && /\? \(rule \? rule\.pool : sharedActionPoints\(/.test(mw) && /export async function syncSharedAP\(actor, value = null, \{ turnStart = true \} = \{\}\) \{/.test(mw) && /const pool = await syncSharedAP\(actor\);/.test(cmb) && /const pool = await syncSharedAP\(actor, null, \{ turnStart: false \}\);/.test(read("module", "combat", "action-workflow.mjs")));
ok("A7 the gate holds each half to its share; the spend and the refund keep the record", /const share = mountedApAvailable\(currentAP, pair\.rule, spent\);/.test(apw) && /grantUpdate\[`flags\.\$\{SYSTEM_ID\}\.\$\{MOUNTED_AP_SPENT_FLAG\}`\] = nextMountedApRecord\(/.test(apw) && /const max = Math\.max\(Number\(actor\.system\?\.resources\?\.ap\?\.max \?\? 0\) \+ \(Number\(grantOf\(actor\)\?\.bonus\) \|\| 0\), pair \? pair\.rule\.pool : 0\);/.test(apw) && /const \{ cost, affordable, shortfall \} = canAffordAP\(drawable, apCost\);/.test(apw) && /value: Math\.max\(0, spent - \(restored - current\)\)/.test(apw));

/* ---- B. D52 the armour's amendment ----------------------------------------- */
const AA = await load("module", "combat", "armour-amendment.mjs");
const hardened = carrier({ armourAmendment: { reduction: 0.25, label: "Hardened by Experience" } });
ok("B1 declared, and 25% off rounded in the wearer's favour", AA.declaredArmourAmendment([hardened])?.reduction === 0.25 && AA.amendedArmourDamage(8, AA.declaredArmourAmendment([hardened])) === 6 && AA.amendedArmourDamage(7, AA.declaredArmourAmendment([hardened])) === 5 && AA.amendedArmourDamage(7, null) === 7);
ok("B2 the largest holds, never more than all; none from a disabled carrier", AA.declaredArmourAmendment([carrier({ armourAmendment: { reduction: 0.1 } }), hardened]).reduction === 0.25 && AA.declaredArmourAmendment([carrier({ armourAmendment: { reduction: 3 } })]).reduction === 1 && AA.declaredArmourAmendment([carrier({ armourAmendment: { reduction: 0.25 } }, true)]) === null);
ok("B3 the worn armour's amendment reads it and says so", /const armourTakes = amendedArmourDamage\(armourDamage, amendmentRule\);/.test(atk) && /applyItemDamage\(hp\.value, armourTakes, itemDR\)/.test(atk) && /the armour's damage for reducing the critical is \$\{Math\.round\(amendmentRule\.reduction \* 100\)\}% lower/.test(atk));

/* ---- C. D53 the shield's rise ----------------------------------------------- */
const SB = await load("module", "combat", "shield-bonus.mjs");
const bulwark = carrier({ shieldBonus: { db: 1, dr: 1, label: "Bulwark Stance" } });
const sum = SB.declaredShieldBonus([bulwark, carrier({ shieldBonus: { db: 1, label: "Bulwark Stance" } }), carrier({ shieldBonus: { dr: 2, label: "Other" } })]);
ok("C1 summed, one per label (the larger of a label)", sum.db === 1 && sum.dr === 3 && sum.labels.length === 2 && SB.declaredShieldBonus([carrier({ shieldBonus: { db: 1, dr: 1 } }, true)]).db === 0);
const SBK = await load("module", "combat", "shield-block.mjs");
const shield = { type: "shield", name: "Heavy", system: { equipped: true, dr: 2, hp: { value: 20, max: 20 } } };
const noDR = { type: "shield", name: "Buckler", system: { equipped: true, dr: 0, hp: { value: 5, max: 5 } } };
ok("C2 the block's DR rises on a shield with DR, and only then", SBK.shieldBlockEligibility([shield], [], { bdb: 0, drRise: 1 }).dr === SBK.shieldBlockEligibility([shield], [], { bdb: 0 }).dr + 1 && SBK.shieldBlockEligibility([noDR], [], { bdb: 0, drRise: 1 }).able === false);
const actorSrc = read("module", "documents", "actor.mjs");
const items = read("module", "items.mjs");
ok("C3 the DB joins each shield's bonus where Shield Focus does; the sheet's block DR too", /\? \(piece\.defenceBonus \?\? 0\) \+ shieldFocus \+ shieldAlly \+ declaredShield\.db/.test(actorSrc) && /system\.combat\.shield\.blockDR = shieldBlockDR\(shieldItems, system\.combat\?\.bdb\?\.total \?\? 0, shieldDrRise\);/.test(actorSrc) && /return effectiveDR\(base > 0 \? base \+ Math\.trunc\(Number\(baseRise\) \|\| 0\) : base, bdb\);/.test(items) && /const eligibility = shieldBlockEligibility\(items, spellShields, \{ bdb, drRise \}\);/.test(read("module", "combat", "shield-block-workflow.mjs")));

/* ---- D. D54 forbidden actions ----------------------------------------------- */
const FA = await load("module", "combat", "forbidden-actions.mjs");
const ironwall = FA.declaredForbiddenActions([carrier({ forbiddenActions: { actions: ["Stride", "tumble"], label: "Ironwall Stance" } })]);
ok("D1 the named actions are refused with the label; others are not", FA.forbiddenActionReason(ironwall, "stride") === "Ironwall Stance forbids it" && FA.forbiddenActionReason(ironwall, "TUMBLE") === "Ironwall Stance forbids it" && FA.forbiddenActionReason(ironwall, "step") === "" && FA.declaredForbiddenActions([carrier({ forbiddenActions: { actions: ["stride"] } }, true)]).size === 0);
ok("D2 the action gate and the dragged move both ask", /const forbidden = forbiddenActionReason\(declaredForbiddenActions\(\n    \[\.\.\.Array\.from\(actor\?\.items \?\? \[\]\), \.\.\.Array\.from\(actor\?\.appliedEffects \?\? \[\]\)\]\), action\?\.key\);\n  if \(forbidden\) \{\n    ui\.notifications\.warn\(`\$\{actionName\}: \$\{forbidden\}\.`\);\n    return false;/.test(read("module", "traits-workflow.mjs")) && /\[\.\.\.Array\.from\(actor\?\.items \?\? \[\]\), \.\.\.Array\.from\(actor\?\.appliedEffects \?\? \[\]\)\]\), armedAs \?\? "stride"\);/.test(read("module", "combat", "movement-workflow.mjs")));

/* ---- E. D55 CR against a kind of attack ----------------------------------- */
const CR = await load("module", "combat", "critical-resistance-against.mjs");
const cross = carrier({ criticalResistanceAgainst: { value: 1, attackModes: ["melee"], label: "Iron Crossguard" } });
ok("E1 against melee only; any mode when none is named; one per label", CR.criticalResistanceAgainst([cross], "melee").value === 1 && CR.criticalResistanceAgainst([cross], "ranged").value === 0 && CR.criticalResistanceAgainst([carrier({ criticalResistanceAgainst: { value: 2, label: "X" } })], "ranged").value === 2 && CR.criticalResistanceAgainst([cross, cross], "melee").value === 1 && CR.criticalResistanceAgainst([carrier({ criticalResistanceAgainst: { value: 1, attackModes: ["melee"] } }, true)], "melee").value === 0);
ok("E2 added where the Strike's outcome reads CR", /criticalResistance: Number\(targetActor\?\.system\?\.combat\?\.criticalResistance \?\? 0\) \+ crAgainst\.value,/.test(atk) && /isRanged \? "ranged" : "melee"\)\n    : \{ value: 0, labels: \[\] \};/.test(atk));

/* ---- F. D56 defence rows by mode -------------------------------------------- */
const DD = await load("module", "combat", "defence-dc.mjs");
const rangedRow = DD.normaliseDefenceDC({ dc: "defence", value: 1, type: "item", label: "Evasive Layering", when: { attackModes: ["ranged"] } }, { name: "x" });
const spellRow = DD.normaliseDefenceDC({ dc: "defence", value: 1, type: "item", label: "Evasive Layering", when: { attackKinds: ["spell"], anyAttacker: true } }, { name: "x" });
ok("F1 a row scoped by mode, and one by kind for every attacker, are kept; a kind alone without it is not", Boolean(rangedRow) && JSON.stringify(rangedRow.attackModes) === "[\"ranged\"]" && Boolean(spellRow) && DD.normaliseDefenceDC({ dc: "defence", value: 1, when: { attackKinds: ["spell"] } }, { name: "x" }) === null);
const defender = { items: [], effects: [], appliedEffects: [{ name: "EL", disabled: false, flags: { "trg-prime": { defenceDC: [{ dc: "defence", value: 1, type: "item", label: "Evasive Layering", when: { attackModes: ["ranged"] } }] } } }], system: { combat: { defence: { breakdown: { entries: [] } } } } };
ok("F2 a ranged Strike meets it; a melee Strike and an unnamed mode do not", DD.defenceDCBonus(defender, "defence", "", [], "", [], [], { attackKind: "weapon", attackMode: "ranged" }).total === 1 && DD.defenceDCBonus(defender, "defence", "", [], "", [], [], { attackKind: "weapon", attackMode: "melee" }).total === 0 && DD.defenceDCBonus(defender, "defence", "", [], "", [], [], { attackKind: "weapon" }).total === 0);
ok("F3 the Strike names its mode", /\{ attackKind: "weapon", attackMode: isRanged \? "ranged" : "melee" \}\)/.test(atk));

/* ---- G. D57 one-attack, melee ----------------------------------------------- */
const OA = await load("module", "combat", "one-attack.mjs");
const meleeSpec = OA.oneAttackSpec({ against: "melee" });
ok("G1 spent by a melee Strike only", meleeSpec.against === "melee" && OA.oneAttackUsedBy(meleeSpec, { kind: "weapon", melee: true }) === true && OA.oneAttackUsedBy(meleeSpec, { kind: "weapon", melee: false }) === false && OA.oneAttackUsedBy(meleeSpec, { kind: "spell", melee: true }) === false && OA.oneAttackUsedBy(meleeSpec, { kind: "weapon" }) === false);
ok("G2 the Strike says whether it was melee, and the relay carries it", /consumeOneAttackEffects\(targetActor, \{ kind: "weapon", melee: !isRanged, attackerUuid: actor\?\.uuid \?\? "" \}\);/.test(atk) && !/consumeOneAttackEffects\(targetActor, \{ kind: "weapon", attackerUuid/.test(atk) /* every weapon call says: there are two since 3.721.53 */ && /\.\.\.\(payload\.event\?\.melee === true \? \{ melee: true \} : \{\}\)/.test(read("module", "combat", "target-relay.mjs")));

/* ---- H. D58 one creature, moving away -------------------------------------- */
const OR = await load("module", "combat", "opportunity-rules.mjs");
const challenge = carrier({ opportunityOnMovement: { label: "Knight's Challenge", damageMode: "normal", targetUuids: ["Actor.foe"], awayOnly: true } });
ok("H1 only the named creature, only moving away", OR.declaredMovementOpportunity([challenge], { moverUuid: "Actor.foe", movedAway: true })?.label === "Knight's Challenge" && OR.declaredMovementOpportunity([challenge], { moverUuid: "Actor.other", movedAway: true }) === null && OR.declaredMovementOpportunity([challenge], { moverUuid: "Actor.foe", movedAway: false }) === null);
ok("H2 a row without them is read as before", OR.declaredMovementOpportunity([carrier({ opportunityOnMovement: { label: "Hold the Line", damageMode: "none" } })])?.label === "Hold the Line");
ok("H3 farther at the end than at the start", OR.movementEndsFarther([5, 10]) === true && OR.movementEndsFarther([10, 5]) === false && OR.movementEndsFarther([5, 5]) === false && OR.movementEndsFarther([5]) === false);
ok("H4 the movement offer tells it the mover and the path", /\{ moverUuid: moverToken\?\.actor\?\.uuid \?\? null, movedAway: movementEndsFarther\(pathFeet\) \}\);/.test(read("module", "combat", "opportunity.mjs")));

/* ---- I. D59 Shield Block for an ally ---------------------------------------- */
const sbw = read("module", "combat", "shield-block-workflow.mjs");
ok("I1 an interposed ally's block: their damage asked, no second reaction, the effect spent, the ally named", /\.find\(\(e\) => !e\.disabled && e\.flags\?\.\[SYSTEM_ID\]\?\.shieldBlockFor\?\.allyName\)/.test(sbw) && /if \(forAlly\) await actor\.deleteEmbeddedDocuments\("ActiveEffect", \[forAlly\.id\]\);\n  else await spendReaction\(/.test(sbw) && (sbw.match(/\$\{esc\(ally\?\.allyName \|\| actor\.name\)\}<\/strong> takes/g) ?? []).length === 2 && /promptIncomingDamage\(blockerName, blockDR, ally\?\.allyName \?\? ""\)/.test(sbw));

/* ---- J. D60 a ranged weapon group ------------------------------------------- */
const MAb = await load("module", "combat", "melee-ability.mjs");
const strongbow = carrier({ rangedAbility: { label: "Strongbow", attack: ["strength"], groups: ["bow"], notTraits: ["mechanical"] } });
ok("J1 a bow, not a crossbow, not another group", MAb.declaredRangedAbilities([strongbow], { group: "Bow", traits: "Deadly, Volley, Load 1, Range 100" }).length === 1 && MAb.declaredRangedAbilities([strongbow], { group: "Bow", traits: "AR 1, Load 3, Mechanical, 2-Handed" }).length === 0 && MAb.declaredRangedAbilities([strongbow], { group: "Sling", traits: "" }).length === 0 && MAb.declaredRangedAbilities([carrier({ rangedAbility: { attack: ["strength"], groups: ["bow"] } }, true)], { group: "Bow" }).length === 0);
ok("J2 the better of Dexterity and Strength, never worse", MAb.bestMeleeAbility(MAb.declaredRangedAbilities([strongbow], { group: "Bow" }), { strength: { total: 4 } }, 2)?.delta === 2 && MAb.bestMeleeAbility(MAb.declaredRangedAbilities([strongbow], { group: "Bow" }), { strength: { total: 1 } }, 2) === null);
ok("J3 asked of a ranged Strike, after Dexterity", /const declared = declaredRangedAbilities\(\[\.\.\.Array\.from\(actor\.items \?\? \[\]\), \.\.\.Array\.from\(actor\.appliedEffects \?\? \[\]\)\], weaponData\);/.test(atk) && /Number\(system\.combat\?\.attack\?\.ability \?\? 0\) \+ rangedAbilityBonus\)/.test(atk));

/* ---- K. D61 the hit moved ---------------------------------------------------- */
const rw = read("module", "reactions", "reactions-workflow.mjs");
ok("K1 a miss answer may name the creature; the reactions are told the critical", /return \{ check, rerolled: false, missed: true, missedBy: String\(out\.label \?\? ""\)\.trim\(\) \|\| spec\.key, lines, \.\.\.\(redirect \? \{ redirect \} : \{\}\) \};/.test(rw) && /critical: verdict\?\.critical \?\? check\?\.strikeCritical \?\? null,/.test(rw) && /check\.strikeCritical = outcome\.critical\?\.severity \?\? null;\n    const answered = await checkReactionsAfter\(/.test(atk));
ok("K2 the Strike keeps the roll for the creature named", /redirectMove = \{ tokenUuid: answered\.redirect, label: answered\.missedBy, dice: check\.dice, modifiers: check\.modifiers \?\? \[\] \};/.test(atk) && /let redirectMove = null;\n  if \(targetActor && !presetDice && outcome\.resolved\) \{/.test(atk));
ok("K3 then, at the Strike's end, resolves that roll against it: paid, the same penalty, no reactions asked again", /  if \(redirectMove\) \{\n    const doc = await fromUuid\(redirectMove\.tokenUuid\)/.test(atk) && /presetDice: redirectMove\.dice, mapFrozen: true, mapOverride: mapOfCheck\(redirectMove\.modifiers\)/.test(atk) && /if \(targetActor && !presetDice && outcome\.resolved\) \{/.test(atk) && atk.indexOf("  if (redirectMove) {") < atk.indexOf("export async function rollCriticalInjury("));

/* ---- R. the record ------------------------------------------------------ */
const ref = read("TRG_CORE_API_REFERENCE.md");
ok("R1 the API reference says it", /## Added in 3\.721\.16/.test(ref) && ["mountedActionPoints", "armourAmendment", "shieldBonus", "forbiddenActions", "criticalResistanceAgainst", "attackModes", "\"melee\"", "awayOnly", "shieldBlockFor", "rangedAbility", "redirect"].every((k) => ref.includes(k)));
const log = read("TRG_PRIME_REPAIR_LOG.md");
ok("R2 the repair log records R-0069", /## R-0069/.test(log) && /3\.721\.16/.test(log));

/* ---- Z ------------------------------------------------------------------- */
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.16 or later, in both files", atLeast(system.version, "3.721.16") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-16: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-16: OK — ${checks} checks.\n`);
