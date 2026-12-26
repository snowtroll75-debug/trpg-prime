/**
 * Attack of Opportunity — Foundry glue (Chapter 4, Reactions).
 *
 * Detects when a creature provokes (leaves/moves through an enemy's reach,
 * uses a Manipulate-trait action in reach, or makes a ranged attack in
 * reach), works out which enemies may answer with an Attack of Opportunity,
 * and posts a GM-whispered card with a button per eligible reactor. Clicking
 * a button spends that reactor's reaction and makes a MAP-exempt melee
 * strike against the provoker; a critical answer to a manipulate action
 * disrupts it.
 *
 * Everything here is DETECTION ONLY and defensive — a canvas/API hiccup
 * degrades to "no offer" and never blocks the move, attack, or action that
 * triggered it. The rules decisions live in the pure opportunity-rules.mjs.
 */
import { nonCreatureToken } from "../module-api.mjs";
import { activeToken, distanceBetween, feetFromPointToToken } from "./geometry.mjs";
import { keepByDisposition } from "../magic/spell-template.mjs";
import { actorReactionBlock, FLAT_FOOTED_BLOCK } from "./reactions.mjs";
import { chooseMeleeAttack, usableAttacks, getOrCreateUnarmedStrike } from "./strike.mjs";
import { weaponReachExtension } from "./attack.mjs";
import { spendReaction } from "./action-points-workflow.mjs";
import { denialAgainst, isMovementTrigger, lostReactionLine, sortDeniedReactors } from "./movement-denial.mjs";
import { declarationCarriers } from "../declaration-carriers.mjs";
import { lungeWeapons, lungingStanceActive, lungingStanceThreatExtension } from "./action-feats.mjs";
import { isDead } from "./death-state.mjs";
import {
  downReason,
  effectiveReach,
  movementProvokes,
  approachProvokes,
  declaresApproachOpportunity,
  reactorEligibility,
  disruptsOnCritical,
  flatFootedOpportunityAllowed,
  declaredMovementOpportunity,
  declaredReachEntryOpportunity, declaredOpportunityAnswers, entersReach, traitLineHas,
  movementEndsFarther,
  movementStartsInReach
} from "./opportunity-rules.mjs";

const SYSTEM_ID = "trg-prime";
const AOO_FLAG = "aooCard";

const TRIGGER_LABEL = {
  movement: "moving through your reach",
  approach: "moving into a square adjacent to you",
  manipulate: "using a manipulate action in your reach",
  ranged: "making a ranged attack in your reach",
  stand: "standing up in your reach",
  movementRule: "moving within your reach",
  enterReach: "entering your reach"
};

/** The reactor's ready melee weapons that carry a trait (3.721.20, S4): every one when no trait is named. */
function meleeWeaponsWithTrait(actor, trait) {
  return usableAttacks(Array.from(actor?.items ?? []))
    .filter((w) => w.system?.attackMode !== "missile" && traitLineHas(w.system?.traits, trait));
}

const OPPORTUNITY_ANSWER_LABEL = Object.freeze({ shoveAttack: "Shove", tripAttack: "Trip" });

function line(text) {
  return `<p style="margin:2px 0">${text}</p>`;
}

/* -------------------------------------------- */
/*  Reach & weapon helpers                        */
/* -------------------------------------------- */

/**
 * The furthest an equipped melee weapon extends this actor's reach, in
 * feet: 0 without a reach weapon, 5 for the trait, 10 for a whip
 * (3.576.0 — it was a yes/no worth +5, so a whip threatened 10 ft).
 */
function equippedReachExtension(actor) {
  return usableAttacks(Array.from(actor?.items ?? []))
    .filter((w) => w.system?.attackMode !== "missile")
    .reduce((best, w) => Math.max(best, weaponReachExtension(w.system)), 0);
}

/** A token's melee reach in feet (size reach + a reach weapon's extension). */
export function reachOf(token) {
  const actor = token?.actor;
  const base = Number(actor?.system?.combat?.reach) || 5;
  return effectiveReach(base, equippedReachExtension(actor));
}

/**
 * How far this token threatens for an Attack of Opportunity (3.706.0): its
 * reach, and in Lunging Stance the range achievable with Lunge — see
 * action-feats.mjs `lungingStanceThreatExtension`. Only the provoking
 * measurements read it; a Charge's reach and every Strike still read
 * `reachOf`.
 */
export function opportunityReachOf(token) {
  const actor = token?.actor;
  const base = Number(actor?.system?.combat?.reach) || 5;
  const { eligible, reachAlready } = lungeWeapons(Array.from(actor?.items ?? []));
  const stance = lungingStanceActive(Array.from(actor?.appliedEffects ?? actor?.effects ?? [])
    .map((e) => ({ name: e?.name, disabled: e?.disabled, flags: e?.flags })));
  return effectiveReach(base, lungingStanceThreatExtension(equippedReachExtension(actor), {
    stance, wieldingMelee: eligible.length + reachAlready.length > 0
  }));
}

/** The reactor's best melee weapon for an AoO (never a missile weapon). */
function bestMeleeWeapon(actor) {
  const attacks = usableAttacks(Array.from(actor?.items ?? []));
  return (
    attacks.find((w) => w.system?.attackMode === "melee") ??
    attacks.find((w) => w.system?.attackMode !== "missile") ??
    null
  );
}

/* -------------------------------------------- */
/*  Eligibility                                   */
/* -------------------------------------------- */

