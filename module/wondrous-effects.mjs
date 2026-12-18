/**
 * Wondrous items, wired (Chapter 11).
 *
 * Shaped deliberately like `rune-effects.mjs`, because the question is
 * the same one: this item is on the character — what does it change?
 * Returning `{bonuses, summary, reported, hp, problems}` lets the actor
 * pool the bonuses and the sheet print the rest, the same division the
 * runes already use.
 *
 * INVESTED, NOT EQUIPPED. Every wondrous item in the chapter carries the
 * Invested trait and says "when you invest" — so the gate is investment,
 * not the equipped flag a weapon uses. A wondrous item sitting in your
 * pack, or worn but not invested, contributes nothing.
 */

import { WONDROUS_ABILITIES } from "./wondrous-data.mjs";
import { drMultiplier } from "./combat/damage.mjs";

const SYSTEM_ID = "trg-prime";

/** The authored abilities of one item, or an empty list. */
export function wondrousAbilitiesOf(item) {
  const wondrous = item?.flags?.[SYSTEM_ID]?.wondrous;
  if (!wondrous) return [];
  // A BUILT ITEM CARRIES ITS OWN ABILITIES. The shipped twenty-seven are
  // keyed by name in wondrous-data.mjs, which cannot work for something
  // a player invented five minutes ago — and an item that did nothing
  // would be the exact state this whole feature exists to end. The flag
  // wins where there is one; the table is the fallback.
  if (Array.isArray(wondrous.abilities) && wondrous.abilities.length) return wondrous.abilities;
  return WONDROUS_ABILITIES[item.name] ?? [];
}

/** Is this a wondrous item the system has abilities for? */
export function isWondrous(item) {
  return Boolean(item?.flags?.[SYSTEM_ID]?.wondrous);
}

/**
 * Does this character meet an ability's own restriction?
 *
 * Faith's Eye works for "any cleric or crusader"; a Wizardry Ring's
 * Arcana bonus applies "if the wearer is an arcane spell caster". Both
 * are printed conditions on the ability rather than on the item, so they
 * are checked per ability — the ring is still a Spell Adder for anyone.
 */
export function abilityApplies(ability, { className = "", tradition = "", traits = "", featNames = [], highMagicCaster = false, race = "" } = {}) {
  // A RACE (3.721.56, R-0117; Graham's ruling 5): a built item "keyed to be
  // used by a specific race" works for that race alone.
  if (ability?.requiresRace) {
    if (String(race ?? "").trim().toLowerCase() !== String(ability.requiresRace).trim().toLowerCase()) return false;
  }
  if (ability?.requiresClass?.length) {
    const have = String(className ?? "").trim().toLowerCase();
    if (!ability.requiresClass.includes(have)) return false;
  }
  if (ability?.requiresArcaneCaster) {
    if (!/\barcane\b/i.test(String(tradition ?? ""))) return false;
  }
  // AN ARCANE OR A HIGH MAGIC CASTER (3.690.0; Eldritch Arts Block 9c):
  // Tesra'Anvir's "+4 Spell Adder for all arcane & high magic casters".
  if (ability?.requiresArcaneOrHighMagicCaster) {
    if (!/\barcane\b/i.test(String(tradition ?? "")) && !highMagicCaster) return false;
  }
  // A CREATURE TRAIT OR A FEAT (3.626.0): "Requirement You possess the
  // Unliving trait" (Shroud of Borrowed Warmth); "Requirements You possess
  // Recite from the Text" (the Concordance's Perfect Reference).
  if (ability?.requiresTrait) {
    const want = String(ability.requiresTrait).trim().toLowerCase();
    const have = String(traits ?? "").toLowerCase().split(/[,\s]+/).filter(Boolean);
    if (!have.includes(want)) return false;
  }
  if (ability?.requiresFeat) {
    const want = String(ability.requiresFeat).trim().toLowerCase();
    if (!(featNames ?? []).some((n) => String(n).trim().toLowerCase() === want)) return false;
  }
  return true;
}

