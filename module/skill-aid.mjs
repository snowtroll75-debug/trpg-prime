/**
 * Aid Another, for skill checks — who receives the bonus, and what it is.
 *
 * NEW at 3.380.0, and it exists because the action was a CALCULATOR.
 *
 * `rollAidAnother` asked which skill and what the lead's DC was, rolled,
 * and posted a card. It never named an ally and never applied anything to
 * anyone: no recipient, no stored bonus, nothing recorded about which
 * check it was for. A player read the number off the card and typed it in
 * by hand, or forgot. Chapter 4 says the result "becomes a circumstance
 * bonus to the lead's roll", and it became nothing.
 *
 * The COMBAT form — Aid Defensive and Aid Offensive — has done this
 * properly for some time: it picks an ally off the canvas and writes a
 * scoped effect onto that ally's own actor. So the machinery for handing
 * a scoped bonus to somebody else already existed; it was simply wired to
 * attack and defence checks and not to skill checks.
 *
 * WHAT THIS DOES NOT DO, deliberately: it does not invent a second
 * storage mechanism. The grant is delivered through `pending-modifiers`,
 * which already exists for exactly this shape of problem — a scoped
 * number waiting for the roll it belongs to, offered in that roll's
 * dialog with its wording shown verbatim. That module's own header makes
 * the argument better than this one could: the number, its type and its
 * existence are not judgement calls, and those are what was being lost;
 * whether it applies to THIS roll is the one thing a person should decide.
 *
 * AID CAN HURT. The Bonus Check Table runs from +4 down to -2, so a
 * fumbled Aid hands the lead a penalty. That is the half a calculator
 * lets everyone quietly forget, and it is applied here on the same terms
 * as the bonus.
 */

import { bonusCheckModifier } from "./dice/resolution.mjs";

/**
 * Who can receive a skill Aid bonus.
 *
 * TWO POOLS, IN ORDER, because skill Aid is not a combat action and the
 * combat form's canvas-only picker would come up empty for two characters
 * helping each other in a library. An empty picker that silently grants
 * nothing is the exact defect this module exists to remove, so a fallback
 * matters more here than tidiness.
 *
 * @param {object} options
 * @param {Array<{id: string, name: string}>} [options.sceneAllies]
 *   Same-side tokens' actors on the current scene.
 * @param {Array<{id: string, name: string}>} [options.partyCharacters]
 *   Player characters, used when the scene offers nobody.
 * @param {string} options.selfId The aiding actor — never aids themselves.
 * @returns {{candidates: Array<object>, source: string, reason: string|null}}
 */
export function aidRecipientPool({ sceneAllies = [], partyCharacters = [], selfId = "" } = {}) {
  const notSelf = (list) => (Array.isArray(list) ? list : [])
    .filter((a) => a && a.id && a.id !== selfId);
  // De-duplicated by id: the same actor can be both a token on the scene
  // and a party character, and offering them twice looks like a bug.
  const unique = (list) => {
    const seen = new Set();
    return list.filter((a) => (seen.has(a.id) ? false : (seen.add(a.id), true)));
  };

  const onScene = unique(notSelf(sceneAllies));
  if (onScene.length) return { candidates: onScene, source: "scene", reason: null };

  const party = unique(notSelf(partyCharacters));
  if (party.length) return { candidates: party, source: "party", reason: null };

  return {
    candidates: [],
    source: "none",
    reason: "there is nobody to aid — no allies on this scene and no other player characters"
  };
}

/**
 * The grant a rolled Aid produces, or null when it produces nothing.
 *
 * @param {object} options
 * @param {string} options.degree The degree key rolled.
 * @param {string} options.skillLabel The skill Aided with.
 * @param {string} [options.purpose] What the lead is attempting, in the
 *   player's own words. Carried into the scope verbatim.
 * @param {string} [options.aiderName]
 * @returns {{value: number, type: string, label: string, scope: string,
 *   oneShot: boolean, helpful: boolean}|null}
 */
export function aidGrant({ degree, skillLabel, purpose = "", aiderName = "An ally", boost = null } = {}) {
  let value = bonusCheckModifier(String(degree ?? "").trim().toLowerCase());
  // A plain failure is the one outcome that grants nothing at all. It
  // must return null rather than a zero-valued entry, or the lead's roll
  // dialog fills with rows worth nothing that they still have to read.
  if (!value) return null;
  // A HELPFUL AID MADE MORE SO (3.625.0): Pillars of Faith's Practical
  // Counsel — "If you achieve at least a Success on the Aid check, increase
  // the circumstance bonus granted by 1, to a maximum of +4." Only a bonus
  // grows; a fumble's penalty is left alone. See `aidBoosts`.
  const success = ["success", "critical", "heroic"].includes(String(degree ?? "").trim().toLowerCase());
  if (success && value > 0 && boost && boost.value > 0) value = Math.min(boost.max, value + boost.value);

  const skill = String(skillLabel ?? "a skill").trim() || "a skill";
  const what = String(purpose ?? "").trim();
  // THE SCOPE IS THE RULE. `pending-modifiers` shows this string verbatim
  // in the lead's roll dialog, and it is the only thing telling them
  // which check it belongs to — the module's own header is emphatic that
  // paraphrasing the scope is what introduces the error.
  const scope = what
    ? `The ${skill} check to ${what} that ${aiderName} aided`
    : `The ${skill} check ${aiderName} aided`;

  return {
    value,
    type: "circumstance",
    label: `Aid Another (${aiderName})`,
    scope,
    oneShot: true,
    helpful: value > 0
  };
}