/**
 * The reaction block this actor is under, after any feat that waives it.
 *
 * ONE FUNCTION, because `eligibleReactor` and `blockedReactor` below ask
 * the same question for opposite purposes — one to offer the card, one to
 * explain why there is no card. If the waiver lived in only one of them,
 * a Flat-Footed character with Improved Combat Reflexes would either be
 * refused the attack or told they were refused while taking it.
 *
 * IMPROVED COMBAT REFLEXES (3.378.0) waives ONLY the Flat-Footed block,
 * and only once a round. Confused and Full Defence are untouched: the feat
 * names Flat-Footed and nothing else.
 */
function effectiveReactionBlock(actor) {
  const raw = actorReactionBlock(actor);
  if (raw !== FLAT_FOOTED_BLOCK) return raw;
  const allowed = flatFootedOpportunityAllowed({
    featNames: Array.from(actor?.items ?? [])
      .filter((i) => i.type === "feat")
      .map((i) => i.name),
    usedThisRound: Boolean(actor?.getFlag?.(SYSTEM_ID, "flatFootedOpportunityUsed"))
  });
  return allowed ? null : raw;
}

/** Why this creature is down, or "" (3.721.98, R-0163). See `downReason`. */
function downStateOf(actor) {
  return downReason({
    dead: isDead(actor),
    dying: Boolean(actor?.hasCondition?.("dying")),
    unconscious: Boolean(actor?.hasCondition?.("unconscious")),
    petrified: Boolean(actor?.hasCondition?.("petrified"))
  });
}

/** Resolve a reactor token to {token, actor} if it may take an AoO now. */
function eligibleReactor(token) {
  const actor = token?.actor;
  if (!actor) return null;
  // DOWN SINCE THE OFFER WAS MADE (3.721.98, R-0163): a card answered late.
  if (downStateOf(actor)) return null;
  const elig = reactorEligibility({
    inCombat: Boolean(game.combat?.started && actor.inCombat),
    reactions: Number(actor.system?.resources?.reactions?.value ?? 0),
    blockReason: effectiveReactionBlock(actor),
    hasMeleeStrike: true // every creature falls back to an Unarmed Strike
  });
  return elig.eligible ? { token, actor } : null;
}

/**
 * Why this threat could NOT react, or null if it could.
 *
 * WHY THIS EXISTS. Graham, 14 Aug 2026: "Attack of Opportunity not
 * triggering."
 *
 * It was triggering, and correctly — but the commonest reason for no card
 * is `reactions.mjs`'s own rule that "Flat-Footed creatures cannot use
 * Reactions", and everyone is Flat-Footed in round 1 until they have
 * acted (surprise.mjs, Chapter 4 Step 4). So for the whole of the first
 * round, a provoke walked past every enemy in reach and posted NOTHING —
 * because `offerAttacksOfOpportunity` returns null on an empty reactor
 * list and says not a word.
 *
 * Verified live in Graham's world: a Target Dummy one square away, in
 * combat, reaction 1/1, reach 5, distance 5 — and blocked purely by
 * Flat-Footed. Advance past its first turn and the card appears.
 *
 * A rule working silently is indistinguishable from a rule not working.
 * This is what lets the card say which it was.
 */
function blockedReactor(token) {
  const actor = token?.actor;
  if (!actor) return null;
  const elig = reactorEligibility({
    inCombat: Boolean(game.combat?.started && actor.inCombat),
    reactions: Number(actor.system?.resources?.reactions?.value ?? 0),
    blockReason: effectiveReactionBlock(actor),
    hasMeleeStrike: true
  });
  return elig.eligible ? null : { token, actor, reason: elig.reason ?? "cannot react" };
}

/** Hostile-to-the-provoker tokens (opposite disposition), placed on canvas. */
function hostileTokens(provokerToken) {
  const provDisp = Number(provokerToken?.document?.disposition ?? 0);
  return (canvas?.tokens?.placeables ?? []).filter(
    // A token that is not a creature (3.721.54) makes no opportunity attack.
    // NOR ONE THAT IS DOWN (3.721.98, R-0163): left out here, not listed among
    // the blocked, or every move past a body would post "nobody can answer".
    (t) => t?.id !== provokerToken?.id && !downStateOf(t?.actor) && t?.actor && !nonCreatureToken(t) && keepByDisposition(Number(t.document?.disposition ?? 0), provDisp, "enemies")
  );
}

/* -------------------------------------------- */
/*  Movement path geometry                        */
/* -------------------------------------------- */

/** Centre points of every grid square the mover's path crosses, in order.
 * Exported since 3.224.0: Swift Pursuit's detection (swift-pursuit.mjs)
 * measures the same path this file's AoO detection walks. */
export function pathSquareCentres(moverToken, movement) {
  try {
    const grid = canvas?.grid;
    if (!grid) return [];
    const halfW = (moverToken?.w ?? grid.size) / 2;
    const halfH = (moverToken?.h ?? grid.size) / 2;
    // FROM WHERE THE MOVE STARTED (3.670.1; found live, 25 October 2026).
    // Foundry 14's passed waypoints leave out the starting point, so the
    // square a creature leaves was never among those it departed: a Stride
    // straight away from an adjacent enemy provoked nothing. The origin is
    // the move's first point, as the wall spells already read it.
    const origin = movement?.origin;
    const passed = [
      ...(movement?.passed?.waypoints ?? []),
      ...(movement?.pending?.waypoints ?? [])
    ];
    const first = passed[0];
    // (An origin that is not a point is dropped by the filter below.)
    const startsElsewhere = origin && !(first && first.x === origin.x && first.y === origin.y);
    const waypoints = [...(startsElsewhere ? [origin] : []), ...passed]
      .filter((w) => Number.isFinite(w?.x) && Number.isFinite(w?.y))
      .map((w) => ({ x: w.x + halfW, y: w.y + halfH }));
    if (waypoints.length < 2) return waypoints;

    // Expand each straight segment into the grid squares it crosses so a
    // pure pass-through (start and end both outside reach) is still seen.
    if (typeof grid.getDirectPath === "function" && typeof grid.getCenterPoint === "function") {
      const offsets = grid.getDirectPath(waypoints);
      const centres = offsets.map((o) => grid.getCenterPoint(o)).filter((p) => p);
      if (centres.length) return centres;
    }
    return waypoints;
  } catch (_e) {
    return [];
  }
}

