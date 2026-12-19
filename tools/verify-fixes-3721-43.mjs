#!/usr/bin/env node
/**
 * verify-fixes-3721-43 — Empower Spell and Intensified Spell as Graham ruled
 * them (R-0104, 11 December 2026).
 *
 *   "Base damage is usually a single die … the base damage is what is applied
 *   to critical and metamagic." Fireball: Base Damage 1d6, 6d6 printed.
 *
 *   EMPOWER: "If the spell has no damage warping option, Empower spell may be
 *   used to add an additional die of base damage per +1 PP." Fireball at 8 PP
 *   with Empower deals 8d6.
 *
 *   INTENSIFIED: base damage +1 die per +4 PP, bought as Empower is; the
 *   critical multiplies the grown base (option b: a Minor 2d6, Serious 4d6,
 *   Deadly 6d6 on Fireball). It adds nothing to the printed damage.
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
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");
const load = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);
const strip = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/[^\n]*/g, "$1 ");

const MM = await load("module", "magic", "metamagic.mjs");
const { criticalBonusDamage } = await load("module", "magic", "spell-damage.mjs");
const FEATS = ["empower spell", "intensified spell"];
const fireball = { baseDamage: "1d6", damage: { formula: "6d6" }, warps: [] };
const opts = (spellData, featNames = FEATS) => MM.buildMetamagicOptions({ featNames, spellData, basePP: 6, casterLevel: 10 });
const agg = (spellData, form) => MM.aggregateMetamagicSelection(opts(spellData), form, { damageFormula: spellData.damage.formula, baseDamage: spellData.baseDamage });

/* E — Empower */
const fbOpts = opts(fireball);
eq("E1 Fireball (no damage warp) offers Empower and Intensified", fbOpts.map((o) => o.id).sort(), ["empower", "intensify"]);
const emp = fbOpts.find((o) => o.id === "empower");
eq("E2 Empower is +1 PP and may be bought more than once", [emp.ppCost, emp.max > 1, emp.max], [1, true, MM.METAMAGIC_DIE_MAX]);
const e2 = agg(fireball, { "mm-empower": 2 });
eq("E3 Fireball at 8 PP with Empower ×2: +2d6, 6d6 → 8d6; 2 PP", [e2.extraDamageDice, e2.ppSpent, e2.baseDiceBonus], ["2d6", 2, 0]);
eq("E4 one Empower: one base die", agg(fireball, { "mm-empower": 1 }).extraDamageDice, "1d6");
const warped = { ...fireball, warps: [{ ppCost: 2, text: "increase the damage by 1d6", mods: { damageDice: "1d6" } }] };
eq("E5 a spell with a damage warp is not offered Empower (Intensified still is)", opts(warped).map((o) => o.id), ["intensify"]);
const rung = { ...fireball, warps: [{ ppCost: 2, text: "+1d6 on a failure", mods: { rungDice: { failure: "1d6" } } }] };
eq("E6 …nor one whose warp adds dice to a ladder's rungs", opts(rung).map((o) => o.id), ["intensify"]);
const printedOnly = { ...fireball, warps: [{ ppCost: 2, text: "Increase the damage by 1d8", mods: {} }] };
eq("E7 …nor one whose printed warp raises the damage", MM.hasDamageWarp(printedOnly), true);
eq("E8 an area or duration warp is not a damage warp", MM.hasDamageWarp({ warps: [{ ppCost: 2, text: "Increase the radius by 5 feet", mods: { areaGrowth: 5 } }] }), false);
eq("E9 a spell with no base damage offers neither", opts({ baseDamage: "", damage: { formula: "2d6" }, warps: [] }).map((o) => o.id), []);

