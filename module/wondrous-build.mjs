/**
 * BUILDING A WONDROUS ITEM (3.721.56, R-0117; Graham's to-do, 15 December
 * 2026: "Wondrous item builder needs work", with the WONDROUS ITEMS section
 * and the Wondrous Item Creation Guide; his rulings: "I am happy with your
 * recommendations").
 *
 * WHAT WAS WRONG. The price was right and the item was not. The old builder
 * took an ability's adjustments as a free list beside its subject, so the two
 * could disagree, and only the price read the list:
 *
 *   - a +2 Fortitude item was priced as "all three saves" unless "oneSave"
 *     was also ticked (4,200 gp, not 2,000), and two saves could not be
 *     chosen at all;
 *   - an item bonus was priced one level dearer and applied as status;
 *   - a bonus to one skill action, one aspect of DB, part of a save or a
 *     situational stat was priced cheaper and applied to all of it;
 *   - "additional equal stat bonuses" were charged and never applied;
 *   - a class restriction and limited use were discounted and never enforced;
 *   - Resistance (n) — n damage types — took one type and did nothing;
 *   - a level off the table was clamped to 1 or 20.
 *
 * THE FIX IS ONE SOURCE OF TRUTH. A line says what the ability IS — which
 * saves, which type, which action, who may use it, how often — and both the
 * price (`lineAdjustments`) and the item (`lineAbilities`) are read from it.
 * An adjustment is never chosen; it follows.
 *
 * Graham's rulings (15 December 2026), as recommended:
 *   1 saves are ticked; the one-save / two-save reduction follows;
 *   2 the bonus type is chosen per line; the price and the bonus follow it;
 *   3 a narrow bonus applies only to its scope — automatically where the
 *     roll can tell (a named skill action, a save against a trait, a melee
 *     or ranged or spell attack), as a tick-box on the roll where it cannot;
 *   4 several equal stat bonuses on one line, +2 levels for each extra;
 *   5 a restriction names its class, race, feat or trait and is enforced;
 *   6 limited use: a uses-per-day counter and a Use that turns the bonus on
 *     for 1 minute;
 *   7 Resistance (n) takes n damage types and they work;
 *   8 a level off the table is refused, not clamped;
 *   9 bonuses to several skills are separate lines, priced separately;
 *  10 investment is the default, with "works without investment";
 *  11 a proper screen, and a built item can be edited.
 *
 * NO FOUNDRY: the harness drives every rule here.
 */

import { wondrousAbilityLevel } from "./wondrous.mjs";
import { itemLevelForPrice, WONDROUS_COST_TABLE } from "./magic-item-tables.mjs";

/** The ability scores, saves and damage types a line may name. */
export const BUILD_STATS = Object.freeze(["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"]);
export const BUILD_SAVES = Object.freeze(["fortitude", "reflex", "will"]);
export const ENERGY_TYPES = Object.freeze(["acid", "cold", "electricity", "fire", "sonic"]);
export const PHYSICAL_TYPES = Object.freeze(["bludgeoning", "piercing", "slashing"]);

/**
 * The parts of a save a roll can recognise by the trait of what is being
 * saved against (the core's conditional `traits` axis, as the Fear rune's
 * "+1 to saves against fear" uses). Anything else is described in words and
 * offered as a tick-box.
 */
export const SAVE_PART_TRAITS = Object.freeze([
  "fear", "poison", "disease", "mental", "emotion", "death", "curse", "visual", "auditory", "movement"
]);

/**
 * The aspects of DB an attack can recognise (the core's defence channel,
 * `defence-dc.mjs`: `attackModes` and `attackKinds`).
 */
export const DB_ASPECTS = Object.freeze({
  melee: Object.freeze({ label: "against melee attacks", attackModes: ["melee"] }),
  ranged: Object.freeze({ label: "against ranged attacks", attackModes: ["ranged"] }),
  spell: Object.freeze({ label: "against spell attacks", attackKinds: ["spell"] })
});

/** The bonus types a line may choose, and each kind's printed one. */
export const BONUS_TYPES = Object.freeze(["status", "item", "circumstance", "resistance", "luck", "untyped"]);
export const DEFAULT_TYPE = Object.freeze({
  saveBonus: "resistance", skillBonus: "status", dbBonus: "status", drBonus: "status", stat: "status"
});

/** Kinds whose bonus type is chosen (and priced). A stat is status only: no off-type rule is printed. */
export const TYPED_KINDS = Object.freeze(["saveBonus", "skillBonus", "dbBonus", "drBonus"]);

