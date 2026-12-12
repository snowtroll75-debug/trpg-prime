/**
 * DAMAGE ROUTES (3.721.46; Dreams & Shadows Block 2a, seams D1 and D2).
 *
 * Chapter 7 of Dreams & Shadows gives a creature in a Dreamscape a dream form
 * with its own Dream HP: "damage suffered within the Dreamscape reduces Dream
 * HP … Healing received within a Dreamscape restores Dream HP". Graham ruled
 * (12 December 2026) that the dream form is a LINKED token of the character,
 * so the dream form and the sleeping body are one actor. What tells them apart
 * is the TOKEN that was hit.
 *
 * A route is `{ claims(actor, ctx), damage(actor, amount, ctx), heal(actor,
 * amount, ctx), death(actor, ctx) }`. `claims` says the blow is the route's
 * (a dream token); the others answer for it and return what the core would
 * have: `damage` → `{ newHP, case? }`, `heal` → the HP healed, `death` →
 * `{ handled, line? }`. The core asks:
 *   - for damage: after a declared reduction (Arcane Brace), BEFORE temporary
 *     HP, so the dream form's own Dream Temporary HP absorb first and the
 *     body's are untouched; nothing below — temporary HP, Sacrificing
 *     Shield, damage shares, Dying, Massive Damage — runs;
 *   - for healing: in `healActor`, before the Dying rules;
 *   - for a Death or Fatal critical: before the target is reduced to 0 HP.
 *
 * `ctx.tokenUuid` is the token hit, worked out on the client that applied the
 * damage (`hitTokenUuid`) and carried across the GM relay as plain data,
 * because the GM may be looking at another scene.
 */

/**
 * The token a blow or a heal is for, on the client applying it: one of the
 * creature's tokens among this user's targets; otherwise its token on the
 * scene this client is viewing; otherwise "".
 */
export function hitTokenUuid(actor, { targets = null, scene = undefined } = {}) {
  if (!actor) return "";
  const targetSet = targets ?? (globalThis.game?.user?.targets ?? []);
  for (const t of targetSet) {
    const doc = t?.document ?? t;
    if (doc?.actor === actor || (doc?.actorId && doc.actorId === actor.id && doc.actorLink)) return String(doc.uuid ?? "");
  }
  const viewed = scene === undefined ? globalThis.canvas?.scene ?? null : scene;
  if (viewed) {
    const tokens = typeof actor.getActiveTokens === "function" ? actor.getActiveTokens(false, true) : [];
    const here = tokens.find((d) => (d?.parent ?? d?.scene) === viewed);
    if (here) return String(here.uuid ?? "");
  }
  return "";
}

/** The first registered route that claims this blow, or null. */
export async function routeFor(actor, ctx = {}, routes = null) {
  let list = routes;
  if (!list) {
    const { registeredDamageRoutes } = await import("../module-api.mjs");
    list = registeredDamageRoutes();
  }
  for (const route of list) {
    try {
      if (await route.claims?.(actor, ctx)) return route;
    } catch (err) {
      console.warn("TRG Prime | a module's damage route failed to answer", err);
    }
  }
  return null;
}

/** Damage through a claiming route: its result, or null when none claims it. */
export async function routeDamage(actor, amount, ctx = {}, routes = null) {
  const route = await routeFor(actor, ctx, routes);
  if (!route?.damage) return null;
  const out = await route.damage(actor, amount, ctx);
  return { case: String(out?.case ?? "routed"), routed: true, newHP: Number(out?.newHP ?? 0) };
}

/** Healing through a claiming route: the HP it healed, or null when none claims it. */
export async function routeHeal(actor, amount, ctx = {}, routes = null) {
  const route = await routeFor(actor, ctx, routes);
  if (!route?.heal) return null;
  return Math.max(0, Number(await route.heal(actor, amount, ctx)) || 0);
}

/** A Death or Fatal critical through a claiming route: `{ handled, line }`, or null. */
export async function routeDeath(actor, ctx = {}, routes = null) {
  const route = await routeFor(actor, ctx, routes);
  if (!route?.death) return null;
  const out = await route.death(actor, ctx);
  return out?.handled ? { handled: true, line: String(out.line ?? "") } : null;
}
