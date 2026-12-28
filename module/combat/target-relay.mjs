/**
 * The GM relay for writes to a target you do not own.
 *
 * THE DEFECT, found in Graham's live session on 19 August 2026. A player
 * attacked a goblin, the attack rolled, the critical injury rolled — and
 * no damage card appeared at all. Their own cards showed attacks and
 * critical injuries and not one damage roll; the GM's showed both.
 *
 * The cause is the last line of the damage step: it writes HP to the
 * TARGET. Players own their own characters and not the monsters, so
 * Foundry refuses the update, the exception unwinds the whole damage
 * step, and the card is never posted. It looks like "damage isn't
 * rolling". Damage is rolling; it dies on application.
 *
 * WHY NOBODY CAUGHT IT. Every automated pass this project has run drove
 * combat as a GM, who can write to anything. A permission defect is
 * invisible to that method by construction.
 *
 * THE SAME SHAPE AS THE LOOT RELAY. `party-socket.mjs` solved this in
 * August for taking loot, and its reasoning applies unchanged: the
 * alternative is giving every player Owner on every monster, which also
 * lets them rewrite its stats. So the player asks the GM's client to do
 * the write.
 *
 * WHAT IS AND IS NOT TRUSTED. The GM's client resolves the target actor
 * ITSELF from the uuid and performs a NAMED operation from the table
 * below — never an arbitrary update payload. What it does accept is the
 * damage AMOUNT, because the player's client already rolled it and the
 * roll is public in chat; re-rolling it on the GM's side would produce a
 * different number from the one everybody just watched. That is a real
 * trust boundary and it is deliberate: a player who forges a payload can
 * overstate damage, exactly as they could by misreading a die at the
 * table.
 *
 * WRAPPED LOW ON PURPOSE. The wrappers sit inside the shared primitives
 * rather than at the attack workflow's call sites, so every route that
 * damages a target — weapon attacks, spell effects, runes, criticals,
 * bleed — is carried across the boundary by the same code.
 */

const SYSTEM_ID = "trg-prime";

/** Quick Donning's degrees (armour-change.mjs `QUICK_DONNING_DEGREES`; kept here so this file stays import-free). */
const QUICK_DONNING_RELAY_DEGREES = Object.freeze(["heroic", "critical", "success", "partial", "failure", "fumble", "blunder"]);

/** The socket channel. Shared with the party relay; actions namespace it. */
export const RELAY_SOCKET = `system.${SYSTEM_ID}`;