// `feetFromPointToToken` used to live here and is now geometry.mjs's, so
// that this file, swift-pursuit and the spell range clamp cannot drift
// apart about where a creature is. Re-exported because swift-pursuit.mjs
// has imported it from here since 3.224.0.
export { feetFromPointToToken };

/**
 * Enemies whose reach the mover leaves (or crosses) during this move.
 *
 * Returns BOTH the ones who may answer and the ones who threatened the
 * move but cannot react — see `blockedReactor` for why the second list
 * matters.
 */
export function movementReactors(moverToken, movement, { exemptTokenIds = [] } = {}) {
  const centres = pathSquareCentres(moverToken, movement);
  if (centres.length < 2) return { reactors: [], blocked: [] };
  const departed = centres.slice(0, -1); // every square left behind
  const reactors = [];
  const blocked = [];
  // AN ENEMY THE MOVE IS FREE OF (3.715.1; Tumble: "move through an enemy's
  // threatened area ... without provoking a reaction"): the one the check
  // beat. Every other enemy reacts as before.
  const exempt = new Set((exemptTokenIds ?? []).map(String));
  for (const enemy of hostileTokens(moverToken)) {
    if (exempt.has(String(enemy?.id))) continue;
    // LUNGING STANCE THREATENS AS FAR AS A LUNGE (3.706.0).
    const reach = opportunityReachOf(enemy);
    const departedFeet = departed.map((p) => feetFromPointToToken(p, enemy));
    // THREATENED FIRST, ELIGIBLE SECOND. The old order asked whether the
    // enemy could react before asking whether it was even involved, which
    // is why a blocked one could never be reported: it was discarded
    // before the distance was measured.
    if (!movementProvokes(departedFeet, reach)) continue;
    const elig = eligibleReactor(enemy);
    if (elig) reactors.push(elig);
    else {
      const why = blockedReactor(enemy);
      if (why) blocked.push(why);
    }
  }
  return { reactors, blocked };
}

/**
 * Enemies the mover comes ADJACENT to during this move, who have declared
 * that they answer it (3.721.9; Echoes of Steel's En Garde, seam D25). Beside
 * `movementReactors`, never instead of it: `exclude` holds the tokens already
 * offered for leaving a reach, since one move draws one answer from each.
 */
function approachReactors(moverToken, movement, { exemptTokenIds = [], excludeTokenIds = [] } = {}) {
  const centres = pathSquareCentres(moverToken, movement);
  if (centres.length < 2) return { reactors: [], blocked: [] };
  const skip = new Set([...(exemptTokenIds ?? []), ...(excludeTokenIds ?? [])].map(String));
  const reactors = [];
  for (const enemy of hostileTokens(moverToken)) {
    if (skip.has(String(enemy?.id))) continue;
    if (!declaresApproachOpportunity(Array.from(enemy.actor?.appliedEffects ?? enemy.actor?.effects ?? []))) continue;
    if (!approachProvokes(centres.map((p) => feetFromPointToToken(p, enemy)))) continue;
    const elig = eligibleReactor(enemy);
    if (elig) reactors.push(elig);
  }
  // Nobody is told when a declared reactor could not answer: the move did not provoke in the ordinary way.
  return { reactors, blocked: [] };
}

/**
 * Enemies who threaten the mover's current square (manipulate / ranged).
 *
 * Exported for the harness (3.311.5), which drives it with stub tokens
 * rather than grepping this file: the two things that went wrong here —
 * asking eligibility before threat, and dropping the blocked list — are
 * both invisible to a regex and obvious to a caller.
 */
export function stationaryReactors(moverToken) {
  const reactors = [];
  const blocked = [];
  for (const enemy of hostileTokens(moverToken)) {
    const feet = distanceBetween(moverToken, enemy);
    if (feet === null || feet > opportunityReachOf(enemy)) continue;
    const elig = eligibleReactor(enemy);
    if (elig) reactors.push(elig);
    else {
      const why = blockedReactor(enemy);
      if (why) blocked.push(why);
    }
  }
  return { reactors, blocked };
}

/* -------------------------------------------- */
/*  Card posting & execution                      */
/* -------------------------------------------- */

