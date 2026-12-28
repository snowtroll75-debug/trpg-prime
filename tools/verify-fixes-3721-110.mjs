#!/usr/bin/env node
/**
 * verify-fixes-3721-110 — R-0183: a spell added by hand is the class's when
 * its repertoire could hold it. Graham, 28 December 2026 (the Warmage).
 * R-0184: armour penalises a spell of several traditions by its caster's own.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };

const cc = await import("../module/magic/class-casting.mjs");
const warmage = { type: "class", name: "Warmage", system: { magicalTradition: "arcane" }, flags: { "trg-prime": { repertoire: { traitsAny: ["Alteration", "Invocation", "Warding"] } } } };
const actor = { items: [warmage] };
const spell = (system = {}, flags = {}, parent = actor) => ({ type: "spell", name: "Mage Armour", parent, system: { tradition: "arcane, ethereal", traits: "Warding, Force", ppCost: 2, ...system }, flags: { "trg-prime": flags } });
const is = (...a) => cc.isClassSpell(spell(...a), "Warmage");

ok("A1 an arcane Warding spell added by hand is the Warmage's", is());
ok("A2 not of another school", !is({ traits: "Enchantment, Mental" }));
ok("A3 nor another tradition, nor one with none printed", !is({ tradition: "divinity" }) && !is({ tradition: "" }));
ok("A4 nor an innate one, nor another class's specialist spell", !is({ innate: true }) && !is({ specialist: true, specialistClass: "Wizard" }));
ok("A5 nor one something gave: a race, feat, item or another class", !is({}, { grantedBy: { sourceName: "Ethereal Trick" } }) && !is({}, { repertoirePick: true, grantedBy: { sourceName: "Bard" } }) && !is({}, { archetypeCantrip: { source: "priest", kind: "daily" } }) && !is({}, { storedForeign: true }));
ok("A6 nor one a chooser marked", !is({}, { arcaneKnowledge: true }) && !is({}, { "loristSpell-2": true }));
ok("A7 nor on a character without the class, or on none", !is({}, {}, { items: [] }) && !is({}, {}, null) && !cc.isClassSpell(spell(), "Wizard"));
ok("A8 a class with no school limit reads its tradition", cc.isClassSpell(spell({ traits: "Enchantment" }, {}, { items: [{ type: "class", name: "Witch", system: { magicalTradition: "ethereal" }, flags: {} }] }), "Witch"));
ok("B1 a pick and the class's specialist spell still count", is({}, { repertoirePick: true, grantedBy: { sourceName: "Warmage" } }) && is({ specialist: true, specialistClass: "Warmage", tradition: "" }));

const rules = cc.classCastingRules([{ class: "warmage", label: "Battle Casting", armourAllowed: ["light", "medium"], defensiveDcAdd: 2, defensiveNeedsFocus: true }], { className: "Warmage", classSpell: is(), focusInHand: true });
ok("B2 so Battle Casting covers it: +2, and light and medium armour", rules.defensive?.dcAdd === 2 && rules.armourAllowed.join() === "light,medium");

// Every chooser in the feats workflow is on the list, so a new one cannot be taken for a hand.
const keys = [...read("module", "feats-workflow.mjs").matchAll(/^\s+flagKey: (?:"([^"]+)"|`([^`$]+))/gm)].map((m) => m[1] ?? m[2]);
ok("C1 every chooser's mark is known", keys.length >= 18 && keys.every((k) => !is({}, { [k]: true })), keys.filter((k) => is({}, { [k]: true })).join(", "));

// R-0184: the armour rule goes by the caster's tradition.
const { armourTraditionOf } = await import("../module/magic/armour-tradition.mjs");
const { armourCastingPenalty } = await import("../module/magic/casting.mjs");
const plate = { category: "Heavy", material: "Metal", dr: 6 };
const chain = { category: "Medium", material: "Metal", dr: 4 };
const hide = { category: "Medium", material: "", dr: 2 };
const caster = (tradition, classMagic = null) => ({ system: { magic: { tradition }, progression: { classMagic } }, items: [] });
const pays = (who, tradition, worn, flags = {}) => {
  const s = { type: "spell", system: { tradition }, flags: { "trg-prime": flags } };
  return armourCastingPenalty(armourTraditionOf(who, s, s.system), [worn]);
};
const ALL = "arcane, divinity, ethereal, verdant";
ok("D1 an arcane caster pays for any armour, however many traditions the spell has", pays(caster("arcane"), "arcane, ethereal", plate) === 12 && pays(caster("arcane"), ALL, hide) === 4);
ok("D2 an ethereal caster only for heavy, a verdant only for metal, a divinity for none", pays(caster("ethereal"), ALL, plate) === 12 && pays(caster("ethereal"), ALL, chain) === 0 && pays(caster("verdant"), ALL, chain) === 8 && pays(caster("verdant"), ALL, hide) === 0 && pays(caster("divinity"), ALL, plate) === 0);
ok("D3 a spell of one tradition, or none printed, is as it was", pays(caster("arcane"), "arcane", plate) === 12 && pays(caster("arcane"), "", plate) === 12 && pays(caster("arcane"), "divinity", plate) === 0 && pays(caster("divinity"), "arcane", plate) === 12 && pays(caster(""), "", plate) === 0);
ok("D4 a feat slot's spell follows the slot's tradition", pays(caster("arcane"), ALL, plate, { featSpellSlot: { slotId: "x", tradition: "divinity" } }) === 0 && pays(caster("divinity"), ALL, plate, { featSpellSlot: { slotId: "x", tradition: "arcane" } }) === 12);
ok("D5 an archetype's cantrip follows the archetype's", pays(caster("arcane"), ALL, plate, { archetypeCantrip: { source: "priest", kind: "daily" } }) === 0 && pays(caster("divinity"), ALL, plate, { archetypeCantrip: { source: "arcanist", kind: "daily" } }) === 12);
ok("D6 when nothing says which of several, the easiest is charged", pays(caster("divinity"), "arcane, ethereal", chain) === 0 && pays(caster("divinity"), "arcane, ethereal", plate) === 12 && pays(caster("arcane", { traditionPerSpell: true }), "arcane, verdant", hide) === 0);
ok("D7 the cast asks it", read("module", "magic", "cast-workflow.mjs").includes(": armourCastingPenalty(armourTraditionOf(actor, spell, spellData), penalisingArmour);"));

{
  const v = (s) => { const [a, b, c] = String(s).split(".").map(Number); return a * 1e6 + b * 1e3 + c; };
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.110 or later, in both places", v(sys.version) >= v("3.721.110") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.110/.test(read("CHANGELOG.md")) && /R-0183/.test(read("Reports", "release-notes-3.721.110.md")) && /## R-0183/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /R-0184/.test(read("Reports", "release-notes-3.721.110.md")) && /## R-0184/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}
if (failures.length) { console.log(`verify-fixes-3721-110: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-110: ${checks} checks — all green.`);
process.exit(0);
