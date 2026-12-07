import { registeredFumbleTables, registeredReloadSteps, registeredWeaponRefusals } from "../module-api.mjs";

/**
 * WHAT A SOURCEBOOK MAY SAY ABOUT USING A WEAPON (3.721.28; Echoes of Steel
 * Block 10b, firearms). Three questions the core asks a module and reads the
 * answers to here, so a check can run them without Foundry:
 *
 *   may it be fired or reloaded at all   (a jammed firearm)
 *   what did the reload put in it        (one kind of round, one propellant)
 *   which table does its fumble roll on  (the Misfire table)
 */

/**
 * The first reason a module gives for refusing this use of the weapon.
 *
 * @param {{actor: object, weapon: object, use: "strike"|"reload"}} ctx
 * @param {Array<{key: string, refuse: Function}>} [refusals] defaults to the registry
 * @returns {string|null}
 */
export function weaponRefusalFor(ctx, refusals = null) {
  for (const { key, refuse } of refusals ?? registeredWeaponRefusals()) {
    let reason = null;
    try {
      reason = refuse(ctx);
    } catch (err) {
      console.error(`TRG Prime | weapon refusal "${key}" failed`, err);
      continue;
    }
    const text = typeof reason === "string" ? reason.trim() : "";
    if (text) return text;
  }
  return null;
}

/**
 * What the reload puts in, once every module has answered. A step may only
 * lower the count (there were not enough rounds to fill it), never raise it.
 *
 * @param {number} rounds what the reload was about to put in
 * @param {Array<{rounds?: number, lines?: string[]}|null>} answers
 * @returns {{rounds: number, lines: string[]}}
 */
export function roundsAfterSteps(rounds, answers = []) {
  let out = Math.max(0, Math.floor(Number(rounds) || 0));
  const lines = [];
  for (const answer of Array.isArray(answers) ? answers : []) {
    if (!answer || typeof answer !== "object") continue;
    const n = Number(answer.rounds);
    if (Number.isFinite(n)) out = Math.max(0, Math.min(out, Math.floor(n)));
    for (const text of Array.isArray(answer.lines) ? answer.lines : []) {
      const clean = String(text ?? "").trim();
      if (clean) lines.push(clean);
    }
  }
  return { rounds: out, lines };
}

/**
 * Ask every registered reload step, in turn.
 *
 * @param {{actor: object, weapon: object, rounds: number, capacity: number, held: number}} ctx
 * @param {Array<{key: string, step: Function}>} [steps] defaults to the registry
 * @returns {Promise<{rounds: number, lines: string[]}>}
 */
export async function runReloadSteps(ctx, steps = null) {
  const answers = [];
  let rounds = Math.max(0, Math.floor(Number(ctx?.rounds) || 0));
  for (const { key, step } of steps ?? registeredReloadSteps()) {
    try {
      const answer = await step({ ...ctx, rounds });
      answers.push(answer);
      rounds = roundsAfterSteps(rounds, [answer]).rounds;
    } catch (err) {
      console.error(`TRG Prime | reload step "${key}" failed`, err);
    }
  }
  return roundsAfterSteps(ctx?.rounds, answers);
}

/**
 * The module table this weapon's fumble is rolled on, or null for the core's.
 *
 * @param {object} weaponSystem the weapon as it was swung
 * @param {{thrown?: boolean, weapon?: object, actor?: object}} [ctx]
 * @param {Array<object>} [tables] defaults to the registry
 * @returns {{key: string, label: string, rows: object[], rollTwice: Function|null}|null}
 */
export function moduleFumbleTableFor(weaponSystem, ctx = {}, tables = null) {
  for (const table of tables ?? registeredFumbleTables()) {
    try {
      if (table.applies(weaponSystem ?? {}, ctx) === true) return table;
    } catch (err) {
      console.error(`TRG Prime | fumble table "${table?.key}" failed`, err);
    }
  }
  return null;
}

/** Does this table's roll go twice, the higher kept? */
export function fumbleRollsTwice(table, ctx = {}) {
  if (typeof table?.rollTwice !== "function") return false;
  try {
    return table.rollTwice(ctx) === true;
  } catch (err) {
    console.error(`TRG Prime | fumble table "${table?.key}" failed`, err);
    return false;
  }
}

/** The row a d100 lands on, in a module's table. */
export function moduleFumbleRow(table, total) {
  const n = Math.floor(Number(total) || 0);
  return (table?.rows ?? []).find((row) => n >= row.min && n <= row.max) ?? null;
}

/**
 * The bias a Strike's check starts from: advantage from the target's state,
 * disadvantage from a firearm fired while engaged. Both together cancel.
 *
 * @returns {"advantage"|"disadvantage"|null}
 */
export function startingBias(advantage, disadvantage) {
  if (advantage && !disadvantage) return "advantage";
  if (disadvantage && !advantage) return "disadvantage";
  return null;
}
