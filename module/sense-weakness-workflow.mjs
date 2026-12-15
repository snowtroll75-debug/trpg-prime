/**
 * SENSE WEAKNESS, THE USE (3.721.57, S4). The Mastermind's archetype ability,
 * moved here from feats-workflow.mjs so a module can call it again (Dreams &
 * Shadows' Chained Analysis) and read what it did. The rules are in
 * sense-weakness.mjs; Graham's ruling of 15 December 2026 makes its
 * Flat-Footed "against your attacks" only, as printed.
 */
import { SKILLS } from "./config.mjs";
import { generalAP } from "./combat/restricted-ap.mjs";
import { observationBonus, senseWeaknessEffectData, senseWeaknessTargetsOf, successUntil } from "./sense-weakness.mjs";

const SYSTEM_ID = "trg-prime";
const KNOWLEDGE_SKILLS = Object.freeze(["arcana", "crafting", "culture", "nature", "occultism", "planes", "religion"]);

function line(text) {
  return `<p style="margin:2px 0">${text}</p>`;
}

async function postCard(actor, title, lines) {
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="trg-prime trg-check-card"><header class="check-header"><div class="check-heading"><span class="check-actor">${actor.name}</span><h3>${title}</h3></div></header>${lines.join("")}</div>`
  });
}

async function choose(title, label, options) {
  const { MODULE_HELPERS } = await import("./feats-workflow.mjs");
  return MODULE_HELPERS.chooseFromList(title, label, options);
}

const carriersOf = (actor) => [...Array.from(actor?.items ?? []), ...Array.from(actor?.appliedEffects ?? actor?.effects ?? [])];

/** The creatures flat-footed to this actor through Sense Weakness (uuid → record). */
export function senseWeaknessTargets(actor) {
  return senseWeaknessTargetsOf(Array.from(actor?.effects ?? []));
}

/**
 * Use Sense Weakness.
 *
 * @param {Actor} actor
 * @param {object} [options]
 * @param {Token} [options.target] the creature observed (the user's target by default)
 * @param {boolean} [options.free] a Free Action: no AP, nothing asked about time
 * @param {number} [options.observationAP] the time counted as spent observing
 *   (Chained Analysis: "counts as having spent 1 AP observing")
 * @param {object[]} [options.modifiers] further rows (Chained Analysis's −2)
 * @param {string} [options.label] the card's title
 * @returns {Promise<{degree: string|null, target: Actor|null}|null>}
 */
export async function useSenseWeakness(actor, { target = null, free = false, observationAP = null, modifiers: extra = [], label = "Sense Weakness" } = {}) {
  if (!actor) return null;
  const { TRGCheck } = await import("./dice/check.mjs");
  const time = observationAP !== null && observationAP !== undefined
    ? String(Math.max(1, Math.min(2, Math.trunc(Number(observationAP) || 1))))
    : await (async () => {
      const one = observationBonus(1, carriersOf(actor)).value;
      const two = observationBonus(2, carriersOf(actor)).value;
      return choose(label, "Time spent observing", [
        ["2", `2 AP (+${two} to the check)`],
        ["1", `1 AP (+${one})`]
      ]);
    })();
  if (!time) return null;
  const skillKey = await choose(label, "Recall Knowledge with which skill?",
    KNOWLEDGE_SKILLS.map((k) => [k, SKILLS[k]?.label ?? k]));
  if (!skillKey) return null;
  const token = target ?? game.user?.targets?.first?.() ?? null;
  const { levelDC } = await import("./dice/resolution.mjs");
  const dc = token ? levelDC(Number(token.actor?.system?.identity?.level ?? 0)) : null;
  const cost = Number(time);
  if (!free && game.combat?.started) {
    const ap = generalAP(actor); // 3.648.0: not Haste's or Fast Attack's point
    if (ap < cost) {
      ui.notifications.warn(`${label}: ${cost} AP required.`);
      return null;
    }
    await actor.update({ "system.resources.ap.value": Number(actor.system.resources?.ap?.value ?? 0) - cost });
  }
  const skill = actor.system.skills?.[skillKey];
  const rows = [...(skill?.checkModifiers ?? [
    { label: skill?.label ?? skillKey, value: Number(skill?.total ?? 0), type: "untyped" }
  ])];
  const observed = observationBonus(cost, carriersOf(actor));
  if (observed.value) rows.push({ label: observed.label, value: observed.value, type: "circumstance" });
  rows.push(...(extra ?? []));
  const check = await TRGCheck.roll({
    actor,
    label,
    subtitle: `Recall Knowledge${token ? ` vs ${token.name} (level DC)` : ""}${free ? " — a Free Action" : ""}`,
    type: "skill",
    dc,
    modifiers: rows
  });
  const degree = check.outcome?.degree?.key ?? null;
  const lines = [];
  const swTarget = token?.actor ?? null;
  const succeeded = ["heroic", "critical", "success"].includes(degree);
  let effectId = "";
  if (succeeded && swTarget) {
    const until = successUntil(carriersOf(actor));
    const inCombat = Boolean(game.combat?.started);
    const { turnKey } = await import("./magic/effect-duration.mjs");
    const data = senseWeaknessEffectData({
      targetUuid: swTarget.uuid, targetName: token.name ?? swTarget.name, degree, until,
      ownerUuid: actor.uuid, inCombat, round: Number(game.combat?.round ?? 0),
      turnKey: inCombat ? turnKey(game.combat.round, game.combat.combatant?.id ?? "") : "",
      holderUuid: actor.uuid, worldTime: Number(game.time?.worldTime ?? 0)
    });
    // ONE AT A TIME PER CREATURE: a fresh read replaces the last.
    const old = Array.from(actor.effects ?? []).filter((e) => e.flags?.[SYSTEM_ID]?.senseWeakness?.targetUuid === swTarget.uuid && !e.flags?.[SYSTEM_ID]?.senseWeakness?.shared);
    if (old.length) await actor.deleteEmbeddedDocuments("ActiveEffect", old.map((e) => e.id));
    const [made] = await actor.createEmbeddedDocuments("ActiveEffect", [data]);
    effectId = made?.id ?? "";
  }
  const name = token?.name ?? "the target";
  if (["heroic", "critical"].includes(degree)) {
    lines.push(line(`<strong>Critical:</strong> ${name} is <strong>Flat-Footed against your attacks for 1 minute</strong>.`));
  } else if (degree === "success") {
    const turnEnd = successUntil(carriersOf(actor)) === "turnEnd";
    lines.push(line(`<strong>Success:</strong> ${name} is <strong>Flat-Footed against your attacks until the ${turnEnd ? "end" : "start"} of your next turn</strong>.`));
  } else if (degree) {
    lines.push(line("<strong>Failure:</strong> no weakness found."));
  } else {
    lines.push(line("No target selected — GM adjudicates (Success: Flat-Footed to your attacks until your next turn; Critical: for 1 minute)."));
  }
  lines.push(line("<em>The target is immune to your Sense Weakness for 1 minute after this use.</em>"));
  await postCard(actor, label, lines);
  Hooks.callAll("trgPrimeSenseWeakness", {
    actor, target: swTarget, token, degree, skill: skillKey, observationAP: cost, free: Boolean(free), effectId
  });
  return { degree, target: swTarget };
}
