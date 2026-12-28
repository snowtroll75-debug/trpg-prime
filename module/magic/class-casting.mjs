/**
 * CASTING RULES FOR ONE CLASS'S SPELLS (3.721.10; Echoes of Steel's Warmage,
 * seam D27). Pure; no Foundry.
 *
 * Battle Casting: "For the purposes of casting your Warmage spells, light and
 * medium armour are not considered prohibited armour for arcane spellcasting.
 * Heavy armour remains prohibited … Furthermore, while wielding your Arcane
 * Armament, when you use Defensive Casting, the Spell Casting DC is increased
 * by only +2 instead of becoming Very Hard (+5). This ability only applies to
 * spells cast through your Warmage class."
 *
 * Declared on an ability or an applied effect (the declaration carriers):
 *
 *   flags.trg-prime.classCasting = {
 *     class: "Warmage",            the class whose spells it governs
 *     label: "Battle Casting",
 *     armourAllowed: ["light", "medium"],   tiers not prohibited for them
 *     defensiveDcAdd: 2,           Defensive Casting's increase for them
 *     defensiveNeedsFocus: true    …only with the casting focus in hand
 *   }
 *
 * Several declarations for one class join: the armour tiers are their union
 * (a later feat adds "heavy" to Battle Casting's two), and the cheapest
 * Defensive Casting increase that applies wins.
 *
 * WHICH SPELLS ARE "CAST THROUGH" A CLASS. The ones the core already files as
 * the class's (`spell-availability.mjs`): a repertoire pick granted by that
 * class's item, and a specialist spell of that class (Graham, 4 December 2026:
 * one learnt through the Specialist Spell feat counts). Never an innate spell,
 * and nothing granted by a race, a feat, an item or another class.
 *
 * AND ONE ADDED BY HAND THAT THE REPERTOIRE COULD HOLD (3.721.110, R-0183;
 * Graham, 28 December 2026: "Yes"): Add from Compendium and a drag leave no
 * record of a pick, so a Warmage's Mage Armour added that way paid the armour
 * penalty and the full +5 for Defensive Casting. Such a spell is the class's
 * when it is of the class's printed tradition and of its schools.
 */

import { repertoireTraitRule, spellShapeMatches } from "./repertoire.mjs";
import { spellAvailability } from "./spell-availability.mjs";

const SYSTEM_ID = "trg-prime";
const FLAG = "classCasting";
const TIERS = Object.freeze(["light", "medium", "heavy"]);

const lower = (v) => String(v ?? "").trim().toLowerCase();
const nameKey = (v) => lower(v).replace(/[^a-z0-9]+/g, " ").trim();

/** The declarations in force, normalised. Disabled carriers and malformed entries are skipped. */
export function declaredClassCasting(carriers = []) {
  const out = [];
  for (const carrier of Array.from(carriers ?? [])) {
    if (!carrier || carrier.disabled) continue;
    const raw = carrier.flags?.[SYSTEM_ID]?.[FLAG];
    for (const entry of Array.isArray(raw) ? raw : [raw]) {
      if (!entry || typeof entry !== "object") continue;
      const cls = lower(entry.class);
      if (!cls) continue;
      const armour = (Array.isArray(entry.armourAllowed) ? entry.armourAllowed : [])
        .map(lower).filter((t) => TIERS.includes(t));
      const add = Number(entry.defensiveDcAdd);
      out.push({
        class: cls,
        label: String(entry.label ?? "").trim() || String(carrier.name ?? "").trim() || "Class casting",
        armourAllowed: armour,
        defensiveDcAdd: Number.isFinite(add) ? Math.trunc(add) : null,
        defensiveNeedsFocus: entry.defensiveNeedsFocus === true
      });
    }
  }
  return out;
}

/** The marks core choosers leave on a spell a feat, race or background gave, beside `grantedBy`. */
const CHOSEN_SPELL_MARKS = Object.freeze([
  "backgroundSpell", "aspectSpecialistSpell", "menoraSpell", "urlochSpell", "noldorniSpell", "gulFyrSpell", "tirvniSpell",
  "featSpecialistSpell", "druidSpecialistSpell", "elvenMagicSpell", "elvenMagicGreaterSpell", "etherealTrick",
  "unusualMagicSpell", "verdantGnomeSpell", "arcaneKnowledge", "cloisteredPriestSpell", "primalWarriorSpell"
]);
const CHOSEN_SPELL_PREFIXES = Object.freeze(["bardSpecialistSpell", "loristSpell-"]);