/** The highest value each kind's table row reaches (Resistance (n): the number of types). */
export const MAX_VALUE = Object.freeze({
  stat: 4, skillBonus: 5, saveBonus: 5, dbBonus: 3, drBonus: 4, baseDR: 5,
  energyResistance: 5, physicalResistance: 3, spellAdder: 5, spell: 19
});

/** One limited-use activation lasts 1 minute (ruling 6). */
export const ACTIVATION_SECONDS = 60;

const clean = (v) => String(v ?? "").trim();
const lower = (v) => clean(v).toLowerCase();
const list = (v) => (Array.isArray(v) ? v : []).map(lower).filter(Boolean);
const int = (v) => Math.trunc(Number(v) || 0);
const uniq = (a) => [...new Set(a)];

/**
 * A line, tidied. Anything the kind does not use is dropped, so a stored
 * build reads back as exactly what was chosen.
 */
export function normaliseLine(raw = {}) {
  const kind = clean(raw.kind);
  const line = { kind };
  const usesPerDay = Math.max(0, int(raw.usesPerDay));
  const restriction = raw.restriction && typeof raw.restriction === "object"
    ? { kind: lower(raw.restriction.kind), value: clean(raw.restriction.value) } : { kind: "", value: "" };
  if (!["class", "race", "feat", "trait"].includes(restriction.kind) || !restriction.value) {
    restriction.kind = ""; restriction.value = "";
  }
  switch (kind) {
    case "stat":
      line.value = int(raw.value);
      line.stats = uniq(list(raw.stats).filter((s) => BUILD_STATS.includes(s)));
      line.situational = clean(raw.situational);
      break;
    case "skillBonus":
      line.value = int(raw.value);
      line.skill = lower(raw.skill);
      // ACTION KEYS KEEP THEIR CASE (found live, 15 December): "recallKnowledge"
      // lower-cased no longer matched its own tick-box, so the screen dropped it
      // on the next redraw. The roll compares them lower-cased either way.
      line.actions = uniq((Array.isArray(raw.actions) ? raw.actions : []).map(clean).filter(Boolean));
      line.bonusType = BONUS_TYPES.includes(lower(raw.bonusType)) ? lower(raw.bonusType) : DEFAULT_TYPE.skillBonus;
      break;
    case "saveBonus":
      line.value = int(raw.value);
      line.saves = uniq(list(raw.saves).filter((s) => BUILD_SAVES.includes(s)));
      line.parts = uniq(list(raw.parts).filter((p) => SAVE_PART_TRAITS.includes(p)));
      line.partNote = clean(raw.partNote);
      line.bonusType = BONUS_TYPES.includes(lower(raw.bonusType)) ? lower(raw.bonusType) : DEFAULT_TYPE.saveBonus;
      break;
    case "dbBonus":
      line.value = int(raw.value);
      line.aspects = uniq(list(raw.aspects).filter((a) => a in DB_ASPECTS));
      line.bonusType = BONUS_TYPES.includes(lower(raw.bonusType)) ? lower(raw.bonusType) : DEFAULT_TYPE.dbBonus;
      break;
    case "drBonus":
      line.value = int(raw.value);
      line.bonusType = BONUS_TYPES.includes(lower(raw.bonusType)) ? lower(raw.bonusType) : DEFAULT_TYPE.drBonus;
      break;
    case "baseDR":
    case "spellAdder":
      line.value = int(raw.value);
      break;
    case "energyResistance":
    case "physicalResistance": {
      const allowed = kind === "energyResistance" ? ENERGY_TYPES : PHYSICAL_TYPES;
      line.types = uniq(list(raw.types).filter((t) => allowed.includes(t)));
      // RESISTANCE (n) IS n TYPES (ruling 7): the value is the count.
      line.value = line.types.length;
      break;
    }
    case "spell":
      line.spell = clean(raw.spell);
      line.value = Math.max(0, int(raw.value));
      line.frequency = ["daily", "thrice", "atWill", "constant"].includes(clean(raw.frequency)) ? clean(raw.frequency) : "daily";
      break;
    default:
      break;
  }
  // "Unless it is a spell": a spell's frequency is its own pricing.
  line.usesPerDay = kind === "spell" ? 0 : usesPerDay;
  line.restriction = restriction;
  return line;
}

/**
 * The chapter's adjustments, FOLLOWING FROM WHAT THE LINE IS. The keys are
 * wondrous.mjs's, so the arithmetic stays in one place.
 */
