/**
 * WHAT A REGISTERED RUNE DECLARES (3.626.0). Pure; no Foundry.
 *
 * The core's runes are table-coded by key — NUMERIC_RUNES, EVENT_RUNES,
 * RUNE_ACTIONS, DAMAGE_RUNES — because fifteen hand-typed runes are a
 * table. A companion module's runes (Pillars of Faith, Chapter 11: eight
 * for armour and shields, seven for weapons) cannot be rows the system
 * knows by name, so a registered rune carries `declares`: the same
 * mechanisms, as data, read here and handed to the places that already
 * apply them. The keys, each the shape of something the system does:
 *
 *   bonuses:      [{ target, type, value }]           flat typed bonuses while worn
 *   conditionals: [{ kind, value, type, label, scope, when, valueFrom? }]
 *                                                      scoped offers (conditionals.mjs)
 *   sense:        { category, modality, fixedFeet, name, finds }
 *                                                      a sense while worn (senses.mjs)
 *   strikeRider:  { dice|tiers[].dice, damageType, targetTypes?, onCritical?,
 *                   oncePerRound?, spendOn? }          secondary damage (strike-riders.mjs)
 *   ghostTouch:   true                                  strikes incorporeal creatures
 *   afterStrike:  { save, dc: "levelDC", onCritical?, oncePerRound?, targetTypes?,
 *                   outcomes: { critical, success, failure, fumble },
 *                   conditions?: { success: [{key, value, duration}], ... } }
 *                                                      a save the struck creature makes
 *   onCritical:   { text }                              a card line on a critical hit
 *   saveReroll:   { degrees, traits?, radius?, frequency, ally: true }
 *                                                      a reaction reroll (Intercession)
 *   onHealed:     { frequency, steps: [{ minPP, conditions }] }
 *                                                      relief after a Healing spell (Last Vigil)
 *   soulDrainReduce: { amount, potencyIII?, frequency }   Soul Ward
 *   action:       { key, label, apCost, frequency, effect: { name, duration, auras?,
 *                   conditionals?, bonuses? } }       an Activate button (Sanctuary)
 *   stabiliseAtZero: true                               Merciful
 *   healingRider: { … }                                 see magic/healing-riders.mjs
 *
 * A declaration a rune makes is read ONLY while the item counts
 * (`runesCountFor`): equipped, and not runed clothing under body armour.
 */

import { fieldToRunes } from "./rune-catalogue.mjs";
import { registeredRune } from "./module-api.mjs";
import { runeKindOf, runesCountFor } from "./rune-bearing.mjs";
import { roman } from "./runes.mjs";
import { runeUsageAllows, weaponUsage } from "./weapon-rune-usage.mjs";
import { runeFieldOf } from "./infused-runes.mjs";
import { materialOf } from "./item-quality.mjs";

const SYSTEM_ID = "trg-prime";

/**
 * The registered runes inscribed on one item, with their tier and the
 * tier's own row (dice, level, price) where the rune has a ladder.
 * @returns {Array<{key, name, tier, label, rune, row, declares}>}
 */
function declaredRunesOn(item) {
  const kind = runeKindOf(item);
  if (!kind) return [];
  const out = [];
  for (const chosen of fieldToRunes(kind, runeFieldOf(item))) {
    const rune = registeredRune(chosen.key);
    if (!rune) continue;
    // ON A WEAPON ITS USAGE LINE REFUSES, IT DECLARES NOTHING (3.673.0).
    if (kind === "weapon" && !runeUsageAllows(chosen.key, weaponUsage(item?.system)).ok) continue;
    const tier = Math.max(1, Math.floor(Number(chosen.tier) || 1));
    const row = Array.isArray(rune.tiers) ? (rune.tiers[tier - 1] ?? rune.tiers[rune.tiers.length - 1] ?? null) : null;
    out.push({
      key: rune.key, name: rune.name, tier,
      label: `${rune.name}${Array.isArray(rune.tiers) && rune.tiers.length > 1 ? ` ${roman(tier)}` : ""}`,
      rune, row, declares: rune.declares ?? {}
    });
  }
  // A MODULE MATERIAL'S DECLARATIONS (3.688.0; Eldritch Arts Block 9a, H20):
  // Bloodglass armour's "+1-item bonus to saving throws against effects with
  // the essence trait", Tairneach's critical electricity — the same vocabulary
  // as a rune's, read by the same readers, while the item counts. Only a
  // material that declares something; the core's own materials declare
  // nothing and are read where they always were (item-quality.mjs).
  //
  // BY ITEM TYPE (3.688.0): a material's bonus is often printed for one kind
  // of item ("Bloodglass armour …", "Tairneach weapons …"), so `declaresByType`
  // ({ weapon, armour, shield }) is read for the item's own type, in place of
  // `declares`, when it names that type.
  const material = materialOf(item?.system?.material);
  const byType = material?.declaresByType && typeof material.declaresByType === "object" ? material.declaresByType[item?.type] : undefined;
  const declares = byType !== undefined ? byType : material?.declares;
  if (declares && typeof declares === "object" && Object.keys(declares).length) {
    out.push({ key: `material:${material.key ?? item.system.material}`, name: material.label, tier: 1, label: material.label, rune: null, row: null, declares });
  }
  return out;
}

/** The same, only for an item that counts right now. */
export function activeDeclaredRunesOn(item, items = []) {
  return runesCountFor(item, items) ? declaredRunesOn(item) : [];
}

