/**
 * THE REACTIONS, ASKED (3.681.0; Eldritch Arts Block 3b). The five moments a
 * module's reaction is asked at, each a short loop over its registry. Every
 * offer is the module's to make or not, and each answers a plain object; a
 * failing offer is logged and passed over, so one module cannot stop another
 * being asked. See module-api.mjs for each registry's contract and
 * reactions.mjs for the readings.
 */
import {
  registeredCheckReactions, registeredDamageReactions,
  registeredCastReactions, registeredCriticalReactions, registeredCriticalAfterReactions
} from "../module-api.mjs";
import { degreeVerdict, reactionCheckType, biasWithDisadvantage, withoutConvictionDie, diceExploded, lateReactionContext } from "./reactions.mjs";
import { biasWithAdvantage } from "../rune-declarations.mjs";
import { grantDefence, clearInstanceGrants, askOnceThisCast, currentCastScope } from "../combat/granted-defences.mjs";

const said = (out) => (typeof out?.line === "string" && out.line.trim() ? out.line.trim() : "");

/** The HP a `heal` answer gives back (3.693.0, H28): ⌊amount × heal⌋, or null when the amount is unknown. Pure. */
export function damageHealedBack(amount, heal) {
  if (amount === null || amount === undefined) return null;
  const a = Number(amount), h = Number(heal);
  if (!Number.isFinite(a) || !Number.isFinite(h) || h <= 0) return 0;
  return Math.max(0, Math.floor(a * h));
}

/**
 * WHICH PART OF A PACKET A HEALING ANSWER COVERS (3.693.0, found in review).
 * A site passes one amount: its first type's. So the healing is that amount's
 * when the answer covers the first type; "by hand" when it covers only a
 * later type (a secondary packet the site did not measure); nothing when it
 * covers none of them.
 * @returns {"amount"|"byHand"|"none"}
 */
export function healCoverage(packetTypes = [], grantTypes = []) {
  const types = Array.from(packetTypes ?? []).map((t) => String(t ?? "").trim().toLowerCase()).filter(Boolean);
  const grant = Array.from(grantTypes ?? []).map((t) => String(t ?? "").trim().toLowerCase()).filter(Boolean);
  if (!types.length || !grant.length) return "none";
  if (grant.includes("all") || grant.includes(types[0])) return "amount";
  return types.slice(1).some((t) => grant.includes(t)) ? "byHand" : "none";
}

/**
 * THE HEALING ANSWERS OF A CAST, by creature (3.693.0, found in review). A
 * creature is asked once a cast, so a volley's later darts are never asked;
 * the healing it answered for the first must reach each of them, at each
 * one's own amount. Kept by the cast's scope and trimmed as casts come and go.
 */
const castHeals = new Map();
function rememberHeal(scopeKey, target, grant) {
  if (!scopeKey) return;
  const key = `${scopeKey}|${target?.uuid ?? target?.id ?? ""}`;
  castHeals.set(key, [...(castHeals.get(key) ?? []), grant]);
  while (castHeals.size > 200) castHeals.delete(castHeals.keys().next().value);
}
function healsRemembered(scopeKey, target) {
  return scopeKey ? castHeals.get(`${scopeKey}|${target?.uuid ?? target?.id ?? ""}`) ?? [] : [];
}

/** The healing of one packet, as lines. */
async function healPacket(target, ctx, grant) {
  const cover = healCoverage(ctx.types, grant.types);
  if (cover === "none") return [];
  const share = grant.heal === 0.5 ? "half" : `×${grant.heal}`;
  if (cover === "byHand") return [`<em>${grant.label || "Damage ignored"}: the healing (${share} the ${grant.types.join("/")} part) is by hand here.</em>`];
  const back = damageHealedBack(ctx.amount, grant.heal);
  if (back === null) return [`<em>${grant.label || "Damage ignored"}: the healing (${share} the amount) is by hand here.</em>`];
  if (back <= 0) return [];
  const { healActor } = await import("../magic/spell-effects.mjs");
  const healed = await healActor(target, back, { magical: true });
  return [`${target.name} regains <strong>${Number(healed) || back}</strong> HP (${share} of ${ctx.amount}).`];
}