export function lineAdjustments(raw = {}) {
  const line = normaliseLine(raw);
  const out = [];
  switch (line.kind) {
    case "stat":
      // "You may apply additional, equal value stat bonuses to the item by
      // increasing its level by 2" — for EACH extra score (ruling 4).
      for (let i = 1; i < line.stats.length; i += 1) out.push("extraEqualStat");
      if (line.situational) out.push("situationalStat");
      break;
    case "skillBonus":
      if (line.actions.length === 1) out.push("oneSkillAction");
      else if (line.actions.length > 1) out.push("someSkillActions");
      if (line.bonusType !== "status") out.push("offTypeSkill");
      break;
    case "saveBonus":
      if (line.saves.length === 1) out.push("oneSave");
      else if (line.saves.length === 2) out.push("twoSaves");
      if (line.parts.length + (line.partNote ? 1 : 0) === 1) out.push("onePartOfSave");
      else if (line.parts.length + (line.partNote ? 1 : 0) > 1) out.push("somePartsOfSave");
      if (line.bonusType !== "resistance") out.push("offTypeSave");
      break;
    case "dbBonus":
      if (line.aspects.length) out.push("specificDBAspect");
      if (line.bonusType !== "status") out.push("offTypeDB");
      break;
    case "drBonus":
      if (line.bonusType !== "status") out.push("offTypeDR");
      break;
    default:
      break;
  }
  if (line.usesPerDay > 0 && line.kind !== "spell") out.push("limitedUse");
  if (line.restriction.kind) out.push("prerequisites");
  return out;
}

/**
 * What a line still lacks before it can be priced or built. Each is said in
 * words, so the screen can show it beside the line.
 */
function lineProblems(raw = {}) {
  const line = normaliseLine(raw);
  const p = [];
  if (!line.kind) return p;
  const max = MAX_VALUE[line.kind];
  if (line.kind === "stat" && !line.stats.length) p.push("choose at least one ability score");
  if (line.kind === "skillBonus" && !line.skill) p.push("choose the skill");
  if (line.kind === "saveBonus" && !line.saves.length) p.push("tick at least one save");
  if ((line.kind === "energyResistance" || line.kind === "physicalResistance") && !line.types.length) p.push("tick at least one damage type");
  if (line.kind === "spell" && !line.spell) p.push("choose the spell");
  if (line.kind !== "spell" && line.kind !== "energyResistance" && line.kind !== "physicalResistance" && line.value < 1) p.push("the bonus must be at least +1");
  if (max !== undefined && line.value > max) p.push(`the table goes no higher than ${max}`);
  return p;
}

/**
 * One line priced: `{ level, price, base, applied, problems, offTable }`.
 * OFF THE TABLE IS REFUSED (ruling 8): no price, and a problem saying so.
 */
function priceLine(raw = {}) {
  const line = normaliseLine(raw);
  const own = lineProblems(line);
  if (own.length) return { level: 0, price: 0, base: 0, applied: [], problems: own, offTable: false, line };
  const priced = wondrousAbilityLevel({
    kind: line.kind, value: line.value, adjustments: lineAdjustments(line),
    frequency: line.kind === "spell" ? line.frequency : ""
  });
  return { ...priced, line };
}

/**
 * The whole item: `{ lines, price, level, problems, buildable }`. The level
 * is the highest table price not above the total ("always round down");
 * nothing is buildable while any line is unpriceable.
 */
export function priceBuild(lines = []) {
  const priced = (lines ?? []).filter((l) => clean(l?.kind)).map((l) => priceLine(l));
  const problems = priced.flatMap((p, i) => p.problems.map((text) => `Ability ${i + 1}: ${text}`));
  if (!priced.length) problems.push("A wondrous item needs at least one ability.");
  const price = priced.reduce((sum, p) => sum + (p.price || 0), 0);
  const level = itemLevelForPrice("wondrous", price);
  if (price > WONDROUS_COST_TABLE[WONDROUS_COST_TABLE.length - 1]) {
    problems.push(`The total, ${price} gp, is above the table's top row (500,000 gp, level 20); the book gives no higher level.`);
  }
  return { lines: priced, price, level, problems, buildable: problems.length === 0 };
}

/** The gates a line carries onto every ability it becomes. */
function gatesOf(line) {
  const g = {};
  const r = line.restriction;
  if (r.kind === "class") g.requiresClass = [lower(r.value)];
  if (r.kind === "race") g.requiresRace = lower(r.value);
  if (r.kind === "feat") g.requiresFeat = r.value;
  if (r.kind === "trait") g.requiresTrait = lower(r.value);
  if (line.usesPerDay > 0) g.usesPerDay = line.usesPerDay;
  return g;
}

const cap = (s) => String(s ?? "").charAt(0).toUpperCase() + String(s ?? "").slice(1);