/** Every active declared rune across an actor's items, each with its item. */
function activeDeclaredRunes(items = []) {
  const out = [];
  for (const item of items ?? []) {
    for (const entry of activeDeclaredRunesOn(item, items)) out.push({ ...entry, item });
  }
  return out;
}

/** The item's potency tier (the numeral written), for Soul Ward's "Potency III or greater". */
function potencyTierOf(item) {
  const kind = runeKindOf(item);
  if (!kind) return 0;
  return fieldToRunes(kind, runeFieldOf(item)).find((r) => r.key === "potency")?.tier ?? 0;
}

/**
 * The strike-rider spec a weapon's registered runes declare, in the
 * shape strike-riders.mjs normalises — the dice from the tier's row when
 * the rune has a ladder (Requiem I/II/III), bound to this weapon by name
 * and keyed by rune and item so the once-per-round marker is the
 * weapon's own.
 */
export function runeStrikeRiderSpecs(weapon) {
  const out = [];
  for (const entry of declaredRunesOn(weapon)) {
    const raw = entry.declares?.strikeRider;
    if (!raw || typeof raw !== "object") continue;
    const dice = String(entry.row?.dice ?? raw.dice ?? "").trim();
    if (!dice) continue;
    out.push({
      ...raw,
      dice,
      label: raw.label ?? entry.label,
      weaponNames: [String(weapon?.name ?? "")],
      id: `rune:${entry.key}:${weapon?.id ?? weapon?._id ?? ""}`
    });
  }
  return out;
}

/** Does a weapon's registered rune let it strike incorporeal creatures? */
export function runeGhostTouch(weapon) {
  return declaredRunesOn(weapon).some((e) => e.declares?.ghostTouch === true);
}

/** The after-strike saves a weapon's runes declare. */
export function runeAfterStrikes(weapon) {
  return declaredRunesOn(weapon)
    .filter((e) => e.declares?.afterStrike && typeof e.declares.afterStrike === "object")
    .map((e) => ({ key: e.key, label: e.label, ...e.declares.afterStrike }));
}

/** The critical-hit card lines a weapon's runes declare. */
export function runeCriticalLines(weapon) {
  return declaredRunesOn(weapon)
    .filter((e) => typeof e.declares?.onCritical?.text === "string" && e.declares.onCritical.text.trim())
    .map((e) => `${e.label}: ${e.declares.onCritical.text.trim()}`);
}

/**
 * A DECLARED ROW'S VALUE BY THE RUNE'S TIER (3.673.0, C12; Inner Tempest's
 * Centred I–III: "You gain an item bonus to Refocus (Mental Focus) checks
 * based upon the level of the rune … The bonus is +1 / +2 / +3"). A bonus or
 * conditional declaring `value: [1, 2, 3]` takes the inscribed tier's number,
 * the last one for a tier beyond the list. Any other row is returned as it
 * came. Pure.
 */
export function tierValued(row, tier = 1) {
  if (!row || typeof row !== "object" || !Array.isArray(row.value)) return row;
  if (!row.value.length) return { ...row, value: 0 };
  const at = Math.min(Math.max(1, Math.floor(Number(tier) || 1)), row.value.length) - 1;
  return { ...row, value: row.value[at] };
}

/** The typed bonuses and scoped conditionals an active rune-bearer's runes declare. */
export function runeDeclaredBonuses(item, items = []) {
  const bonuses = [];
  const conditionals = [];
  // THE WEARER'S CLASS (3.673.0, C3): "+2 … increases to +3 if you are a
  // Disciple or Mystic". See `classValued`.
  const classes = classNamesOf(items);
  for (const entry of activeDeclaredRunesOn(item, items)) {
    const source = `${item?.name ?? "item"} (${entry.label})`;
    for (const raw of Array.isArray(entry.declares?.bonuses) ? entry.declares.bonuses : []) {
      const b = classValued(tierValued(raw, entry.tier), classes);
      if (!b?.target) continue;
      bonuses.push({ target: String(b.target), entry: { type: String(b.type ?? "item"), value: Number(b.value) || 0, source, label: source } });
    }
    for (const raw of Array.isArray(entry.declares?.conditionals) ? entry.declares.conditionals : []) {
      const c = classValued(tierValued(raw, entry.tier), classes);
      if (!c || typeof c !== "object") continue;
      conditionals.push({ ...c, label: c.label ? `${source} — ${c.label}` : source });
    }
  }
  return { bonuses, conditionals };
}

/** The senses an actor's active runes grant: [{ sense, source }]. */
export function runeSenses(items = []) {
  return activeDeclaredRunes(items)
    .filter((e) => e.declares?.sense && typeof e.declares.sense === "object")
    .map((e) => ({ sense: { name: e.name, ...e.declares.sense }, source: `${e.item?.name ?? ""} (${e.label})` }));
}

/**
 * A rune's use markers, kept on the ITEM: `flags.trg-prime.runeUsedToday`
 * ({ key: true }, cleared by daily preparation beside the wondrous
 * items' marker) and `flags.trg-prime.runeUsedAt` ({ key: world seconds }
 * for "1/minute" and "once per round" clocks).
 */
export const RUNE_USED_TODAY_FLAG = "runeUsedToday";
const RUNE_USED_AT_FLAG = "runeUsedAt";