/** The actor-effect flag a limited-use activation carries: "itemId:index". */
export const WONDROUS_ACTIVATION_FLAG = "wondrousActivation";

/**
 * The limited-use abilities switched on right now (3.721.56, R-0117; ruling 6:
 * a Use turns the bonus on for 1 minute). Read off the owning actor's effects,
 * which the core removes when their minute is up.
 * @returns {Set<string>} "itemId:index"
 */
function wondrousActivations(effects = []) {
  const on = new Set();
  for (const effect of effects ?? []) {
    if (effect?.disabled) continue;
    const key = effect?.flags?.[SYSTEM_ID]?.[WONDROUS_ACTIVATION_FLAG];
    if (key) on.add(String(key));
  }
  return on;
}

/**
 * What one wondrous item contributes.
 *
 * @param {Item} item
 * @param {{className?: string, tradition?: string}} [context]
 * @returns {{bonuses: Array<{target: string, entry: object}>,
 *   hp: number, summary: string[], reported: string[], spells: object[],
 *   problems: string[]}}
 */
export function wondrousBonusesFor(item, context = {}) {
  const out = {
    bonuses: [], hp: 0, summary: [], reported: [], spells: [], problems: [],
    spellAdders: [], baseDR: [], resistances: [], conditionals: [], defenceRows: []
  };
  const abilities = wondrousAbilitiesOf(item);
  const itemKey = String(item?.id ?? item?._id ?? "");
  const activations = context.activations instanceof Set
    ? context.activations
    : wondrousActivations(Array.from(item?.parent?.effects ?? []));
  if (!abilities.length) {
    // A wondrous item with no authored abilities is a gap worth saying
    // out loud rather than an item that quietly does nothing — which is
    // precisely the state every one of them was in before 3.247.0.
    if (isWondrous(item)) {
      out.problems.push(`${item.name}: no abilities are recorded for this item yet.`);
    }
    return out;
  }

  for (const [index, ability] of abilities.entries()) {
    // LIMITED USE (3.721.56, R-0117; ruling 6): a built ability with uses per
    // day does nothing until it is Used, and then for 1 minute.
    if (Number(ability?.usesPerDay) > 0 && !activations.has(`${itemKey}:${index}`)) {
      out.reported.push(`${ability.label ?? item.name}: ${describe(ability)} — ${ability.usesPerDay}/day; Use the item to turn it on for 1 minute.`);
      continue;
    }
    // A NARROW BONUS (3.721.56, R-0117; ruling 3) applies to its scope alone:
    // a roll's tick-box (pre-ticked where the roll proves the scope), or the
    // core's per-attack DB rows. Never a pooled bonus to the whole of it.
    if (ability?.conditional || Array.isArray(ability?.defenceRows)) {
      if (!abilityApplies(ability, context)) {
        out.reported.push(`${ability.label}: ${describe(ability)} — not applied, this ability is restricted.`);
        continue;
      }
      if (ability.conditional) {
        out.conditionals.push({
          kind: "modifier", value: Number(ability.value) || 0, type: ability.bonusType ?? "status",
          when: ability.conditional.when, auto: Boolean(ability.conditional.auto),
          label: ability.conditional.label ?? ability.label, text: ability.conditional.text ?? describe(ability)
        });
        out.summary.push(ability.conditional.text ?? describe(ability));
      }
      for (const row of ability.defenceRows ?? []) {
        out.defenceRows.push({ ...row, source: `wondrous:${itemKey}` });
        out.summary.push(row.label ?? describe(ability));
      }
      continue;
    }
    // A CHARGED ITEM'S ABILITIES STOP WITH ITS CHARGE (3.690.0; Eldritch Arts
    // Block 9c, H23). The Orb: "Such abilities will stop working if the Orb is
    // reduced to 2 PP or less" — `minItemPP: 3` on each, read against the
    // item's own PP (`system.uses`).
    const minPP = Math.trunc(Number(ability?.minItemPP) || 0);
    if (minPP > 0 && Math.trunc(Number(item?.system?.uses ?? 0) || 0) < minPP) {
      out.reported.push(`${ability.label ?? item.name}: ${describe(ability)} — not working, ${item.name} holds fewer than ${minPP} PP.`);
      continue;
    }
    // A RESISTANCE (3.690.0, H23): the Orb of Emberlight's "fire resistance".
    // A damage type, joined to the bearer's resistances as a rune's are.
    if (ability.kind === "resistance") {
      const type = String(ability.damageType ?? ability.value ?? "").trim().toLowerCase();
      if (type && abilityApplies(ability, context) && !out.resistances.includes(type)) out.resistances.push(type);
      out.summary.push(describe(ability));
      continue;
    }
    // SPELL ADDERS ARE NOW RATED, not merely reported (3.332.0). Every
    // carrier of this ability printed a note and did nothing; the
    // mechanic is defined in the familiars pack ("a +1 Spell Adder
    // allowing you to cast any one spell from your repertoire each day
    // with no power point cost") and now lives in magic/spell-adder.mjs.
    // The note is still pushed, because the sheet's item card is where a
    // player reads what a ring does.
    if (ability.kind === "spellAdder") {
      const value = Math.floor(Number(ability.value) || 0);
      if (value > 0 && abilityApplies(ability, context)) {
        // FOR SOME SPELLS ONLY (3.690.0, H23): the Orb of Emberlight's "+1 Spell
        // Adder for spells with the fire trait" — `spellTraits`, read by the
        // cast (a use of it pays only for a spell with one of them).
        const spellTraits = (Array.isArray(ability.spellTraits) ? ability.spellTraits : [])
          .map((t) => String(t ?? "").trim().toLowerCase()).filter(Boolean);
        out.spellAdders.push({ label: ability.label ?? item.name, value, ...(spellTraits.length ? { spellTraits } : {}) });
        // NOT "APPLIED BY HAND" (3.721.75, R-0137). Graham, 18 Dec 2026: the
        // Magic Items tab's "Applied by hand" card listed "Acts as a Spell
        // Adder +1." for a Wizardry Ring, though the cast has paid with it
        // since 3.332.0. The note goes on the item's own line instead; only a
        // restricted adder, which this character cannot use, is reported.
        out.summary.push(describe(ability));
      } else if (value > 0) {
        out.reported.push(`${ability.label ?? item.name}: ${describe(ability)} — not applied, this ability is restricted.`);
      }
      continue;
    }
    // A CONTAINER IS MODELLED TOO (3.721.75, R-0137): the Never-Ending Stash
    // Sack's "always weighs the same" and its capacity are the Stowed tick
    // box's (stowage.mjs, 3.617.0), so its note belongs on the item's line,
    // not under "Applied by hand".
    if (ability.kind === "container") {
      const capacity = Math.max(0, Math.floor(Number(ability.capacity) || 0));
      out.summary.push(capacity ? `Holds ${capacity.toLocaleString("en-GB")} lbs, weight unchanged` : String(ability.note ?? "").replace(/\.$/, ""));
      continue;
    }
    // BASE DR IS ARMOUR (3.617.0, Graham's R17 of block 37). Not a bonus to
    // the DR pool: it is collected here and the damage paths take the
    // higher of it and worn armour's DR. The old reported twin of this row
    // is gone, so a stored copy of it is skipped rather than counted twice.
    // A RESTRICTED BUILT ARMOUR OR SPELL (3.721.56): read before the two kinds
    // that are not pooled. Nothing the shipped items carry sets a restriction
    // on either, so they read as before.
    if ((ability.kind === "baseDR" || ability.kind === "spell") && !abilityApplies(ability, context)) {
      out.reported.push(`${ability.label}: ${describe(ability)} — not applied, this ability is restricted.`);
      continue;
    }
    if (ability.kind === "baseDR") {
      if (ability.reported) continue;
      const value = Math.max(0, Math.floor(Number(ability.value) || 0));
      const armourHP = Number(ability.armourHP) || bracersArmourHP(value);
      out.baseDR.push({
        itemId: item.id ?? item._id ?? "",
        itemName: item.name ?? ability.label ?? "",
        value,
        armourHP,
        stored: item?.flags?.[SYSTEM_ID]?.[BRACERS_FLAG] ?? null
      });
      out.summary.push(`${describe(ability)} (armour, ${armourHP} HP)`);
      continue;
    }
    if (ability.reported) {
      out.reported.push(ability.note ?? "");
      continue;
    }
    if (ability.kind === "spell") {
      out.spells.push({
        spell: ability.spell, frequency: ability.frequency, note: ability.note ?? "",
        ...(ability.duration ? { duration: ability.duration } : {}),
        // A PRINTED ACTIVATION (3.626.1): the Lantern of the Veil's "Engage
        // (1 AP)" is not the spell's own 2 AP — the same `castAP` a specific
        // item's `activationAP` already carries into the grant.
        ...(Number(ability.castAP) > 0 ? { castAP: Math.trunc(Number(ability.castAP)) } : {})
      });
      out.summary.push(`${ability.spell}${ability.note ? ` (${ability.note})` : ""}`);
      continue;
    }
    if (!abilityApplies(ability, context)) {
      out.reported.push(
        `${ability.label}: ${describe(ability)} — not applied, this ability is restricted.`);
      continue;
    }
    if (ability.hp) {
      out.hp += Number(ability.value) || 0;
      out.summary.push(describe(ability));
      continue;
    }
    if (!ability.target) {
      out.reported.push(ability.note ?? describe(ability));
      continue;
    }
    // ALL SAVES (3.617.0, B17 of block 37): one ability, three pools. AND THE
    // SAVES TICKED (3.721.56, R-0117; ruling 1): one, two or three.
    const ticked = Array.isArray(ability.saves) && ability.target === "system.combat.saves"
      ? ability.saves.filter((s) => ["fortitude", "reflex", "will"].includes(s)) : null;
    if (ability.kind === "saveBonus" && (ability.save === "all" || ticked)) {
      for (const save of ticked ?? ["fortitude", "reflex", "will"]) {
        out.bonuses.push({
          target: `system.combat.saves.${save}`,
          entry: {
            label: ability.label,
            value: Number(ability.value) || 0,
            type: ability.bonusType ?? "resistance",
            source: `wondrous:${item.id ?? item._id ?? ability.label}`
          }
        });
      }
      out.summary.push(describe(ability));
      continue;
    }
    out.bonuses.push({
      target: ability.target,
      entry: {
        label: ability.label,
        value: Number(ability.value) || 0,
        type: ability.bonusType ?? "item",
        source: `wondrous:${item.id ?? item._id ?? ability.label}`
      }
    });
    out.summary.push(describe(ability));
  }
  return out;
}