/** Post a GM-whispered card offering an AoO to each eligible reactor. */
async function offerAttacksOfOpportunity(provokerToken, found, triggerKind) {
  // REACTIONS TO THIS MOVER'S MOVEMENT, DENIED (3.721.58, S5; Decoy Line,
  // Unseen Angle): denied outright, a reactor is told why with the blocked;
  // its first reaction lost, it is offered and the taking does nothing.
  let lost = {};
  if (isMovementTrigger(triggerKind)) {
    const moverUuid = provokerToken?.actor?.uuid ?? "";
    const sorted = sortDeniedReactors(found?.reactors ?? [], (actor) => denialAgainst(Array.from(actor?.effects ?? []), moverUuid));
    found = { ...found, reactors: sorted.reactors, blocked: [...(found?.blocked ?? []), ...sorted.blocked] };
    lost = sorted.lost;
  }
  const reactors = found?.reactors ?? [];
  const blocked = found?.blocked ?? [];

  // NOBODY COULD ANSWER — say so, rather than nothing at all.
  //
  // Only when someone was actually threatening: a provoke in an empty room
  // is not news, and whispering about it every time anyone moves would be
  // noise. But an enemy standing in reach who cannot react is exactly the
  // case that reads as "Attacks of Opportunity are broken", and in round 1
  // that is every enemy on the board.
  if (!reactors.length) {
    if (!blocked.length) return null;
    const provoker = provokerToken?.actor?.name ?? provokerToken?.name ?? "A creature";
    // THE GM'S, AUTHORED BY THE GM (3.706.0): who could not answer, and why,
    // is not the mover's player's to read. See offer-card.mjs.
    const { postOfferCard } = await import("./offer-card.mjs");
    return postOfferCard({
      speaker: ChatMessage.getSpeaker({ actor: provokerToken?.actor ?? null }),
      content:
        `<div class="trg-prime trg-check-card">` +
        `<header class="check-header"><div class="check-heading"><span class="check-actor">${provoker}</span><h3>No Attack of Opportunity</h3></div></header>` +
        line(`<strong>${provoker}</strong> provokes — ${TRIGGER_LABEL[triggerKind] ?? "provoking"} — but nobody in reach can answer:`) +
        blocked
          .map((b) => line(`<em>${b.actor.name} — ${b.reason}.</em>`))
          .join("") +
        `</div>`
    }, { anchor: provokerToken?.actor ?? null });
  }
  const provokerName = provokerToken?.actor?.name ?? provokerToken?.name ?? "A creature";
  const buttons = reactors
    .map(
      ({ token, actor }) =>
        `<div style="margin:3px 0"><button type="button" class="trg-aoo-button" data-action="takeAoO" data-reactor="${actor.id}">${actor.name} — ${found?.rules?.[actor.id]?.label ? `${found.rules[actor.id].label} (Attack of Opportunity)` : "Attack of Opportunity"}</button>`
        // ANOTHER ANSWER (3.721.20, S4): a Shove or a Trip with the same reaction.
        + (found?.answers?.[actor.id]?.actions ?? []).map((key) =>
          ` <button type="button" class="trg-aoo-button" data-action="takeAoOAnswer" data-reactor="${actor.id}" data-answer="${key}">${OPPORTUNITY_ANSWER_LABEL[key] ?? key} instead (${found.answers[actor.id].label})</button>`).join("")
        + `</div>`
    )
    .join("");

  const content =
    `<div class="trg-prime trg-check-card">` +
    `<header class="check-header"><div class="check-heading"><span class="check-actor">${provokerName}</span><h3>Attack of Opportunity</h3></div></header>` +
    line(`<strong>${provokerName}</strong> provokes — ${TRIGGER_LABEL[triggerKind] ?? "provoking"}.`) +
    line("<em>Each eligible reactor may spend their reaction to strike:</em>") +
    buttons +
    `</div>`;

  // AND TO EACH REACTOR'S OWN PLAYER (3.646.0). The offer was GM-only, so
  // the button the 3.645.0 fix showed to a reactor's owner was on a card that
  // owner never received — found live on 15 October 2026.
  // AND TO NOBODY ELSE (3.706.0): created by the GM's client when the mover's
  // player is not one of its readers. See offer-card.mjs.
  const { postOfferCard } = await import("./offer-card.mjs");
  return postOfferCard({
    content,
    speaker: ChatMessage.getSpeaker({ actor: provokerToken?.actor ?? null }),
    flags: {
      [SYSTEM_ID]: {
        [AOO_FLAG]: {
          provokerTokenId: provokerToken?.id ?? null,
          provokerSceneId: provokerToken?.scene?.id ?? canvas?.scene?.id ?? null,
          triggerKind,
          reactors: reactors.map(({ token, actor }) => ({ actorId: actor.id, tokenId: token.id, name: actor.name, ...(found?.rules?.[actor.id] ? { rule: found.rules[actor.id] } : {}), ...(found?.answers?.[actor.id] ? { answers: found.answers[actor.id] } : {}), ...(lost[actor.id] ? { lostTo: lost[actor.id] } : {}) })),
          used: []
        }
      }
    }
  }, { reactors: reactors.map(({ actor }) => actor).filter(Boolean), anchor: provokerToken?.actor ?? null });
}

/**
 * Execute one reactor's Attack of Opportunity from a card button.
 * Re-checks eligibility (the reaction may have been spent since the card
 * was posted), spends the reaction, targets the provoker, and rolls a
 * MAP-exempt melee strike; a critical answer to a manipulate action posts
 * the disruption note.
 */
/**
 * WHAT AN ATTACK OF OPPORTUNITY IS — the one place it happens.
 *
 * ─────────────────────────────────────────────────────────────────────
 * TWO DOORS ONTO ONE RULE (3.430.2), and the second one did nothing.
 *
 * Graham, 28 August 2026: "Attack of Opportunity is spending a reaction
 * but not prompting an attack." He was clicking the action ON THE
 * CHARACTER SHEET, and that is a different door from the offer card's
 * button — one this file had never been told about.
 *
 * `useFeat` dispatches on `FEAT_AUTOMATION`, and there was no entry for
 * Attack of Opportunity. So the click fell through to the generic
 * Creature Codex activation card: it printed the feat's own trigger and
 * effect text, said "Resolved by the GM", and applied nothing. Everything
 * below — the eligibility re-check, the reaction, the strike, the refund
 * — was reachable only from a card that a provoking move had to post
 * first.
 *
 * THE EXACT SHAPE OF THE SUSTAIN DEFECT, one release earlier: a button
 * that is real, a rule that is real, and no wire between them. The fix is
 * the same one — write down what the thing IS, and have both doors ask
 * it, rather than each implementing the half its author was looking at.
 *
 * @param {Actor} reactor
 * @param {object} [options]
 * @param {Token|null} [options.provokerToken] the creature that provoked,
 *   when a card knows it; null when a GM invoked this by hand.
 * @param {string|null} [options.triggerKind] "movement" | "manipulate" | …
 * @returns {Promise<object|null>} the attack result, or null if none happened.
 */
