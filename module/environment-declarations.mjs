/**
 * ENVIRONMENT RULES A FEAT DECLARES (3.721.14; Echoes of Steel's Primal
 * Endurance, seam D47, approved by Graham on 4 December 2026).
 *
 * Primal Endurance: "You gain resistance against environmental damage (heat,
 * cold, suffocation, etc.). You also reduce the DC of exhaustion checks by 2."
 *
 *   flags.trg-prime.environmentalResistance = { label: "Primal Endurance" }
 *   flags.trg-prime.exhaustionDC = { value: -2, label: "Primal Endurance" }
 *
 * on a declaration carrier. Resistance halves (rounded down) the damage
 * Chapter 12's environmental table deals, whatever its type; it is the
 * environment's damage that is resisted, not every fire or cold. Exhaustion
 * DC changes add, one per label. Pure.
 */
const SYSTEM_ID = "trg-prime";

/** The label of the first environmental resistance declared, or "". */
export function declaredEnvironmentalResistance(carriers = []) {
  for (const carrier of carriers ?? []) {
    if (!carrier || carrier.disabled) continue;
    const raw = carrier.flags?.[SYSTEM_ID]?.environmentalResistance;
    if (raw === true) return String(carrier.name ?? "Environmental resistance");
    if (raw && typeof raw === "object") return String(raw.label ?? carrier.name ?? "Environmental resistance");
  }
  return "";
}

/** Environmental damage after a declared resistance: half, rounded down. */
export function resistedEnvironmentalDamage(amount, resisted) {
  const n = Math.max(0, Math.trunc(Number(amount) || 0));
  return resisted ? Math.floor(n / 2) : n;
}

/** The Exhaustion check's DC change declared: `{ value, labels }`. */
export function declaredExhaustionDC(carriers = []) {
  let value = 0;
  const labels = [];
  for (const carrier of carriers ?? []) {
    if (!carrier || carrier.disabled) continue;
    const raw = carrier.flags?.[SYSTEM_ID]?.exhaustionDC;
    for (const row of Array.isArray(raw) ? raw : raw ? [raw] : []) {
      const n = Math.trunc(Number(row?.value) || 0);
      if (!n) continue;
      const label = String(row?.label ?? carrier.name ?? "Exhaustion DC");
      if (labels.includes(label)) continue;
      labels.push(label);
      value += n;
    }
  }
  return { value, labels };
}
