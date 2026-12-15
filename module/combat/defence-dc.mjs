/**
 * Bonuses a DEFENDER carries that raise the DC an attacker rolls against.
 *
 * THE GAP THIS FILLS, found in the Chapter 2 Dwarf audit on 3.318.1. The
 * Storgar heritage grants "a +2 racial bonus to all checks to resist being
 * shoved or moved involuntarily" — and there is no such check. Shove Attack
 * resolves against the defender's STATIC Fortitude DC (`against:
 * "fortitudeDC"` in basic-actions.mjs); the defender rolls nothing at all.
 * So the bonus had been authored as a conditional on a roll that never
 * happens: it could not auto-apply, and it could not even be offered as a
 * tick, because no dialog belonging to the defender ever opens.
 *
 * GRAHAM'S RULING, 16 August 2026: "The Storgar shove bonus should increase
 * their Fortitude DC to resist being shoved." So the bonus belongs on the
 * DC side, and this is the channel for it.
 *
 * WHY THIS IS NOT `conditionals.mjs`. That engine decorates a CHECK — it
 * answers "what modifies the roll I am about to make", and every axis it
 * scopes by (check type, subject, action, trait, tradition) is a fact about
 * the roller's own action. This answers a different question: "what does the
 * person I am rolling AGAINST bring to their own defence". The two look
 * similar and compose differently, and merging them would mean every
 * conditional has to declare which side of the roll it lives on. Kept apart
 * for the same reason `creatureTypesOf` and `isOfKind` are kept apart.
 *
 * SCOPING REUSES THE SAME VOCABULARY, deliberately — an entry names the
 * `actions` it defends against, so an author who has written a conditional
 * already knows how to write one of these.
 */

const SYSTEM_ID = "trg-prime";

import { activeStanceEffects, inAnyStance, stanceGatedRows } from "../stance-declarations.mjs";
import { applyStacking } from "../dice/resolution.mjs";
import { SLOT_TYPE_ALIASES } from "../bonuses/registry.mjs";
import { runeDefenceRows } from "../rune-declarations.mjs";

/** The DCs a defender can raise. Matches ACTION_TARGETS' own names. */
export const DEFENCE_DC_KEYS = Object.freeze([
  "fortitudeDC", "reflexDC", "willDC", "attackDC", "defence"
]);

/*
 * AND A SKILL DC, AS OF 3.506.0 — Graham's ruling of 6 Sep 2026.
 *
 * "Any modifiers to Disguise should benefit the disguised character so
 * the DC required to pierce the disguise should be increased."
 *
 * SELF MIRAGE IS THE SAME SHAPE AS THE STORGAR SHOVE BONUS this file was
 * built for. It prints "+4 status bonus to Deception checks to prevent
 * others from seeing through your disguise" — and the disguised
 * character makes no such check. Pierce Disguise is the OBSERVER's Sense
 * Motive roll, declared `against: "skillDC:deception"`, so the number
 * that matters is a DC on the defender's sheet and nothing on the
 * defender's side ever rolls.
 *
 * It had been authored as a conditional scoped to the `disguise` action,
 * which is one of only two declared actions that is not a check at all —
 * so it was inert twice over: no roll to attach to, and the wrong side of
 * the roll besides.
 *
 * `resolveOneTarget` already parses `skillDC:<key>` and `defenceDCBonus`
 * already compares `entry.dc` against the action's own `against` string,
 * so accepting the same spelling here is the whole change: an entry
 * declaring `dc: "skillDC:deception"` meets `against: "skillDC:deception"`
 * with no new comparison anywhere.
 */
const SKILL_DC = /^skillDC:[A-Za-z][A-Za-z0-9]*$/;

/** The attack kinds a defence row may name (3.684.0, G20): one-attack.mjs's. */
const ATTACK_KINDS = Object.freeze(["weapon", "spell", "bomb", "spiritualweapon"]);

/**
 * A defence row's light levels (3.684.0, G20): a number, a list, or
 * `{min, max}`, each 1–10; null when nothing usable is named. Pure.
 */
export function defenceLightLevels(value) {
  if (value === undefined || value === null) return null;
  const out = new Set();
  const level = (v) => {
    const n = Number(String(v ?? "").trim());
    return Number.isInteger(n) && n >= 1 && n <= 10 ? n : null;
  };
  for (const entry of Array.isArray(value) ? value : [value]) {
    if (entry && typeof entry === "object") {
      const min = entry.min === undefined || entry.min === null ? 1 : level(entry.min);
      const max = entry.max === undefined || entry.max === null ? 10 : level(entry.max);
      if (min === null || max === null) continue;
      for (let n = min; n <= max; n += 1) out.add(n);
      continue;
    }
    const n = level(entry);
    if (n !== null) out.add(n);
  }
  return out.size ? [...out].sort((a, b) => a - b) : null;
}

