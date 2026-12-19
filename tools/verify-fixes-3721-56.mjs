#!/usr/bin/env node
/**
 * verify-fixes-3721-56 — the Wondrous Item Builder rebuilt (R-0117).
 *
 * Graham's to-do (15 December 2026): "Wondrous item builder needs work";
 * then the WONDROUS ITEMS section and the Wondrous Item Creation Guide; his
 * rulings: "I am happy with your recommendations".
 *
 *   P  the price — every worked example in the Creation Guide, and the
 *      published items it checks against
 *   A  the adjustments follow from the line (rulings 1, 2, 4, 5, 6)
 *   O  off the table is refused, not clamped (ruling 8)
 *   E  what the item does matches what it is priced as (rulings 1-7, 10)
 *   W  the wiring: the actor, the DB channel, the Use, the daily renewal
 *   S  the screen and the edit (ruling 11)
 *   C  the Mental conditions (Graham's ruling, 15 December 2026)
 *   R  records
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const mod = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, "module", ...p)).href);

const B = await mod("wondrous-build.mjs");
const FX = await mod("wondrous-effects.mjs");
const W = await mod("wondrous.mjs");
const U = await mod("wondrous-use.mjs");
const DC = await mod("combat", "defence-dc.mjs");
const sum = (lines) => { const p = B.priceBuild(lines); return [p.lines.map((l) => [l.level, l.price]), p.price, p.level]; };

/* P — the Creation Guide's worked examples */
eq("P1 the simple example: DB +1 and +1 to all saves = 2,750 gp, level 6",
  sum([{ kind: "dbBonus", value: 1 }, { kind: "saveBonus", value: 1, saves: ["fortitude", "reflex", "will"] }]), [[[6, 2000], [4, 750]], 2750, 6]);
eq("P2 Example A: DB +1 against one aspect, +2 resistance to Will, a PP 1 spell 3/day = 3,700 gp, level 7",
  sum([{ kind: "dbBonus", value: 1, aspects: ["ranged"] }, { kind: "saveBonus", value: 2, saves: ["will"] }, { kind: "spell", spell: "X", value: 1, frequency: "thrice" }]),
  [[[5, 1250], [6, 2000], [3, 450]], 3700, 7]);
eq("P3 Example B: +2 item to Sneak only, for a Ghostwalker = level 6, 2,000 gp",
  sum([{ kind: "skillBonus", value: 2, skill: "stealth", actions: ["sneak"], bonusType: "item", restriction: { kind: "class", value: "Ghostwalker" } }]), [[[6, 2000]], 2000, 6]);
eq("P4 Example C: +1 to Strength and Constitution, Spell Adder +1 = 3,750 gp, level 7",
  sum([{ kind: "stat", value: 1, stats: ["strength", "constitution"] }, { kind: "spellAdder", value: 1 }]), [[[7, 3000], [4, 750]], 3750, 7]);
eq("P5 the Guide's other examples: +1 item DR = level 7; +2 resistance Fortitude alone = level 6; +2 Int and Wis = level 11",
  [sum([{ kind: "drBonus", value: 1, bonusType: "item" }])[2], sum([{ kind: "saveBonus", value: 2, saves: ["fortitude"] }])[2], sum([{ kind: "stat", value: 2, stats: ["intelligence", "wisdom"] }])[2]], [7, 6, 11]);
eq("P6 Medicine +2 once a day = level 7; for a Healer too = level 6",
  [sum([{ kind: "skillBonus", value: 2, skill: "medicine", usesPerDay: 1 }])[2], sum([{ kind: "skillBonus", value: 2, skill: "medicine", usesPerDay: 1, restriction: { kind: "class", value: "Healer" } }])[2]], [7, 6]);
eq("P7 the published checks: Agile Sash II L9; Ring of Protection II L12; Faith's Eye L3; the Amulet's 1,500 gp, L5",
  [sum([{ kind: "stat", value: 2, stats: ["dexterity"] }])[2], sum([{ kind: "dbBonus", value: 2 }])[2],
    sum([{ kind: "skillBonus", value: 1, skill: "perception", restriction: { kind: "class", value: "Cleric" } }])[2],
    sum([{ kind: "saveBonus", value: 1, saves: ["fortitude"] }, { kind: "drBonus", value: 1 }]).slice(1)], [9, 12, 3, [1500, 5]]);
eq("P8 a spell's frequency: PP 3 at 1/day, 3/day, at will, constant = levels 4, 5, 6, 8",
  ["daily", "thrice", "atWill", "constant"].map((f) => sum([{ kind: "spell", spell: "S", value: 3, frequency: f }])[2]), [4, 5, 6, 8]);