async function performOpportunityStrike(reactor, { provokerToken = null, triggerKind = null, opportunityRule = null } = {}) {
  const reactorToken = activeToken(reactor);

  // Re-check: the reaction may already be gone, or a condition applied.
  const recheck = eligibleReactor(reactorToken ?? { actor: reactor });
  if (!recheck) {
    const why = downStateOf(reactor) || (actorReactionBlock(reactor) ?? "no reaction available");
    ui.notifications.warn(`${reactor.name} can no longer take that reaction (${why}).`);
    return null;
  }

  // Target the provoker so the strike resolves against the right creature.
  if (provokerToken?.setTarget) {
    try {
      provokerToken.setTarget(true, { user: game.user, releaseOthers: true });
    } catch (_e) {
      /* targeting is best-effort; the strike prompt still lets the GM choose */
    }
  }

  // WHICH WEAPON, ASKED when more than one is ready (3.645.0, F6).
  // A RULE THAT NAMES A WEAPON TRAIT (3.721.20, S4; "Reactions using Reach
  // weapons"): the Strike is made with a ready weapon that carries it.
  let weapon;
  if (opportunityRule?.weaponTrait) {
    const fitting = meleeWeaponsWithTrait(reactor, opportunityRule.weaponTrait);
    if (!fitting.length) {
      ui.notifications.warn(`${reactor.name} has no ${opportunityRule.weaponTrait} weapon ready for ${opportunityRule.label ?? "that reaction"}.`);
      return null;
    }
    weapon = fitting[0];
  } else {
    const picked = await chooseMeleeAttack(reactor, "Attack of Opportunity");
    if (picked === null) return null;
    weapon = picked ?? bestMeleeWeapon(reactor) ?? (await getOrCreateUnarmedStrike(reactor));
  }

  // Attack trait: an AoO always qualifies for the Battle Readiness
  // reaction, which is rather the point of the ability.
  // The Flat-Footed allowance is spent HERE, not when the card is offered:
  // an offer nobody accepts must not consume a once-per-round rule. It is
  // marked before the strike for the same reason the reaction is — so a
  // second provoke in the same instant cannot slip through — and the
  // refund path below returns it if no attack happened.
  const wasFlatFooted = actorReactionBlock(reactor) === FLAT_FOOTED_BLOCK;
  if (wasFlatFooted) await reactor.setFlag(SYSTEM_ID, "flatFootedOpportunityUsed", true);

  await spendReaction(reactor, "Attack of Opportunity", { traits: "Attack" });

  const { rollWeaponAttack } = await import("./attack-workflow.mjs");
  // SHIELDED STRIDE is the defender's, and only against movement: the card
  // already recorded WHY this attack was provoked, so the one fact the
  // attack path cannot work out for itself travels with it.
  // WRAPPED, because a THROW must return the reaction too. The first
  // 3.374.0 attempt made every AoO throw inside `rollWeaponAttack`, and the
  // reaction was gone with no card, no warning and no refund — strictly
  // worse than the defect being fixed. A refund guarded only by `!result`
  // never runs when the call raises.
  let result = null;
  let attackFailed = false;
  try {
    result = await rollWeaponAttack(reactor, weapon, {
      isReaction: true,
      provokedByMovement: triggerKind === "movement" || triggerKind === "movementRule" || triggerKind === "enterReach",
      opportunityRule: opportunityRule && typeof opportunityRule === "object" ? opportunityRule : null,
      // The offer was only made because this reactor threatened the
      // provoker, and `movementReactors`/`stationaryReactors` measured that
      // before the card existed. By the time the button is clicked the
      // provoker has finished moving, so re-measuring would refuse the very
      // attack its own departure provoked (Graham, 23 Aug 2026).
      reachAlreadyEstablished: true
    });
  } catch (err) {
    attackFailed = true;
    console.error("TRG Prime | Attack of Opportunity failed", err);
    ui.notifications.error(`${reactor.name}'s Attack of Opportunity could not be rolled — see the console.`);
  }
  if (attackFailed) result = null;

  // THE REACTION IS GIVEN BACK IF NO ATTACK HAPPENED. `spendReaction` runs
  // above so Battle Readiness sees an Attack-trait spend, but
  // `rollWeaponAttack` can still bow out — a cancelled target prompt, an
  // unloaded weapon, no free hand. Every one of those paths used to eat the
  // reaction and give nothing back, which is how the out-of-reach refusal
  // cost a reactor their reaction for no roll at all.
  if (!result) {
    await returnReaction(reactor);
    // ...AND SO IS THE FLAT-FOOTED ALLOWANCE (3.378.0), for exactly the
    // same reason. It is once per round, so an attack that never happened
    // must not consume it — otherwise a cancelled target prompt would
    // silently cost a Flat-Footed character the only opportunity attack
    // the feat gives them all round.
    if (wasFlatFooted) await reactor.unsetFlag(SYSTEM_ID, "flatFootedOpportunityUsed");
    ui.notifications.info(`${reactor.name} kept their reaction — no attack was made.`);
    return null;
  }

  // Critical AoO vs a manipulate action disrupts it.
  const isCritical = /critical/i.test(String(result?.compactSummary ?? ""));
  if (disruptsOnCritical(triggerKind, isCritical)) {
    await ChatMessage.create({
      whisper: ChatMessage.getWhisperRecipients("GM").map((u) => u.id),
      speaker: ChatMessage.getSpeaker({ actor: reactor }),
      content:
        `<div class="trg-prime trg-check-card">` +
        line(`<strong>Disruption!</strong> ${reactor.name}'s critical Attack of Opportunity disrupts the manipulate action — <strong>it fails</strong>.`) +
        `</div>`
    });
  }

  return result;
}