/** Is this a DC a defender may raise? */
export function isDefendableDC(dc) {
  const key = String(dc ?? "").trim();
  return DEFENCE_DC_KEYS.includes(key) || SKILL_DC.test(key);
}

/*
 * THE DC AS A CARD NAMES IT (3.672.1; found in Inner Tempest 0.9.0's live
 * test). A spell's defenceDC line read "to the fortitudeDC DC anyone rolls
 * against": the line stripped `skillDC:` and nothing else, so a save DC
 * printed its key. Root was the first spell to raise one. A skill keeps the
 * spelling it always had ("deception DC").
 */
const DC_WORDS = Object.freeze({
  fortitudeDC: "Fortitude DC", reflexDC: "Reflex DC", willDC: "Will DC",
  attackDC: "Attack DC", defence: "Defence (DB)"
});

/** "Fortitude DC", "deception DC", "Defence (DB)": a defence row's DC in words. */
export function defenceDCKeyText(dc) {
  const key = String(dc ?? "").trim();
  if (Object.hasOwn(DC_WORDS, key)) return DC_WORDS[key];
  return `${SKILL_DC.test(key) ? key.slice("skillDC:".length) : key} DC`;
}

/**
 * A spell's `defenceDC` effect row, turned into an entry this file
 * accepts — or the sentence the card should print instead.
 *
 * NEW at 3.506.0, AND PURE ON PURPOSE. The applier's own version of this
 * was three `if` statements inside `spell-effects.mjs`, and the check
 * covering them asserted that their text appeared in the source file.
 * That is not a check: a mutation that changed `if (!dcActions.length)`
 * to `if (false)` left the sentence in place and survived. A guard whose
 * only witness is a grep for its own error message cannot be caught
 * being neutered — this system has now recorded that three times.
 *
 * So the decision lives here, where it can be run.
 *
 * @param {object} effect the authored spell effect row
 * @param {string} spellName for the refusal sentence
 * @param {number} extra warp bonus to fold into the value
 * @returns {{row: object|null, error: string|null}}
 */
export function defenceDCRowFrom(effect, spellName = "This spell", extra = 0) {
  const dc = String(effect?.dc ?? "").trim();
  if (!isDefendableDC(dc)) {
    return { row: null, error: `${spellName} names an unknown defended DC "${dc}".` };
  }
  const actions = (Array.isArray(effect?.actions) ? effect.actions : [])
    .map((a) => String(a ?? "").trim()).filter(Boolean);
  // A DC BONUS THAT NAMES NOTHING would raise that DC against every
  // action resolved against it, silently. Stone Shield's lesson, on the
  // other side of the roll.
  if (!actions.length) {
    return { row: null, error: `${spellName} raises a DC without naming what against — nothing applied.` };
  }
  const row = {
    dc,
    value: Math.trunc(Number(effect?.value ?? 0)) + Math.trunc(Number(extra) || 0),
    label: effect?.label || spellName,
    scope: String(effect?.scope ?? ""),
    // ITS TYPE TRAVELS WITH IT (3.684.1): Self Mirage's "+4 status".
    ...(effect?.bonusType || effect?.type ? { type: String(effect.bonusType || effect.type) } : {}),
    when: { actions }
  };
  if (!normaliseDefenceDC(row, { id: "spell", name: spellName })) {
    return { row: null, error: `${spellName} declares a malformed DC bonus.` };
  }
  return { row, error: null };
}

/**
 * Validate and normalise one authored entry.
 *
 * Returns null rather than throwing for anything malformed, the same way
 * `normaliseConditional` does: a typo in one heritage's JSON should cost
 * that entry, not every action resolved against that character.
 *
 * @param {object} raw
 * @param {object} source {id, name}
 * @returns {object|null}
 */
