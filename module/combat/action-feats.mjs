/**
 * The eleven Chapter 5 feats that buy a new way to spend your actions.
 *
 * Combat Grapple · Distracting Strike · Double Shot · Knife Flurry ·
 * Quick Draw · Reverse Strike · Skirmish · Striding Charge · Swipe ·
 * Vital Strike · Void Step
 *
 * WHAT THEY HAVE IN COMMON is an AP cost and a rule about the multiple
 * attack penalty — and between them they use four different rules about
 * it, which is the whole reason this file exists as a table rather than
 * as eleven handlers.
 *
 * THE PENALTY IS WHERE THIS BATCH WILL GO WRONG IF IT GOES WRONG. The
 * previous batch shipped Cleave rolled MAP-exempt when its text says
 * "uses your current penalty", because the distinction lived in a table
 * and the call site quietly ignored it. So here the penalty rule is not
 * only declared, it is turned into the actual attack options by
 * `mapPlanFor` — one function, driven by the harness, that every caller
 * goes through.
 */

const normalise = (name) => String(name ?? "").trim().toLowerCase();

/* ------------------------------------------------------------------ */
/* The four penalty rules                                              */
/* ------------------------------------------------------------------ */

/**
 * How a feat's Strikes relate to the multiple attack penalty.
 *
 *   single      One Strike, ordinary treatment: it takes the current
 *               penalty and advances the counter by one. Most of them.
 *
 *   countsAsTwo One Strike that "counts as two attacks for your multiple
 *               attack penalty" — Swipe. The Strike itself is rolled at
 *               the current penalty; the counter then moves by TWO.
 *
 *   pairThenOne Two Strikes at the SAME penalty which together "count as
 *               one attack for increasing the penalty further" — Reverse
 *               Strike. Both frozen, counter then moves by one.
 *
 *   pairThenTwo Two Strikes at the same penalty where "both attacks
 *               count toward your multiple attack penalty, but the
 *               penalty doesn't increase until after both Strikes have
 *               been completed" — Double Shot. Both frozen, counter then
 *               moves by two.
 *
 * The two pair rules differ ONLY in the final number, and that is
 * exactly the kind of difference that gets collapsed by accident. They
 * are separate values so a mutation can tell them apart.
 */
export const MAP_RULES = Object.freeze({
  single: "single",
  countsAsTwo: "countsAsTwo",
  pairThenOne: "pairThenOne",
  pairThenTwo: "pairThenTwo"
});

/**
 * The plan for rolling a feat's Strikes: how many, whether each is
 * frozen, and how far the counter moves afterwards.
 *
 * DERIVED, NOT DECLARED TWICE. Double Slice already established the
 * shape this returns — roll each Strike with `mapFrozen`, then advance
 * the counter once, by hand, when they are all done
 * (double-slice-workflow.mjs). Returning that plan from one pure
 * function is what stops a feat's table entry and its call site drifting
 * apart, which is the defect the previous batch shipped.
 *
 * @param {string} rule one of MAP_RULES
 * @returns {{strikes: number, frozen: boolean, advanceBy: number}}
 */
export function mapPlanFor(rule) {
  switch (rule) {
    case MAP_RULES.countsAsTwo:
      // One Strike, at the current penalty, worth two on the ladder.
      return { strikes: 1, frozen: true, advanceBy: 2 };
    case MAP_RULES.pairThenOne:
      return { strikes: 2, frozen: true, advanceBy: 1 };
    case MAP_RULES.pairThenTwo:
      return { strikes: 2, frozen: true, advanceBy: 2 };
    case MAP_RULES.single:
    default:
      // NOT FROZEN, and `advanceBy: 0` because the attack workflow
      // advances the counter itself for an ordinary Strike. Advancing it
      // here as well would move it twice — the exact double-count this
      // table exists to keep straight.
      return { strikes: 1, frozen: false, advanceBy: 0 };
  }
}