/**
 * INNATE TEAMWORK (Racial, Chapter 5): "When you Aid an ally at a
 * non-attack skill check... After successfully aiding one ally, you
 * possess the ability to extend your aid to additional allies who make
 * the same skill check for the same purpose within the same round."
 *
 * NEW at 3.380.0, and only buildable now: until this release the thing it
 * extends delivered nothing to anybody.
 *
 * "AFTER SUCCESSFULLY AIDING" IS A GATE, and the sharp edge of the whole
 * feat. The Bonus Check Table hands out a PENALTY on a fumble or blunder,
 * and this must not spread that around the party. Only a grant that
 * actually helped may be extended.
 *
 * The skill Aid this hangs off is by definition a non-attack check — the
 * Attack-trait Aids are Aid Defensive and Aid Offensive, which are a
 * separate pair of Basic Actions and do not come through here — so the
 * feat's "non-attack" clause needs no test of its own.
 *
 * @param {object} options
 * @param {string[]} [options.featNames]
 * @param {object|null} [options.grant] From `aidGrant`.
 * @returns {boolean}
 */
export function innateTeamworkExtends({ featNames = [], grant = null } = {}) {
  const owns = (Array.isArray(featNames) ? featNames : [])
    .some((n) => String(n ?? "").trim().toLowerCase() === "innate teamwork");
  if (!owns) return false;
  return Boolean(grant?.helpful);
}

/**
 * The Aid boost the aider's effects declare (3.625.0), or null:
 *   flags["trg-prime"].aidBoost = { label: "Practical Counsel", value: 1, max: 4 }
 * The largest boost wins; they do not stack.
 */
export function aidBoosts(effects = []) {
  let best = null;
  for (const effect of effects ?? []) {
    if (!effect || effect.disabled) continue;
    const raw = effect.flags?.["trg-prime"]?.aidBoost;
    if (!raw || typeof raw !== "object") continue;
    const value = Math.max(0, Math.floor(Number(raw.value) || 0));
    if (!value) continue;
    const boost = { label: String(raw.label ?? effect.name ?? "Aid"), value, max: Math.max(value, Math.floor(Number(raw.max) || 0) || 99) };
    if (!best || boost.value > best.value) best = boost;
  }
  return best;
}

/**
 * A BOOST THE RECIPIENT DECLARES (3.721.42; Dreams & Shadows Block 1, seam
 * E3). The Fruga heritage: "when another creature successfully uses Aid to
 * assist one of your skill checks, increase the circumstance bonus you
 * receive from that Aid by 1. This increase does not stack if multiple
 * creatures Aid the same check." Declared on the RECIPIENT's effects:
 *   flags["trg-prime"].aidReceivedBoost = { label: "Fruga", value: 1 }
 * The largest wins; they do not stack. Uncapped: the Fruga prints no maximum.
 * "Does not stack" needs nothing more: each Aid is a circumstance bonus to
 * the same check, and circumstance bonuses already take the highest.
 */
export function aidReceivedBoost(effects = []) {
  let best = null;
  for (const effect of effects ?? []) {
    if (!effect || effect.disabled) continue;
    const raw = effect.flags?.["trg-prime"]?.aidReceivedBoost;
    if (!raw || typeof raw !== "object") continue;
    const value = Math.max(0, Math.floor(Number(raw.value) || 0));
    if (!value) continue;
    if (!best || value > best.value) best = { label: String(raw.label ?? effect.name ?? "Aid"), value };
  }
  return best;
}

/**
 * The grant one recipient receives: a SUCCESSFUL Aid (Success or better,
 * as Practical Counsel reads "successfully") grows by the recipient's own
 * boost; a Partial, a fumble's penalty or no boost leave it as it was. Pure.
 */
export function grantForRecipient(grant, { degree = "", boost = null } = {}) {
  if (!grant) return grant;
  const success = ["success", "critical", "heroic"].includes(String(degree ?? "").trim().toLowerCase());
  if (!success || !(grant.value > 0) || !boost || !(boost.value > 0)) return grant;
  return { ...grant, value: grant.value + boost.value, label: `${grant.label} +${boost.value} ${boost.label}` };
}

/**
 * WHO RECEIVED WHAT, FOR THE CARD (3.721.42). Each recipient may hold its
 * own value now (a Fruga's +1), and the card printed the shared grant: "+4
 * circumstance waiting for the Fruga" while the Fruga held +5 (found live).
 * `delivered` is `[{ name, grant }]`; a recipient whose value differs from
 * the shared one is named with its own, and why.
 * @returns {string} html
 */