export function normaliseDefenceDC(raw, source = {}, { stanceGated: stanceRow = false, fromStance = false, kindIsScope = false } = {}) {
  if (!raw || typeof raw !== "object") return null;

  /*
   * A ROW THAT GIVES THE ATTACKER DISADVANTAGE (3.665.0; Graham's ruling of
   * 21 October 2026 on Inner Tempest's Tsuchi). "Advantage on checks to
   * avoid being knocked prone or moved against your will" has the Storgar
   * problem — the defender rolls nothing against a Shove or a Trip — and
   * the ruling puts it on the other side: "grant the check disadvantage".
   *
   * It moves no DC, so it may name `dc: "any"` (a Trip is rolled against
   * the higher of two DCs, and the ruling is about the check, not about
   * which DC it meets). It still has to be scoped, exactly as a value row.
   */
  const disadvantage = String(raw.kind ?? "").trim().toLowerCase() === "disadvantage";
  const dc = String(raw.dc ?? (disadvantage ? "any" : "")).trim();
  if (!(isDefendableDC(dc) || (disadvantage && dc === "any"))) return null;

  const value = disadvantage ? 0 : Math.trunc(Number(raw.value));
  // Zero is a no-op that would still print a line on the card.
  if (!disadvantage && (!Number.isFinite(value) || value === 0)) return null;

  const list = (value) => (Array.isArray(value) ? value : [])
    .map((a) => String(a ?? "").trim().toLowerCase())
    .filter(Boolean);
  const actions = list(raw.when?.actions);
  // WHO IS ATTACKING (3.321.0). Thengar's "+1 to your DB against the
  // attacks of creatures of the Undead Type" scopes by the ATTACKER
  // rather than by the action — it applies to every attack an undead
  // makes and to none that anybody else does. Same vocabulary as the
  // conditional engine's `sourceTypes` axis, added in the same release
  // for the save half of the same sentence.
  const sourceTypes = list(raw.when?.sourceTypes);
  // ONE NAMED ATTACKER (3.406.0). The other half of the same sentence
  // `conditionals.mjs` grew `sourceUuids` for: Forbidding Ward's "+1
  // status bonus to DB AND saving throws against the target enemy's
  // attacks". The saves live on the conditional side, DB lives here, and
  // the axis has to exist in both or the spell is half-implemented.
  //
  // NOT lower-cased — `list()` folds case and a Foundry uuid is
  // case-sensitive, so this reads the raw values. Folding it would make
  // the ward match nobody, silently.
  const sourceUuids = (Array.isArray(raw.when?.sourceUuids) ? raw.when.sourceUuids : [])
    .map((u) => String(u ?? "").trim())
    .filter(Boolean);
  // WHAT THE ATTACKER IS ALIGNED TO (3.446.0). Radiant Aegis grants
  // "+1 status bonus to DB against attacks made by creatures with an
  // opposing aura type to your own", and Graham's ruling of 31 August
  // 2026 settled that an aura type IS the Aligned trait.
  //
  // A THIRD AXIS RATHER THAN A NEW CHANNEL, because it is the same
  // question the other two ask — "what does this defender bring against
  // THIS attacker" — scoped by one more fact about the attacker. The
  // alternative was a parallel path for aura bonuses, and this file's own
  // header explains why that is the wrong shape: two places composing
  // differently for one question.
  //
  // THE TRAITS ARE THE CASTER'S OPPOSITES, RESOLVED AT THE CAST. The
  // spell says "opposing to YOUR OWN", so whose aura it is measured
  // against belongs to the moment of casting, not to a caster who may
  // since have died, left the scene, or changed form.
  const sourceAlignments = list(raw.when?.sourceAlignments);
  // WHAT THE ATTACKER IS, BY TRAIT (3.664.0). Spirit Stance's "+1 to DB
  // against spirits, incorporeal creatures…": spirit and incorporeal are
  // traits, so `sourceTypes` cannot name them.
  const sourceTraits = list(raw.when?.sourceTraits);
  // EVERYONE BUT ONE (3.668.0; Inner Tempest's Challenge): "a -2
  // circumstance penalty to DB against attacks made by all creatures other
  // than your challenged target". The named creature is excluded; every
  // other attacker, a nameless one included, meets the row. Case-sensitive,
  // as `sourceUuids` is.
  const notSourceUuids = (Array.isArray(raw.not?.sourceUuids) ? raw.not.sourceUuids : [])
    .map((u) => String(u ?? "").trim())
    .filter(Boolean);
  // WHAT KIND OF ATTACK (3.684.0; Eldritch Arts Block 6, G20). Shadowmantle:
  // "+1 circumstance bonus to your DB … against spells"; Spellblade's Mark's
  // DB. `attackKinds: ["spell"]` meets a spell attack only — a Strike's DB,
  // which names no kind, never reads it. Not a scope on its own: an attack
  // kind is still "every attacker", so the row needs another axis or the
  // light below.
  const attackKinds = list(raw.when?.attackKinds).filter((k) => ATTACK_KINDS.includes(k));
  // THE LIGHT THE DEFENDER STANDS IN (3.684.0, G20): Shadowmantle's "while
  // you are in an area of light level 5 or less". A number, a list, or
  // `{min, max}`, as the conditionals' `lightLevels` axis (C4). A caller that
  // measured no light matches no such row.
  const lightLevels = defenceLightLevels(raw.when?.lightLevels);

  // NO UNSCOPED ENTRIES. An entry scoped by nothing would raise the DC
  // against everything that reads it, which is a different and much
  // larger claim than any rule in this chapter makes. `conditionals.mjs`
  // takes the same position and makes breadth opt in through `always`.
  //
  // EITHER axis satisfies it: Storgar names an action and no attacker,
  // Thengar names an attacker and no action, and both are properly
  // narrow. What is refused is an entry naming neither.
  //
  // A STANCE-GATED ROW (3.664.0) IS SCOPED BY ITS STANCE: Martial
  // Affinity's "+1 racial bonus to DB when in any combat stance" is read
  // only while a stance is up, which is the narrowing the rule asks for.
  // A LIGHT-GATED ROW (3.684.0) is scoped by the light it needs, as a
  // stance-gated one is by its stance.
  // A RUNE'S DECLARED ROW MAY BE SCOPED BY ITS ATTACK KIND ALONE (3.689.0,
  // H21): Eldritch Arts' Ley Binding, "a bonus to DB against attack spells",
  // names nothing but the kind of attack, and it is read only while the
  // rune's item counts. Only `collectDefenceDC`'s rune path passes
  // `kindIsScope`; every other row keeps the 3.684.0 rule that a kind alone
  // is still "every attacker". Such a row is scoped as a stance row is, so
  // it joins `stanceGated` for the guard alone; `fromStance` below reads the
  // stance itself (`stanceRow`), so a rune's row is never a stance's.
  // MELEE OR RANGED (3.721.16, D56; Echoes of Steel's Evasive Layering: "+1
  // item DB vs ranged and spell attacks"). `attackModes: ["ranged"]` meets a
  // ranged Strike (a thrown one too), `["melee"]` a melee Strike; told by the
  // Strike. A row naming a mode is scoped by it: "against ranged attacks" is
  // the rule's own narrowing.
  const attackModes = list(raw.when?.attackModes).filter((m) => ["melee", "ranged"].includes(m));
  // EVERY ATTACKER OF A KIND (3.721.16, D56): a row that says so
  // (`when.anyAttacker: true`) is scoped by its attack kind alone, as a rune's
  // is ("against spell attacks"). Without it, the 3.684.0 rule stands.
  const kindScoped = (kindIsScope || raw.when?.anyAttacker === true) && attackKinds.length > 0;
  const stanceGated = stanceRow || kindScoped;
  if (!stanceGated && !attackModes.length && !actions.length && !sourceTypes.length && !sourceUuids.length && !sourceAlignments.length && !sourceTraits.length && !notSourceUuids.length && !lightLevels) return null;

  // ITS APPENDIX 1 TYPE (3.684.1) — see `stackDefenceRows`. `type` or the
  // `bonusType` a spell row and a ward already spell it with; a row that
  // declares neither, or a type the book does not have, is untyped and adds.
  // Spelt as a sheet slot is ("racial", "status"), through the core's aliases.
  // IN ANY CASE (3.684.1, review): "Status" and "naturalArmour" alike, read
  // through a lower-cased copy of the alias table; and a blank `type` falls
  // back to `bonusType` (`||`, not `??`), as a blank one is no declaration.
  const type = declaredRowType(raw.type || raw.bonusType);

  return {
    dc,
    value,
    type,
    kind: disadvantage ? "disadvantage" : "modifier",
    actions,
    sourceTypes,
    sourceUuids,
    sourceAlignments,
    sourceTraits,
    notSourceUuids,
    ...(attackKinds.length ? { attackKinds } : {}),
    ...(attackModes.length ? { attackModes } : {}),
    ...(lightLevels ? { lightLevels } : {}),
    // WHAT A STANCE GIVES (3.668.0): a row read only in a stance, or carried
    // by the stance's own effect. Formless Cut "ignores the target's active
    // stance or form bonuses".
    fromStance: Boolean(stanceRow || fromStance),
    label: String(raw.label ?? source.name ?? "Feature"),
    scope: String(raw.scope ?? ""),
    source: String(source.name ?? "")
  };
}