eq("P9 Resistance (n) is n types: two energy types = level 8; three physical = level 17",
  [sum([{ kind: "energyResistance", types: ["fire", "cold"] }])[2], sum([{ kind: "physicalResistance", types: ["bludgeoning", "piercing", "slashing"] }])[2]], [8, 17]);
eq("P10 between two rows, the lower: 2,750 gp is level 6, not 7",
  B.priceBuild([{ kind: "dbBonus", value: 1 }, { kind: "saveBonus", value: 1, saves: ["fortitude", "reflex", "will"] }]).level, 6);

/* A — adjustments follow from the line */
eq("A1 saves: one -2, two -1, three none (ruling 1)",
  [["will"], ["will", "reflex"], ["will", "reflex", "fortitude"]].map((saves) => B.lineAdjustments({ kind: "saveBonus", value: 1, saves })), [["oneSave"], ["twoSaves"], []]);
eq("A2 the type chosen prices it: item DB +1, item DR +2, item skill +1, luck save +1 (ruling 2)",
  [B.lineAdjustments({ kind: "dbBonus", value: 1, bonusType: "item" }), B.lineAdjustments({ kind: "drBonus", value: 1, bonusType: "item" }),
    B.lineAdjustments({ kind: "skillBonus", value: 1, skill: "stealth", bonusType: "item" }), B.lineAdjustments({ kind: "saveBonus", value: 1, saves: BUILD3(), bonusType: "luck" })],
  [["offTypeDB"], ["offTypeDR"], ["offTypeSkill"], ["offTypeSave"]]);
function BUILD3() { return ["fortitude", "reflex", "will"]; }
eq("A3 one skill action -2, several -1; one save part -2, several -1; a DB aspect -1; situational stat -2",
  [B.lineAdjustments({ kind: "skillBonus", value: 1, skill: "stealth", actions: ["sneak"] }), B.lineAdjustments({ kind: "skillBonus", value: 1, skill: "stealth", actions: ["sneak", "hide"] }),
    B.lineAdjustments({ kind: "saveBonus", value: 1, saves: BUILD3(), parts: ["fear"] }), B.lineAdjustments({ kind: "saveBonus", value: 1, saves: BUILD3(), parts: ["fear"], partNote: "drowning" }),
    B.lineAdjustments({ kind: "dbBonus", value: 1, aspects: ["melee"] }), B.lineAdjustments({ kind: "stat", value: 1, stats: ["strength"], situational: "lifting" })],
  [["oneSkillAction"], ["someSkillActions"], ["onePartOfSave"], ["somePartsOfSave"], ["specificDBAspect"], ["situationalStat"]]);
eq("A4 +2 levels for EACH extra equal stat (ruling 4)",
  B.lineAdjustments({ kind: "stat", value: 1, stats: ["strength", "dexterity", "constitution"] }), ["extraEqualStat", "extraEqualStat"]);
eq("A5 a restriction -1, limited use -1, never for a spell (ruling 5, 6)",
  [B.lineAdjustments({ kind: "spellAdder", value: 1, restriction: { kind: "race", value: "Elf" }, usesPerDay: 2 }), B.lineAdjustments({ kind: "spell", spell: "S", value: 2, usesPerDay: 1 })],
  [["limitedUse", "prerequisites"], []]);
eq("A5b a spell keeps no uses per day of its own: its frequency is its pricing, and it is never switched off",
  [B.normaliseLine({ kind: "spell", spell: "S", value: 2, usesPerDay: 3 }).usesPerDay, B.builtWondrousFields({ lines: [{ kind: "spell", spell: "S", value: 2, usesPerDay: 3 }] }).wondrous.abilities[0].usesPerDay], [0, undefined]);
eq("A6 a restriction with no name is no restriction",
  B.lineAdjustments({ kind: "spellAdder", value: 1, restriction: { kind: "class", value: "" } }), []);

