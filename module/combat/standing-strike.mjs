/**
 * WHAT A WEAPON'S STRIKE STARTS FROM, FOR THE COMBAT TAB (3.721.120, R-0198).
 *
 * Graham, 29 December 2026, of the Attacks card: "Lets do them all". The Items
 * tab lists a weapon's own printed damage; the card says what it is worth in
 * this character's hands: the attack bonus, and the damage with the BAB's
 * dice, the Strength and everything else that is always there.
 *
 * WHAT IS LEFT OUT, because only the roll can know it: the target, range,
 * flanking, cover, the multiple attack penalty, the ammunition chosen, and
 * any bonus the player is asked about. The card says so.
 *
 * THE SAME HELPERS AS THE ROLLS. The weapon's attack rows are
 * `weaponManeuverModifiers`, which the maneuvers already use for "your attack
 * bonus with the weapon"; the damage is `buildWeaponDamageFormula`. The rest
 * follows `rollWeaponAttack` and `resolveWeaponDamageInScope` line by line,
 * and `verify-fixes-3721-120` counts the rows those two add, so a new one
 * there has to be answered for here.
 */
import { applyStacking } from "../dice/resolution.mjs";
import { weaponManeuverModifiers } from "./attack-workflow.mjs";
import {
  baseDamageDice, buildWeaponDamageFormula, extractTraitValue, finesseAdjustment, handAndAHalfStrengthBonus,
  itemDamageExcess, propulsiveStrengthBonus, rangedAbilityAdjustment, weaponQualityDamageBonus
} from "./attack.mjs";
import { attackBaseOf, attackBaseRow, spellcraftAttackRow } from "./attack-base.mjs";
import {
  bestMeleeAbility, declaredMeleeAbilities, declaredRangedAbilities, weaponDamageAbility
} from "./melee-ability.mjs";
import { armouredFistProfile } from "../armour-descriptions.mjs";
import { stoneFistProfile } from "../elixirs.mjs";
import { findMarker } from "../magic/markers.mjs";
import {
  attackFormOf, declaredUnarmedRows, declaresUnarmedAbilities, unarmedAbilityCarriers, unarmedProfile, weaponScalingProfile, withUnarmedProfile
} from "./unarmed-profile.mjs";
import { traitsWithGroupGrants } from "./strike-options.mjs";
import { heldInTwoHandGrip, itemRequiredHands, twoHandedStrengthApplies } from "../held-items.mjs";
import { steppedCreatureDamage } from "../creature-attacks.mjs";
import { equipmentSizeSteps } from "../magic/size-step.mjs";
import { isUnarmedAttack } from "./unarmed.mjs";
import { racialAttackBonuses } from "../feats.mjs";
import { wildShapeAttackBonus } from "../druid.mjs";
import { FEROCIOUS_MODIFIER, ferociousAttackBonus, inFormNow } from "../magic/wildshape-feats.mjs";
import { weaponEnhancementsFor } from "../weapon-enhancements.mjs";
import { weaponDamageBonusFor } from "../magic/weapon-damage-bonus.mjs";
import { weaponDamageBonusesOn } from "../magic/weapon-damage-bonus-workflow.mjs";
import { isStrengthBasedAttack, RAGE_BONUS } from "./rage.mjs";
import { isRaging } from "./rage-workflow.mjs";
import { inAnyWeaponGroup } from "../weapon-groups.mjs";
import { weaponExemplarBonusFor, weaponExemplarPicks, weaponExemplarTierCount } from "../fighter.mjs";
import { runeBonusesFor } from "../rune-effects.mjs";
import { runeDamageFor } from "../rune-damage.mjs";
import { creatureSecondaryPackets } from "./creature-secondary.mjs";
import { oilCoatOf, riderAttackRow, riderDamageBonus } from "../oils.mjs";
import { improvisedAttackModifier } from "../goods.mjs";
import { standingDamageBonus } from "./damage-conditionals-workflow.mjs";
import { DAMAGE_TYPES } from "../config.mjs";

const SYSTEM_ID = "trg-prime";
const list = (v) => Array.from(v ?? []);
const signed = (n) => (n < 0 ? String(n) : `+${n}`);
const featCalled = (actor, name) => list(actor.items).some((i) => i.type === "feat" && String(i.name).trim().toLowerCase() === name);
const setting = (key) => {
  try { return Boolean(globalThis.game?.settings?.get(SYSTEM_ID, key)); } catch { return false; }
};
const coatNow = () => ({
  worldTime: Number(globalThis.game?.time?.worldTime ?? 0),
  combatId: globalThis.game?.combat?.id ?? null,
  round: globalThis.game?.combat ? Number(globalThis.game.combat.round ?? 0) : null
});