/** The core's slot aliases, keyed lower-case and unspaced (3.684.1, review). */
const ROW_TYPE_ALIASES = Object.freeze(Object.fromEntries(
  Object.entries(SLOT_TYPE_ALIASES).map(([k, v]) => [k.toLowerCase(), v])));

/**
 * A defence row's Appendix 1 type from what it declares: case, spaces,
 * hyphens and underscores ignored ("Status", "natural armour",
 * "naturalArmour" all read). Nothing, or a type the book does not have, is
 * untyped.
 */
function declaredRowType(declared) {
  const key = String(declared ?? "").trim().toLowerCase().replace(/[\s_-]+/g, "");
  return Object.hasOwn(ROW_TYPE_ALIASES, key) ? ROW_TYPE_ALIASES[key] : "untyped";
}

/**
 * The DB entries a defence row stacks against (3.684.1, review): the DB's
 * own breakdown — or, when a condition has rebuilt the DB from part of it
 * (Paralyzed and Unconscious keep only magic, armour and penalties), the
 * entries it kept, which the actor records as `restrictedEntries`; a
 * Petrified defender's DB is 0 and keeps none.
 *
 * @param {Actor} actor the defender
 * @returns {object[]}
 */
export function defenceStackBase(actor) {
  const defence = actor?.system?.combat?.defence;
  if (!defence) return [];
  if (defence.restricted) return Array.isArray(defence.restrictedEntries) ? defence.restrictedEntries : [];
  return defence.breakdown?.entries ?? [];
}

