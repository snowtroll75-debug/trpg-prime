/**
 * SURVIVAL (Chapter 4, page 95) — Cover Tracks and Gather Herbs. Pure;
 * no Foundry.
 *
 * NEW at 3.565.0. Track was already built (its full-Speed difficulty
 * step, and Experienced Tracker's exception to it) and Survey Wildlife
 * was fully built and feat-gated. These two were description text and
 * nothing else.
 */

import { levelDC } from "./dice/resolution.mjs";
import { rarityDCIncrease } from "./traits.mjs";

/* ------------------------------------------------------------------ *
 * COVER TRACKS                                                        *
 * ------------------------------------------------------------------ */

/**
 * "Covering your tracks and those of a small group is relatively easy
 * but for each characters' tracks that you are hiding beyond the first
 * four characters you take a -2-circumstance penalty to your Tracking
 * DC."
 */
const COVER_TRACKS_FREE_CHARACTERS = 4;
const COVER_TRACKS_PENALTY_PER_EXTRA = -2;

/**
 * The penalty to the party's Tracking DC for its size.
 *
 * IT IS A PENALTY TO A DC, NOT TO A ROLL, and the direction is the part
 * worth being careful about: this LOWERS the number a pursuer must beat,
 * so a big party is easier to follow. Reading it as a penalty to the
 * Cover Tracks check would have made a large party harder to track the
 * moment the check succeeded, which is backwards.
 *
 * FOUR IS FREE. "Beyond the first four characters" — a party of four
 * takes nothing, a party of five takes -2. Off-by-one here is the whole
 * rule, so the harness pins 4 and 5 rather than only a large number.
 *
 * @param {number} characters how many characters' tracks are hidden
 * @returns {number} zero or negative
 */
export function coverTracksPenalty(characters) {
  const count = Math.max(0, Math.trunc(Number(characters) || 0));
  const extra = Math.max(0, count - COVER_TRACKS_FREE_CHARACTERS);
  return extra * COVER_TRACKS_PENALTY_PER_EXTRA;
}

/* ------------------------------------------------------------------ *
 * GATHER HERBS                                                        *
 * ------------------------------------------------------------------ */

/**
 * "If you have 5 ranks in Survival, you can search for two different
 * types of herbs at once, and for each additional 5 ranks you have in
 * this skill, you can search for one additional herb, to a maximum of 5
 * herbs at once if you have 20 ranks."
 *
 * ONE HERB IS THE FLOOR, not zero: the paragraph before it says "you
 * must declare which herb you are looking for", so everybody gets one.
 * The ladder is 5 → 2, 10 → 3, 15 → 4, 20 → 5, which is exactly
 * `1 + floor(ranks / 5)` capped at 5 — and the book's own "maximum of 5
 * herbs at once if you have 20 ranks" is what that cap is, so a 25-rank
 * character (impossible today, but the cap is printed) still gets 5.
 *
 * @param {number} ranks Survival ranks
 * @returns {number} 1 to 5
 */
export function herbsAtOnce(ranks) {
  const held = Math.max(0, Math.trunc(Number(ranks) || 0));
  return Math.min(MAX_HERBS_AT_ONCE, 1 + Math.floor(held / RANKS_PER_EXTRA_HERB));
}

const RANKS_PER_EXTRA_HERB = 5;
const MAX_HERBS_AT_ONCE = 5;

/** Yields by degree: "Critical 4 … Success 2 … Partial 1 … Failure nothing." */
const HERB_YIELD = Object.freeze({ heroic: 4, critical: 4, success: 2, partial: 1 });