/* O — off the table */
{
  const low = B.priceBuild([{ kind: "skillBonus", value: 1, skill: "medicine", actions: ["a"], restriction: { kind: "class", value: "Healer" }, usesPerDay: 1 }]);
  ok("O1 a level below 1 has no price and cannot be built (ruling 8)", low.lines[0].offTable === true && low.lines[0].price === 0 && low.buildable === false && /off the table/.test(low.problems.join(" ")));
  const high = W.wondrousAbilityLevel({ kind: "spell", value: 19, frequency: "constant" });
  ok("O2 a level above 20 is not clamped to 20", high.offTable === true && high.level === 24 && high.price === 0);
  ok("O3 a value the table does not reach is refused", B.priceBuild([{ kind: "dbBonus", value: 4 }]).buildable === false && B.priceBuild([{ kind: "stat", value: 5, stats: ["strength"] }]).buildable === false);
  ok("O4 a line missing its subject is refused", !B.priceBuild([{ kind: "saveBonus", value: 1 }]).buildable && !B.priceBuild([{ kind: "skillBonus", value: 1 }]).buildable && !B.priceBuild([{ kind: "energyResistance" }]).buildable && !B.priceBuild([]).buildable);
}

/* E — what the item does */
{
  const build = { name: "Test Cloak", lines: [
    { kind: "saveBonus", value: 2, saves: ["fortitude", "will"], bonusType: "item" },
    { kind: "saveBonus", value: 1, saves: ["will"], parts: ["fear"] },
    { kind: "dbBonus", value: 1, aspects: ["ranged", "spell"] },
    { kind: "skillBonus", value: 2, skill: "stealth", actions: ["sneak"] },
    { kind: "stat", value: 1, stats: ["strength", "constitution"], restriction: { kind: "class", value: "Fighter" } },
    { kind: "energyResistance", types: ["fire", "cold"] },
    { kind: "skillBonus", value: 2, skill: "medicine", usesPerDay: 1 },
    { kind: "stat", value: 1, stats: ["dexterity"], situational: "balancing" },
    { kind: "saveBonus", value: 1, saves: ["reflex"], partNote: "falling" }
  ] };
  const fields = B.builtWondrousFields(build);
  const item = (effects = [], flags = {}) => ({ id: "I1", name: "Test Cloak", system: { invested: true, equipped: true }, flags: { "trg-prime": { wondrous: { ...fields.wondrous, ...flags } } }, parent: { effects } });
  const fighter = FX.wondrousBonusesFor(item(), { className: "Fighter" });
  const t = (r) => r.bonuses.map((b) => `${b.target}:${b.entry.value}:${b.entry.type}`);
  eq("E1 the saves ticked, at the type chosen — not all three, not status (rulings 1, 2)",
    t(fighter).filter((x) => x.includes("saves")), ["system.combat.saves.fortitude:2:item", "system.combat.saves.will:2:item"]);
  eq("E2 a save against fear and a Sneak bonus are tick-boxes the roll pre-ticks; a described part is offered unticked (ruling 3)",
    fighter.conditionals.map((c) => [c.when, c.auto]), [
      [{ checkTypes: ["save"], subjects: ["will"], traits: ["fear"] }, true],
      [{ checkTypes: ["skill"], subjects: ["stealth"], actions: ["sneak"] }, true],
      [{ checkTypes: ["attribute"], subjects: ["dexterity"] }, false],
      [{ checkTypes: ["save"], subjects: ["reflex"] }, false]
    ]);
  ok("E3 nothing pooled for the narrow bonuses: no Stealth, no Dexterity, no Reflex, no DB in the pools", !t(fighter).some((x) => /stealth|dexterity|reflex|defence/.test(x)));
  const rows = fighter.defenceRows.map((r) => DC.normaliseDefenceDC(r, {}, {}));
  ok("E4 DB against ranged and against spell attacks, as the core's per-attack rows (ruling 3)",
    rows.length === 2 && rows.every(Boolean) && rows[0].attackModes?.[0] === "ranged" && rows[1].attackKinds?.[0] === "spell" && rows.every((r) => r.dc === "defence" && r.value === 1));
  eq("E5 a class-restricted stat works for the class and not for another (ruling 5)",
    [t(fighter).filter((x) => x.includes("attributes")), t(FX.wondrousBonusesFor(item(), { className: "Rogue" })).filter((x) => x.includes("attributes"))],
    [["system.attributes.strength:1:status", "system.attributes.constitution:1:status"], []]);
  ok("E6 a race restriction is read (ruling 5)",
    FX.abilityApplies({ requiresRace: "elf" }, { race: "Elf" }) && !FX.abilityApplies({ requiresRace: "elf" }, { race: "Human" }));
  eq("E7 Resistance (2) is two working resistances (ruling 7)", fighter.resistances, ["fire", "cold"]);
  const idx = fields.wondrous.abilities.findIndex((a) => a.usesPerDay);
  const on = FX.wondrousBonusesFor(item([{ flags: { "trg-prime": { wondrousActivation: `I1:${idx}` } } }]), { className: "Fighter" });
  eq("E8 a limited-use bonus is off until Used, and on while its activation lasts (ruling 6)",
    [t(fighter).some((x) => x.includes("medicine")), t(on).some((x) => x.includes("medicine")), /1\/day; Use the item/.test(fighter.reported.join(" "))], [false, true, true]);
  eq("E9 works without investment, while worn (ruling 10)",
    [FX.wondrousActive({ ...item(), system: { invested: false, equipped: true } }), FX.wondrousActive({ ...item([], { noInvestment: true }), system: { invested: false, equipped: true } }),
      FX.wondrousActive({ ...item([], { noInvestment: true }), system: { invested: false, equipped: false } })], [false, true, false]);
  eq("E10 the item's traits: Invested, or none", [fields.system.traits, B.builtWondrousFields({ ...build, noInvestment: true }).system.traits], ["Invested", ""]);
  ok("E11 the build is kept for editing, tidied", Array.isArray(fields.wondrous.build.lines) && fields.wondrous.build.lines.length === build.lines.length && fields.wondrous.build.lines[5].value === 2);
  ok("E12 the description says it in words", /Invested/.test(fields.system.description) && /\+2 item to Fortitude and Will saves/.test(fields.system.description) && /Energy resistance \(2\): fire, cold/.test(fields.system.description));
}