/**
 * Every defence-DC entry an actor carries.
 *
 * Read from items AND their transferred effects — the two homes
 * `collectConditionals` reads — so a temporary effect can grant one.
 *
 * @param {Actor} actor
 * @returns {object[]}
 */
export function collectDefenceDC(actor) {
  const found = [];
  const effects = Array.from(actor?.appliedEffects ?? actor?.effects ?? []);
  // WHILE IN A STANCE (3.664.0) — see stance-declarations.mjs.
  const stanced = inAnyStance(effects);
  const stanceEffects = new Set(activeStanceEffects(effects));
  const consider = (document) => {
    const declared = document?.flags?.[SYSTEM_ID]?.defenceDC;
    if (Array.isArray(declared)) {
      for (const raw of declared) {
        const entry = normaliseDefenceDC(raw, { id: document.id, name: document.name }, { fromStance: stanceEffects.has(document) });
        if (entry) found.push(entry);
      }
    }
    if (!stanced) return;
    for (const raw of stanceGatedRows(document, "stanceDefenceDC")) {
      const entry = normaliseDefenceDC(raw, { id: document.id, name: document.name }, { stanceGated: true });
      if (entry) found.push(entry);
    }
  };
  for (const item of Array.from(actor?.items ?? [])) consider(item);
  // A RUNE'S DEFENCE ROWS (3.689.0, H21; Eldritch Arts' Bound Circle: "Your
  // armours item bonus to DB is increased against attacks made by either
  // conjured or summoned creatures"; Ley Binding against attack spells). Read
  // while the rune's item counts, each row at the inscribed tier's value.
  const owned = Array.from(actor?.items ?? []);
  for (const item of owned) {
    for (const raw of runeDefenceRows(item, owned)) {
      const entry = normaliseDefenceDC(raw, { id: item.id, name: item.name }, { fromStance: false, kindIsScope: true });
      if (entry) found.push(entry);
    }
  }
  for (const effect of effects) {
    if (effect?.disabled) continue;
    consider(effect);
  }
  // A BUILT WONDROUS ITEM'S DB AGAINST ONE KIND OF ATTACK (3.721.56, R-0117;
  // ruling 3): published by the actor's preparation, which already knows
  // whether the item is invested and worn, whether its wearer may use it and
  // whether a limited use is switched on.
  for (const raw of Array.from(actor?.system?.combat?.wondrousDefenceDC ?? [])) {
    const entry = normaliseDefenceDC(raw, { id: raw.source ?? "wondrous", name: raw.label ?? "Wondrous item" }, { fromStance: false });
    if (entry) found.push(entry);
  }
  return found;
}