/** The weapon as a Strike reads it: gauntlets, trained fists, granted traits. */
function strikeView(actor, weapon) {
  const carriers = [...list(actor.items), ...list(actor.appliedEffects ?? actor.effects)];
  const bab = Number(actor.system?.combat?.bab?.total ?? 0);
  const fist = armouredFistProfile(weapon, list(actor.items)).data;
  const unarmed = unarmedProfile(fist, declaredUnarmedRows(carriers), bab);
  const stone = stoneFistProfile(weapon.system, Boolean(findMarker(actor, "fistOfRock")));
  let data = withUnarmedProfile(fist, unarmed);
  if (stone) data = { ...data, ...stone };
  const thrown = data.attackMode === "thrown";
  const enhancement = weaponEnhancementsFor(weapon, actor, null, { thrown });
  const granted = traitsWithGroupGrants(data.traits, carriers, {
    group: data.group,
    oneHanded: itemRequiredHands(weapon, actor.system?.identity?.size ?? "medium") < 2 && !heldInTwoHandGrip(weapon),
    unarmed: attackFormOf(data) === "unarmed" || declaresUnarmedAbilities(unarmedAbilityCarriers(actor), weapon)
  });
  data = { ...data, traits: [granted, ...enhancement.traits].filter(Boolean).join(", ") };
  return { data, unarmed, stone, enhancement, carriers, bab, thrown, ranged: ["missile", "thrown"].includes(data.attackMode) };
}

/** The attack bonus this weapon starts from, and the rows that make it. */
export function standingAttack(actor, weapon, view = strikeView(actor, weapon)) {
  const system = actor.system ?? {};
  const { data, ranged, carriers } = view;
  const ability = Number(system.combat?.attack?.ability ?? 0);
  const dexterity = Number(system.attributes?.dexterity?.total ?? 0);
  const rows = [...(system.combat?.attack?.checkModifiers
    ?? [{ label: "Attack bonus", value: Number(system.combat?.attack?.total ?? 0), type: "untyped" }])];
  const base = attackBaseRow(weapon, system);
  if (base) rows.push(base);
  const spellcraft = attackBaseOf(weapon) === "spellcraft";
  const finesse = !ranged && /\bfinesse\b/i.test(String(data.traits ?? ""));
  const swap = spellcraft ? 0 : ranged ? rangedAbilityAdjustment(true, ability, dexterity) : finesseAdjustment(finesse, ability, dexterity);
  if (swap) rows.push({ label: ranged ? "Ranged (Dexterity)" : "Finesse (Dexterity)", value: swap, type: "untyped" });
  if (spellcraft) {
    const row = spellcraftAttackRow(weapon, system, Number(system.combat?.attack?.total ?? 0));
    if (row) rows.push(row);
  } else {
    const declared = ranged ? declaredRangedAbilities(carriers, data) : declaredMeleeAbilities(carriers, "attack");
    const better = declared.length ? bestMeleeAbility(declared, system.attributes ?? {}, ability + swap) : null;
    if (better) rows.push({ label: better.label, value: better.delta, type: "untyped" });
  }
  // The weapon's own rows. Finesse is settled above, on the traits as granted.
  rows.push(...weaponManeuverModifiers(actor, weapon).filter((r) => !/^Finesse \(Dexterity\)/.test(r.label)));
  // A bonus of the weapon's that waits to know it is thrown.
  if (view.thrown) {
    const always = weaponEnhancementsFor(weapon, actor).attackRows.map((r) => r.label);
    rows.push(...view.enhancement.attackRows.filter((r) => !always.includes(r.label)));
  }
  const oiled = riderAttackRow(oilCoatOf(weapon), coatNow());
  if (oiled) rows.push(oiled);
  const improvised = improvisedAttackModifier(data, weapon.name);
  if (improvised) rows.push(improvised);
  rows.push(...racialAttackBonuses(
    list(actor.items).filter((i) => ["feat", "ability"].includes(i.type)).map((i) => i.name),
    { attackMode: data.attackMode, group: data.group }
  ));
  const wild = wildShapeAttackBonus({
    actor, weaponName: weapon.name, weaponNatural: Boolean(data.natural), shapeWeapon: Boolean(weapon.flags?.[SYSTEM_ID]?.shapeWeapon)
  });
  if (wild) rows.push({ label: "Wild Shape (natural weapon)", value: wild, type: "class" });
  const ferocious = ferociousAttackBonus({
    featNames: list(actor.items).filter((i) => i.type === "feat").map((i) => i.name),
    inForm: inFormNow({ effects: list(actor.effects), items: list(actor.items) }),
    weaponName: weapon.name, weaponNatural: Boolean(data.natural)
  });
  if (ferocious) rows.push({ ...FEROCIOUS_MODIFIER, value: ferocious });
  if (!ranged && itemRequiredHands(weapon, system.identity?.size ?? "medium") === 2 && featCalled(actor, "vanguard")) {
    rows.push({ label: "Vanguard (two-handed)", value: 1, type: "class" });
  }
  if (view.thrown && featCalled(actor, "throw anything")) rows.push({ label: "Throw Anything", value: 1, type: "circumstance" });
  const stacked = applyStacking(rows);
  return { total: stacked.total, rows: stacked.modifiers };
}