/**
 * How far the ladder really moves, given how many Strikes resolved.
 *
 * FOUND LIVE, 21 August 2026. A Double Shot with no compatible
 * ammunition had both its Strikes refused deep inside the attack
 * workflow — and still advanced the multiple attack penalty by two. The
 * archer paid a full round's worth of penalty for two arrows that were
 * never loosed, and nothing on the card said so.
 *
 * NOTHING RESOLVED, NOTHING OWED. If at least one Strike happened the
 * feat happened, and its declared cost stands — the printed rules price
 * the ACTION, not each swing. But an action that produced no Strike at
 * all has not been taken.
 *
 * @param {number} declared  the plan's advanceBy
 * @param {number} resolved  how many Strikes actually rolled
 */
export function ladderOwed(declared, resolved) {
  return Number(resolved) > 0 ? Math.max(0, Number(declared) || 0) : 0;
}

/* ------------------------------------------------------------------ */
/* Requirements                                                        */
/* ------------------------------------------------------------------ */

/** The "Requirements" line each feat prints, as a testable key. */
export const REQUIREMENTS = Object.freeze({
  freeHand: "freeHand",
  rangedWithFreeReload: "rangedWithFreeReload",
  knifeWeapon: "knifeWeapon",
  flankedByTwo: "flankedByTwo",
  // LUNGE (3.704.0): "Requirements You are wielding a melee weapon."
  meleeWeapon: "meleeWeapon"
});

export const REQUIREMENT_TEXT = Object.freeze({
  freeHand: "you need a free hand that can reach the target",
  rangedWithFreeReload: "you need a ranged weapon you can reload for 0 actions",
  knifeWeapon: "you need to be wielding a knife",
  flankedByTwo: "you must be flanked by at least two enemies",
  meleeWeapon: "you must be wielding a melee weapon"
});

/**
 * Is this requirement met?
 *
 * @param {string} key
 * @param {object} state
 * @param {boolean} [state.freeHand]
 * @param {boolean} [state.rangedWeapon]
 * @param {boolean} [state.freeReload]
 * @param {boolean} [state.knife]
 * @param {number}  [state.flankers]
 */
export function meetsRequirement(key, state = {}) {
  switch (key) {
    case REQUIREMENTS.freeHand:
      return Boolean(state.freeHand);
    case REQUIREMENTS.rangedWithFreeReload:
      // BOTH HALVES. "You are wielding a ranged weapon AND can reload it
      // for 0 actions" — a longbow you must spend an action to reload is
      // not a Double Shot weapon, and neither is a sword.
      return Boolean(state.rangedWeapon) && Boolean(state.freeReload);
    case REQUIREMENTS.knifeWeapon:
      return Boolean(state.knife);
    case REQUIREMENTS.flankedByTwo:
      return Number(state.flankers) >= 2;
    case REQUIREMENTS.meleeWeapon:
      return Boolean(state.meleeWeapon);
    default:
      // An unknown requirement is NOT met — a typo must remove power,
      // never hand it out.
      return false;
  }
}

/* ------------------------------------------------------------------ */
/* The table                                                           */
/* ------------------------------------------------------------------ */