/**
 * What this defender adds to the given DC against the given action.
 *
 * @param {Actor} targetActor The DEFENDER.
 * @param {string} against The DC being resolved ("fortitudeDC", …).
 * @param {string} actionKey The action being resolved against them.
 * @returns {{total: number, entries: object[], disadvantages: object[],
 *   notCounted: {entry: object, reason: string}[]}} `total` is stacked by
 *   type (3.684.1), against the DB's own breakdown when `against` is "defence".
 */
export function defenceDCBonus(targetActor, against, actionKey, attackerTypes = [], attackerUuid = "", attackerAlignments = [], attackerTraits = [], { attackKind = "", lightLevel = null, attackMode = "" } = {}) {
  // MELEE OR RANGED (3.721.16, D56): told by a Strike; blank elsewhere, where
  // a row naming a mode meets nothing.
  const mode = String(attackMode ?? "").trim().toLowerCase();
  const key = String(actionKey ?? "").trim().toLowerCase();
  // WHAT KIND OF ATTACK, AND THE DEFENDER'S LIGHT (3.684.0, G20): told by the
  // caller that knows. Every attack caller names its kind (review): "weapon"
  // (a Strike), "spell", "bomb", "action" (a Shove, a Trip). Only the spell
  // attack knows the defender's light, so a `lightLevels` row is a spell's.
  const kind = String(attackKind ?? "").trim().toLowerCase();
  const light = Number.isInteger(Number(lightLevel)) && lightLevel !== null && lightLevel !== "" ? Number(lightLevel) : null;
  const types = (Array.isArray(attackerTypes) ? attackerTypes : String(attackerTypes ?? "").split(/[,;]/))
    .map((t) => String(t ?? "").trim().toLowerCase())
    .filter(Boolean);

  // An entry applies when EVERY axis it declares matches. An axis it does
  // not declare is not a wildcard for the others: Storgar's shove entry
  // names no attacker type and applies to any shover, but it still has to
  // be a shove.
  const uuid = String(attackerUuid ?? "").trim();
  const alignments = (Array.isArray(attackerAlignments) ? attackerAlignments : [])
    .map((a) => String(a ?? "").trim().toLowerCase())
    .filter(Boolean);
  const traits = (Array.isArray(attackerTraits) ? attackerTraits : String(attackerTraits ?? "").split(/[,;]/))
    .map((t) => String(t ?? "").trim().toLowerCase())
    .filter(Boolean);

  // A LIST OF DCS (3.666.0): a Trip is rolled against the higher of your
  // Acrobatics and Fortitude DCs, and a row raising either belongs to it —
  // once, however many of the list it names. Until now a list matched no
  // row at all, so nothing could ever raise a DC against a Trip.
  const againsts = (Array.isArray(against) ? against : [against]).map((dc) => String(dc ?? ""));
  const matched = collectDefenceDC(targetActor).filter((entry) => {
    if (entry.dc !== "any" && !againsts.includes(entry.dc)) return false;
    if (entry.actions.length && !entry.actions.includes(key)) return false;
    if (entry.sourceTypes.length && !entry.sourceTypes.some((t) => types.includes(t))) return false;
    // A WARD AGAINST A NAMED CREATURE RAISES NOTHING AGAINST ANYONE ELSE
    // — including against an attacker the caller could not name. A blank
    // uuid matches no entry, which is the whole correction: Stone Shield
    // shipped as an unconditional +4 to DB with the words "cover from one
    // chosen enemy" in a note beside it, so a caster got +4 against every
    // attacker in the scene for a round. The note was a reminder wearing
    // automation's clothes.
    if (entry.sourceUuids.length && !entry.sourceUuids.includes(uuid)) return false;
    // AN ATTACKER CARRYING NO ALIGNED TRAIT MATCHES NO ALIGNMENT ENTRY,
    // which is the Balance case and the unaligned case both: the bonus
    // exists, and there is nothing for it to apply against. Graham
    // confirmed on 31 August 2026 that this is deliberate.
    if (entry.sourceAlignments.length && !entry.sourceAlignments.some((a) => alignments.includes(a))) return false;
    // AN ATTACKER WHOSE TRAITS ARE UNKNOWN MATCHES NO TRAIT ENTRY (3.664.0).
    if ((entry.sourceTraits ?? []).length && !entry.sourceTraits.some((t) => traits.includes(t))) return false;
    // EVERYONE BUT ONE (3.668.0): the excluded creature meets nothing.
    if ((entry.notSourceUuids ?? []).length && entry.notSourceUuids.includes(uuid)) return false;
    if ((entry.attackKinds ?? []).length && !entry.attackKinds.includes(kind)) return false;
    if ((entry.attackModes ?? []).length && !entry.attackModes.includes(mode)) return false;
    if (entry.lightLevels && (light === null || !entry.lightLevels.includes(light))) return false;
    return true;
  });

  // THE DC ROWS AND THE DISADVANTAGE ROWS ARE RETURNED APART (3.665.0), so
  // every caller that sums or lists `entries` reads exactly what it read
  // before, and only the action workflow, which rolls the check, reads the
  // other list.
  const entries = matched.filter((e) => e.kind !== "disadvantage");
  const disadvantages = matched.filter((e) => e.kind === "disadvantage");
  // TYPED, AND AGAINST THE DB ALREADY THERE (3.684.1) — see stackDefenceRows.
  // Only the DB has its typed breakdown on the defender to stack against;
  // a row on any other DC still stacks with the rows beside it.
  // AGAINST WHAT THE DB KEPT (3.684.1, review): a Paralyzed, Unconscious or
  // Petrified DB was rebuilt from part of its breakdown — see defenceStackBase.
  const base = againsts.length === 1 && againsts[0] === "defence"
    ? defenceStackBase(targetActor)
    : [];
  const stacked = stackDefenceRows(entries, base);
  return { total: stacked.total, entries, disadvantages, notCounted: stacked.notCounted };
}

