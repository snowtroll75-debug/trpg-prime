/**
 * A DECLARED RISE OF THE SHIELD'S BONUSES (3.721.16; Echoes of Steel's
 * Bulwark Stance, seam D53, approved by Graham on 4 December 2026: "Go
 * ahead"; "CR should be DR").
 *
 *   "Your Shield DB increases by +1. Your Shield DR increases by +1."
 *
 * On an applied effect or an active ability of the shield's wielder:
 *
 *   flags.trg-prime.shieldBonus = { db: 1, dr: 1, label }
 *
 * `db` joins each shield's own DB bonus where Shield Focus and Shield Ally do,
 * so it is lost with the shield's bonus (Flat-Footed, a Shield Bash, a Shield
 * Block) and goes with the shield. `dr` joins the shield's base DR for a
 * Shield Block, before BDB scales it, as the shield's printed DR does. A
 * shield with no DB bonus (or no DR) gains neither: a buckler busy with a
 * weapon, or a shield that cannot block. Declarations add, one per label.
 *
 * Pure.
 */
const SYSTEM_ID = "trg-prime";
export const SHIELD_BONUS_FLAG = "shieldBonus";

/** `{ db, dr, labels }` summed over the declarations, one per label. */
export function declaredShieldBonus(carriers = []) {
  const byLabel = new Map();
  for (const c of Array.from(carriers ?? [])) {
    if (!c || c.disabled) continue;
    if (c.type === "ability" && c.system?.active === false) continue;
    const raw = c.flags?.[SYSTEM_ID]?.[SHIELD_BONUS_FLAG];
    if (!raw || typeof raw !== "object") continue;
    const db = Math.trunc(Number(raw.db) || 0);
    const dr = Math.trunc(Number(raw.dr) || 0);
    if (!db && !dr) continue;
    const label = String(raw.label ?? c.name ?? "").trim() || "Shield";
    const had = byLabel.get(label);
    if (!had || db + dr > had.db + had.dr) byLabel.set(label, { db, dr });
  }
  const out = { db: 0, dr: 0, labels: [] };
  for (const [label, v] of byLabel) { out.db += v.db; out.dr += v.dr; out.labels.push(label); }
  return out;
}