export const ACTION_FEATS = Object.freeze({
  "combat grapple": {
    label: "Combat Grapple",
    apCost: "1",
    traits: "Attack, Fighter, Press",
    map: MAP_RULES.single,
    requires: [REQUIREMENTS.freeHand],
    summary: "Strike, and on a hit Grab your target with your free hand."
  },
  "distracting strike": {
    label: "Distracting Strike",
    apCost: "1",
    traits: "Attack, Fighter",
    map: MAP_RULES.single,
    requires: [REQUIREMENTS.freeHand],
    summary: "Strike for no damage, leaving the target flat-footed."
  },
  "double shot": {
    label: "Double Shot",
    apCost: "2",
    traits: "Archer, Flourish, Martial",
    map: MAP_RULES.pairThenTwo,
    requires: [REQUIREMENTS.rangedWithFreeReload],
    strikePenalty: -2,
    differentTargets: true,
    summary: "Two shots at different targets, each at -2."
  },
  "knife flurry": {
    label: "Knife Flurry",
    apCost: "0",
    traits: "Attack, Flourish, Martial",
    // "Be aware that this action has the attack trait and is therefore
    // subject to your multiple attack penalty" — the Feint takes the
    // penalty like a Strike would, and advances it like one.
    map: MAP_RULES.single,
    requires: [REQUIREMENTS.knifeWeapon],
    triggered: true,
    summary: "Feint as a free action after a knife hits."
  },
  "lunge": {
    label: "Lunge",
    // "you may take an action with the attack trait": the Strike's own
    // 1 AP. Lunge is the way the Strike is made, not an extra action.
    apCost: "1",
    traits: "Attack, Martial, Rogue",
    map: MAP_RULES.single,
    requires: [REQUIREMENTS.meleeWeapon],
    // No penalty of its own (3.705.1); the Reach trait's -2 at the extra
    // distance, which Lunging Stance negates: see `lungeStrikeTerms`.
    lunge: true,
    // PAID BY THE STRIKE ITSELF: the attack workflow charges its 1 AP after
    // every refusal it can make (out of reach, no target), so a Lunge at a
    // foe too far away costs nothing; and Fight Defensively's paid Strike
    // and the off-turn GM authorisation apply as for any Strike.
    strikePays: true,
    summary: "Take an attack action with the Reach trait: +5 ft, -2 at the extra distance."
  },
  "quick draw": {
    label: "Quick Draw",
    apCost: "1",
    traits: "Expert, Martial",
    map: MAP_RULES.single,
    requires: [],
    // DRAWS (3.702.0): the Strike is made with a weapon NOT yet in hand,
    // drawn as part of the same 1 AP. See `drawableWeapons` (strike.mjs).
    draws: true,
    summary: "Draw a melee or thrown weapon and Strike with it, together, for 1 AP."
  },
  "reverse strike": {
    label: "Reverse Strike",
    apCost: "1",
    traits: "Flourish, Martial, Press",
    map: MAP_RULES.pairThenOne,
    requires: [REQUIREMENTS.flankedByTwo],
    differentTargets: true,
    summary: "Strike two of the enemies flanking you, for the price of one attack."
  },
  "skirmish": {
    label: "Skirmish",
    apCost: "1",
    traits: "Flourish, Ranger, Rogue",
    map: MAP_RULES.single,
    requires: [],
    // ANY STRIKE (3.700.0): the page says "a Strike action", not a melee
    // one, and the feat is a Ranger's as much as a Rogue's.
    anyWeapon: true,
    summary: "Strike and Step together for 1 AP, in either order."
  },
  "striding charge": {
    label: "Striding Charge",
    apCost: "2",
    traits: "Flourish, Martial",
    map: MAP_RULES.single,
    requires: [],
    summary: "Barge through the enemies in your way, then attack."
  },
  "swipe": {
    label: "Swipe",
    apCost: "2",
    traits: "Flourish, Martial",
    map: MAP_RULES.countsAsTwo,
    requires: [],
    summary: "One arc against two adjacent foes."
  },
  "vital strike": {
    label: "Vital Strike",
    apCost: "2",
    traits: "Attack, Martial",
    map: MAP_RULES.single,
    requires: [],
    summary: "One aimed attack; a critical may be stepped to your chosen location."
  },
  "void step": {
    label: "Void Step",
    apCost: "1",
    traits: "Expert, Focus",
    map: MAP_RULES.single,
    requires: [],
    summary: "Stride without provoking, then try to vanish from one watcher."
  }
});

export const ACTION_FEAT_NAMES = Object.freeze(Object.keys(ACTION_FEATS));

/* ------------------------------------------------------------------ */
/* Swipe                                                               */
/* ------------------------------------------------------------------ */

/**
 * "Compare the attack result to the DB of up to two adjacent foes."
 *
 * ONE ROLL, TWO DEFENCES — and per Graham's ruling of 21 August 2026,
 * ONE DAMAGE ROLL applied to each it reaches. A single arc of the weapon
 * is one event that happens to touch two people, so it is resolved
 * against each victim's own DR and armour but rolled once.
 *
 * @param {number} total the attack result
 * @param {Array<{name: string, db: number}>} foes
 */