/* I — Intensified */
const int = fbOpts.find((o) => o.id === "intensify");
eq("I1 Intensified is +4 PP a die, bought as Empower is", [int.ppCost, int.max], [4, MM.METAMAGIC_DIE_MAX]);
const i1 = agg(fireball, { "mm-intensify": 1 });
eq("I2 Intensified adds nothing to the printed damage, and grows the base by a die", [i1.extraDamageDice, i1.baseDiceBonus, i1.ppSpent], ["", 1, 4]);
eq("I3 twice: +2 dice, 8 PP", [agg(fireball, { "mm-intensify": 2 }).baseDiceBonus, agg(fireball, { "mm-intensify": 2 }).ppSpent], [2, 8]);
eq("I4 the grown base", [MM.effectiveBaseDamage("1d6", 1), MM.effectiveBaseDamage("1d6", 2), MM.effectiveBaseDamage("1d6", 0), MM.effectiveBaseDamage("d8", 1)], ["2d6", "3d6", "1d6", "2d8"]);
eq("I5 a paired base grows its primary only", MM.effectiveBaseDamage("1d10/1d4", 1), "2d10/1d4");
eq("I6 no base stays no base", MM.effectiveBaseDamage("", 3), "");

/* C — the criticals, option b */
const crit = (base, sev) => criticalBonusDamage({ baseDamage: base }, sev);
eq("C1 Fireball's criticals: Minor 1d6, Serious 2d6, Deadly 3d6 (7d6, 8d6, 9d6)", ["minor", "serious", "deadly"].map((s) => crit("1d6", s)), ["1d6", "2d6", "3d6"]);
eq("C2 Intensified once (base 2d6): 2d6, 4d6, 6d6 (option b)", ["minor", "serious", "deadly"].map((s) => crit(MM.effectiveBaseDamage("1d6", 1), s)), ["2d6", "4d6", "6d6"]);

/* B — both together */
const both = agg(fireball, { "mm-empower": 2, "mm-intensify": 1 });
eq("B1 Empower adds the base as Intensified grew it (2 × 2d6), 6 PP", [both.extraDamageDice, both.baseDiceBonus, both.ppSpent], ["4d6", 1, 6]);
eq("B2 order of the options does not matter", MM.aggregateMetamagicSelection([...opts(fireball)].reverse(), { "mm-empower": 2, "mm-intensify": 1 }, { baseDamage: "1d6" }).extraDamageDice, "4d6");

/* W — the wiring in the cast */
const cast = strip(read("module", "magic", "cast-workflow.mjs"));
ok("W1 the cast carries Intensified's dice on its warp mods", /if \(mm\.baseDiceBonus\) warpMods\.baseDiceBonus = \(Number\(warpMods\.baseDiceBonus\) \|\| 0\) \+ Number\(mm\.baseDiceBonus\);/.test(cast));
ok("W2 a spell attack's critical reads the grown base", /criticalBonusDamage\(criticalBase\(spell\.system, warpMods\), outcome\.critical\?\.severity \?\? null\)/.test(cast));
ok("W3 a basic save's critical reads the grown base", /criticalBonusDamage\(criticalBase\(spell\.system, warpMods\), bs\.criticalSeverity, bs\.bonusBaseDamage\)/.test(cast));
ok("W4 no critical reads the bare spell base any more", !/criticalBonusDamage\(spell\.system,/.test(cast));
ok("W5 criticalBase grows the base by the cast's dice", /function criticalBase\(spellSystem, warpMods\) \{\s*const extra = Number\(warpMods\?\.baseDiceBonus\) \|\| 0;\s*return extra \? \{ \.\.\.spellSystem, baseDamage: effectiveBaseDamage\(spellSystem\?\.baseDamage, extra\) \} : spellSystem;/.test(cast));
const mm = strip(read("module", "magic", "metamagic.mjs"));
ok("W6 Intensified grows the base by its count, and adds no die to the roll of its own", /case "intensify":\s*if \(firstDiceTerm\(base\)\) agg\.baseDiceBonus \+= times;\s*break;/.test(mm)
  && !/case "intensify":[^}]*extraDamageDice/.test(mm));

/* R — the records */
ok("R1 the repair log names it", /R-0104/.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the release notes name both feats", /Empower/.test(read("Reports/release-notes-3.721.43.md")) && /Intensified/.test(read("Reports/release-notes-3.721.43.md")));

if (failures.length) {
  process.stdout.write(`verify-fixes-3721-43: ${failures.length} of ${checks} FAILED\n${failures.map((f) => `  ✗ ${f}`).join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-43: OK — ${checks} checks.\n`);
