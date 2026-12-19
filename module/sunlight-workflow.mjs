/**
 * Sunlight, the Foundry half (3.627.0; the In Sunlight condition, 3.721.79,
 * R-0141). See sunlight.mjs for Graham's rulings.
 *
 *   sunlightAbilityOf          the creature's Sunlight Weakness or Vulnerability, if any
 *   applySunlight              (internal) injured 2 and slowed 2, recording what they replaced
 *   liftSunlight               (internal) put back what the sunlight replaced
 *   sunlightVulnerabilityAtTurnStart  the Essence damage, with one short card
 *   registerSunlightHooks      the In Sunlight condition ticked or unticked
 *
 * No card is posted for ticking or unticking: the conditions appear and go on
 * the token and the sheet, which is the whole point of the change. The only
 * card is Sunlight Vulnerability's damage, because hit points change.
 */
import { IN_SUNLIGHT, SUNLIGHT_CONDITIONS, SUNLIGHT_STATE_FLAG, isInSunlightStatus, sunlightRestore } from "./sunlight.mjs";
import { turnStartAnnouncements } from "./creature-turn-start.mjs";

const SYSTEM_ID = "trg-prime";
const line = (html) => `<p style="margin:2px 0">${html}</p>`;

/**
 * The creature's sunlight ability, as the turn-start reader finds it:
 * `{ability, severity, amount}` (Vulnerability already carries Weakness), or
 * null for a creature with neither.
 */
export function sunlightAbilityOf(actor) {
  if (!actor) return null;
  const level = Number(actor.system?.identity?.level ?? actor.system?.details?.level ?? 0) || 0;
  return turnStartAnnouncements(Array.from(actor.items ?? []), level).find((a) => a.kind === "sunlight") ?? null;
}

/** Is In Sunlight ticked on this actor? */
export function inSunlight(actor) {
  return Boolean(actor?.hasCondition?.(IN_SUNLIGHT))
    || Array.from(actor?.effects ?? []).some((e) => !e.disabled && isInSunlightStatus(e.statuses));
}

/**
 * Apply the weakness: once (a creature already under it is not re-applied),
 * and only to a creature that has it.
 */
async function applySunlight(actor) {
  const found = sunlightAbilityOf(actor);
  if (!found || actor.getFlag?.(SYSTEM_ID, SUNLIGHT_STATE_FLAG)?.active) return false;
  const before = Object.fromEntries(SUNLIGHT_CONDITIONS.map(({ key }) => [key, Number(actor.getConditionValue?.(key) ?? 0)]));
  // Recorded first, so the conditions applied below are known to be the sun's.
  await actor.setFlag(SYSTEM_ID, SUNLIGHT_STATE_FLAG, { active: true, before, source: found.ability });
  const { applyConditionTags } = await import("./combat/effect-application-workflow.mjs");
  const { conditionLabel } = await import("./conditions/condition-rules.mjs");
  await applyConditionTags(actor, SUNLIGHT_CONDITIONS.map((c) => ({ ...c, label: conditionLabel(c.key) })), {});
  // AND WHAT IT HELD AFTER, so unticking takes off exactly the sun's share
  // (Injured adds: 1 becomes 3). See sunlightRestore.
  const after = Object.fromEntries(SUNLIGHT_CONDITIONS.map(({ key }) => [key, Number(actor.getConditionValue?.(key) ?? 0)]));
  await actor.setFlag(SYSTEM_ID, SUNLIGHT_STATE_FLAG, { active: true, before, after, source: found.ability });
  return true;
}

/** Out of the sun: put back what the sunlight replaced. No card. */
async function liftSunlight(actor) {
  const state = actor?.getFlag?.(SYSTEM_ID, SUNLIGHT_STATE_FLAG);
  if (!state?.active) return false;
  const current = Object.fromEntries(SUNLIGHT_CONDITIONS.map(({ key }) => [key, Number(actor.getConditionValue?.(key) ?? 0)]));
  const restore = sunlightRestore(state.before ?? {}, current, state.after ?? null);
  await actor.unsetFlag(SYSTEM_ID, SUNLIGHT_STATE_FLAG);
  for (const [key, value] of Object.entries(restore)) {
    if (value > 0) await actor.toggleStatusEffect(key, { value, force: true });
    else await actor.toggleStatusEffect(key, { active: false });
  }
  return true;
}

/**
 * At the start of a turn while In Sunlight is ticked: Sunlight Vulnerability's
 * 2 Essence damage per level, with one short card. Weakness alone posts
 * nothing. The weakness is (re)applied here too, so a creature ticked before
 * it gained the ability is not left without it.
 * @param {Actor} actor
 * @param {{ability: string, severity: string, amount: number}} announcement
 */
export async function sunlightVulnerabilityAtTurnStart(actor, announcement) {
  if (!actor || !inSunlight(actor)) return false;
  await applySunlight(actor);
  if (announcement?.severity !== "vulnerability" || !(announcement.amount > 0)) return false;
  const { applyTypedDamage, describeDamage } = await import("./combat/damage-workflow.mjs");
  const dealt = await applyTypedDamage(actor, { amount: announcement.amount, type: "essence" });
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="trg-prime trg-check-card"><header class="check-header"><div class="check-heading">`
      + `<span class="check-actor">${actor.name}</span><h3>${announcement.ability}</h3></div></header>`
      + line(`In sunlight: <strong>${announcement.amount} essence</strong> (2 per level). ${describeDamage(dealt.packet, actor.name)}`)
      + `</div>`
  });
  return true;
}

/**
 * In Sunlight ticked or unticked. Run by the client that made the change (a
 * player ticking it on their own character needs no GM online), so it runs
 * once.
 */
export function registerSunlightHooks() {
  const actorOf = (effect) => (effect?.parent?.documentName === "Actor" ? effect.parent : null);
  Hooks.on("createActiveEffect", (effect, _options, userId) => {
    if (userId !== game.user?.id || !isInSunlightStatus(effect?.statuses)) return;
    const actor = actorOf(effect);
    if (actor) applySunlight(actor).catch((err) => console.warn(`${SYSTEM_ID} | In Sunlight failed`, err));
  });
  Hooks.on("deleteActiveEffect", (effect, _options, userId) => {
    if (userId !== game.user?.id || !isInSunlightStatus(effect?.statuses)) return;
    const actor = actorOf(effect);
    if (actor && !inSunlight(actor)) liftSunlight(actor).catch((err) => console.warn(`${SYSTEM_ID} | In Sunlight lift failed`, err));
  });
}