export function swipeOutcome(total, foes = []) {
  const list = (Array.isArray(foes) ? foes : []).slice(0, SWIPE_MAX_TARGETS);
  return list.map((foe) => ({
    name: foe?.name ?? "the target",
    db: Number(foe?.db ?? 0),
    hit: Number(total) >= Number(foe?.db ?? 0)
  }));
}

/** "up to two adjacent foes" — the cap is the rule, not a convenience. */
export const SWIPE_MAX_TARGETS = 2;

/**
 * "If your weapon has the sweep trait, its modifier applies to all Swipe
 * attacks."
 *
 * Sweep's own bonus is per additional adjacent foe elsewhere in the
 * system; what this clause says is that on a Swipe it applies to BOTH
 * comparisons rather than only the second. Reported so the card can say
 * so, rather than silently folded in.
 */
export function sweepAppliesToAll(traits) {
  return /\bsweep\b/i.test(String(traits ?? ""));
}

/* ------------------------------------------------------------------ */
/* Vital Strike                                                        */
/* ------------------------------------------------------------------ */

/**
 * "You may specify a hit location from the following: Arms, Legs, Torso,
 * Abdomen or Head. If the attack is a critical hit, when you roll the
 * critical, you may increase your critical result to the next one that
 * affects this location."
 *
 * THE TABLES CAN ANSWER THIS ON THEIR OWN. Hit location is a pure
 * function of the critical roll's units die (hit-location.mjs: 1-3 arms,
 * 4-6 legs, 7-8 chest, 9 abdomen, 0 head), so "the next result that
 * affects this location" is found by stepping the roll up until the
 * location matches. That is the same structural trick Vorpal uses for
 * heads (head-criticals.mjs), generalised to all five.
 *
 * NOTE THE NAME. The feat prints "Torso"; the system calls that location
 * "chest". Mapped here rather than renamed anywhere, because the
 * rulebook's word is the one a player will look for and the system's is
 * the one the tables use.
 */
export const VITAL_STRIKE_LOCATIONS = Object.freeze({
  arms: "Arms",
  legs: "Legs",
  chest: "Torso",
  abdomen: "Abdomen",
  headNeck: "Head"
});

/**
 * The next critical result at or above `roll` that strikes `location`.
 *
 * Returns the roll unchanged when it already lands there — "increase to
 * the NEXT one" is an improvement, and a result already in the right
 * place needs none.
 *
 * @param {number} roll        the critical injury roll (1-100)
 * @param {string} location    a key of VITAL_STRIKE_LOCATIONS
 * @param {function} locationOf  hitLocationFromUnitDie, injected so this
 *   stays pure and the harness drives the real mapping
 * @returns {number|null} the stepped roll, or null if none exists above
 */
export function nextResultAtLocation(roll, location, locationOf) {
  const start = Math.trunc(Number(roll) || 0);
  // NO `if (!VITAL_STRIKE_LOCATIONS[location]) return null` GUARD. It was
  // here and it was dead: `locationOf` only ever returns one of the five
  // real locations, so an unknown one already matches nothing and falls
  // out of the loop as null. A guard no input can exercise is one no
  // mutation can prove.
  if (locationOf(start % 10) === location) return start;
  for (let next = start + 1; next <= 100; next += 1) {
    if (locationOf(next % 10) === location) return next;
  }
  // ABOVE 100 THERE IS NOTHING. A result already past the last entry for
  // that location cannot be improved, and saying so is better than
  // wrapping around to a milder injury.
  return null;
}

/* ------------------------------------------------------------------ */
/* Distracting Strike                                                  */
/* ------------------------------------------------------------------ */

/**
 * "If it hits, the target takes no damage (normal damage on a critical
 * hit) but is flat-footed until the beginning of their next turn."
 *
 * THE CRITICAL IS THE EXCEPTION, and it is easy to read past: an
 * ordinary hit deals nothing at all, and only a critical deals its
 * normal damage. Both still leave the target flat-footed.
 */