// 1/HOUR (3.721.64, R-0125; Graham's ruling of 16 Dec 2026, "Core seam"): Dreams &
// Shadows' Chapter 9 prints seventeen. Before this, an unknown frequency read as
// unlimited; it is now refused (see `runeFrequencyAllows`).
const FREQUENCY_SECONDS = Object.freeze({ minute: 60, "1/minute": 60, round: 6, "1/round": 6, hour: 3600, "1/hour": 3600 });
const isDaily = (f) => ["daily", "1/day", "day"].includes(String(f ?? "daily").trim().toLowerCase());
const isAtWill = (f) => ["atwill", "at will", ""].includes(String(f ?? "").trim().toLowerCase());

/**
 * May a rune with this frequency fire now?
 * @param {{usedToday?: object, usedAt?: object}} markers the item's two maps
 */
export function runeFrequencyAllows(markers, key, frequency, now = 0) {
  if (isAtWill(frequency)) return true;
  if (isDaily(frequency)) return !markers?.usedToday?.[key];
  const span = FREQUENCY_SECONDS[String(frequency ?? "").trim().toLowerCase()];
  // AN UNKNOWN FREQUENCY IS REFUSED (3.721.64, R-0125), not run without limit.
  if (!span) return false;
  const stamp = markers?.usedAt?.[key];
  if (stamp === undefined || stamp === null) return true;
  return Number(now) - Number(stamp) >= span;
}

/** The flag updates that record a rune firing now, keyed by flag name. */
export function runeUseUpdates(markers, key, frequency, now = 0) {
  if (isAtWill(frequency)) return {};
  if (isDaily(frequency)) return { [RUNE_USED_TODAY_FLAG]: { ...(markers?.usedToday ?? {}), [key]: true } };
  if (!FREQUENCY_SECONDS[String(frequency ?? "").trim().toLowerCase()]) return {};
  return { [RUNE_USED_AT_FLAG]: { ...(markers?.usedAt ?? {}), [key]: Number(now) || 0 } };
}

/** The two maps off an item. */
export function runeMarkersOf(item) {
  return {
    usedToday: item?.flags?.["trg-prime"]?.[RUNE_USED_TODAY_FLAG] ?? {},
    usedAt: item?.flags?.["trg-prime"]?.[RUNE_USED_AT_FLAG] ?? {}
  };
}

/* ───────────── After-strike saves (Banishing, Soulchain) ───────────── */

const DEGREE_ORDER = Object.freeze(["heroic", "critical", "success", "partial", "failure", "fumble", "blunder"]);
const LADDER_FALLBACK = Object.freeze({ heroic: "critical", partial: "failure", blunder: "fumble" });

/**
 * What an after-strike declaration says for a degree: the printed line and
 * the conditions to apply. A degree the ladder leaves blank reads its
 * neighbour (Heroic → Critical, Partial → Failure, Blunder → Fumble), the
 * reading every printed four-step ladder in the book takes.
 */
export function afterStrikeOutcome(spec, degree) {
  const key = String(degree ?? "").trim().toLowerCase();
  const pick = (table) => {
    if (!table || typeof table !== "object") return null;
    if (table[key] !== undefined) return table[key];
    const alt = LADDER_FALLBACK[key];
    return alt && table[alt] !== undefined ? table[alt] : null;
  };
  const text = pick(spec?.outcomes);
  const conditions = pick(spec?.conditions);
  return {
    degree: DEGREE_ORDER.includes(key) ? key : "failure",
    text: typeof text === "string" ? text : "",
    conditions: Array.isArray(conditions) ? conditions.filter((c) => c && typeof c === "object" && c.key) : []
  };
}

/** The marker key an after-strike uses in the actor's per-round map. */
export function afterStrikeMarkerKey(spec, weapon) {
  return `after:${spec?.key ?? ""}:${weapon?.id ?? weapon?._id ?? ""}`;
}

/** Does this after-strike fire on this hit? */
export function afterStrikeFires(spec, { critical = false, used = {}, marker = "", targetTypes = [], targetTraits = [] } = {}) {
  if (!spec) return false;
  if (spec.onCritical && !critical) return false;
  if (spec.oncePerRound && used?.[marker]) return false;
  const types = (spec.targetTypes ?? []).map((t) => String(t).toLowerCase());
  const traits = (spec.targetTraits ?? []).map((t) => String(t).toLowerCase());
  if (types.length || traits.length) {
    const have = new Set([...(targetTypes ?? []), ...(targetTraits ?? [])].map((t) => String(t).toLowerCase()));
    if (!types.some((t) => have.has(t)) && !traits.some((t) => have.has(t))) return false;
  }
  return true;
}

/* ───────────────────────── Merciful ───────────────────────── */

/** Does a weapon's rune offer to leave a felled creature Stable? */
export function runeStabilisesAtZero(weapon) {
  return declaredRunesOn(weapon).some((e) => e.declares?.stabiliseAtZero === true);
}

/**
 * Whether Merciful has anything to do with this damage result: the blow
 * took a creature that uses the Dying rules to 0 HP or killed it outright
 * through excess. A knock-out (Subdual) and a creature with no Death
 * State are the rune's own exclusions.
 */
export function mercifulApplies(resultCase, { noDeathState = false } = {}) {
  if (noDeathState) return false;
  return ["reached-zero", "dropped-below-zero", "massive-damage-death", "already-dying-escalated", "already-dying-dead"].includes(String(resultCase ?? ""));
}

/* ───────────────── Save rerolls from items (Intercession, a talisman) ───────────────── */