/* W — the wiring */
{
  const actor = read("module", "documents", "actor.mjs");
  ok("W1 one context for every pooling call, the attribute pass included (it had none)",
    /wondrousBonusesForActor\(Array\.from\(actor\.items \?\? \[\]\), wondrousContextOf\(actor, system\)\)\.bonuses\) \{/.test(actor)
    && /race: items\.find\(\(i\) => i\.type === "race"\)\?\.name \?\? ""/.test(actor));
  ok("W2 the narrow bonuses are published to the rolls and the DB channel",
    /system\.combat\.runeConditionals = \[\.\.\.\(system\.combat\.runeConditionals \?\? \[\]\), \.\.\.\(wondrousEffects\.conditionals \?\? \[\]\)\];/.test(actor)
    && /system\.combat\.wondrousDefenceDC = wondrousEffects\.defenceRows \?\? \[\];/.test(actor));
  const found = DC.collectDefenceDC({ items: [], effects: [], system: { combat: { wondrousDefenceDC: [{ dc: "defence", value: 1, type: "status", when: { attackModes: ["ranged"] }, label: "Cloak" }] } } });
  ok("W3 the DB channel reads them", found.length === 1 && found[0].attackModes[0] === "ranged");
  const lim = { id: "I2", name: "Gloves", system: { invested: true, equipped: true }, flags: { "trg-prime": { wondrous: { abilities: [{ kind: "skillBonus", value: 2, skill: "medicine", usesPerDay: 2, target: "system.skills.medicine", label: "Gloves" }] }, wondrousUses: { 0: 1 } } } };
  const use = U.wondrousUseOf(lim);
  ok("W4 a limited-use item has a Use, counting its uses", use?.kind === "activate" && use.limited[0].left === 1 && /1\/2 left/.test(U.wondrousUseLabel(lim)) && U.wondrousUseRefusal(lim).ok);
  const spent = { ...lim, flags: { "trg-prime": { ...lim.flags["trg-prime"], wondrousUses: { 0: 2 } } } };
  ok("W5 and none once spent", !U.wondrousUseRefusal(spent).ok && /used up today/.test(U.wondrousUseLabel(spent)));
  const wf = read("module", "wondrous-use-workflow.mjs");
  ok("W6 Use switches it on for 1 minute, by an effect the core ends", /\[WONDROUS_ACTIVATION_FLAG\]: key, spellEffect: true, spellEffectEnd: now \+ ACTIVATION_SECONDS/.test(wf) && B.ACTIVATION_SECONDS === 60);
  ok("W7 the uses renew at daily preparation", /if \(owned\.getFlag\?\.\(SYSTEM_ID, "wondrousUses"\)\) await owned\.unsetFlag\(SYSTEM_ID, "wondrousUses"\);/.test(read("module", "uses-workflow.mjs")));
  ok("W8 a restricted built armour or spell is withheld", /\(ability\.kind === "baseDR" \|\| ability\.kind === "spell"\) && !abilityApplies\(ability, context\)/.test(read("module", "wondrous-effects.mjs")));
}