async function tokenOf(actor) {
  try {
    const { activeToken } = await import("../combat/geometry.mjs");
    return activeToken(actor) ?? null;
  } catch {
    return null;
  }
}

/**
 * A BEFORE ANSWER'S MODIFIERS (3.683.0; Eldritch Arts Block 5, seam C2):
 * `{ modifiers: [{label, value, type}] }`, each kept only when its value is a
 * finite, non-zero whole number. Voidbound Resolve's and Glyph Unleashed's
 * "+2 racial bonus to the saving throw". The type is the bonus type ("racial",
 * stacking as every racial bonus does), "untyped" when none is given; the
 * label is the answer's own, or the reaction's key. Pure.
 *
 * @param {object|null} out a before(ctx) answer
 * @param {string} fallbackLabel the reaction's key
 * @returns {Array<{label: string, value: number, type: string}>}
 */
export function reactionModifiersOf(out, fallbackLabel = "") {
  const rows = Array.isArray(out?.modifiers) ? out.modifiers : [];
  const fallback = String(out?.label ?? "").trim() || String(fallbackLabel ?? "").trim() || "A reaction";
  const kept = [];
  for (const row of rows) {
    const value = Math.trunc(Number(row?.value));
    if (!Number.isFinite(value) || value === 0) continue;
    kept.push({
      label: String(row?.label ?? "").trim() || fallback,
      value,
      type: String(row?.type ?? "").trim().toLowerCase() || "untyped"
    });
  }
  return kept;
}

/**
 * A BEFORE ANSWER THAT DECLARES THE RESULT (3.683.0; seam C2): `{ declare:
 * "success" }`. Anchor in Nothing: "choose to get a success result on the
 * save before the dice are rolled". Only "success" is a declaration; any
 * other value is no answer. Pure.
 *
 * @param {object|null} out
 * @returns {""|"success"}
 */
export function reactionDeclaredDegree(out) {
  return String(out?.declare ?? "").trim().toLowerCase() === "success" ? "success" : "";
}

/**
 * BEFORE THE DICE (Prophetic Warning). Asked of an attack check, a save or a
 * skill check; an answer of advantage is combined with the roll's bias, as
 * every other source of advantage is.
 *
 * TWO MORE ANSWERS (3.683.0; Eldritch Arts Block 5, seam C2):
 *   modifiers  pushed onto the check before the dice, and carried on a
 *              reroll of the same check as the advantage is
 *              (`reactionModifiers`);
 *   declare    "success": the check's declared degree, so TRGCheck.roll's
 *              declared-degree path makes it exactly a Success that reads
 *              "Declared — the dice do not count", and the result is locked
 *              (no Conviction, no reroll, no conversion, no after-reaction).
 *              Once one answer declares, no further reaction is asked.
 * @param {TRGCheck} check
 * @param {object} BIAS the check's bias constants
 * @returns {Promise<string[]>} the lines to show
 */