export function distractingStrike({ hits = false, critical = false } = {}) {
  if (!hits) return { damage: false, flatFooted: false };
  return { damage: Boolean(critical), flatFooted: true };
}

/**
 * WHERE A QUICK-DRAWN WEAPON GOES BACK TO (3.706.0): the three fields the
 * draw changes, as they stood before it. Put back when the Strike is
 * refused, so a Quick Draw that made no Strike drew nothing and cost
 * nothing (Graham, 21 November 2026). Pure.
 *
 * @param {object} system the weapon's system data before the draw
 * @param {string} [inside] the id of the container it was in
 * @returns {object} an update
 */
export function quickDrawRestore(system = {}, inside = "") {
  return {
    "system.equipped": Boolean(system?.equipped),
    "system.stowed": Boolean(system?.stowed),
    "system.twoHandedGrip": Boolean(system?.twoHandedGrip),
    // AND THE CONTAINER IT CAME OUT OF (3.721.131, R-0209).
    ...(inside ? { "flags.trg-prime.inside": inside } : {})
  };
}

/**
 * COMBAT GRAPPLE'S GRAB (3.706.0). "If the Strike hits, you may use your free
 * hand to automatically Grab your target. The target remains grabbed until
 * the end of your next turn or until they manage to break free with an
 * Escape check, whichever occurs first." Asked whether the feat should apply
 * Grabbed rather than only say so, Graham ruled (21 November 2026): "Yes".
 *
 * A hit grabs; in an encounter the grab lasts to the end of the grappler's
 * next turn; out of one there is no clock to keep. Pure.
 *
 * THE SAME CLOCK AS A GRAPPLE ATTACK'S (3.706.1). 3.706.0 set it one round
 * on, and the live test showed a Combat Grapple's Grabbed stamped to expire
 * at round 2 where a Grapple Attack's, laid the same round, expires at 3.
 * "Until the end of your next turn" is two rounds on the clock
 * (`extractDurationRounds`), which the expiry sweep, run at the start of the
 * grabbed creature's turn, needs: one round would end the grab before the
 * grappler's next turn whenever the creature acts first.
 *
 * @param {{hits?: boolean, inCombat?: boolean, round?: number}} p
 * @returns {{grab: boolean, expiresRound: number|null}}
 */
export function combatGrappleGrab({ hits = false, inCombat = false, round = 0 } = {}) {
  if (!hits) return { grab: false, expiresRound: null };
  return { grab: true, expiresRound: inCombat ? (Number(round) || 0) + UNTIL_END_OF_NEXT_TURN_ROUNDS : null };
}

/** "Until the end of your next turn", in rounds on the clock — `extractDurationRounds`'s answer (3.706.1). */
const UNTIL_END_OF_NEXT_TURN_ROUNDS = 2;

/* ------------------------------------------------------------------ */
/* Striding Charge                                                     */
/* ------------------------------------------------------------------ */

/**
 * "Make an Athletics check comparing the result to the Fortitude DC of
 * each creature you attempt to pass through during your Stride action,
 * continuing to move on a success but ending your movement before
 * entering its space on a failure."
 *
 * ONE CHECK PER CREATURE, IN ORDER, AND IT STOPS AT THE FIRST FAILURE.
 * Rolling them all and counting successes would let a charge finish
 * through a creature it had already been stopped by.
 *
 * @param {Array<{name: string, dc: number, roll: number}>} blockers in path order
 * @returns {{passed: Array, stoppedBy: object|null, reached: boolean}}
 */
export function stridingCharge(blockers = []) {
  const passed = [];
  for (const blocker of Array.isArray(blockers) ? blockers : []) {
    if (Number(blocker?.roll) >= Number(blocker?.dc)) {
      passed.push({ name: blocker?.name ?? "a creature", dc: Number(blocker?.dc ?? 0) });
      continue;
    }
    return { passed, stoppedBy: { name: blocker?.name ?? "a creature", dc: Number(blocker?.dc ?? 0) }, reached: false };
  }
  return { passed, stoppedBy: null, reached: true };
}