/*
 * STATUS BONUSES TO DB DO NOT STACK (3.684.1).
 *
 * GRAHAM'S RULING, 4 November 2026: "Status bonuses to DB should NOT stack."
 *
 * THE DEFECT. `defenceDCBonus` summed every row it matched, untyped:
 * Anticipations (+4 status to DB against the target) beside Forbidding Ward
 * (+1 status against the same creature) gave +5, where the book gives +4.
 * And the sum was added on top of the defender's `combat.defence.total`,
 * which has already applied Appendix 1 to its own typed pool — so a ward's
 * +1 status added to a Bless-style +1 status the sheet already carried.
 *
 * THE RULE IS THE CORE'S, NOT A NEW ONE. Every typed total in this system —
 * attributes, saves, the DB itself — is settled by `applyStacking` in
 * dice/resolution.mjs, through `resolveBonuses` in bonuses/registry.mjs:
 * within a "highest" type (status, circumstance, item, luck, armour, shield,
 * resistance, natural armour) only the greatest bonus applies and only the
 * most severe penalty, the two cancelling; race, class, dodge and untyped
 * always add. So the rows are handed to that same function, together with
 * the entries of the DB's own breakdown, and what they contribute is the
 * stacked total of both less the stacked total of the DB's entries alone.
 * A ward's +4 status over the sheet's +1 status adds +3; a +1 under a +4
 * adds nothing, and is named as not counting.
 *
 * A ROW'S TYPE is what it declares (`type`, or the `bonusType` a ward and a
 * spell row are authored with). Storgar's and Thengar's rows declare none,
 * and stay untyped: they add exactly as before.
 *
 * `entries` is unchanged — every matched row, counted or not — so a card
 * that lists rows lists the same rows, and says beside one that lost which
 * bonus beat it (`notCounted`).
 *
 * @param {object[]} rows matched defence rows, `{label, value, type}`
 * @param {object[]} baseEntries the DB breakdown's typed entries
 * @returns {{total: number, notCounted: {entry: object, reason: string}[],
 *   together: number, alone: number}}
 */
export function stackDefenceRows(rows = [], baseEntries = []) {
  const base = (Array.isArray(baseEntries) ? baseEntries : [])
    .filter((e) => e && Number.isFinite(Number(e.value)) && Number(e.value) !== 0)
    .map((e) => ({ label: e.label, value: Number(e.value), type: e.type, source: "base", stackGroup: e.stackGroup }));
  const list = (Array.isArray(rows) ? rows : []).filter((r) => r && Number.isFinite(Number(r.value)));
  const own = list.map((r) => ({ label: r.label, value: Number(r.value), type: r.type ?? "untyped", source: "defenceDC" }));
  const alone = applyStacking(base).total;
  const together = applyStacking([...base, ...own]);
  const notCounted = [];
  list.forEach((entry, i) => {
    const m = together.modifiers[base.length + i];
    if (m && m.applied === false) notCounted.push({ entry, reason: m.suppressed ?? "does not stack" });
  });
  // `together` and `alone` too (3.684.1, review): Formless Cut pays back the
  // difference between two stacked DBs, with its stance and without.
  return { total: together.total - alone, notCounted, together: together.total, alone };
}

