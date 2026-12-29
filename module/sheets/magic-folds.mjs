/**
 * THE TOP OF THE MAGIC TAB, FOLDED (3.721.115, R-0193).
 *
 * Graham, 29 December 2026: "at the moment the Magic tab is very cluttered
 * with a lot of information displayed at the top that is not used frequently.
 * I would like non-essential information to be hidden by default and opened up
 * when selected as we have done with skills."
 *
 * Each card above the spell list is one line until it is opened. The line
 * carries what is read in play, and says what is still owed: a pick nobody
 * made must not be hidden with the card that would have shown it.
 *
 * Pure, so the harness runs it.
 */

const n = (v) => Math.max(0, Math.trunc(Number(v)) || 0);
const many = (count, one, more = `${one}s`) => `${count} ${count === 1 ? one : more}`;
const list = (...parts) => parts.filter(Boolean).join(" · ");

/** The instinctive caster's repertoire. */
export function repertoireLine(r = {}) {
  return {
    summary: list(`${n(r.picked)} / ${n(r.allowed)} spells`, n(r.swapsLeft) ? `${many(n(r.swapsLeft), "swap")} left` : ""),
    owed: n(r.remaining) ? `${many(n(r.remaining), "spell")} to choose` : ""
  };
}

/** Cantrips learned once. */
export function cantripLine(c = {}) {
  return { summary: `${n(c.picked)} / ${n(c.allowed)} known`, owed: n(c.remaining) ? `${many(n(c.remaining), "cantrip")} to choose` : "" };
}

/** Feat-granted slots: how full, and what has gone wrong with them. */
export function slotLine(g = {}) {
  const orphans = Array.from(g.orphaned ?? []).length;
  const idle = Array.from(g.suppressed ?? []).length;
  return {
    summary: n(g.total) ? `${n(g.filled)} / ${n(g.total)} filled` : "",
    owed: list(
      n(g.empty) ? `${many(n(g.empty), "slot")} empty` : "",
      orphans ? `${many(orphans, "spell")} with no slot` : "",
      idle ? `${many(idle, "feat")} granting nothing` : "")
  };
}

/** A caster archetype's card, the Arcanist's day included. */
export function archetypeLine(a = {}) {
  const daily = Boolean(a.prepares || a.keepsBookItem);
  const slots = a.slotGroup ? slotLine(a.slotGroup) : null;
  const unprepared = daily ? Math.max(0, n(a.dailyAllowed) - n(a.dailyPicked)) : 0;
  const unpicked = Math.max(0, n(a.permanentAllowed) - n(a.permanentPicked));
  return {
    summary: list(
      n(a.permanentAllowed) && !a.keepsBookItem ? `${n(a.permanentPicked)} / ${n(a.permanentAllowed)} ${a.preparesFromBook ? "in the book" : "known"}` : "",
      daily ? `${n(a.dailyPicked)} / ${n(a.dailyAllowed)} cantrips today` : "",
      slots?.summary ? `slots ${slots.summary}` : ""),
    owed: list(
      a.blockedOnBook ? "Spellbook has no cantrips" : unprepared ? `${many(unprepared, "cantrip")} to prepare` : "",
      unpicked && !a.keepsBookItem ? `${many(unpicked, "cantrip")} to choose` : "",
      n(a.freeRemaining) && !a.keepsBookItem ? `${many(n(a.freeRemaining), "spell")} to add to the Spellbook` : "",
      slots?.owed ?? "")
  };
}

/** The learned caster's day. */
export function memorisationLine(m = {}) {
  const granted = Array.from(m.granted ?? []);
  const open = granted.reduce((sum, g) => sum + Math.max(0, n(g.slots) - n(g.picked)), 0);
  const spells = n(m.leveledRemaining) + open;
  return {
    summary: list(
      `${n(m.leveledPicked)} / ${n(m.leveledAllowed)} spells`,
      ...granted.map((g) => `${n(g.picked)} / ${n(g.slots)} ${g.label}`),
      `${n(m.cantripsPicked)} / ${n(m.cantripsAllowed)} cantrips`),
    owed: list(
      spells ? `${many(spells, "spell")} to memorise` : "",
      n(m.cantripsRemaining) ? `${many(n(m.cantripsRemaining), "cantrip")} to memorise` : "")
  };
}

/** Creatures controlled, said on the line only while there are any. */
export function controlLine(magic = {}) {
  const used = n(magic.controlLevelsUsed);
  const limit = n(magic.controlLevels);
  return used ? { text: `${used} / ${limit}`, over: used > limit } : null;
}

/**
 * The folds for one sheet: the cards handed in, each with its line and
 * whether it is open. The rows handed in are left as they are.
 *
 * @param {{magic?: object, repertoire?: object|null, knownCantrips?: object|null, archetypeCasting?: object[], featSpellSlots?: object[], memorisation?: object|null}} cards
 * @param {Set<string>} openKeys
 */
export function magicFolds({ magic = {}, repertoire = null, knownCantrips = null, archetypeCasting = [], featSpellSlots = [], memorisation = null } = {}, openKeys = new Set()) {
  const open = openKeys instanceof Set ? openKeys : new Set(openKeys ?? []);
  const fold = (key, line) => ({ key, open: open.has(key), ...line });
  return {
    power: fold("power", { control: controlLine(magic) }),
    repertoire: repertoire ? fold("repertoire", repertoireLine(repertoire)) : null,
    knownCantrips: knownCantrips ? fold("cantrips", cantripLine(knownCantrips)) : null,
    memorisation: memorisation ? fold("memorisation", memorisationLine(memorisation)) : null,
    archetypeCasting: Array.from(archetypeCasting ?? []).map((a) => ({ ...a, fold: fold(`archetype-${a.key}`, archetypeLine(a)) })),
    featSpellSlots: Array.from(featSpellSlots ?? []).map((g) => ({ ...g, fold: fold(`slots-${g.tradition ?? g.label}`, slotLine(g)) }))
  };
}