/** A spell put on the sheet by hand, of a kind this class's repertoire may hold. */
function handAddedClassSpell(spell, classItem) {
  const system = spell.system ?? {};
  const flags = spell.flags?.[SYSTEM_ID] ?? {};
  if (flags.storedForeign || spellAvailability(spell).key !== "added") return false;
  if (Object.keys(flags).some((k) => flags[k] && (CHOSEN_SPELL_MARKS.includes(k) || CHOSEN_SPELL_PREFIXES.some((p) => k.startsWith(p))))) return false;
  const tradition = lower(classItem?.system?.magicalTradition);
  if (!tradition || !String(system.tradition ?? "").split(",").map(lower).includes(tradition)) return false;
  if (!spellShapeMatches(system, { tradition, category: classItem.system?.repertoireCategory })) return false;
  const schools = repertoireTraitRule(classItem, spell.parent ?? null);
  return !schools || String(system.traits ?? "").split(",").map(lower).some((t) => schools.includes(t));
}

/** Is this spell item cast through the named class? */
export function isClassSpell(spell, className) {
  const cls = lower(className);
  if (!spell || !cls) return false;
  const system = spell.system ?? {};
  if (system.innate) return false;
  const flags = spell.flags?.[SYSTEM_ID] ?? {};
  if (flags.repertoirePick && lower(flags.grantedBy?.sourceName) === cls) return true;
  if (system.specialist) {
    const classes = String(system.specialistClass ?? "").split(/[,;/]/).map(lower).filter(Boolean);
    if (classes.includes(cls)) return true;
  }
  const classItem = Array.from(spell.parent?.items ?? []).find((i) => i.type === "class" && lower(i.name) === cls);
  return Boolean(classItem) && handAddedClassSpell(spell, classItem);
}

/**
 * The rules that govern one cast.
 *
 * @param {Array<object>} declarations from declaredClassCasting
 * @param {{className: string, classSpell: boolean, focusInHand: boolean}} cast
 * @returns {{armourAllowed: string[], armourLabel: string, defensive: {dcAdd: number, label: string}|null}}
 */
export function classCastingRules(declarations = [], { className = "", classSpell = false, focusInHand = false } = {}) {
  const none = { armourAllowed: [], armourLabel: "", defensive: null };
  const cls = lower(className);
  if (!classSpell || !cls) return none;
  const mine = Array.from(declarations ?? []).filter((d) => d?.class === cls);
  if (!mine.length) return none;
  const armour = new Set();
  const armourLabels = [];
  let defensive = null;
  for (const d of mine) {
    if (d.armourAllowed?.length) {
      for (const t of d.armourAllowed) armour.add(t);
      if (!armourLabels.includes(d.label)) armourLabels.push(d.label);
    }
    if (d.defensiveDcAdd !== null && d.defensiveDcAdd !== undefined && (!d.defensiveNeedsFocus || focusInHand)) {
      if (!defensive || d.defensiveDcAdd < defensive.dcAdd) defensive = { dcAdd: d.defensiveDcAdd, label: d.label };
    }
  }
  return { armourAllowed: TIERS.filter((t) => armour.has(t)), armourLabel: armourLabels.join(", "), defensive };
}

/**
 * The tier an armour piece is worn at: its category on the main table, or for
 * the Other table (helmets, greaves, bracers) the tier the core's proficiency
 * rules give it by name. "" for a piece the core does not place.
 *
 * @param {{name?: string, category?: string}} piece
 * @param {Record<string, string[]>} otherTiers proficiency-rules.mjs OTHER_ARMOUR_TIERS
 */
export function armourPieceTier(piece, otherTiers = {}) {
  const category = lower(piece?.category);
  if (TIERS.includes(category)) return category;
  if (category === "other") {
    const key = nameKey(piece?.name);
    for (const tier of TIERS) {
      if ((otherTiers?.[tier] ?? []).some((n) => nameKey(n) === key)) return tier;
    }
  }
  return "";
}

/** The worn pieces that still penalise the cast, given the tiers allowed. */
export function piecesStillProhibited(pieces = [], armourAllowed = [], otherTiers = {}) {
  const allowed = new Set(Array.from(armourAllowed ?? []).map(lower));
  if (!allowed.size) return Array.from(pieces ?? []);
  return Array.from(pieces ?? []).filter((p) => !allowed.has(armourPieceTier(p, otherTiers)));
}

/** The cheaper of two Defensive Casting prices ({label, dcAdd}), or whichever exists. */
export function cheaperDefensive(a, b) {
  if (!a) return b ?? null;
  if (!b) return a;
  return Number(b.dcAdd) < Number(a.dcAdd) ? b : a;
}