/**
 * The save-reroll an ITEM offers (3.626.0): a registered shield rune that
 * declares one (Pillars of Faith's Intercession — "An ally within 10 feet
 * fails a saving throw against Fear, possession or an effect with the
 * Soul trait … may reroll"), or a consumable carrying
 * `flags.trg-prime.consumable.saveReroll` (Soulguard Talisman — "You fail
 * a saving throw against possession, Soul Drain or an effect with the
 * Soul trait. Break the talisman. You reroll"). Normalised to one shape.
 *
 * @returns {Array<{source: "rune"|"consumable", key, label, degrees, traits, radius, ally, frequency, destroy}>}
 */
export function itemSaveRerolls(item, items = []) {
  const out = [];
  const norm = (raw, base) => {
    if (!raw || typeof raw !== "object") return null;
    const degrees = (Array.isArray(raw.degrees) ? raw.degrees : ["partial", "failure", "fumble", "blunder"]).map((d) => String(d).toLowerCase());
    return {
      ...base,
      degrees,
      traits: (Array.isArray(raw.traits) ? raw.traits : []).map((t) => String(t).toLowerCase()),
      radius: Math.max(0, Number(raw.radius) || 0),
      ally: raw.ally === true,
      frequency: String(raw.frequency ?? "daily"),
      destroy: raw.destroy === true,
      bonus: Math.max(0, Math.trunc(Number(raw.bonus) || 0))
    };
  };
  for (const entry of activeDeclaredRunesOn(item, items)) {
    const spec = norm(entry.declares?.saveReroll, { source: "rune", key: entry.key, label: `${item?.name ?? ""} (${entry.label})` });
    if (spec) out.push(spec);
  }
  const consumable = item?.flags?.["trg-prime"]?.consumable?.saveReroll;
  if (consumable && item?.system?.equipped) {
    const spec = norm(consumable, { source: "consumable", key: "consumable", label: String(item?.name ?? "") });
    if (spec) out.push({ ...spec, destroy: true });
  }
  return out;
}

/* ───────────────────────── Soul Ward ───────────────────────── */

/**
 * How much Soul Drain a creature's armour rune turns aside (3.626.0):
 * "Reduce the amount of Soul Drain gained by 5, to a minimum of 0. If the
 * armour possesses a Potency III or greater rune, reduce the Soul Drain
 * by 10 instead." Once a minute.
 * @returns {{reduce: number, key: string, label: string, item: object, frequency: string}|null}
 */
export function soulDrainWard(items = [], now = 0) {
  for (const entry of activeDeclaredRunes(items)) {
    const spec = entry.declares?.soulDrainReduce;
    if (!spec || typeof spec !== "object") continue;
    const frequency = String(spec.frequency ?? "1/minute");
    if (!runeFrequencyAllows(runeMarkersOf(entry.item), entry.key, frequency, now)) continue;
    const potency = potencyTierOf(entry.item);
    const reduce = potency >= 3 && Number(spec.potencyIII) > 0 ? Math.trunc(Number(spec.potencyIII)) : Math.trunc(Number(spec.amount) || 0);
    if (reduce > 0) return { reduce, key: entry.key, label: `${entry.item?.name ?? ""} (${entry.label})`, item: entry.item, frequency };
  }
  return null;
}

/* ───────────── Auras a declared action emits while it runs ───────────── */

/**
 * The auras a registered rune's action declares, emitted from the item
 * while the action's state is on (3.626.0) — Sanctuary's "For 1 minute,
 * you emanate a 10-foot spiritual sanctuary". Dreadcarve's shape
 * (codex-runes.mjs): the item's id joins the aura id so two runed pieces
 * are two auras. The wearer's own share of the aura is a `conditionals`
 * row on the same action's effect, carried by the timer.
 */
export function declaredRuneAuras(item) {
  if (!item?.system?.equipped) return [];
  const out = [];
  for (const entry of declaredRunesOn(item)) {
    const action = entry.declares?.action;
    if (!action || typeof action !== "object") continue;
    const state = String(action.state ?? entry.key);
    if (!item?.flags?.["trg-prime"]?.runeState?.[state]) continue;
    for (const raw of Array.isArray(action.effect?.auras) ? action.effect.auras : []) {
      if (!raw || typeof raw !== "object") continue;
      out.push({ ...raw, id: `rune-${entry.key}-${item.id ?? "item"}`, name: raw.name ?? entry.label });
    }
  }
  return out;
}

/* ─────────────── Inner Tempest's Chapter 9 runes (3.673.0) ─────────────── */

/** The classes a creature holds, lower-cased, read off its class items. */
export function classNamesOf(items = []) {
  return Array.from(items ?? [])
    .filter((i) => i?.type === "class")
    .map((i) => String(i?.name ?? "").trim().toLowerCase())
    .filter(Boolean);
}

/**
 * A VALUE BY CLASS (3.673.0, C3). Inner Tempest's Harmony: "+2 dodge bonus to
 * DB and a +2 resistance bonus to saving throws … This bonus increases to +3
 * if you are a Disciple or Mystic"; Karmic Resilience's +2, +4 for the same
 * two. A declared bonus, conditional or change may carry
 * `classValue: { classes: ["disciple", "mystic"], value: 3 }`: the row's
 * `value` becomes that for a creature holding one of those classes. The key
 * is removed either way, so nothing downstream sees it. A change's value
 * stays a string, as Foundry stores it.
 *
 * @param {object} row
 * @param {string[]} classNames lower-cased, from `classNamesOf`
 */