/** Every operation a player may ask a GM to perform on a target. */
export const RELAY_ACTIONS = Object.freeze({
  DAMAGE: "target.damage",
  CONDITIONS: "target.conditions",
  STATUS: "target.status",
  ITEM_HP: "target.itemHp",
  SPELL_RUNE: "target.spellRune",
  END_CAST: "target.endCast",
  HP_ZERO: "target.hpZero",
  EFFECTS: "target.effects",
  HEAL: "target.heal",
  MEDICINE: "target.medicine",
  TOKEN_LIGHT: "target.tokenLight",
  // A DISABLING ATTEMPT AGAINST A PERIL (3.620.0; Chapter 12, Graham's R17):
  // a player's Disable Device banks its successes on, or triggers, a peril
  // the GM owns.
  PERIL: "target.peril",
  // AN AFFLICTION REACHES A CREATURE (3.627.0): a player's Ghoul Fever bite
  // on the GM's NPC. The GM's client marks the once-a-day exposure and hands
  // the copy to the core's own exposure, which refuses an immune creature.
  AFFLICTION: "target.affliction",
  // WHAT A CRITICAL INJURY LEAVES ON THE CREATURE (3.627.1): its Persistence
  // record (UH / FR / P), a Fatal mark, the Injured penalty's location and a
  // held breath's lost air. Each was a direct write to the target, so a
  // player's critical on the GM's NPC threw a permission error and the whole
  // strike — damage and card — was lost. Found live on 7 October 2026.
  INJURY_RECORD: "target.injuryRecord",
  // A QUICK DONNING RESULT FOR AN ALLY (3.703.0): the feat "reduce[s] the time
  // required for you or an ally to don or remove their armour", and the
  // result waits on that creature until its next donning or removal. A named
  // field and a degree from the check's own list; nothing else is written.
  QUICK_DONNING: "target.quickDonning",
  // A DEFENCE THAT LASTED ONE ATTACK (3.666.0): the attacker's client asks
  // the GM's to remove the defender's one-attack effects that attack spent.
  // The payload names the ATTACK, not effect ids, so the GM's client decides
  // what it spends by the defender's own declarations (one-attack.mjs).
  ONE_ATTACK: "target.oneAttack",
  // A STATED DESTINATION BELOW ZERO (3.666.1): Word Of Death's "otherwise it
  // drops to -10 HP" and Slay The Soul's Failure, cast by a player on the
  // GM's creature. A named operation, as HP_ZERO is: the GM's client runs
  // the dying rule's own branch with the two numbers it reads.
  DYING_AT: "target.dyingAt",
  // A SPELL ENDED BY WHAT IT DOES TO SOMEBODY ELSE (3.672.0; Inner Tempest's
  // Spiritual Distraction and Disrupt Soul, "the target is unaffected and the
  // spell ends"). The roll is the TARGET's, on its own client; the spell is
  // registered on the CASTER, whom that client rarely owns. Named, as
  // END_CAST is: the GM's client ends the caster's registered cast by its id
  // and nothing else.
  END_SPELL: "target.endSpell",
  // A SPELL'S SHIELD STRUCK (3.707.0; Stone Shield: "If the opponent's attack
  // misses you by 4 or less, the attack strikes the shield instead"). The
  // attacker's client rolled the damage; the shield is an effect on the
  // CASTER, whom it rarely owns. The payload names the effect and the damage;
  // the GM's client reads the shield's own Hardness and Hits off the effect.
  BARRIER_DAMAGE: "target.barrierDamage",
  // A COMPANION FOR A PLAYER WHO MAY NOT CREATE ACTORS (3.674.1; found live
  // on 28 October 2026: "User Test PC 1 lacks permission to create Actor" on
  // Dragon Tamer's hatching, and the Animal Companion feat the same). The
  // master is the target; the GM's client creates the companion actor bound
  // to it, and the asker, who owns it, goes on to fill it.
  COMPANION: "target.companion",
  // AN EFFECT COUNTERACTED ON SOMEBODY ELSE'S CREATURE (3.686.0; Block 8a
  // review): Remove Curse cast by a player on the GM's NPC. The payload names
  // the effect and the row's traits; the GM's client re-reads the effect's
  // own traits and deletes it only when the row could reach it.
  COUNTERACT: "target.counteract",
  // AN ACTION RESOLVED AT A TOTAL ALREADY ROLLED, ON THE GM'S CLIENT (3.692.0;
  // found in review of Eldritch Arts' Spirit Arrow). A player's arrow Grapples,
  // Feints, Shoves or Trips the GM's creature: the conditions' clock, the
  // grabbed-by record and a Shove's push are all writes on a creature the
  // player does not own. The asker must own the actor whose total it is.
  ACTION_AT_TOTAL: "target.actionAtTotal",
  // A CONDITION WITH A CLOCK, LAID BY A PLAYER ON THE GM'S CREATURE
  // (3.706.0; found in the player-perspective live test of 3.705.1). The
  // status toggle already crossed the socket (3.666.1), but its expiry
  // ("until the end of your next turn") and its conditionals were then
  // stamped on the effect from the player's client: "User PC Tester lacks
  // permission to update ActiveEffect", and a player's successful Grapple
  // lost its outcome card. The whole list goes to the GM's client instead,
  // and is laid there exactly as the action lays it.
  CONDITION_EFFECTS: "target.conditionEffects",
  // WHO LAID IT (3.706.0): the grabbed-by and flat-footed-from records a
  // Grapple, a Feint or a Grab trait writes on the target. Named kinds; the
  // GM's client builds the record from the asker's own creature.
  INFLICTED_BY: "target.inflictedBy",
  // A REACTION'S OFFER, POSTED BY THE GM'S CLIENT (3.706.0; Graham, 21
  // November 2026: "players should not be able to read this card"). A
  // whisper's author always reads it, so an offer raised by a player's move
  // or attack is created on the GM's client, for the GM and the reactors'
  // own players only.
  OFFER_CARD: "target.offerCard",
  // A SPELL'S SAVE, ROLLED BY THE GM FOR A CREATURE THE CASTER'S USER DOES
  // NOT OWN (26 Nov 2026; Graham's U11: "this should be rolled on the GM
  // client"). The payload is the roll's plain parameters; the GM's client
  // rolls it as the creature and answers with the outcome only.
  SAVE: "target.save",
  // A CHARM'S ATTITUDE, SET BY A PLAYER ON THE GM'S CREATURE (3.718.0; found
  // in the player-seat sweep of every core spell, 27 November 2026: Alluring
  // Caress and Charm Undead stopped at "User PC Tester lacks permission to
  // update Actor", and no Result card posted). The attitude is a flag on the
  // TARGET, keyed to the caster. The payload names the operation and the
  // caster; the asker must own the caster, so a forged request can charm a
  // creature only toward a character the asker already plays.
  ATTITUDE: "target.attitude",
  // A CONJURED ITEM HANDED TO A CREATURE THE CASTER'S USER DOES NOT OWN
  // (3.718.0; same sweep: Bless Water on an ally's flask posted "Holy Water is
  // not in the compendium" when the real fault was a refused write). The
  // payload names a compendium entry and a quantity; the GM's client copies
  // the entry itself, so a request cannot hand over an arbitrary item.
  CONJURE_ITEM: "target.conjureItem",
  // A SPELL'S RECORD ON SOMEBODY ELSE'S CREATURE (3.718.0; same sweep). Doubt's
  // owed -2 (pendingModifiers), False Arrogance's temporary immunity and the
  // Prison spells' cage were each a setFlag on the TARGET, and a player's cast
  // threw "lacks permission to update Actor" with no Result card. One action
  // for all of them, bounded by SPELL_RELAY_FLAGS: a forged request can write
  // only those records, which a player's own spell could have written anyway.
  SPELL_FLAG: "target.spellFlag",
  // A SPELL-GRANTED ABILITY ON SOMEBODY ELSE'S CREATURE (3.718.0; same sweep:
  // Fly and Earth Glide on another's character, "lacks permission to create
  // Item"). Only ability items stamped `spellItem`, which every spell grant is
  // and nothing a player could otherwise smuggle in is.
  SPELL_ITEMS: "target.spellItems",
  // GROUND A PLAYER'S SPELL MADE DIFFICULT (3.718.0; same sweep: Entangle and
  // False Mire, "lacks permission to create RegionBehavior"). A player may
  // place a spell's Region, but not give it behaviours. The target is the
  // Region; only movement-cost behaviours, and only on a Region the asker
  // placed.
  REGION_BEHAVIOURS: "target.regionBehaviours",
  // A STAMP ON A CONDITION A SPELL JUST LAID (3.718.0; same sweep). The
  // condition itself crosses the relay (CONDITIONS), but the escape save
  // stamped on it afterwards did not: Petrification's slowed, Speed's
  // quickened, Vision Of Havoc's stunned and Volcanic Inferno's rock each
  // threw "lacks permission to update ActiveEffect". Named flags only; a
  // removal only of an effect a spell made.
  EFFECT_STAMP: "target.effectStamp",
  // A SPELL'S FORCED MOVEMENT (3.718.0; same sweep: Startle's forced Step,
  // "lacks permission to update Token"). The asker names its own creature and
  // the distance; the GM's client plans the move itself, walls and all.
  FORCED_MOVE: "target.forcedMove",
  // A WALL SPELL'S SEGMENTS (3.718.0; same sweep). A player may place the
  // wall's Region but not create Wall documents, so Wall Of Stone, Force, Ice
  // and Thorns cast by a player never blocked anything — the card said "block
  // movement and sight by hand". The target is the Region the asker placed;
  // the GM's client builds each segment from its coordinates and senses.
  SPELL_WALLS: "target.spellWalls",
  RESULT: "target.result",
  // "I HAVE IT, AND IT MAY TAKE A WHILE" (3.673.0). Sent by the GM's client
  // the moment it takes a request, before carrying it out. A request that
  // reaches a death guard asked of its wearer's player (Inner Tempest's
  // Karmic Resilience, owner-query-workflow) waits up to a minute for the
  // answer; the asker, told the GM has it, waits for that answer instead of
  // reporting "no GM answered" after eight seconds while the GM's client
  // goes on to apply the blow.
  WORKING: "target.working"
});

/**
 * The flags a SPELL_FLAG request may write on a target, and nothing else
 * (3.718.0). Each is a record a spell keeps on the creature it affects.
 */