/**
 * WHAT THE ITEM DOES: the line as the abilities wondrous-effects.mjs reads.
 * A narrow bonus becomes a `conditional` (a roll's tick-box, pre-ticked when
 * the roll proves its scope) or a `defenceRow` (the core's per-attack DB);
 * never a pooled bonus to the whole of it.
 *
 * @param {object} raw a line
 * @param {string} label the item's name
 * @param {(key: string) => string} [actionName] a skill action's printed name
 */
function lineAbilities(raw = {}, label = "Custom item", actionName = (k) => k) {
  const line = normaliseLine(raw);
  const gates = gatesOf(line);
  const base = { label, ...gates };
  switch (line.kind) {
    case "stat":
      if (line.situational) {
        return line.stats.map((stat) => ({
          ...base, kind: "stat", stat, value: line.value, bonusType: "status",
          conditional: {
            when: { checkTypes: ["attribute"], subjects: [stat] }, auto: false,
            label: `${label} — ${cap(stat)} (${line.situational})`,
            text: `+${line.value} status to ${cap(stat)}: ${line.situational}.`
          }
        }));
      }
      return line.stats.map((stat) => ({
        ...base, kind: "stat", stat, value: line.value, bonusType: "status", target: `system.attributes.${stat}`
      }));
    case "skillBonus":
      if (line.actions.length) {
        const names = line.actions.map(actionName);
        return [{
          ...base, kind: "skillBonus", skill: line.skill, value: line.value, bonusType: line.bonusType,
          conditional: {
            when: { checkTypes: ["skill"], subjects: [line.skill], actions: line.actions }, auto: true,
            label: `${label} — ${names.join(", ")}`,
            text: `+${line.value} ${line.bonusType} to ${names.join(" and ")} (${cap(line.skill)}).`
          }
        }];
      }
      return [{ ...base, kind: "skillBonus", skill: line.skill, value: line.value, bonusType: line.bonusType, target: `system.skills.${line.skill}` }];
    case "saveBonus": {
      const scoped = line.parts.length || line.partNote;
      if (scoped) {
        const against = [...line.parts, ...(line.partNote ? [line.partNote] : [])].join(", ");
        return [{
          ...base, kind: "saveBonus", saves: line.saves, value: line.value, bonusType: line.bonusType,
          conditional: {
            // A save against a trait the roll knows is matched by the roll; a
            // described part only the table can judge, so it is offered unticked.
            when: { checkTypes: ["save"], subjects: line.saves, ...(line.parts.length && !line.partNote ? { traits: line.parts } : {}) },
            auto: Boolean(line.parts.length && !line.partNote),
            label: `${label} — saves against ${against}`,
            text: `+${line.value} ${line.bonusType} to ${line.saves.map(cap).join(", ")} saves against ${against}.`
          }
        }];
      }
      return [{
        ...base, kind: "saveBonus", saves: line.saves, save: line.saves.length === 3 ? "all" : line.saves.join(", "),
        value: line.value, bonusType: line.bonusType, target: "system.combat.saves"
      }];
    }
    case "dbBonus":
      if (line.aspects.length) {
        const rows = line.aspects.map((a) => ({
          // The core's per-attack DB row (combat/defence-dc.mjs): scoped under
          // `when`, a spell row by its attack kind against any attacker.
          dc: "defence", value: line.value, type: line.bonusType,
          when: {
            ...(DB_ASPECTS[a].attackModes ? { attackModes: DB_ASPECTS[a].attackModes } : {}),
            ...(DB_ASPECTS[a].attackKinds ? { attackKinds: DB_ASPECTS[a].attackKinds, anyAttacker: true } : {})
          },
          label: `${label} — ${DB_ASPECTS[a].label}`
        }));
        return [{ ...base, kind: "dbBonus", value: line.value, bonusType: line.bonusType, aspects: line.aspects, defenceRows: rows }];
      }
      return [{ ...base, kind: "dbBonus", value: line.value, bonusType: line.bonusType, target: "system.combat.defence" }];
    case "drBonus":
      return [{ ...base, kind: "drBonus", value: line.value, bonusType: line.bonusType, target: "system.combat.dr" }];
    case "baseDR":
      return [{ ...base, kind: "baseDR", value: line.value }];
    case "energyResistance":
    case "physicalResistance":
      return line.types.map((type) => ({ ...base, kind: "resistance", damageType: type, value: type }));
    case "spell":
      return line.spell ? [{ ...base, kind: "spell", spell: line.spell, value: line.value, frequency: line.frequency }] : [];
    case "spellAdder":
      return [{ ...base, kind: "spellAdder", value: line.value }];
    default:
      return [];
  }
}