export async function checkReactionsBefore(check, BIAS) {
  const type = reactionCheckType(check);
  if (!type || !check?.actor || check.flat || check.presetDice) return [];
  // A REROLL OF A CHECK ALREADY ASKED keeps what the asking gave: the same
  // advantage, not a second question (found in review).
  if (check.checkReactionsBeforeAsked) {
    const carried = Array.from(check.reactionAdvantages ?? []).map(String).filter(Boolean);
    if (carried.length) {
      const { resolveBias } = await import("../conditionals.mjs");
      check.bias = resolveBias(check.bias, ["advantage"], BIAS);
      for (const label of carried) check.modifiers.push({ label: `${label}: advantage`, value: 0, type: "untyped" });
    }
    // …AND THE SAME BONUSES (3.683.0, C2): the +2 was declared once.
    for (const row of reactionModifiersOf({ modifiers: check.reactionModifiers ?? [] })) check.modifiers.push(row);
    return [];
  }
  const specs = registeredCheckReactions().filter((s) => s.before);
  if (!specs.length) return [];
  check.checkReactionsBeforeAsked = true;
  if (!Array.isArray(check.reactionAdvantages)) check.reactionAdvantages = [];
  if (!Array.isArray(check.reactionModifiers)) check.reactionModifiers = [];
  const ctx = {
    check, actor: check.actor, type, subject: check.subject ?? "", label: check.label ?? "",
    dc: Number.isFinite(Number(check.dc)) && check.dc !== null ? Number(check.dc) : null,
    traits: check.traits ?? "", token: await tokenOf(check.actor),
    // WHAT FORCED IT (3.683.0, C2), off the check as its caller set it:
    // Voidbound Resolve's "targeted by a spell" (not an area), Glyph
    // Unleashed's "that spell from that caster", Veilstride's melee attack.
    isArea: Boolean(check.isArea), saveSource: String(check.saveSource ?? ""),
    sourceUuid: String(check.sourceUuid ?? ""), attackMode: String(check.attackMode ?? ""),
    // THE WEAPON SWUNG, AND HOW (3.684.0; Eldritch Arts Block 6, G25): Arcane
    // Fencer's "a melee Strike with a one-handed weapon". A weapon attack's
    // only; blank and false otherwise.
    weaponUuid: String(check.weaponUuid ?? ""), twoHanded: check.twoHanded === true
  };
  const lines = [];
  for (const spec of specs) {
    try {
      const out = await spec.before(ctx);
      if (out?.advantage) {
        const { resolveBias } = await import("../conditionals.mjs");
        check.bias = resolveBias(check.bias, ["advantage"], BIAS);
        const label = String(out.label ?? "").trim() || spec.key;
        check.modifiers.push({ label: `${label}: advantage`, value: 0, type: "untyped" });
        check.reactionAdvantages.push(label);
      }
      for (const row of reactionModifiersOf(out, spec.key)) {
        check.modifiers.push(row);
        check.reactionModifiers.push(row);
      }
      if (said(out)) lines.push(said(out));
      const declared = reactionDeclaredDegree(out);
      if (declared) {
        check.declaredDegree = declared;
        lockCheck(check, String(out.label ?? "").trim() || spec.key);
        break;
      }
    } catch (error) {
      console.error(`TRG Prime | check reaction "${spec.key}" (before)`, error);
    }
  }
  return lines;
}

/**
 * THE SECOND ROLL (Q27): fresh dice under the first roll's modifiers less its
 * Conviction die, and the result locked. Nothing after it may modify or
 * reroll it: no Conviction, no Lucky Break, no fumble reroll, no card button.
 * @param {TRGCheck} check
 * @param {string} by what rerolled it
 */
async function rerollForReaction(check, by = "") {
  check.modifiers = withoutConvictionDie(check.modifiers);
  await check.reroll();
  lockCheck(check, by);
  return check;
}

/** A result that "cannot be modified further or rerolled using any other effect". */
function lockCheck(check, by = "") {
  check.locked = by || "a reaction";
  check.luckUsed = true;
  check.chanceUsed = check.chanceUsed || check.locked;
  check.convictionDecided = true;
  check.saveReactionResolved = true;
  check.fumbleRerolled = true;
}

/**
 * ONCE THE RESULT IS FINAL (Missed Chance, Second Chance). For a save or a
 * skill check, from TRGCheck.roll; for an attack, from the attack workflow,
 * which alone knows the hit (`verdict`). The first answer that rerolls ends
 * the asking: one reroll a check, and the second result stands.
 *
 * @param {TRGCheck} check
 * @param {{type?: string, succeeded?: boolean, failed?: boolean, target?: Actor|null,
 *   reroll?: (check) => Promise<TRGCheck>}} [verdict] an attack's; a save's or
 *   a skill's is read off its degree. `reroll` replaces the in-place reroll
 *   (a spell attack's dice are swapped, not rolled in place).
 * @returns {Promise<{check: TRGCheck, rerolled: boolean, lines: string[]}>}
 */