export const SPELL_RELAY_FLAGS = Object.freeze([
  "pendingModifiers", "temporaryImmunity", "imprisoned", "cuttingWords", "spellDrain", "flatLadderCurse",
  // 3.719.0, the module sweep: Restoration (and Pillars of Faith's Nine-Herb
  // Restorative, Soul Rebinding, Share Burden) on another player's character
  // — the once-a-day record threw "lacks permission to update Actor" after
  // the condition had come down, and no Result card posted.
  "reliefUsedToday",
  // 3.721.106 (R-0179): what an ABILITY keeps on the creature it reaches — the
  // immunity after a save, a strike rider's own, and an escalating drain's
  // tally. Written directly, a player's use threw after the save was rolled.
  "areaImmunities", "afterStrikeImmunity", "drainedBy"
]);

/** The flags an EFFECT_STAMP request may set on a target's effect (3.718.0). */
export const EFFECT_STAMP_FLAGS = Object.freeze(["conditionHold", "conditionSave", "endSave", "escapeDC", "escapeFrom",
  // 3.719.0, the module sweep: Writ of Restraint's "cannot use Reactions",
  // stamped on the slowed it lays — "lacks permission to update ActiveEffect".
  "fumbleNoReactions"]);

/**
 * A SPELL_WALLS request's segments, rebuilt from named fields, or null when
 * any is malformed (3.718.0). Pure. Each keeps only its coordinates and its
 * four senses, so a forged request cannot make a door or a one-way wall.
 */
export function relayableWallSegments(walls) {
  if (!Array.isArray(walls) || !walls.length || walls.length > 64) return null;
  const out = [];
  for (const w of walls) {
    const c = Array.isArray(w?.c) ? w.c.map(Number) : [];
    if (c.length !== 4 || !c.every(Number.isFinite)) return null;
    const sense = (v) => (Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 50 ? Number(v) : 0);
    out.push({ c, move: sense(w.move), sight: sense(w.sight), light: sense(w.light), sound: sense(w.sound) });
  }
  return out;
}

/** The farthest a FORCED_MOVE request may push, in feet (3.718.0). */
export const FORCED_MOVE_MAX_FEET = 120;

/** The behaviour types a REGION_BEHAVIOURS request may create (3.718.0). */
const RELAY_REGION_BEHAVIOUR_TYPES = Object.freeze(["modifyMovementCost"]);

/**
 * Why a SPELL_ITEMS request is refused, or "" (3.718.0). Pure. Every item
 * must be an ability stamped as a spell's grant.
 */
function spellItemsRelayRefusal(items) {
  if (!Array.isArray(items) || !items.length) return "no items named";
  for (const item of items) {
    if (!item || typeof item !== "object") return "not an item";
    if (item.type !== "ability") return `not an ability: ${item.type}`;
    if (item.flags?.[SYSTEM_ID]?.spellItem !== true) return "not a spell's grant";
  }
  return "";
}

/**
 * Why a REGION_BEHAVIOURS request is refused, or "" (3.718.0). Pure.
 */
function regionBehavioursRelayRefusal(behaviours, askerPlacedRegion) {
  if (!askerPlacedRegion) return "the asker did not place that region";
  if (!Array.isArray(behaviours) || !behaviours.length) return "no behaviours named";
  for (const b of behaviours) {
    if (!b || typeof b !== "object" || !RELAY_REGION_BEHAVIOUR_TYPES.includes(b.type)) return `not a relayable behaviour: ${b?.type}`;
  }
  return "";
}

/** The records an INJURY_RECORD request may write, and nothing else. */
// "ppDrain" and "apWatch" joined at 3.627.2: the Aligned 19 row's "Drained of
// 2 PP" and the AP-spend watch a critical arms were the same direct write.
// "soulDestroyed" joined at 3.666.1: Soul Destruction's rung marks the body
// for a later Resurrection, and a player's cast wrote it directly.
const INJURY_RECORD_KINDS = Object.freeze(["persistence", "fatal", "location", "air", "ppDrain", "apWatch", "soulDestroyed"]);

/** The records an INFLICTED_BY request may write (3.706.0), and the condition each needs. */
export const INFLICTED_BY_KINDS = Object.freeze({ grabbedBy: "grabbed", flatFootedFrom: "flatFooted" });

/**
 * The record an INFLICTED_BY request writes, built from the asker's creature
 * (3.706.0). The same shape the action writes when it may write directly.
 * Null for a kind that is not one of the two. Pure.
 *
 * @param {string} kind "grabbedBy" | "flatFootedFrom"
 * @param {{uuid: string, name: string}} actor who laid the condition
 * @param {{action?: string, round?: number}} [context]
 */
export function inflictedByRecord(kind, actor, { action = "", round = 0 } = {}) {
  if (!Object.hasOwn(INFLICTED_BY_KINDS, kind) || !actor?.uuid) return null;
  const base = { uuid: String(actor.uuid), name: String(actor.name ?? ""), round: Number(round) || 0 };
  return kind === "flatFootedFrom" ? { uuid: base.uuid, name: base.name, action: String(action ?? ""), round: base.round } : base;
}

/**
 * The condition effects a CONDITION_EFFECTS request may lay (3.706.0): on the
 * target only, a condition key, on or off, a numeric value, and conditionals
 * as plain data. Anything else is dropped. Pure.
 *
 * @param {Array<object>} effects as `basicActionConditionEffects` returns them
 * @returns {Array<object>}
 */
export function relayableConditionEffects(effects = []) {
  return (Array.isArray(effects) ? effects : [])
    .filter((e) => e && e.target === "target" && typeof e.conditionKey === "string" && e.conditionKey.trim())
    .map((e) => {
      const out = { target: "target", conditionKey: e.conditionKey.trim(), active: e.active !== false };
      if (e.value !== undefined && e.value !== null && Number.isFinite(Number(e.value))) out.value = Number(e.value);
      if (Array.isArray(e.conditionals) && e.conditionals.length) out.conditionals = JSON.parse(JSON.stringify(e.conditionals));
      return out;
    });
}

/** The system flags a relayed offer card may carry (3.706.0). */
export const OFFER_CARD_FLAGS = Object.freeze([
  "reactionFeatCard", "aooCard", "reactiveDisarm", "reactionMove", "knifeFlurryCard", "swiftPursuitCard"
]);