export function aidDeliveryLine(grant, delivered = []) {
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]));
  const signed = (v) => (v > 0 ? `+${v}` : String(v));
  const names = delivered.map(({ name, grant: own }) => {
    const mine = Number(own?.value ?? grant.value);
    if (mine === Number(grant.value)) return `<strong>${esc(name)}</strong>`;
    const why = String(own?.label ?? "").startsWith(String(grant.label ?? "")) ? String(own.label).slice(String(grant.label ?? "").length).trim() : "";
    return `<strong>${esc(name)}</strong> (${signed(mine)}${why ? `: ${esc(why)}` : ""})`;
  });
  return `<strong>${signed(Number(grant.value))} circumstance</strong> ${grant.helpful ? "waiting for" : "hanging over"} ${names.join(", ")} — <em>${esc(grant.scope)}</em>.`;
}

/* ------------------------------------------------------------------ */
/* The ticks Aid Another asks (3.669.2)                                 */
/* ------------------------------------------------------------------ */

/*
 * GRAHAM'S RULING OF 24 OCTOBER 2026, option (a). Aid Another rolls without
 * the check dialog, so a tick a feat writes for it (Inner Tempest's Hive
 * Coordination: "+2 … to Aid for a creature that understands Scree Cant")
 * was never asked. The small prompt before the dice asks on a weapon attack
 * or a Spellcraft check only (23 October). So Aid Another's own dialog — the
 * one that already asks who, which skill, what for and the DC — lists the
 * matching ticks itself, unticked, and the roll applies the ones ticked.
 *
 * A tick may be scoped to a skill, and the skill is picked in the same
 * dialog: each row carries the skills it matches, and only those for the
 * skill picked are shown and applied.
 */

const escAid = (text) => String(text ?? "").replace(
  /[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));

/**
 * The rows to ask, from each skill's matching rows: the unticked kind only
 * (an `auto` row is applied unasked), each listed once with the skills it
 * matches.
 *
 * @param {Record<string, object[]>} rowsBySkill skill key → conditionalRows
 *   for an Aid Another check with that skill
 * @returns {Array<{id: string, detail: string, summary: string, skills: string[]}>}
 */
export function aidTickRows(rowsBySkill = {}) {
  const byId = new Map();
  for (const [skill, rows] of Object.entries(rowsBySkill ?? {})) {
    for (const row of Array.isArray(rows) ? rows : []) {
      if (!row || row.auto || !row.id) continue;
      const kept = byId.get(row.id) ?? { id: String(row.id), detail: String(row.detail ?? ""), summary: String(row.summary ?? row.label ?? ""), skills: [] };
      if (!kept.skills.includes(skill)) kept.skills.push(skill);
      byId.set(row.id, kept);
    }
  }
  return [...byId.values()];
}

/**
 * The dialog's block: one unticked box per row, those not matching the
 * skill shown first hidden. Empty when there are no rows.
 *
 * @param {object[]} rows from aidTickRows
 * @param {string} skill the skill selected when the dialog opens
 * @returns {string} HTML
 */
export function aidTickBlock(rows = [], skill = "") {
  if (!Array.isArray(rows) || !rows.length) return "";
  const lines = rows.map((row) => `<div class="trg-inline" data-aid-tick data-skills="${escAid(row.skills.join(","))}"`
    // INLINE, NOT `hidden`: the dialog's `.trg-inline` is display:flex,
    // which outranks the attribute.
    + `${row.skills.includes(skill) ? "" : ' style="display:none"'}>`
    + `<input type="checkbox" name="aidTick" value="${escAid(row.id)}">`
    + ` <span><strong>${escAid(row.detail)}</strong> — ${escAid(row.summary)}</span></div>`).join("");
  // A PLAIN BLOCK, NOT A FORM-GROUP (found in review): the dialog's
  // form-group is a two-column grid, which put every other row in the label
  // column — the slip 3.667.4 fixed in the small prompt.
  return `<p style="margin:6px 0 2px"><strong>Racial, feature &amp; equipment bonuses</strong></p>`
    + `<div class="trg-conditional-modifiers">${lines}</div>`
    + `<p class="hint">Tick any that apply to this aid. Unticked ones do not.</p>`;
}

/**
 * The ticked ids that apply with the skill picked; a box ticked and then
 * hidden by a change of skill does not.
 *
 * @param {object[]} rows from aidTickRows
 * @param {string[]} ids ticked
 * @param {string} skill the skill rolled
 * @returns {string[]}
 */
export function aidTicksFor(rows = [], ids = [], skill = "") {
  const allowed = new Set((rows ?? []).filter((row) => row.skills?.includes(skill)).map((row) => row.id));
  return (Array.isArray(ids) ? ids : []).map(String).filter((id) => allowed.has(id));
}
