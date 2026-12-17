/**
 * TRG Prime — a sustained spell whose Sustain only adds (3.721.67, R-0129).
 * Pure; no Foundry.
 */

/**
 * A SUSTAIN THAT ONLY ADDS (3.721.67, R-0129). Graham, 17 December 2026, on
 * Protective Ward: "the sustain is only used as an action each round to
 * increase the radius, not continue the spell which has a static duration
 * when cast" — so being hurt asks no Spell Concentration check.
 *
 * Read from the printed duration, not the description: a sustained spell
 * (`system.sustained`) whose duration is neither "(S)" nor "Sustained" —
 * a plain "1 minute" or "1 minute (D)" — runs its clock whether or not it is
 * sustained, and a Sustain only buys its extra (a wider ward, a blink, more
 * healing). In the core that is Protective Ward, Blink and Luminance. Pure.
 *
 * Its duration is a real clock, so Extend Spell and Temporal Extension
 * lengthen it (Graham, 17 December 2026: "Yes, extend spell and Temporal
 * Extension should affect these spells") — see metamagic.mjs
 * `isSustainedDuration`.
 *
 * @param {object} spellData `spell.system`
 * @returns {boolean}
 */
export function sustainOnlyAdds(spellData = {}) {
  if (!spellData?.sustained) return false;
  const d = String(spellData?.duration ?? "");
  return !/\(S\)/.test(d) && !/sustain/i.test(d);
}