/**
 * THE GM SET THE DC AFTERWARDS (3.721.21; found in Echoes of Steel 0.11.0's
 * live test, Graham's ruling of 5 December 2026). A check rolled with "Set by
 * the GM" has no degree as it is rolled, so `checkReactionsAfter` asks nobody;
 * this asks once the degree exists. Only reactions registered `lateDC: true`
 * are asked, and only their `line` is read: the roll is already on its card,
 * so a reroll, a bonus or a miss cannot be taken and is not looked for.
 * @param {object} card the card's stored check (its `checkCard` flag)
 * @param {object} outcome its outcome at the DC now set
 * @param {Actor|null} actor the creature that rolled
 * @returns {Promise<{asked: number, lines: string[]}>}
 */
export async function checkReactionsLate(card, outcome, actor) {
  const specs = registeredCheckReactions().filter((s) => s.after && s.lateDC);
  const base = actor ? lateReactionContext(card, outcome) : null;
  const lines = [];
  if (!base || !specs.length) return { asked: 0, lines };
  const ctx = { ...base, check: null, actor, exploded: false, traits: "", target: null, critical: null, token: await tokenOf(actor) };
  for (const spec of specs) {
    try {
      const out = await spec.after(ctx);
      if (said(out)) lines.push(said(out));
    } catch (error) {
      console.error(`TRG Prime | check reaction "${spec.key}" (after, late DC)`, error);
    }
  }
  return { asked: specs.length, lines };
}