/**
 * The ChatMessage data the GM's client creates for a relayed offer card
 * (3.706.0): its content, speaker and whisper as plain data, and only the
 * system's own offer flags. `knownUserIds` limits the whisper to real users;
 * an empty whisper is refused (null), since an offer is never public. Pure.
 *
 * @param {object} payload {content, speaker, whisper, flags}
 * @param {string[]} knownUserIds
 * @returns {object|null}
 */
export function relayableOfferCard(payload = {}, knownUserIds = []) {
  const known = new Set(knownUserIds.map(String));
  const whisper = (Array.isArray(payload?.whisper) ? payload.whisper : []).map(String).filter((id) => known.has(id));
  if (!whisper.length || typeof payload?.content !== "string") return null;
  const speaker = {};
  for (const key of ["scene", "actor", "token", "alias"]) {
    const v = payload?.speaker?.[key];
    if (v !== undefined && v !== null && v !== "") speaker[key] = String(v);
  }
  const ours = payload?.flags?.["trg-prime"] ?? {};
  const flags = {};
  for (const key of OFFER_CARD_FLAGS) {
    if (ours[key] !== undefined) flags[key] = JSON.parse(JSON.stringify(ours[key]));
  }
  return { content: payload.content, speaker, whisper: [...new Set(whisper)], flags: { "trg-prime": flags } };
}

/** How long a client waits for the GM's answer before giving up. */
export const RELAY_TIMEOUT_MS = 8000;

/**
 * How long it waits once the GM's client has said it has the request
 * (3.673.0): longer than a player's answer to an owner query (a minute,
 * owner-query-workflow), so a guard asked of its wearer is never outwaited.
 */
export const RELAY_WORKING_TIMEOUT_MS = 90000;

/**
 * Should THIS client carry out a relayed request?
 *
 * Same rule and same reasoning as the party relay: with two GMs
 * connected, a handler that only asked "am I a GM?" would apply the
 * damage twice. Pure, so the harness can prove a two-GM table applies
 * one hit.
 *
 * @param {{isGM: boolean, id: string}} user
 * @param {{id: string}|null} activeGM
 * @returns {boolean}
 */
export function shouldHandleAsGM(user, activeGM, connectionWriter = true) {
  if (!user?.isGM) return false;
  // ONE CONNECTION OF THAT GM (3.686.2): every tab of the designated GM
  // receives the request, so only the elected one (gm-connection.mjs)
  // carries it out. Defaults to true so the pure two-argument contract holds.
  if (connectionWriter === false) return false;
  // No designated GM: act anyway. A duplicated application is visible and
  // reversible; damage that silently never lands is neither.
  if (!activeGM?.id) return true;
  return activeGM.id === user.id;
}

/**
 * Does this client need the relay for this document at all?
 *
 * A GM — and a player who genuinely owns the target, which happens when
 * one character heals another — does the write directly. Bouncing a
 * message off yourself would make the GM's own attacks depend on a
 * healthy socket, which is the kind of coupling that turns one broken
 * thing into two.
 *
 * @param {object} document
 * @returns {boolean}
 */
export function needsRelay(document) {
  if (!document) return false;
  return !document.isOwner;
}

/**
 * Must a condition toggle on this actor go through the GM (3.666.1)?
 *
 * Asked by `Actor#toggleStatusEffect` itself, so every caller is covered.
 * Never on a GM's client (the GM owns everything and is the relay's own
 * end), never with no user (a harness, or a world still loading), and
 * never for an actor this user owns.
 *
 * @param {{isOwner: boolean}} actor
 * @param {{isGM: boolean}|null} user
 */
export function statusRelayNeeded(actor, user) {
  if (!actor || !user || user.isGM) return false;
  return needsRelay(actor);
}

/** The toggle options that mean anything on the GM's client, as plain data. */
// Not `force`: the GM's override of an immunity is the GM's, and a player's
// client asking for it through the relay would be a way round the guard.
const RELAYABLE_STATUS_OPTIONS = Object.freeze(["active", "value", "damageType", "overlay"]);

/**
 * The options a relayed toggle carries: plain data, and only the keys the
 * GM's own toggle reads, so nothing unserialisable reaches the socket.
 *
 * @param {object} options
 */
export function relayableStatusOptions(options = {}) {
  const out = {};
  for (const key of RELAYABLE_STATUS_OPTIONS) {
    const value = options?.[key];
    if (value === undefined || value === null) continue;
    if (key === "value") { if (Number.isFinite(Number(value))) out.value = Number(value); continue; }
    if (key === "damageType") { out.damageType = String(value); continue; }
    out[key] = Boolean(value);
  }
  return out;
}

/**
 * Must a REMOVAL be relayed?
 *
 * `needsRelay` alone is not the whole question here, because the GM's own
 * client re-enters `removeEffectsByCastId` after the relay lands and must
 * not ask again. `direct` is what says "you are already the GM doing the
 * work" — the same flag, and the same reason, as `applyHealing`.
 *
 * PULLED OUT AS A NAMED RULE so the harness can drive both halves without
 * a socket. Testing it through the relay would need a live Foundry.
 *
 * @param {object} target
 * @param {boolean} direct
 * @returns {boolean}
 */
export function removalNeedsRelay(target, direct) {
  return !direct && needsRelay(target);
}

/**
 * The message a client sends. Built here so the shape lives in one place
 * and the harness can assert the sender builds what the handler reads.
 */
export function buildRelayRequest({ action, uuid, userId, requestId, payload = {} }) {
  return { action, uuid, userId, requestId, payload };
}

/**
 * Perform a relayed request on this (GM) client.
 *
 * `deps` is injected so the harness can drive every branch without
 * Foundry: it needs `fromUuid`, and the four primitives.
 *
 * @returns {Promise<object>} the result to send back to the asker.
 */
