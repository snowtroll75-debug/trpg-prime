/**
 * A WEAPON'S TEMPORARY ENHANCEMENTS FROM A SOURCEBOOK (3.713.0; Eldritch Arts
 * 0.18.0, seam C-EA11-1).
 *
 * Eldritch Arts' Artificer feats change ONE weapon, for one day:
 *
 *   Modular Design        "Weapon: +1 item bonus to attack rolls or +1 to
 *                         damage (choose one)." Advanced Design and Integrated
 *                         Modularity raise the figure to +2 or +3 on one item.
 *   Overclocked Weaponry  "Plasma Edge: +1d4 secondary elemental damage";
 *                         "Gyroscopic Repeater: Reduces reload AP by 1";
 *                         "Impact Amplifier: Increase the weapon's base damage
 *                         by 1".
 *
 * Nothing the core had could say "this weapon, not that one". A weapon's own
 * `system.attackBonus` is authored data (and is summed with its potency rune
 * in item.mjs); an actor effect reaches every attack; a conditional has no
 * weapon axis. Writing the field and restoring it later is how spell runes do
 * it, but a modular +1 is not a rune and must not be priced, counted against
 * a rune allowance or read as magical.
 *
 * SO A MODULE DECLARES, AND THE CORE ASKS. `registerWeaponEnhancement(key,
 * fn)`: `fn(weapon, actor)` answers null or one or more of
 *
 *   { label,
 *     attack:  number,            an attack bonus, typed `attackType`
 *     attackType: "item",         (default item: Appendix 1 stacking keeps the
 *                                 higher of it and the weapon's own item bonus)
 *     damage:  number,            a bonus to the Strike's damage roll
 *     damageType: "item"|"untyped" (item: it competes with the weapon's own
 *                                 item damage — quality and potency — and only
 *                                 its excess is added; untyped: always added)
 *     packets: [{ dice, type }],  secondary damage, resolved like a Flaming
 *                                 rune's packet against the target's defences
 *     reloadReduction: number,    AP off the weapon's Load cost (min 0)
 *     fumbleDc: number,           added to the weapon's Fumble DC; a cut
 *                                 stops at 4 (3.721.28)
 *     engagedDisadvantage: true,  the Strike is at disadvantage while the
 *                                 wielder is engaged (3.721.28)
 *     rendingVersusNonRigid: 2,   multiplies the combined Armour Rending
 *                                 against worn armour that is not rigid
 *                                 (3.721.28)
 *     baseDice: number,           extra dice of the weapon's own base damage
 *                                 (3.721.12, D34; Minoth Horns on a Charge)
 *     traits: ["Reach"],          traits the Strike gains (3.721.12, D35;
 *                                 Giant's Reach), as Lunge's Reach is granted
 *     rangeMultiplier: 2 }        a thrown weapon's range increments
 *                                 multiplied (3.721.12, D35; Mighty Throw);
 *                                 the largest answer holds, never below 1
 *
 * THE STRIKE'S OWN FACTS (3.721.12, D34). `fn(weapon, actor, ctx)`: ctx is
 * `{ charge }` — true when the Strike is a Charge's (Minoth Charge: "When you
 * use the Charge action to attack with your horns"). Read where a Strike is
 * rolled; `{}` where no Strike is (the reload cost, the sheet).
 * `{ thrown }` (3.721.20, S2): true on the attack roll and the damage roll of
 * a Strike that is thrown (Hurling Master: "with any kind of thrown weapon").
 *
 * Read at four places: the attack's modifier rows, the damage formula, the
 * secondary-damage loop and the reload cost. A provider that throws costs its
 * own answer only. Pure but for the registry read.
 */
import { registeredWeaponEnhancements } from "./module-api.mjs";

const int = (v) => {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) ? n : 0;
};
const DICE = /^\d*d\d+([+-]\d+)?$/i;