export function classValued(row, classNames = []) {
  if (!row || typeof row !== "object" || !row.classValue || typeof row.classValue !== "object") return row;
  const { classValue, ...rest } = row;
  const want = (Array.isArray(classValue.classes) ? classValue.classes : []).map((c) => String(c ?? "").trim().toLowerCase());
  const held = (classNames ?? []).map((c) => String(c ?? "").trim().toLowerCase());
  if (!want.some((c) => held.includes(c)) || !Number.isFinite(Number(classValue.value))) return rest;
  return { ...rest, value: typeof row.value === "string" ? String(Number(classValue.value)) : Number(classValue.value) };
}

/**
 * A RUNE THAT KEEPS ITS WEARER FROM DYING (3.673.0, C1). Karmic Resilience:
 * "Reaction; Trigger the wielder gains the dying condition; Frequency 1/day.
 * You are immediately restored to 1 HP, do not gain the dying condition and
 * do not take a critical for being reduced to 0 HP. Furthermore, you gain a
 * +2 circumstance bonus to all dying checks for 1 minute."
 *
 * A rune declares `deathGuard` in the death guard's own shape
 * (combat/death-guard.mjs) — `offer`, `frequency`, `notOutright` and
 * `grants` — and it is handed to the guard as a carrier of its own, so the
 * 0-HP moment asks it beside every effect's guard. Its `grants` conditionals
 * are read by class here (C3).
 *
 * @returns {Array<{id, name, disabled: false, flags}>}
 */
export function runeDeathGuardCarriers(items = []) {
  const classes = classNamesOf(items);
  return activeDeclaredRunes(items)
    .filter((e) => e.declares?.deathGuard && typeof e.declares.deathGuard === "object")
    .map((e) => {
      const raw = e.declares.deathGuard;
      const grants = raw.grants && typeof raw.grants === "object"
        ? { ...raw.grants, conditionals: (Array.isArray(raw.grants.conditionals) ? raw.grants.conditionals : []).map((c) => classValued(c, classes)) }
        : null;
      return {
        id: `rune-${e.key}-${e.item?.id ?? ""}`,
        name: `${e.item?.name ?? ""} (${e.label})`,
        disabled: false,
        flags: { [SYSTEM_ID]: { deathGuard: { ...raw, label: String(raw.label ?? e.label), ...(grants ? { grants } : {}) } } }
      };
    });
}

/**
 * WHAT A WORN RUNE DOES TO BLEEDING (3.673.0, C2). Inner Tempest's
 * Staunching: "The flat check to remove Light Bleeding is reduced by 2 to 14"
 * (I; 3 at II, 4 at III); "Furthermore, you may also attempt a DC 16 flat
 * check to reduce Moderate Bleeding by 1" (II), "any Bleeding" (III).
 *
 * A rune declares `bleedFlatCheckReduction` (a number, or an array, one per
 * tier) and `bleedReduceCheck: { dc, bands }` (`bands` "moderate" or "any";
 * an array per tier the same way, `null` for a tier without one). The greatest
 * reduction counts, as two suits cannot both be worn; the widest check does.
 *
 * @returns {{reduction: number, reduceCheck: {dc: number, bands: string}|null, labels: string[]}}
 */
export function runeBleedEasing(items = []) {
  let reduction = 0;
  let reduceCheck = null;
  const labels = [];
  const widen = (a, b) => (!a ? b : (a.bands === "any" ? a : b));
  for (const e of activeDeclaredRunes(items)) {
    // ONE VALUE, OR ONE PER TIER (an array; the registered tier rows keep only
    // level, price and dice).
    const fromTier = (key) => {
      const v = e.declares?.[key];
      return Array.isArray(v) ? v[Math.min(e.tier, v.length) - 1] : v;
    };
    const r = Math.max(0, Math.trunc(Number(fromTier("bleedFlatCheckReduction")) || 0));
    const check = fromTier("bleedReduceCheck");
    const usable = check && typeof check === "object" && ["moderate", "any"].includes(String(check.bands ?? "").toLowerCase())
      ? { dc: Math.max(1, Math.trunc(Number(check.dc) || 16)), bands: String(check.bands).toLowerCase() }
      : null;
    if (!r && !usable) continue;
    labels.push(`${e.item?.name ?? ""} (${e.label})`);
    reduction = Math.max(reduction, r);
    if (usable) reduceCheck = widen(reduceCheck, usable);
  }
  return { reduction, reduceCheck, labels };
}

/** May a reduce check touch bleeding of this band? Light is the ordinary check's. */
export function bleedReduceReaches(reduceCheck, bandKey) {
  if (!reduceCheck) return false;
  const band = String(bandKey ?? "").toLowerCase();
  if (band === "light" || !band) return false;
  return reduceCheck.bands === "any" || (reduceCheck.bands === "moderate" && band === "moderate");
}

/**
 * A RUNE THAT ANSWERS A CRITICAL HIT ON ITS WEARER (3.673.0, C4). Inner
 * Tempest's Guarded: "Reaction; Trigger the wielder takes a critical hit;
 * Frequency 1/day. You negate the additional HP damage inflicted by the
 * critical hit and are immediately healed an amount of HP equal to half of
 * this amount (round up)." Declared `criticalGuard: { frequency }`; the
 * first such rune that may fire now, with its item.
 */
export function runeCriticalGuard(items = [], now = 0) {
  for (const e of activeDeclaredRunes(items)) {
    const spec = e.declares?.criticalGuard;
    if (!spec || typeof spec !== "object") continue;
    const frequency = String(spec.frequency ?? "daily");
    if (!runeFrequencyAllows(runeMarkersOf(e.item), e.key, frequency, now)) continue;
    return { key: e.key, label: `${e.item?.name ?? ""} (${e.label})`, runeLabel: e.label, item: e.item, frequency };
  }
  return null;
}