/* ------------------------------------------------------------------ */
/* Skirmish: the Strike and the Step as one action                     */
/* ------------------------------------------------------------------ */

/*
 * SKIRMISH (3.700.0). The book: "Action 1 AP. You may take a Strike action
 * and Step action together for 1 AP. It matters not, which order you carry
 * the actions out in."
 *
 * Graham, 19 November 2026: "Skirmish is not working." It charged its 1 AP
 * and rolled the Strike at once, and granted no Step: the card told the
 * player to move the token, and the drag that followed was charged as a
 * Step of its own. Nor could the Step come first, since the Strike was
 * rolled before the player could move.
 *
 * NOW: the 1 AP pays for both. The Step is armed as a free compound leg (no
 * AP, no reactions, counts as a Step), and the Strike waits on a button on
 * the card. Step then press, or press then Step: either order. Pressing the
 * Strike never removes the Step (`keepsStep`); any OTHER action does, as
 * Agile Display's Step goes (`nextAction`), because the two are one action.
 */

/** The free Step, as a compound leg. `apAtArm`: the pool after the 1 AP. */
export function skirmishLeg(stepFeet, apAtArm = null) {
  const maxFeet = Math.max(0, Math.trunc(Number(stepFeet) || 0)) || 5;
  return {
    speedKey: "land", maxFeet, provokes: false, countsAs: "step",
    note: "Skirmish's Step", nextAction: true, skirmish: true,
    ...(apAtArm === null || apAtArm === undefined ? {} : { apAtArm: Number(apAtArm) })
  };
}

/**
 * WHETHER THE CARD'S STRIKE MAY STILL BE MADE.
 *
 * @param {object} record the card's flag: { used, combatId, round, turn, apAtArm }
 * @param {object} now { combatId, round, turn, ap } — `combatId` null out of combat
 * @returns {{ok: boolean, reason?: string}}
 */
