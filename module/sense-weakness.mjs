/**
 * SENSE WEAKNESS, AGAINST YOUR ATTACKS ONLY (3.721.57, S4; Dreams & Shadows
 * Block 7b; Graham, 15 December 2026: "Per attacker").
 *
 * The Mastermind's archetype ability: "Success: the target is Flat-Footed
 * against your attacks until the start of your next turn. Critical: … for 1
 * minute." Graham's ruling of 24 September 2026 applied the plain condition,
 * because the system had no way then to make a creature flat-footed to one
 * attacker. It has had one since 3.721.9 (`flatFootedTargets`, Showstopper),
 * and Dreams & Shadows' Shared Weakness and Direct the Kill extend Sense
 * Weakness's flat-footed to allies, which a plain condition never needed. So
 * on his ruling of 15 December 2026 it is the printed rule again: an effect on
 * the Mastermind names the creature, and only its attacks see it flat-footed.
 *
 * Its seams, for a module:
 *   flags.trg-prime.senseWeaknessObservation = { one, two, label }
 *     the check's observation bonus at 1 and 2 AP (Rapid Assessment: +2 and
 *     +4; the core's are +0 and +2). The highest declared holds.
 *   flags.trg-prime.senseWeaknessSuccessUntil = "turnEnd"
 *     a Success lasts to the end of your next turn (Perfect Read).
 *   Hooks "trgPrimeSenseWeakness" { actor, target, token, degree, skill,
 *     observationAP, free, effectId } once it has resolved.
 *   helpers.useSenseWeakness(actor, { target, free, observationAP,
 *     modifiers, label }) another use, as Chained Analysis makes one.
 *   helpers.senseWeaknessTargets(actor) the creatures flat-footed to this
 *     actor through Sense Weakness (its own, or one shared with it).
 *
 * Pure: no Foundry.
 */

const SENSE_WEAKNESS_FLAG = "senseWeakness";
const FLAG = "trg-prime";

const whole = (v) => { const n = Math.trunc(Number(v)); return Number.isFinite(n) ? n : 0; };

/** The core's observation bonus: "+0" at 1 AP, "+2" at 2 AP. */
const OBSERVATION_BONUS = Object.freeze({ 1: 0, 2: 2 });

/**
 * The observation bonus for this time spent, and what declared it.
 * @returns {{value: number, label: string}}
 */
export function observationBonus(ap, carriers = []) {
  const key = whole(ap) >= 2 ? 2 : 1;
  let value = OBSERVATION_BONUS[key];
  let label = key === 2 ? "Careful observation (2 AP)" : "";
  for (const c of carriers ?? []) {
    if (!c || c.disabled) continue;
    const raw = c.flags?.[FLAG]?.senseWeaknessObservation;
    if (!raw || typeof raw !== "object") continue;
    const declared = whole(key === 2 ? raw.two : raw.one);
    if (declared > value) {
      value = declared;
      label = `${String(raw.label ?? c.name ?? "Observation").trim()} (${key} AP)`;
    }
  }
  return { value, label };
}

/** How long a Success lasts: "turnStart" (the core) or "turnEnd" (declared). */
export function successUntil(carriers = []) {
  for (const c of carriers ?? []) {
    if (!c || c.disabled) continue;
    if (String(c.flags?.[FLAG]?.senseWeaknessSuccessUntil ?? "").trim() === "turnEnd") return "turnEnd";
  }
  return "turnStart";
}

/**
 * The effect a resolved Sense Weakness places on the creature whose attacks
 * see the target flat-footed — the Mastermind, or an ally it is shared with.
 *
 * @param {object} args
 * @param {string} args.targetUuid
 * @param {string} args.targetName
 * @param {string} args.degree "critical" (or "heroic") or "success"
 * @param {string} [args.until] "turnStart" | "turnEnd" (a Success)
 * @param {string} [args.ownerUuid] whose Sense Weakness it is
 * @param {string} [args.sharedBy] for an ally: the Mastermind's name
 * @param {boolean} [args.inCombat]
 * @param {number} [args.round]
 * @param {string} [args.turnKey] the current turn's key (effect-duration.mjs)
 * @param {string} [args.holderUuid] the creature carrying the effect
 * @param {number} [args.worldTime]
 * @param {string} [args.endsAtTurnStartOf] a shared one's clock: the
 *   Mastermind's next turn start ("until the start of your next turn")
 * @returns {object} ActiveEffect data
 */
export function senseWeaknessEffectData({
  targetUuid = "", targetName = "the target", degree = "success", until = "turnStart",
  ownerUuid = "", sharedBy = "", inCombat = false, round = 0, turnKey = "", holderUuid = "",
  worldTime = 0, endsAtTurnStartOf = ""
} = {}) {
  const critical = degree === "critical" || degree === "heroic";
  const label = sharedBy ? `Sense Weakness (${sharedBy})` : "Sense Weakness";
  const flags = {
    flatFootedTargets: { targetUuids: [String(targetUuid)], label },
    [SENSE_WEAKNESS_FLAG]: { targetUuid: String(targetUuid), targetName: String(targetName), degree: critical ? "critical" : "success", ownerUuid: String(ownerUuid), shared: Boolean(sharedBy) }
  };
  let lasts;
  if (endsAtTurnStartOf) {
    flags.endsAtTurnStartOf = String(endsAtTurnStartOf);
    lasts = "until the start of its giver's next turn";
  } else if (critical) {
    if (inCombat) flags.conditionExpiresRound = whole(round) + 10;
    else { flags.spellEffect = true; flags.spellEffectEnd = whole(worldTime) + 60; }
    lasts = "for 1 minute";
  } else if (until === "turnEnd") {
    if (inCombat) flags.endsAtTurnEndOf = { of: String(holderUuid), castTurn: String(turnKey) };
    else { flags.spellEffect = true; flags.spellEffectEnd = whole(worldTime) + 6; }
    lasts = "until the end of your next turn";
  } else {
    if (inCombat) flags.endsAtTurnStartOf = String(holderUuid);
    else { flags.spellEffect = true; flags.spellEffectEnd = whole(worldTime) + 6; }
    lasts = "until the start of your next turn";
  }
  return {
    name: `${label}: ${targetName}`,
    img: "icons/svg/eye.svg",
    description: `<p>${targetName} is Flat-Footed against your attacks ${lasts}.</p>`,
    flags: { [FLAG]: flags }
  };
}

/**
 * The creatures flat-footed to this actor through Sense Weakness: uuid →
 * `{ targetName, degree, ownerUuid, shared, effectId }`.
 */
export function senseWeaknessTargetsOf(effects = []) {
  const out = new Map();
  for (const e of effects ?? []) {
    if (!e || e.disabled) continue;
    const sw = e.flags?.[FLAG]?.[SENSE_WEAKNESS_FLAG];
    const uuid = String(sw?.targetUuid ?? "").trim();
    if (!uuid) continue;
    out.set(uuid, { targetName: String(sw.targetName ?? ""), degree: String(sw.degree ?? ""), ownerUuid: String(sw.ownerUuid ?? ""), shared: Boolean(sw.shared), effectId: String(e.id ?? e._id ?? "") });
  }
  return out;
}