/** Half the negated damage, rounded up: Guarded's heal. */
export function criticalGuardHeal(negated) {
  return Math.ceil(Math.max(0, Number(negated) || 0) / 2);
}

/**
 * A WEAPON RUNE THAT RAISES THE CRITICAL INJURY ROLL (3.673.0, C5). Inner
 * Tempest's Harmony Edge: "Reaction; Trigger you inflict a critical hit;
 * Frequency 1/day … You gain advantage on the attack critical roll."
 * Declared `criticalAdvantage: { frequency }` on a weapon rune. Equipped or
 * not, the weapon that scored the critical is the one asked.
 */
export function runeCriticalAdvantage(weapon, now = 0) {
  for (const e of declaredRunesOn(weapon)) {
    const spec = e.declares?.criticalAdvantage;
    if (!spec || typeof spec !== "object") continue;
    const frequency = String(spec.frequency ?? "daily");
    if (!runeFrequencyAllows(runeMarkersOf(weapon), e.key, frequency, now)) continue;
    return { key: e.key, label: `${weapon?.name ?? ""} (${e.label})`, frequency };
  }
  return null;
}

/**
 * The injury roll's bias with an advantage added (B9-3): a minor critical's
 * disadvantage and the advantage cancel; serious becomes advantage; deadly
 * already has it.
 */
export function biasWithAdvantage(bias) {
  return bias === "disadvantage" ? "normal" : "advantage";
}

/**
 * A REGISTERED RUNE COMMANDED ON AND OFF LIKE AN ENERGY RUNE (3.673.0, C6).
 * Inner Tempest's Soulful Strike: "Activate Command (1 AP). When active, the
 * weapon inflicts secondary force damage based upon its level": 1d6, then 2d6
 * with a secondary critical, then 3d6 with a better one. Declared
 * `energy: { type, tiers: [{ dice, secondaryCritical }] }`; read in the five
 * energy runes' shape so the same button, state, damage and secondary
 * critical serve it.
 *
 * @returns {{label: string, type: string, tiers: Array<{dice: string, secondaryCritical: number|null}>}|null}
 */
export function registeredEnergyRune(key) {
  const rune = registeredRune(key);
  const energy = rune?.declares?.energy;
  if (!rune || !energy || typeof energy !== "object" || !rune.on.includes("weapon")) return null;
  const type = String(energy.type ?? "").trim().toLowerCase();
  const tiers = (Array.isArray(energy.tiers) ? energy.tiers : [])
    .map((t) => ({
      dice: String(t?.dice ?? "").trim(),
      secondaryCritical: t?.secondaryCritical === null || t?.secondaryCritical === undefined || !Number.isFinite(Number(t.secondaryCritical))
        ? null : Math.trunc(Number(t.secondaryCritical))
    }))
    .filter((t) => /^\d+d\d+$/i.test(t.dice));
  if (!type || !tiers.length) return null;
  return { label: rune.name, type, tiers: Object.freeze(tiers) };
}

/* ───────────── H21: Block 9's declarations (3.689.0) ───────────── */

/*
 * ELDRITCH ARTS BLOCK 9b (3.689.0, H21; Graham, 13 November 2026: "Go with
 * your recommendation for all questions and proceed"). Eleven more things a
 * registered rune may declare, each read where the system already does that
 * thing, and each only while the rune's item counts (`runesCountFor`: equipped,
 * and not runed clothing under body armour) — as every declaration above:
 *
 *   controlLevelBonus:    n                 control levels (C12's sum)
 *   spellAdder:           n | [n per tier]  a +n Spell Adder (spell-adder.mjs)
 *   resistances:          ["force", …]      resistance while worn
 *   maxDexBonus:          n                 the armour's Max Dex, raised
 *   donAP:                { light, medium, heavy, fullExtra }   donning time
 *   armourCastingPenalty: 0                 the armour adds no casting penalty
 *   criticalRollModifier: { value: n | [per tier], exceptFaces: [66, 100] }
 *                                           the critical injury roll against you
 *   uncoveredDR:          { share: n | [per tier] }  the armour's DR, shared to
 *                                           a struck location it does not cover
 *   defenceDC:            [rows]            defence-dc.mjs rows (value per tier)
 *   controlSaveModifier:  n | [per tier]    the page-242 Will save your
 *                                           controlled creatures make
 *   sleepAdvantage:       true              Sleeping in Armour, with advantage
 *
 * A number list is read by the inscribed tier, the last for a tier beyond it
 * (`tierValued`'s rule). Nothing here is read for a rune that declares none of
 * it, so every existing rune behaves as before.
 */

/** A declared number, or a list of them read by tier; NaN-safe. */
function tierNumber(value, tier = 1) {
  if (Array.isArray(value)) {
    if (!value.length) return 0;
    const at = Math.min(Math.max(1, Math.floor(Number(tier) || 1)), value.length) - 1;
    return Number(value[at]) || 0;
  }
  return Number(value) || 0;
}

/** Every active rune on these items declaring `key`, with its item: [{ entry, item, spec }]. */
function activeRuneDeclarations(items = [], key = "") {
  const out = [];
  for (const { item, ...entry } of activeDeclaredRunes(items)) {
    const spec = entry.declares?.[key];
    if (spec === undefined || spec === null || spec === false) continue;
    out.push({ entry, item, spec });
  }
  return out;
}