/** One ability, as a player would read it on the sheet. */
export function describe(ability) {
  const sign = (Number(ability?.value) || 0) >= 0 ? "+" : "";
  const amount = `${sign}${Number(ability?.value) || 0}`;
  const type = ability?.bonusType ? `${ability.bonusType} ` : "";
  switch (ability?.kind) {
    case "stat": return `${amount} ${type}to ${capitalise(ability.stat)}`;
    case "saveBonus": return `${amount} ${type}to ${Array.isArray(ability.saves) ? (ability.saves.length === 3 ? "all" : ability.saves.map(capitalise).join(" and ")) : capitalise(ability.save)} saves`;
    case "skillBonus": return `${amount} ${type}to ${capitalise(ability.skill)}`;
    case "drBonus": return `${amount} ${type}to DR`;
    case "baseDR": return `DR ${Number(ability.value) || 0}`;
    case "dbBonus": return `${amount} ${type}to DB`;
    case "hp": return `${amount} ${type}to hit points`;
    case "spellAdder": return `Spell Adder ${amount}${Array.isArray(ability.spellTraits) && ability.spellTraits.length ? ` (${ability.spellTraits.join(", ")} spells)` : ""}`;
    case "resistance": return `Resistance to ${String(ability.damageType ?? ability.value ?? "").toLowerCase()}`;
    // A USE A MODULE RUNS (3.626.0) read "+0" on the sheet (3.626.1; found
    // live on 0.8.0): said as the activation it is.
    case "use": {
      const freq = String(ability.frequency ?? "").trim();
      const when = freq === "daily" ? "1/day" : freq === "focus" ? "Focus" : freq === "atWill" ? "at will" : freq;
      const parts = [ability.activation, when].filter(Boolean);
      return `${ability.label ?? "Use"}${parts.length ? ` (${parts.join(", ")})` : ""}`;
    }
    case "note": return String(ability.note ?? ability.label ?? "");
    default: return `${amount} ${type}`.trim();
  }
}

