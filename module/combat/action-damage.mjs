/**
 * DAMAGE A BASIC ACTION DEALS, APPLIED (3.721.44).
 *
 * Graham's ruling of 12 December 2026, on the Basic Actions audit: "Fix
 * shield bash, coup de grace, trip damage." Shield Bash rolled its damage
 * and printed it, and nothing reached the target; a Critical Trip printed
 * "taking the result of the attack as a Tiny Unarmed attack" and rolled
 * nothing. (Coup de Grace is the weapon's own Strike; see coup-de-grace.mjs.)
 *
 * The damage goes through `applyTypedDamage`, the path every spell, Bleeding
 * and the Apply Damage dialog take: the target's own DR (armour and natural,
 * scaled by the type), resistance, weakness and immunity, then the hit
 * points, Massive Damage and Dying — relayed to the GM when the player does
 * not own the target. `dr: null` asks for the target's own DR rather than
 * none.
 */


/**
 * Which of several damage types (a Versatile or spiked shield)? The first
 * is the default; with one type, no question.
 *
 * @param {string[]} types
 * @param {string} title
 * @returns {Promise<string|null>} the type, or null when cancelled
 */
export async function pickDamageType(types, title) {
  const list = (types ?? []).map((t) => String(t ?? "").trim().toLowerCase()).filter(Boolean);
  if (list.length <= 1) return list[0] ?? null;
  const { DialogV2 } = foundry.applications.api;
  const choice = await DialogV2.wait({
    window: { title, icon: "fa-solid fa-hammer" },
    classes: ["trg-prime"],
    position: { width: 360 },
    content: `<div class="trg-prime trg-check-dialog"><p class="hint">Which damage type? (Versatile)</p></div>`,
    buttons: list.map((t, i) => ({ action: t, label: t[0].toUpperCase() + t.slice(1), default: i === 0 })),
    rejectClose: false
  });
  return list.includes(choice) ? choice : null;
}

/**
 * The card's line for damage that was applied.
 *
 * @param {string} targetName
 * @param {{packet: object|null, applied: number, result: object|null}} applied
 * @param {Function|null} [describeFn] damage-workflow's `describeDamage`, handed
 *   in so this stays loadable without Foundry
 * @returns {string} HTML
 */
export function actionDamageLine(targetName, applied, describeFn = null) {
  const packet = applied?.packet ?? null;
  if (!packet) return `<em>No damage reached ${targetName}.</em>`;
  if (packet.healsInstead) return `${targetName} is healed instead: ${packet.healsInstead}.`;
  const account = describeFn
    ? describeFn(packet, targetName)
    : packet.immune ? `${targetName} is immune — no damage.` : `${targetName}: ${(packet.steps ?? []).join(" → ")} = ${packet.taken} taken.`;
  const hp = applied?.result?.newHP;
  return hp === undefined || hp === null ? account : `${account} Now ${hp} HP.`;
}

/**
 * Apply an action's damage to its target, and say so on the card.
 *
 * @param {Actor} actor who dealt it
 * @param {Actor|null} targetActor
 * @param {{amount: number, type: string, isCritical?: boolean, traits?: string[]}} damage
 * @returns {Promise<string|null>} the card line, or null when there was no target
 */
export async function applyActionDamage(actor, targetActor, { amount, type, isCritical = false, traits = [] }) {
  if (!targetActor) return null;
  const { applyTypedDamage, describeDamage } = await import("./damage-workflow.mjs");
  const applied = await applyTypedDamage(targetActor, {
    amount: Math.max(0, Math.floor(Number(amount) || 0)),
    type: String(type ?? "").toLowerCase(),
    traits,
    dr: null,
    naturalArmourDr: null,
    isCritical: Boolean(isCritical),
    sourceLevel: Number(actor?.system?.identity?.level ?? 0) || null,
    sourceName: actor?.name ?? ""
  });
  return actionDamageLine(targetActor.name, applied, describeDamage);
}