export async function checkReactionsAfter(check, verdict = null) {
  const specs = registeredCheckReactions().filter((s) => s.after);
  const type = verdict?.type ?? reactionCheckType(check);
  const lines = [];
  if (!type || !check?.actor || check.flat || check.presetDice || check.locked || !specs.length) return { check, rerolled: false, lines };
  const degree = check.outcome?.degree?.key ?? "";
  const fromDegree = degreeVerdict(degree);
  const succeeded = verdict ? Boolean(verdict.succeeded) : fromDegree.succeeded;
  const failed = verdict ? Boolean(verdict.failed) : fromDegree.failed;
  // A PARTIAL (3.721.64, R-0125) is put only to the reactions that asked for it (`partial: true`).
  const partial = !verdict && degree === "partial";
  if (!succeeded && !failed && !partial) return { check, rerolled: false, lines };
  const asking = partial ? specs.filter((s) => s.partial === true) : specs;
  if (!asking.length) return { check, rerolled: false, lines };
  const ctx = {
    check, actor: check.actor, type, subject: check.subject ?? "", label: check.label ?? "",
    degree, succeeded, failed, exploded: diceExploded(check.dice), total: Number(check.outcome?.total ?? 0),
    dc: check.dc ?? null, traits: check.traits ?? "", target: verdict?.target ?? null,
    // AN ATTACK'S CRITICAL, IF IT IS ONE (3.721.16, D61): its severity, or null.
    critical: verdict?.critical ?? check?.strikeCritical ?? null,
    token: await tokenOf(check.actor)
  };
  for (const spec of asking) {
    let out = null;
    try {
      out = await spec.after(ctx);
    } catch (error) {
      console.error(`TRG Prime | check reaction "${spec.key}" (after)`, error);
      continue;
    }
    if (said(out)) lines.push(said(out));
    // A HIT MADE A MISS (3.685.0, H6): an attack that hit, answered `miss`,
    // misses. The first such answer ends the asking; nothing is rerolled.
    if (out?.miss === true && type === "attack" && succeeded) {
      // AND RESOLVED AGAINST ANOTHER (3.721.16, D61; Echoes of Steel's
      // Legendary Defender): `redirect: tokenUuid` names the creature the
      // same roll is then resolved against.
      const redirect = typeof out.redirect === "string" && out.redirect.trim() ? out.redirect.trim() : null;
      return { check, rerolled: false, missed: true, missedBy: String(out.label ?? "").trim() || spec.key, lines, ...(redirect ? { redirect } : {}) };
    }
    // A RESULT TREATED AS ANOTHER (3.721.53; Dreams & Shadows Block 6, C8).
    // Crackcrawler: "if a Squeeze check is required and you Fumble, treat the
    // result as a Failure instead"; Roost Consensus: an Aided Failure "treat
    // that result as a Partial". `degree: "<key>"` replaces the degree (the
    // total is unchanged), said on the card. The first such answer ends the
    // asking; nothing is rerolled.
    if (!out?.reroll && typeof out?.degree === "string") {
      const { DEGREE_BY_KEY } = await import("../dice/resolution.mjs");
      const next = DEGREE_BY_KEY[out.degree.trim().toLowerCase()];
      if (next && next.key !== degree) {
        const was = check.outcome?.degree;
        check.outcome = { ...check.outcome, degree: next };
        const label = String(out.label ?? "").trim() || spec.key;
        check.extraDetailLines = [...(check.extraDetailLines ?? []),
          `${label}: ${was?.label ?? "?"} is treated as <strong>${next.label}</strong>.`];
        return { check, rerolled: false, modified: true, lines };
      }
    }
    // A BONUS ONCE THE RESULT IS SEEN (3.721.9; Echoes of Steel's Dramatic
    // Flare, seam D22: "you may add an additional Top Ended D6 to the result
    // after seeing the result"). `modifiers`, as a before-answer carries them,
    // added to the check as rolled and the outcome rebuilt, as Conviction's
    // +1d6 is. The first such answer ends the asking; nothing is rerolled.
    const added = out?.reroll ? [] : reactionModifiersOf(out, spec.key);
    if (added.length) {
      const was = check.outcome;
      for (const row of added) check.applyExtraModifier(row);
      const label = String(out.label ?? "").trim() || spec.key;
      check.extraDetailLines = [...(check.extraDetailLines ?? []),
        `${label}: ${added.map((r) => `${r.value > 0 ? "+" : ""}${r.value}`).join(", ")} after the roll — ${was?.total ?? "?"} becomes <strong>${check.outcome?.total ?? "?"}</strong>${was?.degree?.key !== check.outcome?.degree?.key ? `, ${was?.degree?.label ?? "?"} becomes <strong>${check.outcome?.degree?.label ?? "?"}</strong>` : ""}.`];
      return { check, rerolled: false, modified: true, lines };
    }
    if (!out?.reroll) continue;
    const first = check.outcome;
    const firstDice = check.dice;
    // THE REROLL WITH ADVANTAGE (3.696.0, CD1 — Pillars of Faith's Spirit
    // Intercession, Vowbound Resolve, Continuity Unbroken, Revelation in
    // Crisis: "reroll … with Advantage"). Combined with the roll's bias, as
    // every other source of advantage is.
    if (out.advantage === true) {
      const [{ resolveBias }, { BIAS }] = await Promise.all([import("../conditionals.mjs"), import("../dice/check.mjs")]);
      check.bias = resolveBias(check.bias, ["advantage"], BIAS);
    }
    let next = check;
    if (typeof verdict?.reroll === "function") {
      // The caller's own reroll drops the first roll's Conviction die itself:
      // a spell attack's total is not rebuilt from its modifiers.
      next = await verdict.reroll(check);
      lockCheck(next, spec.key);
    } else {
      await rerollForReaction(check, spec.key);
    }
    // A BONUS ON THE REROLL (3.721.53; Dreams & Shadows Block 6, C9). Fortress
    // of Self: "When you use Lucid Awakening, you gain a +2-circumstance bonus
    // to the rerolled saving throw." `modifiers` on a reroll answer are added to
    // the new roll, and only to it.
    const onReroll = reactionModifiersOf({ modifiers: out.modifiers }, spec.key);
    for (const row of onReroll) next.applyExtraModifier(row);
    const label = String(out.label ?? "").trim() || spec.key;
    // …AND THE BETTER OF THE TWO (3.696.0, CD1): "use the better result". The
    // default is unchanged — the second result stands (Q27).
    if (out.keepBetter === true && keepFirst(first, next.outcome)) {
      const second = next.outcome;
      if (next === check) {
        check.outcome = first;
        check.dice = firstDice;
        check.firstOutcome = second;
      } else {
        next = check;
        lockCheck(check, spec.key);
      }
      next.extraDetailLines = [...(next.extraDetailLines ?? []),
        `${label}: rerolled${out.advantage === true ? " with advantage" : ""} (${first?.total ?? "?"} and ${second?.total ?? "?"}); the better, ${first?.total ?? "?"}, stands and cannot be modified or rerolled.`];
      return { check: next, rerolled: true, keptFirst: true, lines };
    }
    next.extraDetailLines = [...(next.extraDetailLines ?? []),
      out.keepBetter === true
        ? `${label}: rerolled${out.advantage === true ? " with advantage" : ""} (${first?.total ?? "?"} and ${next.outcome?.total ?? "?"}); the better, ${next.outcome?.total ?? "?"}, stands and cannot be modified or rerolled.`
        : `${label}: rerolled (${first?.total ?? "?"} → ${next.outcome?.total ?? "?"}); the second result stands and cannot be modified or rerolled.`];
    return { check: next, rerolled: true, lines };
  }
  return { check, rerolled: false, lines };
}