/** Every line's abilities, in order, for the item's flag. */
function buildAbilities(lines = [], label = "Custom item", actionName) {
  return (lines ?? []).filter((l) => clean(l?.kind)).flatMap((l) => lineAbilities(l, label, actionName));
}

/** A line in words, for the chat card and the item's description. */
export function describeLine(raw = {}, actionName = (k) => k) {
  const line = normaliseLine(raw);
  const plus = `+${line.value}`;
  const who = line.restriction.kind ? ` (${line.restriction.kind}: ${line.restriction.value})` : "";
  const often = line.usesPerDay ? `, ${line.usesPerDay}/day for 1 minute` : "";
  switch (line.kind) {
    case "stat": return `${plus} status to ${line.stats.map(cap).join(" and ")}${line.situational ? ` (${line.situational})` : ""}${often}${who}`;
    case "skillBonus": return `${plus} ${line.bonusType} to ${cap(line.skill)}${line.actions.length ? ` (${line.actions.map(actionName).join(", ")} only)` : ""}${often}${who}`;
    case "saveBonus": {
      const parts = [...line.parts, ...(line.partNote ? [line.partNote] : [])];
      return `${plus} ${line.bonusType} to ${line.saves.length === 3 ? "all saves" : `${line.saves.map(cap).join(" and ")} saves`}${parts.length ? ` against ${parts.join(", ")}` : ""}${often}${who}`;
    }
    case "dbBonus": return `${plus} ${line.bonusType} to DB${line.aspects.length ? ` ${line.aspects.map((a) => DB_ASPECTS[a].label).join(", ")}` : ""}${often}${who}`;
    case "drBonus": return `${plus} ${line.bonusType} to DR${often}${who}`;
    case "baseDR": return `Base DR ${line.value}${often}${who}`;
    case "energyResistance": return `Energy resistance (${line.value}): ${line.types.join(", ")}${often}${who}`;
    case "physicalResistance": return `Physical resistance (${line.value}): ${line.types.join(", ")}${often}${who}`;
    case "spell": return `${line.spell} (PP ${line.value}), ${{ daily: "1/day", thrice: "3/day", atWill: "at will", constant: "constant" }[line.frequency]}${who}`;
    case "spellAdder": return `Spell Adder +${line.value}${often}${who}`;
    default: return "";
  }
}

const escHtml = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** The item's description: Usage, investment, each ability in words, then the author's text. */
function composedDescription({ usage = "", description = "", lines = [], noInvestment = false, carried = false } = {}, actionName) {
  // CARRIED (3.721.76, R-0138): need not be worn or held.
  const how = noInvestment ? (carried ? "Works without investment, carried" : "Works without investment")
    : (carried ? "Invested (carried; need not be worn)" : "Invested");
  const head = [
    usage ? `<p><strong>Usage</strong> ${escHtml(usage)}</p>` : "",
    `<p><strong>${how}</strong></p>`,
    `<ul>${lines.map((l) => `<li>${escHtml(describeLine(l, actionName))}</li>`).join("")}</ul>`
  ].join("");
  return `${head}${description ? `<hr>${description}` : ""}`;
}

/**
 * THE ITEM A BUILD PRODUCES, as the fields that change on an edit too —
 * so building and editing are one function and cannot drift apart.
 */
export function builtWondrousFields(build = {}, actionName) {
  const name = clean(build.name) || "Wondrous Item";
  const lines = (build.lines ?? []).map((l) => normaliseLine(l)).filter((l) => l.kind);
  const priced = priceBuild(lines);
  const noInvestment = Boolean(build.noInvestment);
  const carried = Boolean(build.carried);
  return {
    name,
    priced,
    system: {
      price: priced.price,
      itemLevel: priced.level,
      slot: clean(build.slot),
      weight: Math.max(0, Number(build.weight) || 0),
      // The gear item has no Usage field: the description carries it, with
      // the abilities in words, above whatever was written (the build keeps
      // the raw text for editing).
      description: composedDescription({ usage: clean(build.usage), description: String(build.description ?? ""), lines, noInvestment, carried }, actionName),
      traits: noInvestment ? "" : "Invested"
    },
    wondrous: {
      base: name, tier: "", custom: true, noInvestment, carried,
      abilities: buildAbilities(lines, name, actionName),
      // The build itself, so the item can be opened and edited (ruling 11).
      build: { name, slot: clean(build.slot), weight: Math.max(0, Number(build.weight) || 0), usage: clean(build.usage), description: String(build.description ?? ""), noInvestment, carried, lines }
    }
  };
}