/** A reaction spent on something that then did not happen is given back: the one place (3.721.20; both answers to a provoke share it). */
async function returnReaction(reactor) {
  const current = Number(reactor.system?.resources?.reactions?.value ?? 0);
  const max = Number(reactor.system?.resources?.reactions?.max ?? 1);
  await reactor.update({ "system.resources.reactions.value": Math.min(max, current + 1) });
}

/**
 * Door one: the offer card's per-reactor button.
 *
 * Everything card-shaped lives here — finding the reactor the card named,
 * the provoker it recorded, and marking the offer spent so the button
 * disables. The strike itself is `performOpportunityStrike`.
 */
export async function executeAttackOfOpportunity(message, reactorActorId) {
  const card = message?.getFlag?.(SYSTEM_ID, AOO_FLAG);
  if (!card) return null;
  const used = new Set(card.used ?? []);
  if (used.has(reactorActorId)) return null;

  const entry = (card.reactors ?? []).find((r) => r.actorId === reactorActorId);
  if (!entry) return null;

  const reactorToken = canvas?.tokens?.get?.(entry.tokenId) ?? null;
  const reactor = reactorToken?.actor ?? game.actors.get(reactorActorId) ?? null;
  if (!reactor) {
    ui.notifications.warn("That reactor's token could not be found on the canvas.");
    return null;
  }

  // ITS FIRST REACTION LOST (3.721.58, S5): spent, and nothing happens.
  if (entry.lostTo) return loseOpportunityReaction(message, card, entry, reactor);
  const result = await performOpportunityStrike(reactor, {
    provokerToken: canvas?.tokens?.get?.(card.provokerTokenId) ?? null,
    triggerKind: card.triggerKind,
    // THE DECLARED RULE THIS OFFER WAS MADE FOR (3.721.14, D41).
    opportunityRule: entry.rule ?? null
  });
  if (!result) return null;

  // MARKED SPENT ONLY IF A STRIKE HAPPENED. An offer refused, cancelled
  // or refunded leaves the button live, for the same reason the reaction
  // is given back: nothing was used up.
  const nextUsed = Array.from(new Set([...(card.used ?? []), reactorActorId]));
  // A PLAYER MAY NOT WRITE TO ANOTHER'S CARD; their reaction is spent, which
  // already refuses a second click, so the mark is only the GM's to make.
  if (message.canUserModify?.(game.user, "update") ?? game.user.isGM) {
    await message.setFlag(SYSTEM_ID, AOO_FLAG, { ...card, used: nextUsed });
  }
  return result;
}

/**
 * THE FIRST REACTION LOST (3.721.58, S5; Decoy Line's Success): the reaction
 * is spent "without effect", the denial that lost it is used up, and the
 * card says so. Nothing is rolled.
 */
async function loseOpportunityReaction(message, card, entry, reactor) {
  if (!eligibleReactor(activeToken(reactor) ?? { actor: reactor })) {
    ui.notifications.warn(`${reactor.name} can no longer take that reaction (${downStateOf(reactor) || (actorReactionBlock(reactor) ?? "no reaction available")}).`);
    return null;
  }
  await spendReaction(reactor, `Attack of Opportunity (lost: ${entry.lostTo.label})`, { traits: "Attack" });
  const effect = entry.lostTo.effectId ? reactor.effects?.get?.(entry.lostTo.effectId) : null;
  if (effect) {
    try { await effect.delete(); } catch (_e) { /* the GM removes it */ }
  }
  const { postOfferCard } = await import("./offer-card.mjs");
  await postOfferCard({
    speaker: ChatMessage.getSpeaker({ actor: reactor }),
    content: `<div class="trg-prime trg-check-card"><header class="check-header"><div class="check-heading"><span class="check-actor">${reactor.name}</span><h3>Reaction lost</h3></div></header>${line(lostReactionLine(reactor.name, entry.lostTo.label))}</div>`
  }, { anchor: reactor });
  if (message.canUserModify?.(game.user, "update") ?? game.user.isGM) {
    await message.setFlag(SYSTEM_ID, AOO_FLAG, { ...card, used: Array.from(new Set([...(card.used ?? []), entry.actorId])) });
  }
  return { lost: true };
}

/**
 * ANOTHER ANSWER TO THE PROVOKE (3.721.20, S4; Longarm Disciple): the
 * reactor's reaction spent on a Shove or a Trip against the provoker, at no
 * AP, instead of the Strike. The reaction is given back if nothing is rolled.
 */