export async function performRelay(request, deps) {
  const { action, uuid, payload = {} } = request ?? {};
  const target = await deps.fromUuid(uuid);
  if (!target) return { ok: false, reason: "target not found" };

  switch (action) {
    case RELAY_ACTIONS.DAMAGE: {
      const amount = Math.max(0, Math.floor(Number(payload.amount) || 0));
      const result = await deps.applyDamage(target, amount, {
        isCritical: Boolean(payload.isCritical),
        nonlethal: Boolean(payload.nonlethal),
        damageTypes: Array.isArray(payload.damageTypes) ? payload.damageTypes.map(String) : [],
        sourceLevel: Number.isFinite(Number(payload.sourceLevel)) && payload.sourceLevel !== null ? Number(payload.sourceLevel) : null,
        sourceName: String(payload.sourceName ?? ""),
        tokenUuid: String(payload.tokenUuid ?? "")
      });
      return { ok: true, result };
    }
    case RELAY_ACTIONS.CONDITIONS: {
      const carried = payload.options && typeof payload.options === "object" ? payload.options : {};
      const applied = await deps.applyConditionTags(target, payload.tags ?? [], {
        duration: carried.duration ?? null,
        spellEffect: carried.spellEffect === true,
        spellEffectEnd: carried.spellEffectEnd ?? null,
        castId: carried.castId ?? null,
        sourceTraits: carried.sourceTraits ?? null,
        // A UUID, NOTHING ELSE (3.707.1): who ends it, at their turn start.
        endsAtTurnStartOf: typeof carried.endsAtTurnStartOf === "string" ? carried.endsAtTurnStartOf : null,
        // TWO STRINGS, NOTHING ELSE (3.707.2): who, and the turn of the cast.
        endsAtTurnEndOf: carried.endsAtTurnEndOf && typeof carried.endsAtTurnEndOf.of === "string"
          ? { of: carried.endsAtTurnEndOf.of, castTurn: String(carried.endsAtTurnEndOf.castTurn ?? "") }
          : null,
        expiresRound: payload.expiresRound ?? null
      });
      return { ok: true, result: applied };
    }
    case RELAY_ACTIONS.STATUS: {
      await deps.toggleStatus(target, String(payload.status ?? ""), payload.options ?? {});
      return { ok: true, result: null };
    }
    case RELAY_ACTIONS.END_CAST: {
      /*
       * A SPELL ENDING ON SOMEBODY ELSE'S SHEET (3.527.0).
       *
       * FOUND LIVE, 8 September 2026, testing as a player. A player
       * cannot delete an ActiveEffect on an actor they do not own:
       *
       *   "User PC Tester lacks permission to delete ActiveEffect […]"
       *
       * `endActiveSpell` walks the caster PLUS every target it recorded
       * and calls `removeEffectsByCastId` on each, and that ended in a
       * bare `deleteEmbeddedDocuments`. So a player who buffed an ally and
       * pressed End Spell removed it from themselves and left it on the
       * ally — for every spell with a target, not one channel's worth.
       *
       * THE ASYMMETRY IS THE POINT: `createEffectsOn` has been relayed
       * since the relay existed, and the matching removal never was. One
       * half of the pair went through the GM and the other half did not.
       *
       * `direct` STOPS THE RELAY RECURSING — the GM already owns the
       * target, so the removal must do the work rather than ask again.
       * Same arrangement, and the same reason, as `applyHealing`.
       */
      const removed = await deps.endCast(target, String(payload.castId ?? ""),
        Boolean(payload.dismissed));
      return { ok: true, result: removed };
    }
    case RELAY_ACTIONS.BARRIER_DAMAGE: {
      // THE EFFECT IS RESOLVED ON THE TARGET the GM just fetched, and its own
      // flag is read there, so a request cannot name a Hardness or reach into
      // somebody else's effect.
      const answer = await deps.damageBarrier(target, String(payload.effectId ?? ""),
        Math.max(0, Math.floor(Number(payload.damage) || 0)));
      return answer?.ok ? { ok: true, result: answer } : { ok: false, reason: answer?.reason ?? "the shield could not be damaged" };
    }
    case RELAY_ACTIONS.END_SPELL: {
      // The CASTER is the target here: its registered spell, by the cast's id.
      const ended = await deps.endSpell(target, String(payload.castId ?? ""));
      return { ok: true, result: Boolean(ended) };
    }
    case RELAY_ACTIONS.SPELL_RUNE: {
      /*
       * A SPELL-LENT POTENCY RUNE, WRITTEN BY THE GM (3.525.0).
       *
       * FOUND LIVE, 8 September 2026, testing as a player rather than as
       * the GM. Magic Weapon says the weapon may be "wielded by you or a
       * willing ally", and a player casting it on an ally's sword got:
       *
       *   "User PC Tester lacks permission to update Item […]"
       *
       * The throw aborted the effects loop, so the Cast card posted, the
       * PP was spent, and NO result card appeared at all — the player was
       * charged 8 PP and told nothing. Invisible to a GM, who can write
       * to anything.
       *
       * THE ITEM IS RESOLVED FROM THE TARGET the GM just fetched, not
       * from a uuid the asker supplied, so a request cannot reach into an
       * item on some other actor. Same rule as ITEM_HP below, and the
       * reason is the same.
       */
      const item = deps.itemOf(target, String(payload.itemId ?? ""));
      if (!item) return { ok: false, reason: "item not found on that target" };
      await deps.updateItem(item, payload.update ?? {});
      return { ok: true, result: null };
    }
    case RELAY_ACTIONS.QUICK_DONNING: {
      // Only a degree the check can report, and the helper's name as text.
      const degree = String(payload.degree ?? "").toLowerCase();
      if (!QUICK_DONNING_RELAY_DEGREES.includes(degree)) return { ok: false, reason: "not a Quick Donning result" };
      await deps.setQuickDonning(target, { degree, by: String(payload.by ?? "").slice(0, 80) });
      return { ok: true, result: null };
    }
    case RELAY_ACTIONS.ITEM_HP: {
      // The item is resolved from the TARGET the GM just fetched, not
      // from a uuid the asker supplied, so a request cannot reach into
      // an item on some other actor.
      const item = deps.itemOf(target, String(payload.itemId ?? ""));
      if (!item) return { ok: false, reason: "item not found on that target" };
      await deps.updateItem(item, {
        "system.hp.value": Math.max(0, Math.floor(Number(payload.value) || 0))
      });
      return { ok: true, result: null };
    }
    case RELAY_ACTIONS.HP_ZERO: {
      // A NAMED operation, not an arbitrary update. The Quick Crit "kill"
      // result drops a mook outright with no dying save, so it cannot go
      // through applyDamage — that would run the dying rules the printed
      // result explicitly skips. It carries no payload at all, which is
      // why it is safe to expose: the worst a forged request can do is
      // what a forged DAMAGE request could already do.
      await deps.setHpZero(target);
      return { ok: true, result: null };
    }
    case RELAY_ACTIONS.HEAL: {
      /*
       * HEALING SOMEBODY ELSE'S CHARACTER (3.474.0).
       *
       * FOUND IN A LIVE SESSION, 2 September 2026. A player cast Cure on
       * another player's character and got "user lacks permission to
       * create active effect". Every other write in this file had a relay
       * and healing did not: `healActor` calls `actor.update` on the HP
       * and `toggleStatusEffect` on Dying, and a player owns neither on
       * somebody else's character.
       *
       * IT IS ITS OWN ACTION AND NOT NEGATIVE DAMAGE. Healing has rules
       * damage does not — it is capped at max HP, and it steps Dying back
       * by a rule that depends on whether the healing was magical. Sending
       * a negative amount through DAMAGE would have skipped all of it.
       */
      const amount = Math.max(0, Math.floor(Number(payload.amount) || 0));
      const healed = await deps.applyHealing(target, amount, {
        magical: payload.magical !== false,
        // Death's Defiance (3.611.0): a recovery from Dying that costs no
        // Fatigued, carried across the relay like `magical`.
        noDyingFatigue: payload.noDyingFatigue === true,
        dyingHalf: payload.dyingHalf === true,
        tokenUuid: String(payload.tokenUuid ?? "")
      });
      return { ok: true, healed };
    }
    case RELAY_ACTIONS.EFFECTS: {
      // THE WIDEST THING THE RELAY CARRIES, and worth being plain about.
      // Every other action is a named operation with a number or a key;
      // this one carries whole ActiveEffect documents built on the
      // asker's client. It has to: a Bless builds its effect from the
      // spell, the caster's level and the metamagic chosen in the
      // dialog, and none of that is reconstructible from a spell id.
      //
      // It is the same trust boundary as the damage AMOUNT, one notch
      // wider: a player who forges this payload can grant themselves a
      // bonus, exactly as they could by writing one on their sheet at a
      // physical table. What it cannot do is reach a DIFFERENT actor —
      // the GM resolves the target itself, from the uuid, below.
      const effects = Array.isArray(payload.effects) ? payload.effects : [];
      if (!effects.length) return { ok: true, result: [] };
      const created = await deps.createEffects(target, effects);
      return { ok: true, result: created ?? [] };
    }
    case RELAY_ACTIONS.MEDICINE: {
      // Treat Wounds and its kin. Named fields only — a kind, a
      // condition key and an amount — so the GM's client runs the
      // system's own healing rules rather than a payload's instructions.
      const outcome = await deps.applyMedicine(target, {
        kind: String(payload.kind ?? ""),
        conditionKey: String(payload.conditionKey ?? ""),
        amount: Math.max(0, Math.floor(Number(payload.amount) || 0)),
        tokenUuid: String(payload.tokenUuid ?? "")
      });
      return { ok: true, result: outcome ?? null };
    }
    case RELAY_ACTIONS.TOKEN_LIGHT: {
      // AN ATTACHED LIGHT ON A TOKEN THE ASKER DOES NOT OWN.
      //
      // WHY THIS EXISTS, from the live pass of 25 August: PC Tester cast
      // Light on an ally's token and the card said "the light is in
      // effect, but the token's own glow could not be set". The effect
      // landed — the EFFECTS action above carried it — and then the
      // glow did not, because a player may not update another player's
      // TokenDocument. Light's printed Targets line is "1 object of 1 lb
      // or less, either unattended or POSSESSED BY YOU OR A WILLING
      // ALLY", so lighting somebody else's lantern is the spell's
      // ordinary use, not an edge case. Leaving it to a GM to finish by
      // hand would make the commonest casting of a cantrip a chore.
      //
      // NAMED FIELDS, NOT A PAYLOAD OF INSTRUCTIONS. The asker sends a
      // source KEY; the GM's client looks the light config up from
      // LIGHT_SOURCES itself. A forged request can therefore only ask
      // for one of the eleven lights the book prints, on a token the GM
      // resolves from the uuid — it cannot invent a radius, and it
      // cannot reach a different token.
      const key = String(payload.source ?? "");
      const cleared = payload.clear === true;
      const result = cleared
        ? await deps.clearTokenLight(target)
        : await deps.setTokenLight(target, key);
      return { ok: true, result: result ?? null };
    }
    case RELAY_ACTIONS.PERIL: {
      // A DEGREE, NOT A STATE. The asker sends what its check rolled; the
      // GM's client works out the successes, the disabling and the trigger
      // from the peril's own stored section (peril.mjs) — a forged request
      // can claim a heroic roll, as a player could at the table, but cannot
      // write a progress or a state of its own.
      const how = { mode: payload.mode === "counteract" ? "counteract" : "disable", force: payload.force === true };
      if (payload.seconds === null || Number.isFinite(Number(payload.seconds))) how.seconds = payload.seconds === null ? null : Math.max(0, Number(payload.seconds));
      const result = await deps.applyPerilAttempt(target, String(payload.degree ?? ""), how);
      return { ok: true, result: result ?? null };
    }
    case RELAY_ACTIONS.AFFLICTION: {
      // AN AFFLICTION ITEM, NOTHING ELSE. The type is checked here so a forged
      // payload cannot slip an arbitrary item onto somebody else's sheet.
      const data = payload.data;
      if (!data || data.type !== "affliction") return { ok: false, reason: "not an affliction" };
      if (payload.exposureKey) await deps.markExposure(target, String(payload.exposureKey), Number(payload.now) || 0);
      const result = await deps.exposeAffliction(target, data);
      return { ok: true, result: result ? { immune: Boolean(result.immune) } : null };
    }
    case RELAY_ACTIONS.INJURY_RECORD: {
      // A NAMED RECORD, NOTHING ELSE. The kind is checked here, and the GM's
      // client builds the record from the fields it reads, so a forged
      // request cannot write an arbitrary flag on somebody else's creature.
      const kind = String(payload.kind ?? "");
      if (!INJURY_RECORD_KINDS.includes(kind)) return { ok: false, reason: `not an injury record: ${kind}` };
      const result = await deps.recordInjury(target, kind, payload.entry ?? {});
      return { ok: true, result: result ?? null };
    }
    case RELAY_ACTIONS.CONDITION_EFFECTS: {
      // THE ASKER'S OWN CREATURE LAID THEM (3.706.0), as ACTION_AT_TOTAL asks:
      // the inflictor is read for an inflicted floor (Korath's Demoralise).
      const actor = await deps.fromUuid(String(payload.actorUuid ?? ""));
      if (!actor) return { ok: false, reason: "the acting creature was not found" };
      if (deps.userOwns?.(actor, String(request?.userId ?? "")) !== true) return { ok: false, reason: "the asker does not own the acting creature" };
      const effects = relayableConditionEffects(payload.effects);
      if (!effects.length) return { ok: false, reason: "no condition to lay" };
      const rounds = Number(payload.expiresRound);
      await deps.applyConditionEffects(actor, target, effects, {
        expiresRound: Number.isFinite(rounds) && payload.expiresRound !== null ? Math.trunc(rounds) : null,
        actionKey: payload.actionKey ? String(payload.actionKey) : null
      });
      return { ok: true, result: effects.length };
    }
    case RELAY_ACTIONS.INFLICTED_BY: {
      const kind = String(payload.kind ?? "");
      if (!Object.hasOwn(INFLICTED_BY_KINDS, kind)) return { ok: false, reason: `not an inflicted-by record: ${kind}` };
      const actor = await deps.fromUuid(String(payload.actorUuid ?? ""));
      if (!actor) return { ok: false, reason: "the acting creature was not found" };
      if (deps.userOwns?.(actor, String(request?.userId ?? "")) !== true) return { ok: false, reason: "the asker does not own the acting creature" };
      // ONLY WHILE THE CONDITION STANDS, as the action records it.
      if (!target.hasCondition?.(INFLICTED_BY_KINDS[kind])) return { ok: false, reason: `${target.name ?? "the target"} is not ${INFLICTED_BY_KINDS[kind]}` };
      const record = inflictedByRecord(kind, actor, { action: payload.action, round: deps.currentRound?.() ?? 0 });
      await deps.setInflictedBy(target, kind, record);
      return { ok: true, result: record };
    }
    case RELAY_ACTIONS.OFFER_CARD: {
      const data = relayableOfferCard(payload, deps.knownUserIds?.() ?? []);
      if (!data) return { ok: false, reason: "not an offer card" };
      const created = await deps.createOfferCard(data);
      return { ok: true, result: created?.id ?? null };
    }
    case RELAY_ACTIONS.DYING_AT: {
      const finalHP = Math.trunc(Number(payload.finalHP));
      if (!Number.isFinite(finalHP)) return { ok: false, reason: "no hit points named" };
      const result = await deps.enterDyingAt(target, finalHP, { isCritical: payload.isCritical === true });
      return { ok: true, result: result ?? null };
    }
    case RELAY_ACTIONS.COMPANION: {
      // A COMPANION ACTOR, NOTHING ELSE, BOUND TO THE TARGET, FOR ITS OWNER.
      // The type and the binding are checked here, and the asker must own
      // the master, so a forged request can make only what the feat would:
      // a companion of a character the asker already plays.
      const check = companionRelayRefusal(payload.data, target, deps.userOwns?.(target, String(request?.userId ?? "")) === true);
      if (check) return { ok: false, reason: check };
      const created = await deps.createCompanion(payload.data);
      return created ? { ok: true, result: { id: created.id } } : { ok: false, reason: "the companion could not be created" };
    }
    case RELAY_ACTIONS.ACTION_AT_TOTAL: {
      // THE ASKER'S OWN CREATURE, AND A NUMBER (3.692.0). The GM's client
      // re-reads the action's data and the target's DC itself; the request
      // names only who, what and the total.
      const actor = await deps.fromUuid(String(payload.actorUuid ?? ""));
      if (!actor) return { ok: false, reason: "the acting creature was not found" };
      if (deps.userOwns?.(actor, String(request?.userId ?? "")) !== true) return { ok: false, reason: "the asker does not own the acting creature" };
      const total = Number(payload.total);
      if (!Number.isFinite(total)) return { ok: false, reason: "no total to resolve at" };
      const rounds = Number(payload.rounds);
      const result = await deps.actionAtTotal(actor, target, String(payload.actionKey ?? ""), {
        total, label: String(payload.label ?? ""), rounds: Number.isFinite(rounds) && rounds > 0 ? Math.trunc(rounds) : null
      });
      return { ok: true, result };
    }
    case RELAY_ACTIONS.COUNTERACT: {
      const traits = Array.isArray(payload.traits) ? payload.traits.map((t) => String(t)) : [];
      const removed = await deps.counteractEffect(target, String(payload.effectId ?? ""), traits);
      return removed ? { ok: true, result: true } : { ok: false, reason: "that effect is not one this counteract can reach" };
    }
    case RELAY_ACTIONS.SAVE: {
      // THE CREATURE ROLLS, AS A SAVE, AND NOTHING ELSE: the asker names the
      // roll, never the actor (that is the target this request is about) or
      // the kind of roll.
      const params = { ...(payload.params && typeof payload.params === "object" ? payload.params : {}) };
      delete params.actor;
      const outcome = await deps.rollSave(target, { ...params, type: "save" });
      return outcome ? { ok: true, result: outcome } : { ok: false, reason: "the save could not be rolled" };
    }
    case RELAY_ACTIONS.ATTITUDE: {
      const observer = await deps.fromUuid(String(payload.observerUuid ?? ""));
      if (!observer) return { ok: false, reason: "the caster was not found" };
      if (deps.userOwns?.(observer, String(request?.userId ?? "")) !== true) return { ok: false, reason: "the asker does not own the caster" };
      const mode = String(payload.mode ?? "");
      if (mode !== "charm" && mode !== "step") return { ok: false, reason: `not an attitude operation: ${mode}` };
      const seconds = payload.seconds === null || payload.seconds === undefined ? null : Number(payload.seconds);
      if (seconds !== null && !Number.isFinite(seconds)) return { ok: false, reason: "not a duration" };
      const result = mode === "charm"
        ? await deps.charmAttitude(target, observer.uuid, String(payload.floor ?? ""), seconds)
        : await deps.charmAttitudeByStep(target, observer.uuid, Math.trunc(Number(payload.steps) || 0), seconds);
      return result ? { ok: true, result } : { ok: false, reason: "the attitude could not be set" };
    }
    case RELAY_ACTIONS.CONJURE_ITEM: {
      const spec = payload.spec && typeof payload.spec === "object" ? payload.spec : null;
      if (!spec) return { ok: false, reason: "no item named" };
      const made = await deps.conjureItem(target, spec, {
        castId: payload.castId ? String(payload.castId) : null,
        expires: payload.expires === true,
        stamp: payload.stamp && typeof payload.stamp === "object" ? payload.stamp : null
      });
      return made ? { ok: true, result: { id: made.id, name: made.name } } : { ok: false, reason: "the item could not be made" };
    }
    case RELAY_ACTIONS.SPELL_FLAG: {
      const key = String(payload.key ?? "");
      if (!SPELL_RELAY_FLAGS.includes(key)) return { ok: false, reason: `not a spell's record: ${key}` };
      const value = payload.value ?? null;
      if (value !== null && typeof value !== "object") return { ok: false, reason: "not a record" };
      await deps.setSpellFlag(target, key, value);
      return { ok: true, result: true };
    }
    case RELAY_ACTIONS.SPELL_ITEMS: {
      const refusal = spellItemsRelayRefusal(payload.items);
      if (refusal) return { ok: false, reason: refusal };
      const made = await deps.createSpellItems(target, payload.items);
      return { ok: true, result: (made ?? []).map((i) => ({ id: i.id, name: i.name })) };
    }
    case RELAY_ACTIONS.REGION_BEHAVIOURS: {
      const refusal = regionBehavioursRelayRefusal(payload.behaviours, deps.userPlacedRegion?.(target, String(request?.userId ?? "")) === true);
      if (refusal) return { ok: false, reason: refusal };
      if (payload.name) await deps.updateRegion(target, { name: String(payload.name).slice(0, 200) });
      const made = await deps.createRegionBehaviours(target, payload.behaviours);
      return { ok: true, result: (made ?? []).map((b) => b.id) };
    }
    case RELAY_ACTIONS.EFFECT_STAMP: {
      const effect = deps.effectOf(target, String(payload.effectId ?? ""));
      if (!effect) return { ok: false, reason: "effect not found on that target" };
      if (payload.remove === true) {
        if (!deps.isSpellEffect(effect)) return { ok: false, reason: "only a spell's own effect may be removed" };
        await deps.deleteEffect(effect);
        return { ok: true, result: true };
      }
      const flags = payload.flags && typeof payload.flags === "object" ? payload.flags : {};
      const keys = Object.keys(flags);
      if (!keys.length) return { ok: false, reason: "no stamp named" };
      const stray = keys.find((k) => !EFFECT_STAMP_FLAGS.includes(k));
      if (stray) return { ok: false, reason: `not a stamp: ${stray}` };
      await deps.stampEffect(effect, flags);
      return { ok: true, result: true };
    }
    case RELAY_ACTIONS.FORCED_MOVE: {
      const source = await deps.fromUuid(String(payload.sourceUuid ?? ""));
      if (!source) return { ok: false, reason: "the moving creature's source was not found" };
      if (deps.userOwns?.(source, String(request?.userId ?? "")) !== true) return { ok: false, reason: "the asker does not own the source creature" };
      const feet = Math.trunc(Number(payload.feet));
      if (!Number.isFinite(feet) || feet <= 0 || feet > FORCED_MOVE_MAX_FEET) return { ok: false, reason: "not a distance" };
      const moved = await deps.forceMoveAway(source, target, feet);
      return { ok: true, result: moved ?? null };
    }
    case RELAY_ACTIONS.SPELL_WALLS: {
      if (deps.userPlacedRegion?.(target, String(request?.userId ?? "")) !== true) return { ok: false, reason: "the asker did not place that region" };
      const segments = relayableWallSegments(payload.walls);
      if (!segments) return { ok: false, reason: "not wall segments" };
      const made = await deps.createSpellWalls(target, segments, payload.castId ? String(payload.castId) : null);
      return { ok: true, result: (made ?? []).length };
    }
    case RELAY_ACTIONS.ONE_ATTACK: {
      const event = {
        kind: String(payload.event?.kind ?? ""),
        actionKey: String(payload.event?.actionKey ?? ""),
        attackerUuid: String(payload.event?.attackerUuid ?? ""),
        // A MELEE STRIKE (3.721.16, D57), said only when it was one.
        ...(payload.event?.melee === true ? { melee: true } : {})
      };
      const removed = await deps.consumeOneAttack(target, event);
      return { ok: true, result: removed ?? [] };
    }
    default:
      return { ok: false, reason: `unknown relay action: ${action}` };
  }
}

