/**
 * THE LEVELS AN ALCHEMICAL ITEM CAN BE MADE AT (3.721.38, R-0096).
 *
 * Graham, 10 December 2026: "When adding an alchemical item, the sheet only
 * allows me to add the base level one. This can be amended afterwards but
 * that does allow the item to be bought at its actual cost." A Health elixir
 * is level 1 and heals 1d6+2; "for every additional 2 levels of the elixir,
 * the amount healed increases by 1d6+2". Ruled the same day: ask the level
 * when the item is added, on the character sheet and the party sheet, and
 * charge that level's price when it is bought.
 *
 * The ladder itself was already here, behind "Craft at Level" (3.249.0,
 * 3.577.0). This file lifts its choices out of that dialog so that adding an
 * item and re-crafting one offer exactly the same list, with the same
 * prices, and so the harness can read the list without a browser.
 *
 * Every item works on plain data as well as a document, because on add the
 * item does not exist yet.
 */

import { bombAt, scalingAt, alchemicalPrice, ALCHEMICAL_COST_TABLE } from "./alchemical.mjs";
import { alchemicalEffectOf, alchemicalLevelSummary, speedPlans } from "./elixirs.mjs";

const SYSTEM_ID = "trg-prime";

function alchemicalOf(item) {
  return item?.flags?.[SYSTEM_ID]?.alchemical ?? null;
}

/** The level the chapter makes it at, and the lowest it can be. */
export function alchemicalBaseLevel(item) {
  const alchemical = alchemicalOf(item);
  return Number(alchemical?.baseLevel ?? item?.system?.itemLevel ?? 1);
}

/**
 * Should adding it ask for a level? Only an item that prints a "Higher
 * Level" ladder: the same items that carry the sheet's Craft at Level
 * button. An item with no ladder has only one level to be bought at.
 */
export function asksLevelOnAdd(item) {
  return item?.type === "consumable" && Boolean(alchemicalOf(item)?.scaling);
}

/** Is this the Speed elixir, whose extra levels buy a choice of bonus and duration? */
function isSpeed(item) {
  return alchemicalEffectOf(item)?.plan === "speed";
}

/**
 * Every level on offer, cheapest first.
 *
 * @returns {{value: string, level: number, price: number|null, label: string,
 *   plan: {bonus: number, duration: string}|null}[]}
 */
export function alchemicalLevelChoices(item) {
  const alchemical = alchemicalOf(item);
  if (!alchemical) return [];
  const baseLevel = alchemicalBaseLevel(item);
  if (isSpeed(item)) {
    return speedPlans(baseLevel).map((plan) => ({
      value: `${plan.level}|${plan.bonus}|${plan.duration}`,
      level: plan.level,
      price: alchemicalPrice(plan.level),
      plan: { bonus: plan.bonus, duration: String(plan.duration) },
      label: `Level ${plan.level} — ${alchemicalPrice(plan.level)} gp — +${plan.bonus} ft for ${plan.duration}`
    }));
  }
  const effectBlock = alchemicalEffectOf(item);
  const all = ALCHEMICAL_COST_TABLE
    .map((price, index) => index + 1)
    .filter((level) => level >= baseLevel)
    .map((level) => {
      const bomb = alchemical.bomb ? bombAt(item, level) : null;
      const other = scalingAt(item, level);
      const effect = bomb
        ? `${bomb.damage} ${bomb.damageType}${String(bomb.splash) !== "0" ? `, splash ${bomb.splash}` : ""}`
        : (effectBlock ? alchemicalLevelSummary(item, level) : "") || other?.summary || "as printed";
      // WHAT THE LEVEL DOES, IN FULL, for telling one level from the next.
      // A bomb's label shows its damage and splash; its recurring damage
      // and bleed count too.
      const does = bomb
        ? JSON.stringify([bomb.damage, bomb.persistent, bomb.splash, bomb.bleed])
        : effect;
      return {
        value: String(level),
        level,
        price: alchemicalPrice(level),
        plan: null,
        does,
        label: `Level ${level} — ${alchemicalPrice(level)} gp — ${effect}`
      };
    });
  return improvingLevels(all, Number(item?.system?.itemLevel ?? baseLevel)).map(({ does, ...choice }) => choice);
}

/**
 * ONLY THE LEVELS THAT IMPROVE IT (3.721.38, Graham, 10 December 2026:
 * "only list the levels that improve the item"). A Health elixir heals
 * 1d6+2 at level 1 and level 2 alike, so level 2 was 50 gp for nothing.
 * The list now keeps the base level and each level whose effect differs
 * from the level below: Health 1, 3, 5 … 19; a bomb 1, 4, 7 …; Leaping
 * Juice, which improves every level, all of them.
 *
 * Two exceptions keep a level the rule would drop:
 *   - the level the item is already at, so Craft at Level opens on it even
 *     if an earlier version made it at a level that buys nothing;
 *   - an item whose effect this cannot read at any level ("as printed"
 *     throughout) keeps every level, since there is no telling which
 *     improve it and refusing a level the chapter allows would be worse.
 */
