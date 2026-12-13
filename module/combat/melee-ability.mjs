/**
 * A DECLARED ABILITY FOR A MELEE STRIKE (3.684.0; Eldritch Arts Block 6,
 * G25). Pure; no Foundry.
 *
 *   CLEVER STRIKE (Spellblade): "When taking the Strike action with a melee
 *   weapon, you may use your Intelligence modifier instead of your Strength
 *   modifier for the attack roll."
 *   CLEVER DAMAGE (Spellblade): "you may use your Intelligence … instead of
 *   Strength" for melee weapon damage.
 *
 * Weapon Finesse's Dexterity is the core's one swap, by feat name. A module
 * row pushed beside it would STACK with it (Dex − Str and Int − Str both
 * added), so the swap is declared and read where Finesse is, on a feat,
 * ability or applied effect:
 *
 *   flags["trg-prime"].meleeAbility = {
 *     label: "Clever Strike",
 *     attack: ["intelligence"],     // the Strike's attack roll
 *     damage: ["intelligence"]      // its damage (Clever Damage)
 *   }
 *
 * "MAY": the best of the current ability, Finesse's Dexterity (where it
 * applies) and the declared ones — never two of them at once. A melee Strike
 * only: not a ranged one, and not a maneuver (Trip, Shove), which is not
 * "the Strike action".
 */

import { weaponGroupsOf } from "../weapon-groups.mjs";

const SYSTEM_ID = "trg-prime";
const ABILITIES = Object.freeze(["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"]);

/**
 * The abilities the actor's documents declare for one half of a melee Strike.
 * @param {Iterable} docs items and applied effects
 * @param {"attack"|"damage"} half
 * @returns {Array<{ability: string, label: string}>}
 */
export function declaredMeleeAbilities(docs = [], half = "attack") {
  const out = [];
  for (const doc of Array.from(docs ?? [])) {
    if (!doc || doc.disabled) continue;
    if (doc.type === "ability" && doc.system?.active === false) continue;
    const raw = doc.flags?.[SYSTEM_ID]?.meleeAbility;
    if (!raw || typeof raw !== "object") continue;
    for (const a of Array.isArray(raw[half]) ? raw[half] : []) {
      const ability = String(a ?? "").trim().toLowerCase();
      if (!ABILITIES.includes(ability)) continue;
      out.push({ ability, label: String(raw.label ?? doc.name ?? "").trim() || "Declared ability" });
    }
  }
  return out;
}

/**
 * The best declared ability's value, if it beats what the Strike already
 * uses. `current` is the ability the Strike already adds (Strength, or
 * Finesse's Dexterity when that was better).
 *
 * @param {Array<{ability, label}>} declared
 * @param {object} attributes the actor's `system.attributes`
 * @param {number} current
 * @returns {{ability: string, label: string, value: number, delta: number}|null}
 */
export function bestMeleeAbility(declared = [], attributes = {}, current = 0) {
  let best = null;
  for (const d of declared ?? []) {
    const value = Math.trunc(Number(attributes?.[d.ability]?.total ?? 0) || 0);
    if (!best || value > best.value) best = { ...d, value };
  }
  if (!best) return null;
  const delta = best.value - Math.trunc(Number(current) || 0);
  return delta > 0 ? { ...best, delta } : null;
}

/*
 * AND FOR A RANGED WEAPON OF A GROUP (3.721.16, D60; Echoes of Steel's
 * Strongbow, approved by Graham on 4 December 2026: "Yes"): "You may use your
 * Strength modifier instead of Dexterity for attack rolls when using longbows
 * and shortbows (not crossbows)." Declared beside `meleeAbility`:
 *
 *   flags["trg-prime"].rangedAbility = {
 *     label: "Strongbow",
 *     attack: ["strength"],
 *     groups: ["bow"],              // the weapon's group
 *     notTraits: ["mechanical"]     // not a weapon carrying any of these
 *   }
 *
 * The best of Dexterity (the ranged attack's own) and the declared ones, for a
 * ranged Strike with a weapon of a named group and none of the excluded
 * traits. Attack rolls only.
 */
export function declaredRangedAbilities(docs = [], weaponSystem = {}) {
  const own = weaponGroupsOf(weaponSystem?.group);
  const traits = String(weaponSystem?.traits ?? "").toLowerCase().split(/,\s*/).map((t) => t.trim().split(/\s+/)[0]).filter(Boolean);
  const out = [];
  for (const doc of Array.from(docs ?? [])) {
    if (!doc || doc.disabled) continue;
    if (doc.type === "ability" && doc.system?.active === false) continue;
    const raw = doc.flags?.[SYSTEM_ID]?.rangedAbility;
    if (!raw || typeof raw !== "object") continue;
    const groups = (Array.isArray(raw.groups) ? raw.groups : []).map((g) => String(g).trim().toLowerCase()).filter(Boolean);
    if (groups.length && !groups.some((g) => own.includes(g))) continue;
    const not = (Array.isArray(raw.notTraits) ? raw.notTraits : []).map((t) => String(t).trim().toLowerCase()).filter(Boolean);
    if (not.some((t) => traits.includes(t))) continue;
    for (const a of Array.isArray(raw.attack) ? raw.attack : []) {
      const ability = String(a ?? "").trim().toLowerCase();
      if (!ABILITIES.includes(ability)) continue;
      out.push({ ability, label: String(raw.label ?? doc.name ?? "").trim() || "Declared ability" });
    }
  }
  return out;
}

/**
 * A WEAPON'S OWN DAMAGE ABILITY (3.721.50, D11; Dreams & Shadows'
 * Metamorphosis: the claw or bite "ha[s] [its] damage bonus based upon
 * Charisma rather than Strength"). Unlike a declared melee ability this is
 * not "may": the weapon's damage uses that ability, higher or lower.
 *
 *   flags.trg-prime.damageAbility = "charisma"   (on the weapon)
 *
 * @returns {{ability: string, value: number, label: string}|null}
 */
export function weaponDamageAbility(weapon, attributes = {}) {
  const ability = String(weapon?.flags?.[SYSTEM_ID]?.damageAbility ?? "").trim().toLowerCase();
  if (!ABILITIES.includes(ability)) return null;
  return { ability, value: Math.trunc(Number(attributes?.[ability]?.total ?? 0)) || 0, label: String(weapon?.name ?? "").trim() || "Weapon" };
}