/**
 * BEFORE DAMAGE MEETS THE DEFENCES (Phase Familiar, Resist Magic). Asked of
 * the creature about to be damaged; an answer is held as a granted defence
 * (combat/granted-defences.mjs) that `actorDefences` reads. A creature is
 * asked once a cast (`askOnceThisCast`): its other packets from that cast
 * keep whatever it answered.
 *
 * @param {Actor} target
 * @param {{kind?: string, types?: string[], magical?: boolean, spellName?: string,
 *   sourceName?: string, sourceUuid?: string, source?: Actor|null}} event
 * @returns {Promise<string[]>} the lines to show
 */
export async function damageReactionsBefore(target, event = {}) {
  const specs = registeredDamageReactions();
  if (!target || !specs.length) return [];
  // THE SCOPE THIS QUESTION BELONGS TO, read before it waits on anyone.
  const scopeKey = currentCastScope();
  const packetOf = () => ({
    types: Array.from(event.types ?? []).map((t) => String(t ?? "").trim().toLowerCase()).filter(Boolean),
    amount: Number.isFinite(Number(event.amount)) && event.amount !== null && event.amount !== undefined ? Math.max(0, Math.floor(Number(event.amount))) : null
  });
  if (askOnceThisCast(target, scopeKey)) {
    // ASKED ALREADY THIS CAST: its defences hold; its healing is this packet's own.
    const lines = [];
    for (const grant of healsRemembered(scopeKey, target)) {
      try { lines.push(...await healPacket(target, packetOf(), grant)); } catch (error) { console.error("TRG Prime | a damage reaction's healing failed", error); }
    }
    return lines;
  }
  clearInstanceGrants(target);
  const ctx = {
    target, kind: String(event.kind ?? "other"),
    types: Array.from(event.types ?? []).map((t) => String(t ?? "").trim().toLowerCase()).filter(Boolean),
    magical: Boolean(event.magical), spellName: String(event.spellName ?? ""),
    sourceName: String(event.sourceName ?? ""), sourceUuid: String(event.sourceUuid ?? ""),
    source: event.source ?? null,
    // THE AMOUNT ABOUT TO MEET THE DEFENCES (3.693.0, H28), where the site
    // knows it; null where it does not.
    amount: Number.isFinite(Number(event.amount)) && event.amount !== null && event.amount !== undefined ? Math.max(0, Math.floor(Number(event.amount))) : null
  };
  const lines = [];
  for (const offer of specs) {
    try {
      const out = await offer(ctx);
      if (!out) continue;
      const granted = grantDefence(target, {
        resist: out.resist ?? null, immune: out.immune ?? null, weak: out.weak ?? null,
        scope: out.scope === "cast" ? "cast" : "instance", label: said(out), castKey: scopeKey
      });
      if (granted && said(out)) lines.push(said(out));
      // DAMAGE IGNORED AS HEALING (3.693.0, H28; Eldritch Arts' Veilshroud:
      // "you ignore it and instead regain HP equal to half the amount"). The
      // fraction of the amount this site was about to deal; a site that does
      // not know its amount says the healing is by hand.
      const heal = Number(out.heal);
      if (Number.isFinite(heal) && heal > 0) {
        // The types it heals: those it is immune to (or the packet's own).
        const healTypes = out.immune === "all" ? ["all"] : Array.isArray(out.immune) && out.immune.length ? out.immune : ctx.types;
        const grant = { types: healTypes.map((t) => String(t ?? "").trim().toLowerCase()), heal, label: said(out) };
        if (out.scope === "cast") rememberHeal(scopeKey, target, grant);
        lines.push(...await healPacket(target, ctx, grant));
      }
    } catch (error) {
      console.error("TRG Prime | a damage reaction failed", error);
    }
  }
  return lines;
}

