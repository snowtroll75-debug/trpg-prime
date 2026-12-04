/**
 * A DECLARED ARMOUR CHECK PENALTY REDUCTION (3.721.12; Echoes of Steel's
 * Armoured Grace, seam D32). Pure; no Foundry.
 *
 * Armoured Grace: "You reduce your Armour Check Penalty (ACP) by 1 when
 * wearing medium or heavy armour." Graham, 4 December 2026 (R6-Q15): once,
 * off the total, not per piece. The core's own two reductions are written
 * into actor preparation by name (Iron Walker per piece, Armour Exemplar on
 * the total); this is the declared form, so a module's feat needs no name in
 * the core:
 *
 *   flags.trg-prime.acpReduction = {
 *     amount: 1,
 *     categories: ["medium", "heavy"],  the worn tiers that call for it ([] or
 *                                       absent: any worn armour)
 *     perPiece: false,                  true: amount × each such piece that
 *                                       has a penalty (Iron Walker's shape)
 *     label: "Armoured Grace"
 *   }
 *
 * Declared on an applied effect or an ability (the declaration carriers; a
 * feat declares it on its transferred effect). Read after Iron Walker and
 * Armour Exemplar, off the same total, never below 0. Two declarations with
 * one label count once (two copies of a feat are not two feats); different
 * labels add.
 *
 * A piece's TIER is the one the Battle Casting rule reads (class-casting.mjs
 * `armourPieceTier`): its category, or for the Other table (helmets, greaves,
 * bracers) the tier the core's proficiency rules give it by name. A shield is
 * carried, not worn, and never calls for it.
 */

import { armourPieceTier } from "./magic/class-casting.mjs";

const SYSTEM_ID = "trg-prime";
const TIERS = Object.freeze(["light", "medium", "heavy"]);
const lower = (v) => String(v ?? "").trim().toLowerCase();

/** One declaration, normalised; null when it reduces nothing. */
function normaliseAcpReduction(raw) {
  if (!raw || typeof raw !== "object") return null;
  const amount = Math.trunc(Number(raw.amount) || 0);
  if (amount <= 0) return null;
  const categories = (Array.isArray(raw.categories) ? raw.categories : [])
    .map(lower).filter((c) => TIERS.includes(c));
  return { amount, categories, perPiece: raw.perPiece === true, label: String(raw.label ?? "").trim() };
}

/**
 * Every declaration the carriers make, one per label.
 * @param {Iterable<object>} carriers applied effects and abilities
 * @returns {{amount: number, categories: string[], perPiece: boolean, label: string}[]}
 */
export function declaredAcpReductions(carriers = []) {
  const out = [];
  const labels = new Set();
  for (const carrier of carriers ?? []) {
    if (!carrier || carrier.disabled) continue;
    const raw = carrier.flags?.[SYSTEM_ID]?.acpReduction;
    for (const row of Array.isArray(raw) ? raw : raw ? [raw] : []) {
      const d = normaliseAcpReduction(row);
      if (!d) continue;
      const key = lower(d.label) || `#${out.length}`;
      if (labels.has(key)) continue;
      labels.add(key);
      out.push(d);
    }
  }
  return out;
}

/**
 * How much the declarations take off the total, given the worn armour.
 *
 * @param {object[]} declared `declaredAcpReductions`
 * @param {{name?: string, category?: string, penalty?: number}[]} worn the
 *   equipped armour pieces (not shields)
 * @param {Record<string, string[]>} otherTiers proficiency-rules.mjs OTHER_ARMOUR_TIERS
 * @returns {{amount: number, labels: string[]}}
 */
export function acpReductionFor(declared = [], worn = [], otherTiers = {}) {
  let amount = 0;
  const labels = [];
  for (const d of declared ?? []) {
    const calling = Array.from(worn ?? []).filter((p) => !d.categories.length || d.categories.includes(armourPieceTier(p, otherTiers)));
    if (!calling.length) continue;
    const pieces = d.perPiece ? calling.filter((p) => Math.abs(Number(p?.penalty ?? 0)) > 0).length : 1;
    if (!pieces) continue;
    amount += d.amount * pieces;
    if (d.label) labels.push(d.label);
  }
  return { amount, labels };
}