/**
 * FEARFUL POWER, ONE STATUS ROW AMONG THE REST (3.684.1, review). The
 * Tenebrax's "+N status bonus to DB" was weighed only against the sheet's own
 * status bonus, so it stacked with a status defence row. It joins the rows'
 * stacking here, as a status row, against the same DB entries.
 *
 * @param {object[]} rows the defence rows that met this attack
 * @param {object[]} baseEntries `defenceStackBase(defender)`
 * @param {number} bonus Fearful Power's bonus (the highest frightened value)
 * @returns {{row: object|null, fearfulDB: number, stack: object}} `fearfulDB`
 *   is what Fearful Power adds over the rows alone; `stack` is the rows and
 *   it stacked together (its `notCounted` names the rows, or it, that lost)
 */
export function stackFearfulPower(rows = [], baseEntries = [], bonus = 0) {
  const alone = stackDefenceRows(rows, baseEntries);
  const value = Math.max(0, Math.trunc(Number(bonus) || 0));
  if (!value) return { row: null, fearfulDB: 0, stack: alone };
  const row = { label: "Fearful Power", value, type: "status" };
  const stack = stackDefenceRows([...(Array.isArray(rows) ? rows : []), row], baseEntries);
  return { row, fearfulDB: stack.total - alone.total, stack };
}

/*
 * THE STRIKE'S OTHER DB BONUSES, TYPED (3.684.3).
 *
 * GRAHAM'S ANSWER, 5 November 2026, asked "The Strike's other DB bonuses.
 * Cover, Aid Defensive, Warden Hunter, Trap Finder and the rest still add
 * flat, outside the typed stacking. Should they stack by type with the
 * defence rows too?": "Yes."
 *
 * THE DEFECT. Until 3.684.3 the attack paths added these to the DB beside
 * the stacked defence rows, untyped: a target in Standard cover behind a
 * melee (+4 circumstance) who had also Taken Cover (+4 circumstance on the
 * sheet) met +8, and an Aid Defensive's +2 circumstance beside a Warden
 * Hunter's +1 circumstance gave +3, where Appendix 1 gives the higher.
 *
 * EACH IS TYPED AS ITS OWN TEXT TYPES IT, and untyped where it does not:
 *   cover          "Standard Cover: +4 circumstance to DB" (Chapter 7)
 *   Aid Defensive  "+N circumstance to Defence" (Chapter 4)
 *   Warden Hunter  "+1-circumstance bonus to DB" (Ranger)
 *   Trap Finder    "+2-circumstance bonus … to DB against attacks made by
 *                  traps" (Rogue, Ranger)
 *   Arrow Catching "the armour or shield increases its bonus to DB by +1"
 *                  — an increase of a bonus already counted, so untyped:
 *                  typed armour or shield it would lose to the very bonus
 *                  it raises
 *   Shielded Stride "your shield bonus to DB is increased by +4" — the same
 *   Dragonhide     "an additional +2 DB" — no type
 * Untyped rows always add, so those three add exactly as before; they join
 * the stack only so the one stacked total is the only place the DB moves.
 *
 * Each row carries a `key`, so a card can find its own and say when it did
 * not count. Zero bonuses give no row.
 *
 * @param {object} bonuses
 * @returns {Array<{key: string, label: string, value: number, type: string}>}
 */
export function strikeDefenceRows({ cover = 0, aid = null, warden = 0, trapFinder = 0, arrowCatching = 0, shieldedStride = 0, dragonhide = 0 } = {}) {
  const n = (v) => Math.trunc(Number(v) || 0);
  return [
    { key: "cover", label: "Standard cover (firing into melee)", value: n(cover), type: "circumstance" },
    { key: "aid", label: String(aid?.label || "Aid Defensive"), value: n(aid?.amount), type: "circumstance" },
    { key: "warden", label: "Warden Hunter", value: n(warden), type: "circumstance" },
    { key: "trapFinder", label: "Trap Finder", value: n(trapFinder), type: "circumstance" },
    { key: "arrowCatching", label: "Arrow Catching", value: n(arrowCatching), type: "untyped" },
    { key: "shieldedStride", label: "Shielded Stride", value: n(shieldedStride), type: "untyped" },
    { key: "dragonhide", label: "Dragonhide", value: n(dragonhide), type: "untyped" }
  ].filter((row) => row.value !== 0);
}