/**
 * Yields of one herb, for a degree.
 *
 * A HEROIC MATCHES THE CRITICAL rather than falling through to nothing.
 * The printed ladder stops at Critical, and the Actions Resolution Table
 * says a Heroic "is treated as a CRITICAL with extra benefit" — the same
 * rule `basicActionConditionEffects` cascades for its conditions, and
 * the same bug ("rolling better made things worse") that cost this
 * project a live test at 3.402.0.
 *
 * "Spending 8 hours doing nothing but gathering herbs from the area
 * grants 1 additional yield of each herb you're gathering" — the sole
 * activity bonus, which is why this takes it rather than the caller
 * adding one afterwards and forgetting on the failure branch. A failure
 * yields nothing, and nothing plus a bonus is still nothing.
 *
 * @param {string} degree
 * @param {boolean} soleActivity
 * @returns {number}
 */
export function herbYield(degree, soleActivity = false) {
  const base = HERB_YIELD[String(degree ?? "")] ?? 0;
  if (!base) return 0;
  return base + (soleActivity ? 1 : 0);
}

/** "A single yield of herb weighs 1/10 of a pound unless otherwise noted." */
const HERB_YIELD_WEIGHT = 0.1;

/**
 * What a number of yields weighs, in pounds.
 *
 * A FUNCTION RATHER THAN THE BARE CONSTANT, so the card cannot carry its
 * own `* 0.1` — which is what it did in the first draft, and which is a
 * second copy of a printed number living somewhere nobody would look for
 * it. `toFixed` is the caller's business; the arithmetic is this one's.
 *
 * @param {number} yields
 * @returns {number} pounds
 */
export function herbYieldWeight(yields) {
  return Math.max(0, Math.trunc(Number(yields) || 0)) * HERB_YIELD_WEIGHT;
}

/* ------------------------------------------------------------------ *
 * THE HERB'S OWN DC (3.721.72; R-0134)                                *
 * ------------------------------------------------------------------ */

/**
 * "Each herb has a level-based difficulty. At the end of the time spent
 * gathering, attempt a Survival check against each herb's difficulty."
 * Graham, 17 December 2026: "Gather Herbs should have its DC based upon the
 * Herb you are looking for." The herb's level DC, not the gatherer's.
 *
 * @param {number} level the herb's printed level
 * @returns {number|null} null when the herb has no level to read
 */
function herbGatherDC(level) {
  if (level === null || level === undefined || level === "") return null;
  const n = Number(level);
  if (!Number.isFinite(n) || n < 0) return null;
  return levelDC(Math.trunc(n));
}

/** A compendium entry's traits as words: printed "Consumable Herb Uncommon". */
function herbTraitWords(entry = {}) {
  const traits = entry?.traits ?? entry?.system?.traits ?? "";
  const text = Array.isArray(traits) ? traits.join(" ") : String(traits ?? "");
  return text.split(/[\s,;]+/).map((w) => w.trim()).filter(Boolean);
}

/** Whether a compendium entry is a herb: the printed "Herb" trait. */
function isHerbEntry(entry = {}) {
  return herbTraitWords(entry).some((w) => w.toLowerCase() === "herb");
}

/**
 * The herbs a gatherer may declare, from compendium index entries: lowest
 * level first, then by name; one per name (the first pack listed wins), and
 * only those with a level to set the DC from.
 *
 * AN UNCOMMON OR RARE HERB IS HARDER TO FIND: +2 or +5 on its DC (Graham, 17
 * December 2026: "Yes it should be harder to find"), the trait's own "All
 * checks in relation to the entity with this trait have their DC increased".
 *
 * @param {Array<{name:string, traits:any, level:any, uuid?:string}>} entries
 * @returns {Array<{name:string, level:number, dc:number, rarity:number, uuid:string}>}
 */
export function herbChoices(entries = []) {
  const seen = new Set();
  const out = [];
  for (const e of Array.from(entries ?? [])) {
    if (!isHerbEntry(e)) continue;
    const name = String(e?.name ?? "").trim();
    const base = herbGatherDC(e?.level);
    if (!name || base === null || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    const rarity = rarityDCIncrease(herbTraitWords(e).join(", "));
    out.push({ name, level: Math.trunc(Number(e.level)), dc: base + rarity, rarity, uuid: String(e?.uuid ?? "") });
  }
  return out.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}