/**
 * Every registered answer for this weapon, cleaned and summarised.
 *
 * @param {object} weapon the weapon item (any shape with `id`, `name`, `system`)
 * @param {object} actor the wielder
 * @param {Array<{key: string, fn: Function}>} [providers] defaults to the registry
 * @returns {{attackRows: Array<{label: string, value: number, type: string}>,
 *   itemDamage: number, flatDamage: number, damageLabels: string[],
 *   packets: Array<{label: string, dice: string, type: string, secondaryCritical: null}>,
 *   reloadReduction: number, labels: string[]}}
 */
export function weaponEnhancementsFor(weapon, actor, providers = null, ctx = {}) {
  const out = { attackRows: [], itemDamage: 0, flatDamage: 0, damageLabels: [], packets: [], reloadReduction: 0, labels: [], fumbleDcRaise: 0, fumbleDcCut: 0, fumbleDcLabels: [], engagedDisadvantage: "", rendingVersusNonRigid: 1, rendingVersusNonRigidLabel: "", baseDice: 0, baseDiceLabels: [], traits: [], rangeMultiplier: 1, thrownRangePenalty: null, thrownRangePenaltyLabel: "", thrownDamageAbility: "", thrownDamageAbilityLabel: "", precision: [] };
  if (!weapon) return out;
  const facts = Object.freeze({ charge: ctx?.charge === true, thrown: ctx?.thrown === true });
  for (const { key, fn } of providers ?? registeredWeaponEnhancements()) {
    let got;
    try {
      got = fn(weapon, actor, facts);
    } catch (err) {
      console.error(`TRG Prime | weapon enhancement "${key}" failed`, err);
      continue;
    }
    for (const e of Array.isArray(got) ? got : (got ? [got] : [])) {
      if (!e || typeof e !== "object") continue;
      const label = String(e.label ?? key).trim() || key;
      let used = false;
      const attack = int(e.attack);
      if (attack) {
        out.attackRows.push({ label, value: attack, type: String(e.attackType ?? "item").trim().toLowerCase() || "item" });
        used = true;
      }
      const damage = int(e.damage);
      if (damage) {
        if (String(e.damageType ?? "item").trim().toLowerCase() === "item") {
          // The best item bonus among the module's own answers; the caller
          // compares it with the weapon's own item damage.
          out.itemDamage = Math.max(out.itemDamage, damage);
        } else {
          out.flatDamage += damage;
        }
        out.damageLabels.push(`${label} ${damage > 0 ? "+" : ""}${damage}`);
        used = true;
      }
      for (const p of Array.isArray(e.packets) ? e.packets : []) {
        const dice = String(p?.dice ?? "").trim();
        const type = String(p?.type ?? "").trim().toLowerCase();
        if (!DICE.test(dice) || !type) continue;
        out.packets.push({ label: String(p.label ?? label), dice, type, secondaryCritical: null });
        used = true;
      }
      // FLAT PRECISION DAMAGE WITH THIS WEAPON (3.721.54, R-0115; Dreams &
      // Shadows' Knife Fighter: "you inflict 2 points of precision damage on a
      // successful strike with a knife"). A whole number; each answer is its
      // own row, met by the target as precision (none if immune, halved if
      // resistant). The attack workflow adds it to the Strike's riders.
      const precision = int(e.precision);
      if (precision > 0) {
        out.precision.push({ label, flat: precision });
        used = true;
      }
      const reload = int(e.reloadReduction);
      if (reload > 0) {
        out.reloadReduction += reload;
        used = true;
      }
      const baseDice = int(e.baseDice);
      if (baseDice > 0) {
        out.baseDice += baseDice;
        out.baseDiceLabels.push(`${label}: +${baseDice} ${baseDice === 1 ? "die" : "dice"} of the weapon's base damage`);
        used = true;
      }
      for (const t of Array.isArray(e.traits) ? e.traits : []) {
        const trait = String(t ?? "").trim();
        if (!trait || out.traits.some((x) => x.toLowerCase() === trait.toLowerCase())) continue;
        out.traits.push(trait);
        used = true;
      }
      const mult = Number(e.rangeMultiplier);
      if (Number.isFinite(mult) && mult > out.rangeMultiplier) {
        out.rangeMultiplier = mult;
        used = true;
      }
      // A THROWN WEAPON'S RANGE PENALTY PER INCREMENT (3.721.14, D48;
      // Distance Thrower: "–2 per range increment beyond the first"): a
      // whole number from −4 to 0, the gentlest answer holding.
      if (e.thrownRangePenalty !== undefined && e.thrownRangePenalty !== null && e.thrownRangePenalty !== "") {
        const per = Math.trunc(Number(e.thrownRangePenalty));
        if (Number.isFinite(per) && per <= 0 && per >= -4 && (out.thrownRangePenalty === null || per > out.thrownRangePenalty)) {
          out.thrownRangePenalty = per;
          out.thrownRangePenaltyLabel = label;
          used = true;
        }
      }
      // THE ABILITY A THROWN STRIKE ADDS TO DAMAGE (3.721.14, D49; Finesse
      // Thrower: "add your Dex to damage rolls instead of Str"). Only
      // "dexterity" is read; the damage step uses it when it is the higher.
      if (String(e.thrownDamageAbility ?? "").trim().toLowerCase() === "dexterity" && !out.thrownDamageAbility) {
        out.thrownDamageAbility = "dexterity";
        out.thrownDamageAbilityLabel = label;
        used = true;
      }
      // FIREARMS (3.721.28; Echoes of Steel Block 10b).
      //
      // THE FUMBLE DC: a whole number added to the weapon's own. A raise
      // (Crystalline Rounds, "+2") is added to the printed DC; a cut (Refined
      // Propellant, "reduced by 2 (minimum 4)") is floored at 4 as Weapon
      // Mastery's and Balanced's are.
      const fumbleDc = int(e.fumbleDc);
      if (fumbleDc > 0) { out.fumbleDcRaise += fumbleDc; out.fumbleDcLabels.push(`${label} +${fumbleDc}`); used = true; }
      if (fumbleDc < 0) { out.fumbleDcCut += -fumbleDc; out.fumbleDcLabels.push(`${label} ${fumbleDc}`); used = true; }
      // FIRED WHILE ENGAGED: "Firearms can be fired in melee at
      // disadvantage". The Strike is made at disadvantage while its wielder
      // is engaged, beside the core's own penalty for firing engaged.
      if (e.engagedDisadvantage === true && !out.engagedDisadvantage) {
        out.engagedDisadvantage = label;
        used = true;
      }
      // ARMOUR RENDING AGAINST NON-RIGID ARMOUR (Ballistic: "if the target's
      // worn armour is non-rigid, double the combined AR for the purpose of
      // bypassing that armour's DR"): a multiplier of 2 or more, the
      // greatest answer holding.
      const versus = Math.floor(Number(e.rendingVersusNonRigid));
      if (Number.isFinite(versus) && versus >= 2 && versus > out.rendingVersusNonRigid) {
        out.rendingVersusNonRigid = versus;
        out.rendingVersusNonRigidLabel = label;
        used = true;
      }
      if (used) out.labels.push(label);
    }
  }
  return out;
}

/**
 * A weapon's Load cost after its enhancements: never below 0.
 * @param {number} load the cost before (after Quick Reload)
 * @param {number} reduction from `weaponEnhancementsFor`
 */
export function enhancedLoad(load, reduction) {
  return Math.max(0, int(load) - Math.max(0, int(reduction)));
}

/**
 * A WEAPON'S FLAT PRECISION AS STRIKE RIDERS (3.721.54, R-0115): the rows
 * `damageRidersFor` gives a flat precision rider, so the damage formula and
 * the card treat them alike. Pure.
 */
export function enhancementPrecisionRiders(enhancement) {
  return (enhancement?.precision ?? []).map((p, i) => ({
    id: `weapon-precision-${i}`, dice: String(p.flat), count: p.flat, faces: 1, flat: p.flat,
    label: p.label, targetUuids: [], oncePerRound: false, lowHalfExtraDice: "",
    precision: true, targetFlatFooted: false
  }));
}