/**
 * A SPELL'S DAMAGE, ASKED (3.681.0; found in review): the one line each
 * spell-damage site adds before its packet meets the defences — a storm, a
 * flat ladder, a spiritual weapon, a directed strike, a recurring ladder, the
 * nexus, an emanation, an area's save, a hazard, thorns, a sanctuary's bite.
 * Inside a cast its answer is that cast's; on a later turn, that blow's.
 * @returns {Promise<string[]>} the lines to show
 */
export async function spellDamageReactionsFor(target, type, { spellName = "", source = null, amount = null } = {}) {
  return damageReactionsBefore(target, {
    kind: "spell", types: [String(type ?? "").trim().toLowerCase()].filter(Boolean), magical: true,
    spellName: String(spellName ?? ""), sourceName: source?.name ?? "", sourceUuid: source?.uuid ?? "", source, amount
  });
}

/**
 * AFTER A CAST'S CHECK, BEFORE IT LANDS (Disrupting Magic). The first answer
 * that stops it ends the asking.
 *
 * AND ONE THAT SHAPES IT (3.684.0; Eldritch Arts Block 6, G17): Counter
 * Channel's `scale` (0.5 or 2) and `saveBias`, Reflective Warding's
 * `retargetCaster`. Folded by magic/cast-reaction-shape.mjs
 * `castReactionShape` (the first of each holds) and applied by the cast.
 * @returns {Promise<{stop: boolean, lines: string[], scale: number, saveBias: string, retargetCaster: boolean}>}
 */
export async function castReactionsFor(ctx) {
  const specs = registeredCastReactions();
  const lines = [];
  const none = { scale: 1, saveBias: "", retargetCaster: false, exclude: [], turnBack: null };
  if (!specs.length || !ctx?.actor) return { stop: false, lines, ...none };
  const full = { ...ctx, token: ctx.token ?? await tokenOf(ctx.actor) };
  const answers = [];
  for (const offer of specs) {
    try {
      const out = await offer(full);
      if (said(out)) lines.push(said(out));
      // A stop holds alone: nothing lands, so nothing is shaped.
      if (out?.stop) return { stop: true, lines };
      if (out && typeof out === "object") answers.push(out);
    } catch (error) {
      console.error("TRG Prime | a cast reaction failed", error);
    }
  }
  const { castReactionShape } = await import("../magic/cast-reaction-shape.mjs");
  const shape = castReactionShape(answers);
  return { stop: false, lines, scale: shape.scale, saveBias: shape.saveBias, retargetCaster: shape.retargetCaster, exclude: shape.exclude, turnBack: shape.turnBack };
}