/* S — the screen and the edit */
{
  const wb = read("module", "wondrous-build-workflow.mjs");
  ok("S1 the builder opens the new screen", /if \(kind === "wondrous"\) return buildWondrousItem\(actor\);/.test(read("module", "magic-item-builder-workflow.mjs")) && !/buildWondrousDialog/.test(read("module", "magic-item-builder-workflow.mjs")));
  ok("S2 no adjustment is chosen by hand: they are shown, in words", !/wb-adjust/.test(wb) && /const adj = lineAdjustments\(lines\[i\]\)\.map/.test(wb));
  ok("S3 abilities are added and removed with no fixed limit", /wb-add/.test(wb) && /wb-remove/.test(wb) && !/MAX_ABILITIES/.test(wb));
  ok("S4 the button is off while anything is unpriceable, and the result is checked again", /submit\.disabled = !priced\.buildable;/.test(wb) && /if \(!priceBuild\(result\.lines\)\.buildable\) \{/.test(wb));
  ok("S5 name, slot, weight, usage, description and investment are asked", ["wb-name", "wb-slot", "wb-weight", "wb-usage", "wb-description", "wb-noinvest"].every((c) => wb.includes(`class="${c}"`)));
  ok("S6 an item built here reopens in it (Edit build), and is replaced whole", /editWondrousBuild: TRGItemSheet\.editWondrousBuild,/.test(read("module", "sheets", "item-sheet.mjs"))
    && /data-action="editWondrousBuild"/.test(read("templates", "item", "item-sheet.hbs")) && /\[`flags\.\$\{SYSTEM_ID\}\.wondrous`\]: fields\.wondrous,/.test(wb));
  eq("S10 a skill action's key keeps its case, so its tick-box keeps its tick (found live)", B.normaliseLine({ kind: "skillBonus", value: 1, skill: "medicine", actions: ["recallKnowledge"] }).actions, ["recallKnowledge"]);
  ok("S11 a built wondrous item is offered to the Custom Magic Items compendium, as every built item is (found live)", /await offerToSave\(created\);\n  return created;\n\}\n/.test(read("module", "magic-item-builder-workflow.mjs").slice(read("module", "magic-item-builder-workflow.mjs").indexOf("async function buildWondrousItem"))));
  ok("S8 a restriction being chosen is kept while its name is picked (found live)", /const restriction = raw\.restriction\?\.kind \? \{ kind: String\(raw\.restriction\.kind\)/.test(wb));
  const css = read("styles", "trg-prime.css");
  ok("S9 only the list scrolls; the buttons stay beneath it (found live)", /\.trg-wondrous-builder \.dialog-content \{ flex: 1 1 auto; min-height: 0; overflow-y: auto;/.test(css) && /\.trg-wondrous-builder \.form-footer \{ position: static;/.test(css));
  ok("S7 an item built before this release is told it cannot be edited, not opened empty", /was built before 3\.721\.56, which did not keep the build/.test(wb));
}

/* C — the Mental conditions: "Confused, Controlled, Dazed, Fixated, Fleeing, Frightened" */
{
  const R = await mod("conditions", "registry.mjs");
  const MENTAL = ["confused", "controlled", "dazed", "fixated", "fleeing", "frightened"];
  eq("C1 exactly the six core conditions Graham named are Mental", R.CONDITION_IDS.filter((id) => R.conditionHasTrait(id, "mental")), MENTAL);
  ok("C2 no other condition is (Sickened, Weakened, Bleeding, Paralyzed, Unconscious)", ["sickened", "weakened", "bleeding", "paralyzed", "unconscious"].every((id) => !R.conditionHasTrait(id, "mental")));
  ok("C3 an unknown condition or trait answers false", !R.conditionHasTrait("nonsense", "mental") && !R.conditionHasTrait("frightened", "poison") && R.conditionHasTrait("frightened", "Mental"));
  ok("C4 modules can ask (game.trgPrime.modules.helpers.conditionHasTrait)", /\n      conditionHasTrait,\n/.test(read("module", "module-api-workflow.mjs")) && /import \{ conditionHasTrait \} from "\.\/conditions\/registry\.mjs";/.test(read("module", "module-api-workflow.mjs")));
}

/* R — records */
ok("R1 repair log", /## R-0117 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 notes", ["Wondrous", "Edit build"].every((w) => read("Reports/release-notes-3.721.56.md").includes(w)));
ok("R3 the version", (() => { const [a, b, c] = JSON.parse(read("system.json")).version.split(".").map(Number); return a > 3 || b > 721 || c >= 56; })());

if (failures.length) { console.log(`verify-fixes-3721-56: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-56: OK — ${checks} checks.`);