export function skirmishStrikeAllowed(record, now = {}) {
  if (!record) return { ok: false, reason: "this card is not a Skirmish" };
  if (record.used) return { ok: false, reason: "its Strike has already been made" };
  if (record.combatId) {
    if (String(now.combatId ?? "") !== String(record.combatId)
      || Number(now.round) !== Number(record.round) || Number(now.turn) !== Number(record.turn)) {
      return { ok: false, reason: "the Strike had to be made on the same turn as its Step" };
    }
    // ANOTHER ACTION TAKEN SINCE (it spent AP): Skirmish is one action, so
    // its Strike cannot be saved for after something else.
    const at = Number(record.apAtArm);
    if (Number.isFinite(at) && Number(now.ap) < at) {
      return { ok: false, reason: "another action has been taken since — the Strike had to go with the Step" };
    }
  }
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Which feats a character has, and whether they can use them          */
/* ------------------------------------------------------------------ */

/**
 * The action feats on this sheet, with any unmet requirement named.
 *
 * SAME SHAPE AS THE REACTION FEATS, and for the same reason: a feat that
 * is silently unavailable reads as broken. Here the player is pressing a
 * button rather than being offered one, so the reason goes into the
 * refusal instead of onto a card — but it is still a reason, never a
 * bare no.
 */
export function actionFeatState(featName, state = {}) {
  const key = normalise(featName);
  const entry = ACTION_FEATS[key];
  if (!entry) return { known: false };
  const unmet = (entry.requires ?? []).filter((req) => !meetsRequirement(req, state));
  return {
    known: true,
    key,
    label: entry.label,
    apCost: entry.apCost,
    traits: entry.traits,
    map: entry.map,
    usable: unmet.length === 0,
    reason: unmet.length ? (REQUIREMENT_TEXT[unmet[0]] ?? "its requirements are not met") : null
  };
}

/* ------------------------------------------------------------------ */
/* Lunge (3.704.0)                                                     */
/* ------------------------------------------------------------------ */

/**
 * THE WEAPONS LUNGE CAN BE MADE WITH. The book: "Requirements You are
 * wielding a melee weapon. Using your melee weapon, you may take an action
 * with the attack trait. This action gains the reach trait for that Strike."
 *
 * - wielded: a weapon item, equipped (held);
 * - a melee weapon: attack mode melee (a dagger with Thrown is a melee
 *   weapon and is struck, not hurled, within the Lunge's reach);
 * - natural attacks count (3.705.0; Graham, 20 November 2026, on reading L2:
 *   yes): the Unarmed Strike, a claw or a bite can Lunge;
 * - not already Reach: the trait is gained, and a weapon that has it gains
 *   nothing, so Lunge would be a Strike at -1 for no reach.
 *
 * Pure.
 *
 * @param {Array<object>} items the actor's items
 * @returns {{eligible: object[], reachAlready: object[]}}
 */
export function lungeWeapons(items = []) {
  const wielded = (Array.isArray(items) ? items : Array.from(items ?? []))
    .filter((i) => i?.type === "weapon" && i.system?.equipped
      && (i.system?.attackMode ?? "melee") === "melee");
  const hasReach = (i) => /\breach\b/i.test(String(i.system?.traits ?? ""));
  return {
    eligible: wielded.filter((i) => !hasReach(i)),
    reachAlready: wielded.filter(hasReach)
  };
}

/**
 * IS LUNGING STANCE UP? Read from the stance's own effect (entered from its
 * Use, `enterFeatStance`): a feat-stance effect named Lunging Stance, or one
 * carrying the `lungePenaltiesNegated` declaration this release stamps on it.
 * A disabled effect is a stance that is not up.
 *
 * Pure.
 *
 * @param {Array<{name: string, disabled?: boolean, flags?: object}>} effects
 * @returns {boolean}
 */
export function lungingStanceActive(effects = []) {
  return (Array.isArray(effects) ? effects : Array.from(effects ?? [])).some((e) => {
    if (!e || e.disabled) return false;
    const own = e.flags?.["trg-prime"] ?? {};
    if (own.lungePenaltiesNegated) return true;
    return Boolean(own.featStance) && normalise(e.name) === "lunging stance";
  });
}

/** The 5 ft a Lunge adds: the Reach trait's. */
const LUNGE_REACH_FEET = 5;

/**
 * LUNGING STANCE'S ATTACKS OF OPPORTUNITY (3.706.0). The feat: "Whilst in this
 * stance, you have the capability to make an Attack of Opportunity against an
 * opponent positioned beyond your regular reach but still within the range
 * achievable with Lunge. By doing so, you extend the reach of your Strike by
 * 5 feet. Furthermore, any penalties associated with performing standard
 * Lunge strikes are completely negated." Graham, 21 November 2026: "Please
 * automate" (it was the one part of R-0001 left to the table).
 *
 * The range achievable with Lunge is your reach with the Reach trait: 5 ft
 * further, or a held reach weapon's own reach where that is longer (Lunge
 * adds nothing to a weapon that already has it, 3.704.0). In the stance and
 * wielding a melee weapon (its requirement), that is how far an Attack of
 * Opportunity threatens. The Strike itself is made at no penalty: an
 * Attack of Opportunity is never measured again once offered, and the
 * stance negates the Reach -2 besides. Pure.
 *
 * @param {number} weaponExtension what a held melee weapon already adds (feet)
 * @param {{stance?: boolean, wieldingMelee?: boolean}} p
 * @returns {number} the extension an Attack of Opportunity threatens with
 */
export function lungingStanceThreatExtension(weaponExtension = 0, { stance = false, wieldingMelee = false } = {}) {
  const extension = Math.max(0, Number(weaponExtension) || 0);
  return stance && wieldingMelee ? Math.max(extension, LUNGE_REACH_FEET) : extension;
}

/**
 * WHAT A LUNGE STRIKE IS, as attack options.
 *
 * GRAHAM'S REVISED FEAT (20 November 2026, 3.705.1): "Using your melee
 * weapon, you may take an action with the attack trait. This action gains
 * the reach trait for that Strike." The -1 circumstance penalty is gone, and
 * asked, he chose the Reach trait whole: its -2 at the extended distance
 * applies to a Lunge as to any reach weapon. (3.704.1 to 3.705.0 applied a
 * -1 and never the -2, under the earlier ruling "-1 only for lunge".)
 *
 * - The Strike gains the Reach trait (`grantTraits`): +5 ft of reach, and
 *   the trait's -2 when the target is in that extra 5 ft. Against an
 *   adjacent foe, nothing.
 * - In Lunging Stance, "any penalties associated with performing standard
 *   Lunge strikes are completely negated": the -2 is waived.
 *
 * Pure.
 *
 * @param {{lungingStance?: boolean}} state
 * @returns {{grantTraits: string[], extraModifiers: object[], waiveReachPenalty: boolean}}
 */
export function lungeStrikeTerms({ lungingStance = false } = {}) {
  return {
    grantTraits: ["Reach"],
    // NO PENALTY OF ITS OWN (3.705.1): the revised feat prints none.
    extraModifiers: [],
    // THE REACH TRAIT'S -2, unless Lunging Stance negates it (3.705.1).
    waiveReachPenalty: Boolean(lungingStance)
  };
}

/**
 * THE ACTIONS A LUNGE CAN BE MADE WITH (3.705.0). "Using your melee weapon,
 * you may take an action with the attack trait." Graham, 20 November 2026:
 * any of them, not only Strike.
 *
 * Offered: Strike; the basic actions with the Attack trait that make a melee
 * attack against a creature at reach; and the action feats that do. Each is
 * run as itself while the Lunge is in scope (lunge-scope.mjs).
 *
 * Not offered, with the reason:
 *   Coup de Grace       "an adjacent helpless opponent": adjacency, not reach
 *   Escape              its target is what holds you; there is no reach to extend
 *   Attack of Opportunity, Riposte and the other reactions: reactions
 *                       (Lunging Stance gives the Attack of Opportunity its own reach)
 *   Fight Defensively   a stance; the Strike made in it can be a Lunge
 *   Swipe, Reverse Strike  "adjacent foes" and "the enemies flanking you"
 *   Skirmish, Striding Charge  their Strike is made afterwards, from a
 *                       button or as the Attack action: a Lunge Strike then
 *   Double Shot         a ranged weapon
 *   Knife Flurry        triggered by a knife landing
 */
const LUNGE_BASIC_ACTIONS = Object.freeze([
  ["doubleSlice", "Double Slice"],
  ["charge", "Charge"],
  ["tripAttack", "Trip Attack"],
  ["disarmAttack", "Disarm Attack"],
  ["shoveAttack", "Shove Attack"],
  ["grappleAttack", "Grapple Attack"],
  ["shieldBash", "Shield Bash"],
  ["aidOffensive", "Aid Offensive"],
  ["aidDefensive", "Aid Defensive"],
  ["improvisedAttack", "Improvised Attack"]
]);

/** The action feats a Lunge can be made with, when the actor has them. */
const LUNGE_FEAT_ACTIONS = Object.freeze(["vital strike", "combat grapple", "distracting strike", "quick draw"]);

/**
 * The choices offered to this actor, Strike first.
 *
 * Pure.
 *
 * @param {{featNames?: string[]}} state the names of the actor's feats
 * @returns {Array<{kind: "strike"|"basic"|"feat", key: string, label: string}>}
 */
export function lungeActionOptions({ featNames = [] } = {}) {
  const owned = new Set((featNames ?? []).map(normalise));
  return [
    { kind: "strike", key: "strike", label: "Strike" },
    ...LUNGE_BASIC_ACTIONS.map(([key, label]) => ({ kind: "basic", key, label })),
    ...LUNGE_FEAT_ACTIONS.filter((key) => owned.has(key)).map((key) => ({ kind: "feat", key, label: ACTION_FEATS[key]?.label ?? key }))
  ];
}