/** The same, for one item (counted or not by the caller). */
function itemRuneDeclarations(item, key = "", { counted = true, items = [] } = {}) {
  const entries = counted ? activeDeclaredRunesOn(item, items) : declaredRunesOn(item);
  return entries
    .filter((e) => e.declares?.[key] !== undefined && e.declares?.[key] !== null && e.declares?.[key] !== false)
    .map((entry) => ({ entry, item, spec: entry.declares[key] }));
}

/** Summed whole numbers a key declares across the active runes (control levels, the control save). */
export function runeDeclaredSum(items = [], key = "") {
  return activeRuneDeclarations(items, key)
    .reduce((sum, d) => sum + Math.trunc(tierNumber(d.spec, d.entry.tier)), 0);
}

/** Control levels a rune adds (Summoner's Brand: +2 whilst wielded). */
export function runeControlLevelBonus(items = []) {
  return runeDeclaredSum(items, "controlLevelBonus");
}

/** The Spell Adders runes declare: [{ label, value }] (Arcanum Seal I–III: +1 to +3). */
export function runeSpellAdders(items = []) {
  return activeRuneDeclarations(items, "spellAdder")
    .map((d) => ({ label: `${d.item?.name ?? "item"} (${d.entry.label})`, value: Math.max(0, Math.floor(tierNumber(d.spec, d.entry.tier))) }))
    .filter((s) => s.value > 0);
}

/** Resistances one item's runes declare (Force Warding, Soul Warding), lower-case. */
export function runeDeclaredResistances(item, items = []) {
  const out = [];
  for (const d of itemRuneDeclarations(item, "resistances", { items })) {
    for (const t of Array.isArray(d.spec) ? d.spec : [d.spec]) {
      const type = String(t ?? "").trim().toLowerCase();
      if (type && !out.includes(type)) out.push(type);
    }
  }
  return out;
}

/** The Max Dex one armour's runes add (Comfort: +1). Read for the piece itself. */
export function runeMaxDexBonus(item, items = []) {
  return itemRuneDeclarations(item, "maxDexBonus", { items })
    .reduce((sum, d) => sum + Math.trunc(tierNumber(d.spec, d.entry.tier)), 0);
}

/**
 * The donning time one armour's runes print (Swiftbind: "1 AP (light), 2 AP
 * (medium) or 3 AP (heavy) Interact; full suits +1 AP"), or null. Read off the
 * item whether or not it is worn — it is how long it takes to put on.
 */
export function runeDonningAP(item, category = "", { fullSuit = false } = {}) {
  for (const d of itemRuneDeclarations(item, "donAP", { counted: false })) {
    const spec = d.spec && typeof d.spec === "object" ? d.spec : {};
    const base = Number(spec[String(category ?? "").trim().toLowerCase()]);
    if (!Number.isFinite(base)) continue;
    const extra = fullSuit ? Math.max(0, Math.trunc(Number(spec.fullExtra) || 0)) : 0;
    return { ap: Math.max(0, Math.trunc(base)) + extra, rune: d.entry.label, fullExtra: extra };
  }
  return null;
}

/** Does this armour's rune waive its casting penalty (Transcendent)? Read while it counts. */
export function runeWaivesArmourCastingPenalty(item, items = []) {
  return itemRuneDeclarations(item, "armourCastingPenalty", { items })
    .some((d) => Number(d.spec) === 0 || d.spec === true);
}

/**
 * The critical injury roll's modifier the struck creature's runes declare
 * (Astral Echoes I–III: −5, −10, −15), skipped on an unmodified face the rune
 * names ("no effect if the critical is an UM 66 or 100"). The largest
 * reduction counts; two such runes are one armour's worth.
 * @returns {{value: number, label: string}|null}
 */
export function runeCriticalRollModifier(items = [], face = 0) {
  let best = null;
  for (const d of activeRuneDeclarations(items, "criticalRollModifier")) {
    const spec = d.spec && typeof d.spec === "object" ? d.spec : { value: d.spec };
    const except = (Array.isArray(spec.exceptFaces) ? spec.exceptFaces : []).map(Number);
    if (except.includes(Math.trunc(Number(face) || 0))) continue;
    const value = Math.trunc(tierNumber(spec.value, d.entry.tier));
    if (!value) continue;
    if (!best || Math.abs(value) > Math.abs(best.value)) best = { value, label: `${d.item?.name ?? ""} (${d.entry.label})` };
  }
  return best;
}

/**
 * The share of an armour's DR its rune lets it give a location it does not
 * cover (Aegisflow I: half; II: all), or 0. Read for the piece, while it counts.
 */
export function runeUncoveredDRShare(item, items = []) {
  let share = 0;
  for (const d of itemRuneDeclarations(item, "uncoveredDR", { items })) {
    const spec = d.spec && typeof d.spec === "object" ? d.spec : { share: d.spec };
    share = Math.max(share, Math.min(1, Math.max(0, tierNumber(spec.share, d.entry.tier))));
  }
  return share;
}

/** The defence rows runes declare, each with its tier's value (Bound Circle, Ley Binding). */
export function runeDefenceRows(item, items = []) {
  const out = [];
  for (const d of itemRuneDeclarations(item, "defenceDC", { items })) {
    for (const raw of Array.isArray(d.spec) ? d.spec : [d.spec]) {
      if (!raw || typeof raw !== "object") continue;
      const row = tierValued(raw, d.entry.tier);
      out.push({ ...row, label: row.label ? `${item?.name ?? ""} (${d.entry.label}) — ${row.label}` : `${item?.name ?? ""} (${d.entry.label})` });
    }
  }
  return out;
}

