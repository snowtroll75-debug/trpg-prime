/**
 * Wondrous items that are USED, not only worn (3.617.0, C8 of block 37).
 *
 * Most of Chapter 11's items do their work while invested; a few have an
 * Activate line as well. The Gloves of Vitality's once-a-day heal is the
 * first given a button: "Engage (1 AP); Frequency 1/day — heal an adjacent
 * living creature … This is an essence healing effect. You can't harm undead
 * with this healing."
 *
 * The pure half: which ability a use button runs, what it says, and whether
 * today's use is spent. wondrous-use-workflow.mjs rolls and heals.
 */

import { describe, wondrousAbilitiesOf, wondrousActive } from "./wondrous-effects.mjs";
import { LIVING_KIND, kindGateResult } from "./kind-targeting.mjs";

const SYSTEM_ID = "trg-prime";

/** The item flag recording that today's use is spent. */
export const WONDROUS_USED_FLAG = "wondrousUsedToday";

/** The item flag counting each limited-use ability's uses today: `{ [index]: used }`. */
export const WONDROUS_USES_FLAG = "wondrousUses";

/**
 * A BUILT ITEM'S LIMITED-USE ABILITIES (3.721.56, R-0117; Graham's ruling 6):
 * each with its uses per day, how many are spent, and how many are left.
 * @returns {Array<{index: number, ability: object, perDay: number, used: number, left: number, text: string}>}
 */
function wondrousLimitedUses(item) {
  const used = item?.flags?.[SYSTEM_ID]?.[WONDROUS_USES_FLAG] ?? {};
  return wondrousAbilitiesOf(item).flatMap((ability, index) => {
    const perDay = Math.max(0, Math.trunc(Number(ability?.usesPerDay) || 0));
    if (!perDay) return [];
    const spent = Math.max(0, Math.trunc(Number(used?.[index]) || 0));
    return [{ index, ability, perDay, used: spent, left: Math.max(0, perDay - spent), text: describe(ability) }];
  });
}

/** The item's usable ability, or null. */
export function wondrousUseOf(item) {
  // A HEAL WITH A FORMULA, or (3.626.0) a `use` ability that names the
  // automation a companion module registered for it — Pillars of Faith's
  // Past-Life Insight, Borrowed Experience, Reveal the Unseen.
  const printed = wondrousAbilitiesOf(item).find((a) => (a?.kind === "heal" && a?.formula) || (a?.kind === "use" && a?.automation));
  if (printed) return printed;
  // OR A BUILT ITEM'S LIMITED USE (3.721.56): Use turns it on for 1 minute.
  const limited = wondrousLimitedUses(item);
  return limited.length ? { kind: "activate", label: item?.name ?? "Use", limited } : null;
}

/**
 * WORLD-CLOCK FREQUENCIES (3.721.64, R-0125; Graham's ruling of 16 Dec 2026 on
 * Dreams & Shadows' Chapter 9: "Core seam"). An activation printed "Frequency
 * 1/hour" or "1/minute" is stamped with the world time it was used
 * (`wondrousUsedAt`) and may be used again once that span has passed. "1/day"
 * reads as daily. A frequency the system does not know is refused, not run
 * without limit.
 */
export const WONDROUS_USED_AT_FLAG = "wondrousUsedAt";
const CLOCK_SECONDS = Object.freeze({ "1/minute": 60, minute: 60, "1/hour": 3600, hour: 3600 });
const KNOWN_FREQUENCIES = new Set(["daily", "focus", "atwill", ""]);

/** A use's frequency in one spelling: "1/day" is "daily", "at will" is "atwill". */
export function wondrousFrequencyKey(frequency) {
  const f = String(frequency ?? "").trim().toLowerCase();
  if (f === "1/day" || f === "day") return "daily";
  if (f === "at will" || f === "atwill") return "atwill";
  return f;
}

/** Seconds a clock frequency spans, or 0 for any other. */
export function wondrousClockSpan(frequency) {
  return CLOCK_SECONDS[wondrousFrequencyKey(frequency)] ?? 0;
}

/** Seconds until a clock-frequency use is ready again (0 = ready). */
function wondrousClockLeft(item, frequency, now = 0) {
  const span = wondrousClockSpan(frequency);
  if (!span) return 0;
  const stamp = item?.flags?.[SYSTEM_ID]?.[WONDROUS_USED_AT_FLAG];
  if (stamp === undefined || stamp === null) return 0;
  return Math.max(0, Number(stamp) + span - (Number(now) || 0));
}

/** Is this a frequency the use gate knows? */
function knownFrequency(frequency) {
  const f = wondrousFrequencyKey(frequency);
  return KNOWN_FREQUENCIES.has(f) || wondrousClockSpan(f) > 0;
}

const waitText = (seconds) => (seconds >= 120 ? `${Math.ceil(seconds / 60)} minutes` : seconds > 60 ? "about 2 minutes" : `${Math.ceil(seconds)} seconds`);

/** Is a Focus-frequency use spent until the next Refocus (3.626.0)? */
function wondrousFocusSpent(item) {
  return Boolean(item?.flags?.[SYSTEM_ID]?.wondrousFocusExpended);
}

/** Has a 1/day use been spent since the last daily preparation? */
function wondrousUsedToday(item) {
  return Boolean(item?.flags?.[SYSTEM_ID]?.[WONDROUS_USED_FLAG]);
}