/**
 * AFTER A CRITICAL'S ROLL IS READ (3.685.0, H7; Arcane Bastion). The first
 * answer that lowers the severity holds.
 * @returns {Promise<{steps: number, lines: string[]}>}
 */
export async function criticalAfterReactionsFor(ctx) {
  const specs = registeredCriticalAfterReactions();
  const lines = [];
  // 3.721.14 (Echoes of Steel, D43 and D44): an answer may also carry
  // `bleedBonus: n` (bleed this injury inflicts raised by n; Arterial Wound)
  // or `reroll: true` (the injury roll made again, the second standing;
  // Furious Resilience). Every answer is asked; the first lowering holds.
  const extra = { bleedBonus: 0, bleedLabels: [], reroll: false, rerollBy: "" };
  if (!specs.length || !ctx?.target) return { steps: 0, lines, ...extra };
  const { severityStepsFrom } = await import("../combat/critical-severity.mjs");
  let steps = 0;
  for (const offer of specs) {
    try {
      const out = await offer({ ...ctx });
      if (said(out)) lines.push(said(out));
      const n = Math.trunc(Number(out?.bleedBonus) || 0);
      if (n > 0) { extra.bleedBonus += n; extra.bleedLabels.push(String(out?.label ?? "Bleed")); }
      if (out?.reroll === true && !extra.reroll) { extra.reroll = true; extra.rerollBy = String(out?.label ?? "A reaction"); }
      const lowered = severityStepsFrom([out]);
      if (lowered < 0 && steps === 0) steps = lowered;
    } catch (error) {
      console.error("TRG Prime | a critical reaction (after) failed", error);
    }
  }
  return { steps, lines, ...extra };
}

/**
 * BEFORE A CRITICAL'S ROLL, FROM THE CREATURE STRUCK (Eternity Resilience).
 * @returns {Promise<{bias: string, lines: string[]}>}
 */
/**
 * A CRITICAL IS KNOWN (3.721.22, T6): the `known` offers, asked on the
 * attacking client before the injury roll and the damage. Returns their
 * answers; `criticalKnownVerdict` reads them.
 */
export async function criticalKnownAnswers(ctx) {
  const { registeredCriticalKnownOffers } = await import("../module-api.mjs");
  const answers = [];
  for (const offer of registeredCriticalKnownOffers()) {
    try {
      answers.push(await offer({ ...ctx }));
    } catch (error) {
      console.error("TRG Prime | a critical reaction (known) failed", error);
    }
  }
  return answers;
}

export async function criticalReactionsFor(ctx) {
  const specs = registeredCriticalReactions();
  let bias = String(ctx?.bias ?? "normal");
  const lines = [];
  if (!specs.length || !ctx?.target) return { bias, lines };
  for (const offer of specs) {
    try {
      const out = await offer({ ...ctx, bias });
      if (out?.disadvantage) bias = biasWithDisadvantage(bias);
      // AN EDGE FOR THE ONE WHO SCORED IT (3.721.12, D39; Echoes of Steel's
      // Godly Bloodline: "advantage on critical injury roll", Graham, 4
      // December 2026: "When you inflict a critical not receive"). The same
      // advantage a Harmony Edge rune gives: a minor critical's disadvantage
      // and it cancel; a deadly one has it already.
      if (out?.advantage) bias = biasWithAdvantage(bias);
      if (said(out)) lines.push(said(out));
    } catch (error) {
      console.error("TRG Prime | a critical reaction failed", error);
    }
  }
  return { bias, lines };
}

/**
 * WHICH OF TWO RESULTS IS BETTER (3.696.0, CD1): the higher degree, and on the
 * same degree the higher total. True when the first is strictly better — a tie
 * keeps the second, as the default does. Pure.
 */
export function keepFirst(first, second) {
  const rank = (o) => Number(o?.degree?.rank ?? -1);
  if (rank(first) !== rank(second)) return rank(first) > rank(second);
  return Number(first?.total ?? -Infinity) > Number(second?.total ?? -Infinity);
}
