/**
 * A THROWN STRIKE THAT TAKES THE BEARER'S MELEE BENEFITS (3.721.15; Echoes of
 * Steel's Flying Blade, seam D50, approved by Graham on 4 December 2026:
 * "Please do it").
 *
 * Flying Blade: "Requirements You have at least 1 conviction … Any benefits
 * that you gain for melee attacks may also be applied when using thrown
 * weapons." Graham (Q10): "Bravo and feats that you have that effect melee
 * attacks."
 *
 *   flags.trg-prime.thrownAsMelee = { label: "Flying Blade", requiresConviction: true }
 *
 * on a declaration carrier of the attacker. On a thrown Strike, the attack
 * roll's and the damage roll's conditionals scoped to melee attacks
 * (`when.attackModes: ["melee"]`) also apply; those scoped to ranged attacks
 * still apply, as they always did. A conditional that names melee as an
 * exclusion is read against the Strike as thrown (it is not stretched).
 * `trgPrimeStrikeResolved` carries `meleeBenefits: true` and the label, so a
 * module's own melee rules may follow. The core's own feats that test
 * "melee" in code are unchanged. Pure.
 */
const SYSTEM_ID = "trg-prime";

/**
 * The label of the first declaration in force, or "".
 * @param {Iterable<object>} carriers the attacker's applied effects and abilities
 * @param {{conviction?: number}} state the attacker's Conviction points now
 */
export function declaredThrownAsMelee(carriers = [], { conviction = 0 } = {}) {
  for (const carrier of carriers ?? []) {
    if (!carrier || carrier.disabled) continue;
    const raw = carrier.flags?.[SYSTEM_ID]?.thrownAsMelee;
    if (!raw) continue;
    const row = raw === true ? {} : raw;
    if (typeof row !== "object") continue;
    if (row.requiresConviction === true && !(Number(conviction) >= 1)) continue;
    return String(row.label ?? carrier.name ?? "").trim() || "Thrown as melee";
  }
  return "";
}

/** The attack modes a thrown Strike's conditionals also answer to. */
export function alsoAttackModesFor({ thrown = false, label = "" } = {}) {
  return thrown && label ? ["melee"] : [];
}