/** What the use button says, or "" for an item with none. */
export function wondrousUseLabel(item, now = 0) {
  const use = wondrousUseOf(item);
  if (!use) return "";
  if (use.kind === "activate") {
    if (!wondrousActive(item)) return `${item.name}: ${wondrousActiveHint(item)} to use`;
    const left = use.limited.reduce((n, u) => n + u.left, 0);
    if (!left) return `${item.name}: used up today — renewed at daily preparation`;
    return `Use (1 minute): ${use.limited.map((u) => `${u.text}, ${u.left}/${u.perDay} left`).join("; ")}`;
  }
  const fk = wondrousFrequencyKey(use.frequency);
  const freq = fk === "daily" ? "1/day" : fk === "focus" ? "Focus" : fk === "atwill" ? "at will" : String(use.frequency ?? "");
  if (use.kind === "use") {
    if (!wondrousActive(item)) return `${use.label}: invest and wear it to use (${use.activation}${freq ? `, ${freq}` : ""})`;
    if (!knownFrequency(use.frequency)) return `${use.label}: its frequency (${freq}) is not one the system knows`;
    if (fk === "daily" && wondrousUsedToday(item)) return `${use.label}: used today`;
    const wait = wondrousClockLeft(item, use.frequency, now);
    if (wait > 0) return `${use.label}: ready again in ${waitText(wait)} (${freq})`;
    if (use.frequency === "focus" && wondrousFocusSpent(item)) return `${use.label}: expended — Refocus restores it`;
    return `${use.label} (${use.activation}${freq ? `, ${freq}` : ""})`;
  }
  if (!wondrousActive(item)) return `${use.label}: invest and wear it to heal (${use.activation}, 1/day)`;
  if (use.frequency === "daily" && wondrousUsedToday(item)) return `${use.label}: today's heal is used`;
  return `Heal an adjacent living creature ${use.formula} (${use.activation}, 1/day)`;
}

/**
 * Whether the item may be used now, and why not.
 * @returns {{ok: boolean, reason?: string}}
 */
export function wondrousUseRefusal(item, now = 0) {
  const use = wondrousUseOf(item);
  if (!use) return { ok: false, reason: "has nothing to use" };
  if (!wondrousActive(item)) {
    return { ok: false, reason: item?.flags?.[SYSTEM_ID]?.wondrous?.noInvestment ? "works only while worn" : "works only while invested and worn" };
  }
  if (use.kind === "activate" && !use.limited.some((u) => u.left > 0)) {
    return { ok: false, reason: "has no uses left today (renewed at daily preparation)" };
  }
  if (use.kind !== "activate" && !knownFrequency(use.frequency)) {
    return { ok: false, reason: `has a frequency the system does not know ("${use.frequency}"), so it is not used` };
  }
  const fk = wondrousFrequencyKey(use.frequency);
  if (fk === "daily" && wondrousUsedToday(item)) {
    return { ok: false, reason: "has already been used today (1/day, renewed at daily preparation)" };
  }
  if (fk === "focus" && wondrousFocusSpent(item)) {
    return { ok: false, reason: "is expended — Refocus restores it" };
  }
  const wait = use.kind === "activate" ? 0 : wondrousClockLeft(item, use.frequency, now);
  if (wait > 0) {
    return { ok: false, reason: `is not ready again for ${waitText(wait)} (${use.frequency})` };
  }
  return { ok: true };
}

/**
 * "Heal an adjacent LIVING creature": the reason a patient is refused, or "".
 * Living is "neither undead nor a construct" — the kind gate's own answer
 * (kind-targeting.mjs), so a character with no creature type is living.
 */
export function wondrousUsePatientRefusal(patientSystem, patientName = "The target") {
  const gate = kindGateResult({}, patientSystem ?? {}, LIVING_KIND, patientName);
  return gate.allowed ? "" : gate.reason;
}

/* ─────────────────────── the Agile Sash's removal ─────────────────────── */

/** When the item last began to be worn and invested (world seconds). */
export const WORN_SINCE_FLAG = "wornSince";

/** "After wearing the belt (invested) for 24 hours". */
export const REMOVAL_AFTER_SECONDS = 86400;

/** "… a status penalty … for the next 24 hours". */
export const REMOVAL_PENALTY_SECONDS = 86400;

/** The penalty removing this item would carry, if worn long enough: the bonus. */
export function removalPenaltyOf(item) {
  const ability = wondrousAbilitiesOf(item).find((a) => a?.removalPenalty);
  if (!ability) return null;
  return { value: Math.abs(Math.floor(Number(ability.value) || 0)), stat: ability.stat, target: ability.target };
}

/**
 * Is the penalty due if the item stops being worn now?
 * @returns {number} the penalty's size, or 0
 */
export function removalPenaltyDue(item, now = 0) {
  const penalty = removalPenaltyOf(item);
  if (!penalty?.value) return 0;
  const since = Number(item?.flags?.[SYSTEM_ID]?.[WORN_SINCE_FLAG]);
  if (!Number.isFinite(since) || since <= 0) return 0;
  return Number(now) - since >= REMOVAL_AFTER_SECONDS ? penalty.value : 0;
}

/**
 * The parts of the item `wondrousActive` reads, as they would be after an
 * update's invested/equipped changes (undefined: unchanged).
 */
export function wondrousAfterChange(item, { invested, equipped } = {}) {
  return {
    name: item?.name,
    flags: item?.flags,
    system: {
      invested: invested === undefined ? Boolean(item?.system?.invested) : Boolean(invested),
      equipped: equipped === undefined ? Boolean(item?.system?.equipped) : Boolean(equipped)
    }
  };
}

/** What it takes to make this item work: investing and wearing, or (3.721.56) wearing alone. */
function wondrousActiveHint(item) {
  return item?.flags?.[SYSTEM_ID]?.wondrous?.noInvestment ? "wear it" : "invest and wear it";
}