function capitalise(text) {
  const value = String(text ?? "");
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * INVESTED AND WORN (3.617.0, Graham's R16 of block 37: keep investment for
 * items with the Invested trait, "and require them to be worn (equipped)
 * too"). Investment alone used to be the gate, so two invested Belts of Vital
 * Stamina in a backpack gave +10 HP. A carried container — the Never-Ending
 * Stash Sack, "held", not worn — needs only its investment.
 */
export function wondrousActive(item) {
  // CARRIED, NOT WORN (3.721.76, R-0138). Graham, 18 December 2026, of a book
  // he built with a +1 Spell Adder: "the item is a book and only needs to be
  // invested to add the bonus, not held." A built item can say so; R16's
  // "invested and worn" stays the rule for every item that does not.
  const carried = Boolean(item?.flags?.[SYSTEM_ID]?.wondrous?.carried);
  // WORKS WITHOUT INVESTMENT (3.721.56, R-0117; ruling 10): a built item can
  // say so. Worn is still required, unless it is also carried.
  if (item?.flags?.[SYSTEM_ID]?.wondrous?.noInvestment) return carried || Boolean(item?.system?.equipped);
  if (!item?.system?.invested) return false;
  const abilities = wondrousAbilitiesOf(item);
  const carriedOnly = abilities.length > 0 && abilities.every((a) => a?.kind === "container");
  return carried || carriedOnly || Boolean(item?.system?.equipped);
}

/**
 * What it takes to make this item work, in words: "invest and wear it",
 * "wear it" (no investment), "invest it" (carried), or "carry it" (both).
 */
export function wondrousNeeds(item) {
  const w = item?.flags?.[SYSTEM_ID]?.wondrous ?? {};
  if (w.noInvestment) return w.carried ? "carry it" : "wear it";
  return w.carried ? "invest it" : "invest and wear it";
}

/**
 * Every INVESTED wondrous item's contribution, gathered.
 *
 * Investment is the gate, and it is the whole difference between this
 * and the rune version: "when you invest the sash, you gain..."
 */
export function wondrousBonusesForActor(items = [], context = {}) {
  const all = {
    bonuses: [], hp: 0, summary: [], reported: [], spells: [], problems: [],
    spellAdders: [], baseDR: [], resistances: [], conditionals: [], defenceRows: []
  };
  for (const item of items ?? []) {
    if (!isWondrous(item)) continue;
    if (!wondrousActive(item)) continue;
    const result = wondrousBonusesFor(item, context);
    all.bonuses.push(...result.bonuses);
    all.hp += result.hp;
    all.summary.push(...result.summary);
    all.reported.push(...result.reported.filter(Boolean));
    all.spells.push(...result.spells.map((s) => ({ ...s, itemId: item.id, itemName: item.name })));
    all.spellAdders.push(...result.spellAdders);
    all.baseDR.push(...result.baseDR);
    for (const type of result.resistances ?? []) if (!all.resistances.includes(type)) all.resistances.push(type);
    all.conditionals.push(...(result.conditionals ?? []).map((c, i) => ({ ...c, id: `wondrous-${item.id ?? item._id}-${i}` })));
    all.defenceRows.push(...(result.defenceRows ?? []));
    all.problems.push(...result.problems);
  }
  return all;
}

/* ───────────────────────── Bracers of Armour (R17) ───────────────────────── */

/** The item flag holding a pair of bracers' magical-armour HP. */
export const BRACERS_FLAG = "bracersArmour";

/** "At 0 the bracers go inert for 1 hour." */
export const BRACERS_INERT_SECONDS = 3600;

/** The chapter's pool for each Base DR: 20, 30, 40, 60, 80. */
const BRACERS_HP = Object.freeze({ 1: 20, 2: 30, 3: 40, 4: 60, 5: 80 });

/** The magical armour's HP for a Base DR (a built pair has no printed figure). */
export function bracersArmourHP(dr) {
  return BRACERS_HP[Math.floor(Number(dr) || 0)] ?? 0;
}

/**
 * One pair's state now: its HP, whether it is inert, and the DR it gives.
 * An hour after going inert it returns "at full HP" — read, not written, so
 * no clock has to wake anything up.
 */
export function bracersState(entry, now = 0) {
  const max = Math.max(0, Number(entry?.armourHP) || bracersArmourHP(entry?.value));
  const value = Math.max(0, Math.floor(Number(entry?.value) || 0));
  const stored = entry?.stored ?? {};
  const inertUntil = Number(stored?.inertUntil) || 0;
  if (inertUntil && Number(now) < inertUntil) {
    return { dr: 0, hp: 0, max, inert: true, inertUntil };
  }
  const raw = Number(stored?.hp);
  const hp = inertUntil || !Number.isFinite(raw) ? max : Math.min(max, Math.max(0, raw));
  return { dr: hp > 0 ? value : 0, hp, max, inert: false, inertUntil: 0 };
}

/**
 * "You may only benefit from the highest Base DR that you gain": of every
 * pair worn, the one giving the most DR now. Its id is what the damage
 * paths drain.
 *
 * `effective` IS THE DR A BLOW MEETS (3.617.1, Graham's answers to the
 * 3.617.0 drive):
 *   Q1 — the Base DR scales like armour, but by the wearer's BSB, as Mage
 *        Armour's does, not by BDB: Base DR × the multiplier for the BSB.
 *   Q2 — never more than the pool has left: the bracers "stop only what
 *        they have left", so a pair on 1 HP stops 1.
 */
export function bracersBaseDR(entries = [], now = 0, bsb = 0) {
  let best = { dr: 0, effective: 0, hp: 0, max: 0, inert: false, inertUntil: 0, itemId: "", itemName: "",
    source: "item", effectId: "", castId: null, lockoutMinutes: 0 };
  for (const entry of entries ?? []) {
    const state = {
      ...bracersState(entry, now),
      itemId: entry.itemId ?? "",
      itemName: entry.itemName,
      // A SPELL'S ARMOUR IS ONE MORE ENTRY (3.617.2, Mage Armour; MA2: only
      // the highest Base DR counts). It carries the caster's BSB from the
      // cast and the CL 6 multiplier step; see magic/spell-armour.mjs.
      source: entry.source === "effect" ? "effect" : "item",
      effectId: entry.effectId ?? "",
      castId: entry.castId ?? null,
      lockoutMinutes: Number(entry.lockoutMinutes) || 0
    };
    const ownBsb = entry.bsb === undefined || entry.bsb === null ? bsb : entry.bsb;
    const multiplier = drMultiplier(ownBsb) + Math.max(0, Math.trunc(Number(entry.multiplierBonus) || 0));
    state.effective = Math.min(Math.max(0, Math.floor(Number(state.dr) || 0)) * multiplier, state.hp);
    if (state.effective > best.effective || (!best.itemId && !best.effectId && state.inert)) best = state;
  }
  return best;
}

/**
 * The pool after the bracers' DR stopped `stopped` damage. At 0 they go
 * inert for an hour.
 */
export function bracersAfterDrain(state, stopped, now = 0) {
  const hp = Math.max(0, (Number(state?.hp) || 0) - Math.max(0, Math.floor(Number(stopped) || 0)));
  return hp > 0
    ? { hp, inertUntil: 0, inert: false }
    : { hp: 0, inertUntil: Number(now) + BRACERS_INERT_SECONDS, inert: true };
}
