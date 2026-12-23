/**
 * Sunlight, the Foundry half (3.627.0; the In Sunlight condition, 3.721.79,
 * R-0141). See sunlight.mjs for Graham's rulings.
 *
 *   sunlightAbilityOf          the creature's Sunlight Weakness or Vulnerability, if any
 *   applySunlight              (internal) injured 2 and slowed 2, recording what they replaced
 *   liftSunlight               (internal) put back what the sunlight replaced
 *   sunlightVulnerabilityAtTurnStart  the Essence damage, with one short card
 *   ensureInSunlightCondition  the condition on a creature with the ability, switched off
 *   registerSunlightHooks      the In Sunlight condition ticked or unticked
 *
 * SWITCHED ON AND OFF ON THE SHEET (3.721.81, R-0143). Graham, 19 December
 * 2026: "taking Unliving Vampire does not add the condition straight away";
 * "the condition when added should always be inactive by default"; "turning
 * the condition off does not remove Injured and Slowed". The Effects tab's
 * switch DISABLES an effect rather than deleting it, and only creation and
 * deletion were watched. Now a creature that gains Sunlight Weakness or
 * Vulnerability is given In Sunlight at once, switched off; switching it on
 * applies the weakness and off lifts it (updateActiveEffect), as adding and
 * removing it still do. Losing the ability removes the condition.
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

/** The actor's In Sunlight effects, on or off. */
function inSunlightEffects(actor) {
  return Array.from(actor?.effects ?? []).filter((e) => isInSunlightStatus(e.statuses));
}

/**
 * GIVE A CREATURE WITH THE ABILITY THE CONDITION, SWITCHED OFF (3.721.81).
 * Nothing is applied: the player switches it on in the sun.
 * @returns {Promise<boolean>} whether one was created
 */
async function ensureInSunlightCondition(actor) {
  if (!actor) return false;
  // ONE AT A TIME PER ACTOR (found in the 3.721.81 live test): Unliving
  // Vampire grants several items in one go, each fires createItem, and each
  // check ran before the first condition existed: four were made. A check
  // already running for this actor is waited on, not repeated.
  const key = actor.uuid ?? actor.id;
  if (ensuring.has(key)) return ensuring.get(key);
  const run = (async () => {
    if (!sunlightAbilityOf(actor) || inSunlightEffects(actor).length) return false;
    const fx = await ActiveEffect.implementation.fromStatusEffect(IN_SUNLIGHT);
    const data = fx.toObject();
    data.disabled = true;
    await actor.createEmbeddedDocuments("ActiveEffect", [data]);
    return true;
  })();
  ensuring.set(key, run);
  try { return await run; } finally { ensuring.delete(key); }
}
/** Checks running, by actor. */
const ensuring = new Map();

/** The ability gone: the condition goes too, lifting the weakness first. */
async function dropInSunlightCondition(actor) {
  if (!actor || sunlightAbilityOf(actor)) return false;
  // ONE AT A TIME PER ACTOR HERE TOO (found live, 23 December 2026). A
  // template taken off removes its items in one go, each fires deleteItem,
  // and each read the condition before the first had deleted it: a Vampire
  // template coming off logged "In Sunlight remove failed ... does not
  // exist" seventeen times. The character was right; the console was not.
  const key = actor.uuid ?? actor.id;
  if (dropping.has(key)) return dropping.get(key);
  const run = (async () => {
    const ids = inSunlightEffects(actor).map((e) => e.id);
    await liftSunlight(actor);
    if (ids.length) await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
    return ids.length > 0;
  })();
  dropping.set(key, run);
  try { return await run; } finally { dropping.delete(key); }
}
/** Removals running, by actor. */
const dropping = new Map();

/**
 * In Sunlight ticked or unticked. Run by the client that made the change (a
 * player ticking it on their own character needs no GM online), so it runs
 * once.
 */
export function registerSunlightHooks() {
  const actorOf = (effect) => (effect?.parent?.documentName === "Actor" ? effect.parent : null);
  const warn = (what) => (err) => console.warn(`${SYSTEM_ID} | In Sunlight ${what} failed`, err);
  Hooks.on("createActiveEffect", (effect, _options, userId) => {
    if (userId !== game.user?.id || !isInSunlightStatus(effect?.statuses)) return;
    // ADDED SWITCHED OFF (3.721.81): nothing until it is switched on.
    if (effect.disabled) return;
    const actor = actorOf(effect);
    if (actor) applySunlight(actor).catch(warn("apply"));
  });
  // SWITCHED ON OR OFF ON THE SHEET (3.721.81, R-0143): the Effects tab's
  // switch disables the effect; it is not deleted.
  Hooks.on("updateActiveEffect", (effect, changes, _options, userId) => {
    if (userId !== game.user?.id || !isInSunlightStatus(effect?.statuses) || !("disabled" in (changes ?? {}))) return;
    const actor = actorOf(effect);
    if (!actor) return;
    if (!effect.disabled) applySunlight(actor).catch(warn("apply"));
    else if (!inSunlight(actor)) liftSunlight(actor).catch(warn("lift"));
  });
  // THE ABILITY GAINED OR LOST (3.721.81): Unliving Vampire granting Sunlight
  // Weakness gives the condition, switched off, at once.
  Hooks.on("createItem", (item, _options, userId) => {
    if (userId !== game.user?.id || item?.parent?.documentName !== "Actor") return;
    ensureInSunlightCondition(item.parent).catch(warn("add"));
  });
  Hooks.on("deleteItem", (item, _options, userId) => {
    if (userId !== game.user?.id || item?.parent?.documentName !== "Actor") return;
    dropInSunlightCondition(item.parent).catch(warn("remove"));
  });
  // CREATURES THAT ALREADY HAVE IT, once, by the GM: every actor in the world
  // with the ability and no In Sunlight is given it, switched off.
  Hooks.once("ready", () => {
    if (!game.user?.isActiveGM) return;
    (async () => { for (const actor of game.actors ?? []) await ensureInSunlightCondition(actor); })().catch(warn("add"));
  });
  Hooks.on("deleteActiveEffect", (effect, _options, userId) => {
    if (userId !== game.user?.id || !isInSunlightStatus(effect?.statuses)) return;
    const actor = actorOf(effect);
    if (actor && !inSunlight(actor)) liftSunlight(actor).catch((err) => console.warn(`${SYSTEM_ID} | In Sunlight lift failed`, err));
  });
}