/** Does a worn armour's rune give Sleeping in Armour advantage (Comfort)? */
export function runeSleepAdvantage(items = []) {
  const found = activeRuneDeclarations(items, "sleepAdvantage").find((d) => d.spec === true);
  return found ? `${found.item?.name ?? ""} (${found.entry.label})` : "";
}

/*
 * THREE MORE FOR THE WEAPON RUNES (3.689.0, H21), read off the weapon being
 * swung (its runes, whatever else is worn):
 *
 *   ignoreResistance: ["bludgeoning", "piercing", "slashing", "physical"]
 *                     the Strike's own damage ignores the target's resistance
 *                     to these (Aetherfang: "bypasses Resistance to physical
 *                     damage (but not Immunity)")
 *   extraBaseDie:     true | { when(ctx) }   one more die of the weapon's base
 *                     damage; `when` (a function, a module's) is asked with
 *                     { actor, target, weapon, token } and must answer
 *                     synchronously (Leybound: "within 30 feet of a ley line")
 *   fumbleDCModifier: n   the weapon's Fumble DC (Gravitas: "increases FDC by 2")
 */

/** The resistance types a weapon's runes let its Strike ignore, lower-case. */
export function runeIgnoredResistances(weapon) {
  const out = [];
  for (const d of itemRuneDeclarations(weapon, "ignoreResistance", { counted: false })) {
    for (const t of Array.isArray(d.spec) ? d.spec : [d.spec]) {
      const type = String(t ?? "").trim().toLowerCase();
      if (type && !out.includes(type)) out.push(type);
    }
  }
  return out.length ? { types: out, label: itemRuneDeclarations(weapon, "ignoreResistance", { counted: false }).map((d) => d.entry.label).join(", ") } : null;
}

/** Extra base dice a weapon's runes add to this Strike, with their labels. */
export function runeExtraBaseDice(weapon, ctx = {}) {
  let dice = 0;
  const labels = [];
  for (const d of itemRuneDeclarations(weapon, "extraBaseDie", { counted: false })) {
    let applies = d.spec === true;
    if (!applies && typeof d.spec?.when === "function") {
      try { applies = d.spec.when({ ...ctx, weapon }) === true; } catch { applies = false; }
    }
    if (!applies) continue;
    dice += 1;
    labels.push(d.entry.label);
  }
  return { dice, labels };
}

/**
 * THE DR A RUNE ADDS TO ITS OWN ITEM (3.721.30; R-0085). Echoes of Steel's
 * Stoneguard: "Base DR of the armour is increased by 1 / 2 / 3"; its Blocking
 * raises a shield's (the book's shield "CR", ruled its DR by Graham on 4
 * December 2026). Declared `itemDR`: a number, one per tier, or
 * `{ amount, categories }` where `categories` is, per tier, the item
 * categories the tier may sit on (Stoneguard II: "medium or heavy armour").
 * On an item its tier does not allow, the rune adds nothing.
 *
 * Read off the item itself, whoever carries it: the callers already ask only
 * of what is worn (`effectiveArmourDR`, `effectiveShieldDR`), and the figure
 * is the item's own, as its printed DR is.
 *
 * @returns {number} a whole number, never negative
 */
export function runeItemDR(item) {
  let total = 0;
  for (const d of itemRuneDeclarations(item, "itemDR", { counted: false })) {
    const spec = d.spec && typeof d.spec === "object" && !Array.isArray(d.spec) ? d.spec : { amount: d.spec };
    const amount = Math.max(0, Math.trunc(tierNumber(spec.amount, d.entry.tier)));
    if (!amount) continue;
    if (Array.isArray(spec.categories)) {
      const at = Math.min(Math.max(1, Math.floor(Number(d.entry.tier) || 1)), spec.categories.length) - 1;
      const allowed = (Array.isArray(spec.categories[at]) ? spec.categories[at] : [spec.categories[at]])
        .map((c) => String(c ?? "").trim().toLowerCase()).filter(Boolean);
      if (allowed.length && !allowed.includes(String(item?.system?.category ?? "").trim().toLowerCase())) continue;
    }
    total += amount;
  }
  return total;
}

/**
 * A SHIELD THAT MAY BE THROWN (3.721.30; R-0086). Echoes of Steel's Ricochet:
 * "This rune allows the shield to be thrown as a ranged weapon with a range of
 * 20 feet. After the attack, whether it hits or misses, the shield magically
 * returns to the thrower's hand at the end of their current turn." Declared
 * `thrownBash: { range, returns }`; read by Shield Bash, which then asks
 * "melee or thrown". Null when the shield carries none.
 *
 * @returns {{range: number, returns: boolean, label: string}|null}
 */
export function runeThrownBash(shield) {
  for (const d of itemRuneDeclarations(shield, "thrownBash", { counted: false })) {
    const spec = d.spec && typeof d.spec === "object" ? d.spec : {};
    const range = Math.max(0, Math.trunc(Number(spec.range) || 0));
    if (range > 0) return { range, returns: spec.returns !== false, label: d.entry.label };
  }
  return null;
}

/** The Fumble DC change a weapon's runes declare (Gravitas: +2). */
export function runeFumbleDCModifier(weapon) {
  return itemRuneDeclarations(weapon, "fumbleDCModifier", { counted: false })
    .reduce((sum, d) => sum + Math.trunc(tierNumber(d.spec, d.entry.tier)), 0);
}