/** The damage this weapon starts from: dice, flat, type, and damage of other types. */
export function standingDamage(actor, weapon, view = strikeView(actor, weapon)) {
  const system = actor.system ?? {};
  const { data, unarmed, stone, enhancement, carriers, bab } = view;
  const raw = weapon.system ?? {};
  const why = [];
  const missile = (raw.attackMode ?? "melee") === "missile";
  const twoHanded = !view.ranged && twoHandedStrengthApplies(weapon, system.identity?.size ?? "medium");

  // The base: a stone fist, trained fists, then the weapon's own, a size up in two hands.
  const own = !stone?.damage && !unarmed?.damage;
  let base = stone?.damage ?? unarmed?.damage ?? raw.damage;
  const diceInBase = own ? baseDamageDice(raw.damage, weapon) : baseDamageDice(base);
  const more = Math.max(0, Math.floor(Number(enhancement.baseDice) || 0));
  const m = /^(\d*)d(\d+)([+-]\d+)?$/i.exec(String(base ?? "").trim());
  if (more && m) base = `${Number(m[1] || 1) + more}d${m[2]}${m[3] ?? ""}`;
  if (twoHanded && heldInTwoHandGrip(weapon)) base = steppedCreatureDamage(base, 1) ?? base;
  const grown = !unarmed?.damage && !isUnarmedAttack(raw) ? equipmentSizeSteps(actor) : 0;
  if (grown) base = steppedCreatureDamage(base, grown) ?? base;
  const quality = { bab, quality: raw.quality || "standard", material: raw.material || "", superiorTraits: raw.superiorTraits || "", baseDice: diceInBase };
  const formula = buildWeaponDamageFormula(base, { ...quality, quickDamage: setting("quickDamage"), mightyBonus: extractTraitValue(raw.traits, "mighty") || 0 });
  why.push(`${weapon.name}: ${base}`);
  if (formula !== String(base)) why.push(`With BAB ${bab}${quality.quality !== "standard" || quality.material ? ", quality and material" : ""}: ${formula}`);

  let flat = 0;
  const add = (label, value) => {
    const n = Math.trunc(Number(value) || 0);
    if (!n) return;
    flat += n;
    why.push(`${label} ${signed(n)}`);
  };

  // The ability: the weapon's own, a declared one, Finesse's Dexterity, or Strength.
  const strength = Number(system.attributes?.strength?.total ?? 0);
  const dexterity = Number(system.attributes?.dexterity?.total ?? 0);
  const finesse = !missile && /\bfinesse\b/i.test(String(raw.traits ?? "")) && dexterity > strength && featCalled(actor, "weapon finesse");
  const hardman = !missile && featCalled(actor, "proper hardman") ? Math.floor(strength * 1.5) : strength;
  let picked = { label: finesse ? "Dexterity" : "Strength", value: finesse ? dexterity : hardman };
  let declared = null;
  if (!missile) {
    declared = weaponDamageAbility(weapon, system.attributes ?? {})
      ?? bestMeleeAbility(declaredMeleeAbilities(carriers, "damage"), system.attributes ?? {}, picked.value);
    if (declared) picked = { label: declared.label, value: declared.value };
  }
  let byThrow = false;
  if (view.thrown && enhancement.thrownDamageAbility === "dexterity" && !declared && dexterity > picked.value) {
    picked = { label: "Dexterity", value: dexterity };
    byThrow = true;
  }
  add(twoHanded ? `${picked.label} ×1.5` : picked.label, missile
    ? (raw.thrownDamage === true ? picked.value : propulsiveStrengthBonus(/\bpropulsive\b/i.test(String(raw.traits ?? "")), picked.value))
    : handAndAHalfStrengthBonus(twoHanded, picked.value));
  if (isStrengthBasedAttack(raw) && !declared && !byThrow) {
    if (isRaging(actor)) add("Rage", RAGE_BONUS);
    add("Weakened", -Math.max(0, Number(actor.getConditionValue?.("weakened") ?? 0)));
  }

  add("Gravity Weapon", weaponDamageBonusFor(weaponDamageBonusesOn(actor), weapon.id));
  const specialised = list(actor.appliedEffects ?? actor.effects).filter((e) => !e.disabled)
    .map((e) => String(e.getFlag?.(SYSTEM_ID, "weaponSpecialisationGroup") ?? "").trim().toLowerCase()).filter(Boolean);
  if (inAnyWeaponGroup(raw.group, specialised)) add("Weapon Specialisation", 2);
  add("Weapon Exemplar", weaponExemplarBonusFor(weaponExemplarPicks(actor), weaponExemplarTierCount(Number(system.identity?.level ?? 0)), raw.group));
  add("Ancient Echoes", runeBonusesFor(weapon).strikeDamage);
  add(unarmed?.flatLabel || "Unarmed training", unarmed?.flat);
  const bonded = weaponScalingProfile(unarmedAbilityCarriers(actor), weapon, bab);
  add(bonded?.flatLabel || "Bonded weapon", bonded?.flat);
  const potency = Math.max(0, Number(raw.runeDamageBonus ?? 0) || 0);
  add("Potency", potency);
  // Item bonuses take the higher: each adds only what it beats the rest by.
  const itemBonus = weaponQualityDamageBonus(stone?.damage ?? unarmed?.damage ?? raw.damage, quality) + potency;
  const coat = riderDamageBonus(oilCoatOf(weapon), coatNow());
  add("Unguent", itemDamageExcess(coat, itemBonus));
  add(enhancement.damageLabels.join(", ") || "Enhancement", itemDamageExcess(enhancement.itemDamage, Math.max(itemBonus, coat)));
  add(enhancement.damageLabels.join(", ") || "Enhancement", enhancement.flatDamage);
  const standing = standingDamageBonus(actor, weapon, {
    attackMode: view.ranged ? "ranged" : "melee", attackGroup: String(raw.group ?? "").trim().toLowerCase()
  });
  add(standing.labels.join(", ") || "Bonus", standing.bonus);
  add("Spin", Math.max(0, Number(raw.spinBonus ?? 0)));

  // One figure: the formula's own flat and everything added after it.
  const parts = /^(\d+d\d+)([+-]\d+)?$/.exec(formula);
  const total = (parts ? Number(parts[2] ?? 0) : 0) + flat;
  const text = parts ? `${parts[1]}${total ? signed(total) : ""}` : `${formula}${flat ? signed(flat) : ""}`;

  const extras = [
    ...runeDamageFor(weapon).filter((r) => !r.addsToStrike && r.applies && r.type),
    ...creatureSecondaryPackets(weapon).filter((r) => r.applies),
    ...enhancement.packets
  ].map((r) => `${r.dice} ${DAMAGE_TYPES[r.type]?.label?.toLowerCase() ?? r.type}`);
  const type = stone?.damageType ?? data.damageType;
  return { text, extras, type: DAMAGE_TYPES[type]?.label ?? type ?? "", why };
}

