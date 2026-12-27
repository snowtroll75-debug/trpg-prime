#!/usr/bin/env node
/**
 * verify-fixes-3721-101 — R-0170. Graham, 27 December 2026, on the Codex's
 * Chapter 10 schedule of Resistance, Immunity and Weakness: the core is to
 * apply a defence against one weapon group ("Yes please"). Found on the way:
 * "mundane" was read as a Resistance only, so an Immunity or a Weakness to all
 * mundane attacks did nothing.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const load = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);

const D = await load("module", "defences.mjs");
const CT = await load("module", "creature-traits.mjs");
const DM = await load("module", "combat", "damage.mjs");
const CFG = await load("module", "config.mjs");

// What a creature with these three lines takes from 20 damage.
const hit = (combat, packet = {}) => {
  const d = CT.actorDefences({ combat });
  const r = DM.resolveDamagePacket({ amount: 20, dr: 0, type: "slashing", resistances: d.resistances, immunities: d.immunities, weaknesses: d.weaknesses,
    resistanceCategories: d.resistanceCategories, weaknessMaterials: d.weaknessMaterials, weaknessCategories: d.weaknessCategories,
    resistanceWeaponGroups: d.resistanceWeaponGroups, weaknessWeaponGroups: d.weaknessWeaponGroups, immuneWeaponGroups: d.immuneWeaponGroups,
    resistanceBypassMaterials: d.resistanceBypassMaterials, immuneTraits: d.immuneTraits, ...packet });
  return [r.taken, r.steps.slice(1).join("; ")];
};

// A. Reading a weapon group off a line.
ok("A1 every one of the core's weapon groups is read, as its lower-case name", CFG.WEAPON_GROUPS.length === 13
  && CFG.WEAPON_GROUPS.every((g) => same(D.classifyDefence(g).weaponGroups, [g.toLowerCase()]) && D.classifyDefence(g).matched));
const group = (w) => D.classifyDefence(w).weaponGroups[0] ?? null;
ok("A2 the plural and \"weapons\" are the same group", group("swords") === "sword" && group("Sword weapons") === "sword"
  && group("axe weapon") === "axe" && group("polearm group") === "polearm");
ok("A3 a word that is no group is none", group("whip") === null && group("") === null && group("s") === null
  && same(D.classifyDefence("fire").weaponGroups, []) && same(D.classifyDefence("all damage except fire").weaponGroups, []));
ok("A4 no group's name is anything else the lines read", CFG.WEAPON_GROUPS.every((g) => { const c = D.classifyDefence(g);
  return !c.damageTypes.length && !c.conditions.length && !c.traits.length && !c.categories.length && !c.materials.length && !c.tokens.length && !c.sources.length; }));
ok("A5 a group on a line is not reported as a mistake", same(CT.actorDefences({ combat: { resistances: "sword", weaknesses: "hammer", immunities: "bow" } }).unresolved, []));
ok("A6 the three lines are carried apart", (() => { const d = CT.actorDefences({ combat: { resistances: "sword, fire", weaknesses: "hammer", immunities: "bow" } });
  return same([...d.resistanceWeaponGroups], ["sword"]) && same([...d.weaknessWeaponGroups], ["hammer"]) && same([...d.immuneWeaponGroups], ["bow"]) && d.resistances.has("fire"); })());

// B. Applying it.
ok("B1 Resistance halves a Strike with a weapon of the group", same(hit({ resistances: "sword" }, { weaponGroups: ["sword"] }), [10, "resistance to sword weapons halves -> 10"]));
ok("B2 and not one of another group", hit({ resistances: "sword" }, { weaponGroups: ["axe"] })[0] === 20);
ok("B3 and not damage that is no weapon's (a spell, Bleeding, the Apply Damage dialog)", hit({ resistances: "sword" })[0] === 20 && hit({ immunities: "sword" })[0] === 20 && hit({ weaknesses: "sword" })[0] === 20);
ok("B4 Immunity prevents it", same(hit({ immunities: "bow" }, { type: "piercing", weaponGroups: ["bow"] }), [0, "immune to bow weapons — no damage"]));
ok("B5 Weakness adds half", same(hit({ weaknesses: "hammer" }, { type: "bludgeoning", weaponGroups: ["hammer"] }), [30, "weakness to hammer weapons +50% -> 30"]));
ok("B6 a weapon of two groups is of each", hit({ weaknesses: "pick" }, { weaponGroups: ["hammer", "pick"] })[0] === 30 && hit({ resistances: "hammer" }, { weaponGroups: ["hammer", "pick"] })[0] === 10);
ok("B7 a group and a damage type together halve once", same(hit({ resistances: "sword, slashing" }, { weaponGroups: ["sword"] }), [10, "resistance halves -> 10"]));
ok("B8 a material that overcomes the creature's Resistance overcomes this too", hit({ resistances: "sword, mundane (silver)" }, { weaponGroups: ["sword"], material: "silver" })[0] === 20
  && hit({ resistances: "sword, mundane (silver)" }, { weaponGroups: ["sword"], material: "" })[0] === 10);
ok("B9 Weakness then Resistance, as for damage types", hit({ weaknesses: "sword", resistances: "slashing" }, { weaponGroups: ["sword"] })[0] === 15);

// C. "Mundane" in the other two lines.
ok("C1 Immunity to mundane attacks stops a non-magical source", same(hit({ immunities: "mundane" }, { magical: false }), [0, "immune to non-magical attack forms — no damage"]));
ok("C2 and is bypassed by a magical one", hit({ immunities: "mundane" }, { magical: true })[0] === 20);
ok("C3 Weakness to mundane attacks adds half from a non-magical source", same(hit({ weaknesses: "mundane" }, { magical: false }), [30, "weakness to mundane sources +50% -> 30"]));
ok("C4 and nothing from a magical one", hit({ weaknesses: "mundane" }, { magical: true })[0] === 20);
ok("C5 Weakness to magic is the mirror", hit({ weaknesses: "magic" }, { magical: true })[0] === 30 && hit({ weaknesses: "magic" }, { magical: false })[0] === 20);
ok("C6 Resistance to mundane is as it was", hit({ resistances: "mundane" }, { magical: false })[0] === 10 && hit({ resistances: "mundane" }, { magical: true })[0] === 20);
ok("C7 a creature with none of this takes the damage whole", same(hit({}, { weaponGroups: ["sword"] }), [20, ""]) && same(hit({ resistances: "fire" }, { weaponGroups: ["sword"] }), [20, ""]));

// D. Wired: the Strike says which groups its weapon is of, and both damage routes carry the new sets.
const aw = read("module", "combat", "attack-workflow.mjs");
ok("D1 the Strike passes its weapon's groups", aw.includes("      weaponGroups: weaponGroupsOf(weaponData.group),"));
ok("D2 and the target's three group sets and its weakness to a source", aw.includes("      resistanceWeaponGroups: unstoppable ? new Set() : targetDefences.resistanceWeaponGroups,")
  && aw.includes("      weaknessWeaponGroups: targetDefences.weaknessWeaponGroups,") && aw.includes("      immuneWeaponGroups: targetDefences.immuneWeaponGroups,")
  && aw.includes("      weaknessCategories: targetDefences.weaknessCategories,"));
ok("D3 every other damage route carries the weakness to a source", read("module", "combat", "damage-workflow.mjs").includes("    weaknessCategories: defences.weaknessCategories,"));

// E. Complete immunity to critical results (R-0171).
const AT = await load("module", "combat", "attack.mjs");
const BM = await load("module", "bombs.mjs");
const immSet = (text) => CT.actorDefences({ combat: { immunities: text } }).immunities;
ok("E1 \"critical damage\" and \"critical results\" are the complete immunity", ["critical damage", "critical results", "all critical results", "critical-damage"]
  .every((w) => D.immuneToCriticalResults(immSet(w)) && D.classifyDefence(w).matched));
ok("E2 the narrower words are not", ["critical", "critical hits", "critical injuries", "criticals", "", "fire"].every((w) => !D.immuneToCriticalResults(immSet(w)))
  && D.immuneToCriticalResults(null) === false);
ok("E3 the complete immunity contains the immunity to critical injuries", immSet("critical damage").has("critical") && !immSet("critical").has("critical-damage"));
ok("E4 nothing on the line is reported as a mistake", same(CT.actorDefences({ combat: { immunities: "critical damage, critical results" } }).unresolved, []));
{
  const args = { unmodified: 15, total: 40, db: 15, proficient: true };
  const open = AT.attackOutcome(args), injury = AT.attackOutcome({ ...args, criticalImmune: true }), none = AT.attackOutcome({ ...args, criticalNone: true });
  ok("E5 a creature with neither takes the critical", open.hits && open.critical?.bonusDice > 0 && open.critical.injuryImmune === false);
  ok("E6 immune to critical injuries: the dice land, the injury does not", injury.critical?.bonusDice === open.critical.bonusDice && injury.critical.injuryImmune === true);
  ok("E7 immune to critical results: an ordinary hit, no critical at all", none.hits === true && none.critical === null && none.av === open.av);
  ok("E8 a miss is a miss either way", AT.attackOutcome({ unmodified: 5, total: 8, db: 15, criticalNone: true }).hits === false);
  const bomb = BM.bombAttackResult({ ...args, criticalNone: true });
  ok("E9 a bomb's attack is read the same way", bomb.hits === true && bomb.critical === null && BM.bombAttackResult(args).critical !== null);
}
ok("E10 the Strike asks the target, reads no critical, and does not raise a hit into one", aw.includes("    && immuneToCriticalResults(actorDefences(targetActor.system, ownedCreatureTypeSystem(targetActor)).immunities);")
  && aw.includes("    criticalImmune: Boolean(critImmunity),\n    criticalNone,\n") && aw.includes("  if (criticalRaise && outcome.resolved && outcome.hits && !criticalNone) {"));
ok("E11 the card says so, and does not also say the dice are added", aw.includes("is immune to critical results — a hit is an ordinary hit: no bonus damage dice and no critical injury.") && aw.includes("  if (critImmunity && !criticalNone) {"));
ok("E12 a spell attack, a Spiritual Weapon and a bomb ask too", read("module", "magic", "cast-workflow.mjs").includes("    criticalNone: immuneToCriticalResults(actorDefences(targetSystem).immunities)")
  && read("module", "magic", "spiritual-weapon-workflow.mjs").includes("    criticalNone: immuneToCriticalResults(actorDefences(targetActor.system).immunities)")
  && read("module", "alchemical-workflow.mjs").includes('    criticalNone: Boolean(defences?.immunities?.has("critical-damage"))'));

// F. Cannot be Flat-Footed (R-0172).
ok("F1 the Strike asks whether the target can be Flat-Footed at all", aw.includes('  const targetNeverFlatFooted = Boolean(targetActor?.isImmuneToCondition?.("flatFooted"));'));
ok("F2 Surprise Attack does not catch it", aw.includes("  const surpriseAttackOn = !targetNeverFlatFooted && surpriseAttackApplies("));
const cew = read("module", "conditions", "condition-events-workflow.mjs");
ok("F3 a hidden attacker does not make it flat-footed, and gains nothing against its Defence", cew.includes('  if (by && !targetActor.isImmuneToCondition?.("flatFooted")) {\n    out.flatFootedBy = by;'));
ok("F4 a feat that treats its target as Flat-Footed does not", aw.includes('  if (targetNeverFlatFooted && treatAsFlatFooted) { treatAsFlatFooted = false; flatFootedBy = ""; }\n  if (treatAsFlatFooted && targetActor) {'));
ok("F5 whether the ATTACKER was hidden is still known, apart from that", cew.includes("  out.hiddenBy = by ?? null;") && aw.includes('undetected: conditionTerms?.hiddenBy === "undetected" }')
  && aw.includes("        hidden: Boolean(conditionTerms?.hiddenBy),") && aw.includes("      attackerHidden: Boolean(conditionTerms?.hiddenBy),"));
{
  // Run: a hidden attacker against a target that can, and one that cannot, be Flat-Footed.
  const CE = await load("module", "conditions", "condition-events-workflow.mjs");
  const actor = (statuses, immune) => ({ name: "T", statuses: new Set(statuses), conditions: { effective: new Set(statuses) }, system: { combat: { defence: { ability: 3, breakdown: { byType: { dodge: 1 } } } } },
    hasCondition: (id) => statuses.includes(id), isImmuneToCondition: (id) => immune && id === "flatFooted", effects: [], appliedEffects: [], items: [] });
  let open = null, never = null, seen = null;
  try { open = CE.attackTermsAgainst(actor([], false), actor(["hidden"], false)); never = CE.attackTermsAgainst(actor([], true), actor(["hidden"], false)); seen = CE.attackTermsAgainst(actor([], false), actor([], false)); } catch (e) { open = { error: String(e) }; }
  ok("F7 run: flat-footed to a hidden attacker, +4 on the attack", open?.flatFootedBy === "hidden" && open?.hiddenBy === "hidden" && open.rows.some((r) => /flat-footed to you/.test(r.label) && r.value === 4), JSON.stringify(open));
  ok("F8 run: one that cannot be Flat-Footed is not, and pays nothing; the attacker is still hidden", never?.flatFootedBy === null && never?.hiddenBy === "hidden" && never.rows.length === 0, JSON.stringify(never));
  ok("F9 run: nobody hidden, nothing", seen?.flatFootedBy === null && seen?.hiddenBy === null && seen.rows.length === 0, JSON.stringify(seen));
}
ok("F6 \"flat-footed\" on the Immunities line is the condition", same(D.classifyDefence("flat-footed").conditions, ["flatFooted"]));

{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.101 or later, in both places", v(sys.version) >= v("3.721.101") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes (in Reports/) and repair log", /## 3\.721\.101/.test(read("CHANGELOG.md")) && /R-0170/.test(read("Reports", "release-notes-3.721.101.md")) && /R-0171/.test(read("Reports", "release-notes-3.721.101.md")) && /## R-0170/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## R-0171/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## R-0172/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-101: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-101: ${checks} checks — all green.`);