export function improvingLevels(all = [], keepLevel = null) {
  if (!all.length) return [];
  if (all.every((choice) => choice.does === all[0].does)) return all;
  return all.filter((choice, index) => index === 0
    || choice.does !== all[index - 1].does
    || choice.level === keepLevel);
}

/** The choice that matches what the item is now, so the list opens on it. */
export function currentAlchemicalChoice(item) {
  const choices = alchemicalLevelChoices(item);
  const level = Number(item?.system?.itemLevel ?? alchemicalBaseLevel(item));
  const plan = alchemicalOf(item)?.plan ?? null;
  return choices.find((choice) => choice.level === level
    && (!choice.plan || !plan || (choice.plan.bonus === plan.bonus && choice.plan.duration === plan.duration)))
    ?? choices[0] ?? null;
}

/** A chosen value read back into its choice, or null if it is not one on offer. */
export function alchemicalChoiceFor(item, value) {
  return alchemicalLevelChoices(item).find((choice) => choice.value === String(value ?? "")) ?? null;
}

/**
 * THE LEVEL IN THE NAME (3.721.39, R-0097). Graham, 10 December 2026: "if an
 * item is created at a higher level this needs to be represented in brackets
 * in the item name so Health (3), Health (5) etc. Otherwise how does the
 * player know which is which." Ruled the same day: the base level keeps the
 * plain name.
 *
 * Speed's extra levels buy a choice, so two Speeds can share a level (level 6
 * is +5 ft for 1 hour, or +10 ft for 1 minute); its name carries the plan.
 */
const LEVEL_SUFFIX = /\s\(\d+(?::[^)]*)?\)$/;

/** The name with any level bracket this system added taken off. */
export function plainAlchemicalName(name) {
  return String(name ?? "").replace(LEVEL_SUFFIX, "");
}

/** What an alchemical item is called at a level: "Health", "Health (3)". */
export function alchemicalLevelName(item, level = null, plan = null) {
  const base = alchemicalBaseLevel(item);
  const at = Number(level ?? item?.system?.itemLevel ?? base);
  const plain = plainAlchemicalName(item?.name);
  if (!(at > base)) return plain;
  const chosen = plan ?? (isSpeed(item) ? alchemicalOf(item)?.plan ?? null : null);
  return chosen ? `${plain} (${at}: +${chosen.bonus} ft, ${chosen.duration})` : `${plain} (${at})`;
}

/**
 * The fields a choice changes: level, price and, for Speed, the plan. The
 * same three Craft at Level has always written, and, given the item, its
 * name (3.721.39).
 */
export function alchemicalLevelUpdate(choice, item = null) {
  if (!choice) return null;
  return {
    "system.itemLevel": choice.level,
    "system.price": choice.price,
    ...(choice.plan ? { [`flags.${SYSTEM_ID}.alchemical.plan`]: { ...choice.plan } } : {}),
    ...(item ? { name: alchemicalLevelName(item, choice.level, choice.plan) } : {})
  };
}

/**
 * MIGRATE WORLD (3.721.39, R-0097): an item already made above its base
 * level, still carrying the compendium's plain name, takes its bracket.
 * Anything renamed by hand is left alone: only a name the compendium uses is
 * changed.
 *
 * @param {object} item an owned or world item
 * @param {Set<string>|string[]} plainNames the alchemical pack's item names
 * @returns {string|null} the new name, or null to leave it
 */
export function levelledNameFor(item, plainNames) {
  if (!asksLevelOnAdd(item)) return null;
  const names = plainNames instanceof Set ? plainNames : new Set(plainNames ?? []);
  if (!names.has(String(item?.name ?? ""))) return null;
  const wanted = alchemicalLevelName(item);
  return wanted === item.name ? null : wanted;
}

/**
 * COMPENDIUM REFRESH KEEPS THE LEVEL (3.721.39, R-0098). A levelled
 * alchemical item's level and price are what it was made at, not the
 * compendium's base figures; refreshing them reset Health (5) to level 1 and
 * 25 gp. True when the refresh should leave this field alone.
 */
export function refreshKeepsField(item, source, path) {
  if (path !== "itemLevel" && path !== "price") return false;
  if (!asksLevelOnAdd(item)) return false;
  const own = Number((item?._source ?? item)?.system?.itemLevel);
  const printed = Number((source?._source ?? source)?.system?.itemLevel);
  return Number.isFinite(own) && own !== printed;
}

/**
 * Item data about to be created, made at the chosen level. A copy: the data
 * handed in is left alone.
 */
export function withAlchemicalLevel(data, choice) {
  if (!choice) return data;
  const out = JSON.parse(JSON.stringify(data ?? {}));
  out.system = { ...(out.system ?? {}), itemLevel: choice.level, price: choice.price };
  // Its name says its level (3.721.39, R-0097).
  out.name = alchemicalLevelName(out, choice.level, choice.plan);
  if (choice.plan) {
    out.flags ??= {};
    out.flags[SYSTEM_ID] ??= {};
    out.flags[SYSTEM_ID].alchemical = { ...(out.flags[SYSTEM_ID].alchemical ?? {}), plan: { ...choice.plan } };
  }
  return out;
}
