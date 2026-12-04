/**
 * CRITICAL RESISTANCE AGAINST ONE KIND OF ATTACK (3.721.16; Echoes of Steel's
 * Iron Crossguard, seam D55, approved by Graham on 4 December 2026: "Go
 * ahead").
 *
 *   "while using Full Defence with a two-handed melee weapon, you gain CR 1
 *    against melee attacks."
 *
 * A creature's Critical Resistance is read where a Strike's outcome is
 * decided (its severity), so a CR that holds only against melee attacks is
 * declared on the defender and read there:
 *
 *   flags.trg-prime.criticalResistanceAgainst = { value: 1, attackModes: ["melee"], label }
 *
 * on an applied effect or an active ability. `attackModes` "melee" or
 * "ranged" (a thrown Strike is ranged). Declarations add, one per label (the
 * largest of a label). The module that declares it decides when it holds
 * (Iron Crossguard: Full Defence with a two-hander) by laying and lifting the
 * effect.
 *
 * Pure.
 */
const SYSTEM_ID = "trg-prime";
export const CR_AGAINST_FLAG = "criticalResistanceAgainst";
const MODES = Object.freeze(["melee", "ranged"]);

/** The CR these declarations add against a Strike of this mode, with labels. */
export function criticalResistanceAgainst(carriers = [], attackMode = "melee") {
  const mode = String(attackMode ?? "").trim().toLowerCase();
  const byLabel = new Map();
  for (const c of Array.from(carriers ?? [])) {
    if (!c || c.disabled) continue;
    if (c.type === "ability" && c.system?.active === false) continue;
    const list = c.flags?.[SYSTEM_ID]?.[CR_AGAINST_FLAG];
    for (const raw of Array.isArray(list) ? list : (list ? [list] : [])) {
      if (!raw || typeof raw !== "object") continue;
      const value = Math.max(0, Math.trunc(Number(raw.value) || 0));
      if (!value) continue;
      const modes = (Array.isArray(raw.attackModes) ? raw.attackModes : []).map((m) => String(m).trim().toLowerCase()).filter((m) => MODES.includes(m));
      if (modes.length && !modes.includes(mode)) continue;
      const label = String(raw.label ?? c.name ?? "").trim() || "Critical Resistance";
      if (value > (byLabel.get(label) ?? 0)) byLabel.set(label, value);
    }
  }
  return { value: [...byLabel.values()].reduce((a, b) => a + b, 0), labels: [...byLabel.keys()] };
}