async function executeOpportunityAnswer(message, reactorActorId, actionKey) {
  const card = message?.getFlag?.(SYSTEM_ID, AOO_FLAG);
  if (!card || new Set(card.used ?? []).has(reactorActorId)) return null;
  const entry = (card.reactors ?? []).find((r) => r.actorId === reactorActorId);
  if (!entry || !(entry.answers?.actions ?? []).includes(actionKey)) return null;
  const reactorToken = canvas?.tokens?.get?.(entry.tokenId) ?? null;
  const reactor = reactorToken?.actor ?? game.actors.get(reactorActorId) ?? null;
  if (!reactor) return null;
  if (entry.lostTo) return loseOpportunityReaction(message, card, entry, reactor);
  if (!eligibleReactor(reactorToken ?? { actor: reactor })) {
    ui.notifications.warn(`${reactor.name} can no longer take that reaction (${actorReactionBlock(reactor) ?? "no reaction available"}).`);
    return null;
  }
  if (entry.answers.weaponTrait && !meleeWeaponsWithTrait(reactor, entry.answers.weaponTrait).length) {
    ui.notifications.warn(`${reactor.name} has no ${entry.answers.weaponTrait} weapon ready for ${entry.answers.label}.`);
    return null;
  }
  const { BASIC_ACTIONS } = await import("../data/basic-actions.mjs");
  const action = BASIC_ACTIONS.find((a) => a.key === actionKey);
  if (!action) return null;
  const provokerToken = canvas?.tokens?.get?.(card.provokerTokenId) ?? null;
  try { provokerToken?.setTarget?.(true, { user: game.user, releaseOthers: true }); } catch (_e) { /* best-effort */ }
  await spendReaction(reactor, `${entry.answers.label} (${action.name})`, { traits: "Attack" });
  let result = null;
  try {
    const { resolveAction } = await import("./action-workflow.mjs");
    result = await resolveAction(reactor, { ...action, apCost: "0", name: `${action.name} (${entry.answers.label})` }, { reachExempt: true });
  } catch (err) {
    console.error("TRG Prime | an opportunity's other answer failed", err);
  }
  if (result === null || result === undefined) {
    await returnReaction(reactor);
    ui.notifications.info(`${reactor.name} kept their reaction — nothing was rolled.`);
    return null;
  }
  if (message.canUserModify?.(game.user, "update") ?? game.user.isGM) {
    await message.setFlag(SYSTEM_ID, AOO_FLAG, { ...card, used: Array.from(new Set([...(card.used ?? []), reactorActorId])) });
  }
  return result;
}

/**
 * Door two: the Attack of Opportunity action on the character sheet.
 *
 * ─────────────────────────────────────────────────────────────────────
 * THE DOOR GRAHAM WAS ACTUALLY USING, and the one that did nothing.
 *
 * NO PROVOKER IS NAMED, and that is the honest difference between the
 * two doors rather than a shortcoming of this one. The card knows who
 * provoked because a move posted it; a GM reaching for the sheet is
 * asserting that a trigger happened, and picks the target in the prompt
 * `performOpportunityStrike` already opens.
 *
 * REACH IS NOT RE-MEASURED, for Graham's own reason of 23 August 2026:
 * an Attack of Opportunity is provoked BY leaving reach, so measuring at
 * the moment of the click refuses the very attack the departure
 * provoked. A GM invoking it by hand is the judge of the trigger.
 */
export async function useAttackOfOpportunity(actor) {
  return performOpportunityStrike(actor, { triggerKind: null });
}

/* -------------------------------------------- */
/*  Public detection entry points                 */
/* -------------------------------------------- */

/**
 * Enemies who declare an attack of opportunity on ANY movement within their
 * reach (3.721.14, D41; Hold the Line), for a move by the mover. The mover
 * must begin it within the reactor's reach. Offered beside the ordinary
 * provoke, never instead of it; one reaction either way.
 */
function movementRuleReactors(moverToken, movement) {
  const centres = pathSquareCentres(moverToken, movement);
  if (centres.length < 2) return { reactors: [], blocked: [], rules: {} };
  const reactors = [];
  const rules = {};
  for (const enemy of hostileTokens(moverToken)) {
    const pathFeet = centres.map((p) => feetFromPointToToken(p, enemy));
    // ONE NAMED CREATURE, MOVING AWAY (3.721.16, D58; Knight's Challenge).
    const rule = declaredMovementOpportunity(Array.from(enemy.actor?.appliedEffects ?? enemy.actor?.effects ?? []),
      { moverUuid: moverToken?.actor?.uuid ?? null, movedAway: movementEndsFarther(pathFeet) });
    if (!rule) continue;
    if (!movementStartsInReach(pathFeet, opportunityReachOf(enemy))) continue;
    const elig = eligibleReactor(enemy);
    if (elig) { reactors.push(elig); rules[String(enemy.actor?.id ?? "")] = rule; }
  }
  return { reactors, blocked: [], rules };
}

/**
 * Enemies whose reach the mover ENTERS during this move, who have declared
 * that they answer it (3.721.20, S4; Longarm Disciple). The mover began
 * outside the reach; a named weapon trait must be on a weapon held ready.
 */
function reachEntryReactors(moverToken, movement, { excludeTokenIds = [] } = {}) {
  const centres = pathSquareCentres(moverToken, movement);
  if (centres.length < 2) return { reactors: [], blocked: [], rules: {} };
  const skip = new Set((excludeTokenIds ?? []).map(String));
  const reactors = [];
  const rules = {};
  for (const enemy of hostileTokens(moverToken)) {
    if (skip.has(String(enemy?.id))) continue;
    const rule = declaredReachEntryOpportunity(declarationCarriers(enemy.actor));
    if (!rule) continue;
    if (rule.weaponTrait && !meleeWeaponsWithTrait(enemy.actor, rule.weaponTrait).length) continue;
    if (!entersReach(centres.map((p) => feetFromPointToToken(p, enemy)), opportunityReachOf(enemy))) continue;
    const elig = eligibleReactor(enemy);
    if (elig) { reactors.push(elig); rules[String(enemy.actor?.id ?? "")] = rule; }
  }
  return { reactors, blocked: [], rules };
}