/**
 * Route one incoming socket message.
 *
 * Ignores anything that is not ours — the channel is shared with the
 * party relay, so every client receives both kinds and each handler must
 * mind its own.
 */
export async function handleRelayMessage(data, { user, activeGM, deps, connectionWriter = true }) {
  const action = data?.action ?? "";
  if (!action.startsWith("target.")) return { handled: false, reason: "not a target relay message" };
  if (action === RELAY_ACTIONS.RESULT || action === RELAY_ACTIONS.WORKING) return { handled: false, reason: "a reply, not a request" };
  if (!shouldHandleAsGM(user, activeGM, connectionWriter)) return { handled: false, reason: "another GM is handling it" };
  // TAKEN (3.673.0): the asker now waits for the answer, however long the
  // request takes, rather than its first eight seconds.
  deps.acknowledge?.({ action: RELAY_ACTIONS.WORKING, requestId: data.requestId, userId: data.userId });

  // A THROW MUST STILL ANSWER. If the write fails on the GM's client —
  // a missing global, a schema refusal, anything — returning without a
  // reply leaves the player waiting out the timeout and reading a card
  // that says no GM was connected. That is a lie about the cause, and it
  // is the same silent-failure shape this module exists to abolish.
  let outcome;
  try {
    outcome = await performRelay(data, deps);
  } catch (error) {
    outcome = { ok: false, reason: `the GM's client could not apply it: ${error?.message ?? error}` };
  }
  deps.reply({
    action: RELAY_ACTIONS.RESULT,
    requestId: data.requestId,
    userId: data.userId,
    ...outcome
  });
  return { handled: true, outcome };
}

/**
 * Why a relayed companion is refused, or "" (3.674.1). Pure.
 *
 * @param {object} data the actor data the asker built
 * @param {{id: string}} master the target the GM resolved
 * @param {boolean} askerOwnsMaster
 */
export function companionRelayRefusal(data, master, askerOwnsMaster) {
  if (!data || typeof data !== "object" || data.type !== "companion") return "not a companion";
  if (!master?.id || String(data.system?.companion?.masterId ?? "") !== master.id) return "not bound to that character";
  if (!askerOwnsMaster) return "the asker does not own that character";
  return "";
}

/** Must this user ask the GM to create an actor (3.674.1)? */
export function actorCreateNeedsRelay(user) {
  if (!user || user.isGM) return false;
  return typeof user.can === "function" ? !user.can("ACTOR_CREATE") : true;
}