/**
 * The Combat tab's Attacks card: every weapon in hand and every natural attack.
 *
 * @param {Actor} actor
 * @param {Array<object>} rows the Items tab's weapon rows
 * @returns {Array<object>} those rows, with `attack` and `strikeDamage`
 */
export function attackCards(actor, rows = []) {
  const out = [];
  for (const row of rows) {
    const weapon = actor.items.get(row.id);
    if (!weapon || !(weapon.system?.equipped || row.alwaysReady || weapon.system?.natural)) continue;
    const view = strikeView(actor, weapon);
    const attack = standingAttack(actor, weapon, view);
    const damage = standingDamage(actor, weapon, view);
    out.push({
      ...row,
      attack: signed(attack.total),
      attackTooltip: [...attack.rows.filter((r) => Number(r.value)).map((r) => `${r.label} ${signed(Number(r.value))}${r.applied === false ? " (not counted)" : ""}`), `Total ${signed(attack.total)}`].join("\n"),
      strikeDamage: [damage.text, ...damage.extras].join(" + "),
      damageType: damage.type,
      damageTooltip: [...damage.why, `Total ${damage.text}`].join("\n"),
      range: view.ranged || /\bthrown\b/i.test(String(view.data.traits ?? "")) ? String(row.system?.range ?? "") : ""
    });
  }
  return out;
}