/** Any movement action (3.721.14, D41): the declared movement rule's offers. */
export async function detectMovementRuleAoO(tokenDocument, movement) {
  try {
    const moverToken = tokenDocument?.object ?? activeToken(tokenDocument?.actor);
    if (!moverToken) return;
    const found = movementRuleReactors(moverToken, movement);
    if (found.reactors.length) await offerAttacksOfOpportunity(moverToken, found, "movementRule");
    // AND THOSE WHOSE REACH IT ENTERED, WHO ANSWER THAT (3.721.20, S4).
    const entered = reachEntryReactors(moverToken, movement, { excludeTokenIds: found.reactors.map((r) => r.token?.id) });
    if (entered.reactors.length) await offerAttacksOfOpportunity(moverToken, entered, "enterReach");
  } catch (_e) {
    /* detection is best-effort */
  }
}

/** Movement provoke: called from the movement hook for a provoking move. */
export async function detectMovementAoO(tokenDocument, movement, { exemptTokenIds = [], stride = false } = {}) {
  try {
    const moverToken = tokenDocument?.object ?? activeToken(tokenDocument?.actor);
    if (!moverToken) return;
    const left = movementReactors(moverToken, movement, { exemptTokenIds });
    // ANOTHER ANSWER SOME MAY GIVE (3.721.20, S4): a Shove or a Trip, declared.
    left.answers = {};
    for (const { actor } of left.reactors) {
      const answers = declaredOpportunityAnswers(declarationCarriers(actor), { stride });
      if (answers && (!answers.weaponTrait || meleeWeaponsWithTrait(actor, answers.weaponTrait).length)) left.answers[String(actor.id)] = answers;
    }
    await offerAttacksOfOpportunity(moverToken, left, "movement");
    // AND THOSE IT CAME ADJACENT TO, WHO ANSWER THAT (3.721.9, D25).
    const near = approachReactors(moverToken, movement, { exemptTokenIds, excludeTokenIds: left.reactors.map((r) => r.token?.id) });
    if (near.reactors.length) await offerAttacksOfOpportunity(moverToken, near, "approach");
  } catch (_e) {
    /* detection is best-effort — never disturb the move */
  }
}

/**
 * AS IF LEAVING THE SQUARE YOU STAND IN (3.715.1; a failed Tumble: "you
 * trigger reactions as if you had moved out of the square you started in").
 * No token moves, so the movement path cannot say who threatens; the square
 * itself does: every enemy whose reach covers it, offered as a movement
 * provoke.
 */
export async function detectDepartureAoO(actor) {
  try {
    const moverToken = activeToken(actor);
    if (!moverToken) return;
    await offerAttacksOfOpportunity(moverToken, stationaryReactors(moverToken), "movement");
  } catch (_e) {
    /* detection is best-effort */
  }
}

/** Manipulate / ranged provoke: called from the action & attack workflows. */
export async function detectStationaryAoO(actor, triggerKind) {
  try {
    const moverToken = activeToken(actor);
    if (!moverToken) return;
    await offerAttacksOfOpportunity(moverToken, stationaryReactors(moverToken), triggerKind);
  } catch (_e) {
    /* detection is best-effort */
  }
}

/* -------------------------------------------- */
/*  Card button wiring                            */
/* -------------------------------------------- */

const BOUND = Symbol("trgAooBound");

/** Registers the AoO card button handler. Called once, from init. */
export function registerOpportunityHooks() {
  Hooks.on("renderChatMessageHTML", (message, html) => {
    const card = message?.getFlag?.(SYSTEM_ID, AOO_FLAG);
    if (!card) return;
    const used = new Set(card.used ?? []);
    html.querySelectorAll?.('[data-action="takeAoO"]').forEach((btn) => {
      const actorId = btn.dataset?.reactor;
      if (used.has(actorId)) {
        btn.disabled = true;
        btn.textContent = btn.textContent.replace(/—.*/, "— reacted");
        return;
      }
      // THE GM, OR THE REACTOR'S OWN PLAYER (3.645.0, F4). This read "only
      // the GM triggers enemy Attacks of Opportunity" and hid the button
      // from everyone else — including the player whose character was
      // offered the strike, who then swung from the weapon row as an
      // ordinary Strike, paying AP and the multiple attack penalty.
      const reactorActor = canvas?.tokens?.get?.((card.reactors ?? []).find((r) => r.actorId === actorId)?.tokenId)?.actor
        ?? game.actors?.get?.(actorId) ?? null;
      if (!game.user.isGM && !reactorActor?.isOwner) {
        btn.style.display = "none";
        return;
      }
      if (btn[BOUND]) return;
      btn[BOUND] = true;
      btn.addEventListener("click", async (event) => {
        event.preventDefault();
        btn.disabled = true;
        try {
          await executeAttackOfOpportunity(message, actorId);
        } finally {
          btn.disabled = false;
        }
      });
    });
    // THE OTHER ANSWERS (3.721.20, S4): shown, hidden and spent as the Strike's button is.
    html.querySelectorAll?.('[data-action="takeAoOAnswer"]').forEach((btn) => {
      const actorId = btn.dataset?.reactor;
      if (used.has(actorId)) { btn.disabled = true; return; }
      const answerer = canvas?.tokens?.get?.((card.reactors ?? []).find((r) => r.actorId === actorId)?.tokenId)?.actor
        ?? game.actors?.get?.(actorId) ?? null;
      if (!(game.user.isGM || answerer?.isOwner)) { btn.style.display = "none"; return; }
      if (btn[BOUND]) return;
      btn[BOUND] = true;
      btn.addEventListener("click", async (event) => {
        event.preventDefault();
        btn.disabled = true;
        try {
          await executeOpportunityAnswer(message, actorId, btn.dataset?.answer);
        } finally {
          btn.disabled = false;
        }
      });
    });
  });
}
