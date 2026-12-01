/**
 * The control register in a world — page 242's DC 20 Will release.
 *
 * NEW at 3.585.0. See magic/control-register.mjs for the rule and for
 * why the cap could not previously be exceeded by anything.
 */

import { actorHandle, resolveActorHandle } from "../actor-handle.mjs";
import { TRGCheck } from "../dice/check.mjs";
import {
  CONTROL_RELEASE_DC, CONTROL_RELEASED_HOOK, CONTROL_SOURCES, addControlled, controlOverflow,
  controlledLevels, entryLevel, overflowLine, releasesItself, removeControlled
} from "./control-register.mjs";

const SYSTEM_ID = "trg-prime";
const FLAG = "controlled";

/** The creatures this caster is holding. */
export function controlledOf(actor) {
  return Array.from(actor?.getFlag?.(SYSTEM_ID, FLAG) ?? []);
}

/** Total creature levels this caster is holding. */
export function controlledLevelsOf(actor) {
  return controlledLevels(controlledOf(actor));
}

/**
 * Record a creature as controlled.
 *
 * A HANDLE, NOT AN ACTOR ID (`verify-actor-handle`). An unlinked token's
 * synthetic actor carries the BASE actor's id, so storing `actor.id`
 * here would mean the release save later rolled against the sheet in the
 * sidebar while the creature on the map went on serving its master.
 * Most NPCs — and nearly all summons — are unlinked.
 *
 * @param {Actor} actor the controller
 * @param {object} options
 * @param {Actor|null} [options.target] the controlled creature, if known
 * @param {Token|null} [options.token] its token, if known
 * @param {number} options.level the creature's level
 * @param {string} [options.name] used when no creature document is known
 * @param {string} [options.source] a key of CONTROL_SOURCES
 * @returns {Promise<object>} the entry
 */
export async function recordControlled(actor, { target = null, token = null, level = 0, name = "", source = "other", castId = "", data = null } = {}) {
  const handle = target ? actorHandle(target, token) : null;
  const entry = {
    id: foundry.utils.randomID(),
    handle,
    name: target?.name ?? String(name || "Controlled creature"),
    level: Math.max(0, Math.floor(Number(level) || 0)),
    source: CONTROL_SOURCES[source] ? source : "other",
    // FOR A MODULE (3.686.0, H12): the cast that holds it, and the module's
    // own facts (a plain object, copied). Written only when given, so an
    // entry that names neither is the shape it always was.
    ...(castId ? { castId: String(castId) } : {}),
    ...(data && typeof data === "object" ? { data: JSON.parse(JSON.stringify(data)) } : {})
  };
  await actor.setFlag(SYSTEM_ID, FLAG, addControlled(controlledOf(actor), entry));
  return entry;
}

/**
 * Let one creature go.
 *
 * AND SAY SO (3.686.0, H12). A release by the overflow sweep told nobody, so
 * a module's bound creature broke free while its spell ran on. Every release
 * that removes an entry fires `trgPrimeControlReleased` on this client, with
 * the entry as it was. Nothing listens unless a module does.
 *
 * @param {Actor} actor the controller
 * @param {string} id the entry's id
 * @param {object} [options]
 * @param {string} [options.reason] "overflow" (the DC 20 Will save), else "released"
 * @param {string|null} [options.degree] the save's degree, for "overflow"
 * @param {Actor|null} [options.creature] the creature, when known
 */
export async function releaseControlled(actor, id, { reason = "released", degree = null, creature = null } = {}) {
  const before = controlledOf(actor);
  const gone = before.find((e) => String(e?.id) === String(id)) ?? null;
  await actor.setFlag(SYSTEM_ID, FLAG, removeControlled(before, id));
  if (gone) {
    globalThis.Hooks?.callAll?.(CONTROL_RELEASED_HOOK, {
      controller: actor, entry: gone, creature: creature ?? null,
      degree: degree ?? null, reason: String(reason)
    });
  }
  return gone;
}

/** The creature an entry names, or null for a level-only entry (3.686.0, H12). */
export async function controlledCreature(entry) {
  return entry?.handle ? resolveActorHandle(entry.handle) : null;
}

/**
 * The per-round pull, run at the start of the controller's turn.
 *
 * ─────────────────────────────────────────────────────────────────────
 * ONE SAVE PER ROUND, NOT A LOOP TO SAFETY.
 *
 * "the highest-level creature ... can make a DC 20 Will saving throw
 * every round to release itself. This process will continue until you
 * have less than equal to your control levels under your control."
 *
 * The continuation is across ROUNDS — one creature, one save, each
 * round — not a while-loop that frees creatures until the caster is
 * back under. Reading it as a loop would empty an over-committed
 * caster's whole retinue in a single turn on a run of good rolls, which
 * is a far harsher rule than the page's steady pressure.
 *
 * A LEVEL-ONLY ENTRY CANNOT ROLL, so it is reported instead. The GM
 * placed that creature themselves and is the only one who knows which
 * token it is; the card names it and offers the release, rather than
 * this inventing a save for a creature it cannot find.
 *
 * @param {Actor} actor
 * @returns {Promise<object|null>} what happened, or null when under the cap
 */
export async function sweepControlOverflow(actor) {
  const entries = controlledOf(actor);
  if (!entries.length) return null;

  const overflow = controlOverflow(entries, Number(actor.system?.magic?.controlLevels ?? 0));
  if (overflow.over <= 0 || !overflow.highest) return null;

  const creature = overflow.highest.handle ? await resolveActorHandle(overflow.highest.handle) : null;

  if (!creature) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="trg-prime trg-check-card"><header class="check-header">`
        + `<div class="check-heading"><span class="check-actor">${actor.name}</span>`
        + `<h3>Control Levels — over the cap</h3></div></header>`
        + `<p style="margin:2px 0">${overflowLine(overflow)}</p>`
        + `<p style="margin:2px 0"><em>No token is linked to this entry — roll its Will save, `
        + `and release it from the Magic tab if it succeeds.</em></p></div>`
    });
    return { overflow, rolled: false, released: false };
  }

  const will = creature.system?.combat?.saves?.will;
  // THE CONTROLLER'S RUNE (3.689.0, H21; Eldritch Arts' Binding Sigils I–III:
  // "summoned or bound creatures under your control suffer a penalty on Will
  // saves made to resist or escape your commands" — −2, −4, −6). Graham's Q197:
  // this DC 20 save is one of them.
  const { runeDeclaredSum } = await import("../rune-declarations.mjs");
  const sigils = runeDeclaredSum(Array.from(actor.items ?? []), "controlSaveModifier");
  const check = await TRGCheck.roll({
    actor: creature,
    label: "Break Control",
    subject: "will",
    subtitle: `DC ${CONTROL_RELEASE_DC} — ${actor.name} is ${overflow.over} control level${overflow.over === 1 ? "" : "s"} over`,
    type: "save",
    dc: CONTROL_RELEASE_DC,
    modifiers: [
      ...(will?.checkModifiers ?? [{ label: "Will", value: Number(will?.total ?? 0), type: "untyped" }]),
      ...(sigils ? [{ label: `${actor.name}'s binding runes`, value: sigils, type: "untyped" }] : [])
    ]
  });

  const degree = check.outcome?.degree?.key ?? "failure";
  const freed = releasesItself(degree);
  if (freed) await releaseControlled(actor, overflow.highest.id, { reason: "overflow", degree, creature });

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="trg-prime trg-check-card"><header class="check-header">`
      + `<div class="check-heading"><span class="check-actor">${actor.name}</span>`
      + `<h3>Control Levels — over the cap</h3></div></header>`
      + `<p style="margin:2px 0">${overflowLine(overflow)}</p>`
      + `<p style="margin:2px 0">${freed
        ? `<strong>${creature.name} breaks free.</strong> ${controlledLevelsOf(actor)} of ${overflow.cap} control levels now held.`
        : `<strong>${creature.name} remains under control</strong> — it tries again next round.`}</p></div>`
  });

  return { overflow, rolled: true, released: freed, degree };
}

/**
 * Offer to record what a cast just conjured.
 *
 * WHY THIS ASKS RATHER THAN ASSUMES. `conjuredCreatureNote` reports a
 * LEVEL and the GM places whatever creature they like — the system
 * creates no token — so there is nothing here to read. If a token is
 * selected when the prompt appears it is taken as the creature, which
 * makes the common case ("place it, then answer yes") one click and
 * gives the entry a handle that can roll its own save.
 *
 * @param {Actor} actor the caster
 * @param {number} level the Effective Level the casting allows (3.721.6: an EL, not a level)
 * @param {string} spellName
 * @returns {Promise<object|null>} the entry, or null if declined
 */
export async function offerConjuredControl(actor, level, spellName) {
  const { DialogV2 } = foundry.applications.api;
  const held = controlledLevelsOf(actor);
  const cap = Number(actor.system?.magic?.controlLevels ?? 0);
  const selected = globalThis.canvas?.tokens?.controlled?.[0] ?? null;

  // WHAT MAY BE CONJURED IS SET BY EFFECTIVE LEVEL (3.721.6; Graham, 1 December
  // 2026), so the selected creature's own EL is read and shown against the
  // ceiling. See `conjuredFit` in conjured-creature.mjs.
  const { conjuredControlPrompt, conjuredFit, conjuredControlLevels } = await import("./conjured-creature.mjs");
  const { effectiveLevelOf } = await import("../rewards.mjs");
  const fit = selected?.actor ? conjuredFit(effectiveLevelOf(selected.actor.system), level) : null;
  const take = await DialogV2.confirm({
    window: { title: "Control Levels" },
    content: conjuredControlPrompt({
      spellName, casterName: actor.name, ceiling: level, held, cap,
      selected: selected?.actor
        ? { name: selected.name, effectiveLevel: effectiveLevelOf(selected.actor.system), level: Number(selected.actor.system?.identity?.level ?? NaN) }
        : (selected ? { name: selected.name, effectiveLevel: NaN, level: NaN } : null)
    }),
    rejectClose: false
  });
  if (!take) return null;
  // Recorded all the same (the creature is the GM's choice), and said once more
  // where it will be seen after the prompt has gone.
  if (fit && !fit.fits) {
    ui.notifications.warn(`${selected.name} is Effective Level ${fit.effectiveLevel}: ${fit.over} more than ${spellName} may conjure (Effective Level ${fit.ceiling}).`);
  }

  // THE CREATURE'S OWN EFFECTIVE LEVEL IS WHAT COUNTS (3.721.7), the casting's
  // limit only when no creature is selected. See `conjuredControlLevels`.
  return recordControlled(actor, {
    target: selected?.actor ?? null,
    token: selected,
    level: conjuredControlLevels(level, fit?.effectiveLevel),
    name: fit ? `${spellName} (${selected.name}, EL ${fit.effectiveLevel})` : `${spellName} (up to EL ${level})`,
    source: "conjured"
  });
}

/*
 * The "Record as controlled" card button (until 3.632.0). Aligned Control now
 * records the creature itself when the save lands it; the listener below stays
 * for the buttons on cards already in a world's chat log.
 */

/** Wire the card button. */
export function registerControlRegisterCardListeners() {
  Hooks.on("renderChatMessageHTML", (message, html) => {
    for (const button of html.querySelectorAll?.('[data-action="recordControlled"]') ?? []) {
      button.addEventListener("click", async () => {
        let payload = null;
        try {
          payload = JSON.parse(button.dataset.payload || "{}");
        } catch {
          return;
        }
        const controller = await resolveActorHandle(payload.controller ?? {});
        const target = await resolveActorHandle(payload.target ?? {});
        if (!controller) return;
        await recordControlled(controller, {
          target,
          level: payload.level,
          name: payload.name,
          source: "aligned"
        });
        const summary = controlSummary(controller);
        ui.notifications.info(
          `${payload.name} recorded — ${controller.name} holds ${summary.held} of ${summary.cap} control levels`
          + `${summary.over > 0 ? `, ${summary.over} over` : ""}.`
        );
      });
    }
  });
}

/** The Magic tab's list of what is held, and how close to the cap. */
export function controlSummary(actor) {
  const entries = controlledOf(actor);
  const cap = Number(actor?.system?.magic?.controlLevels ?? 0);
  return {
    entries: entries.map((e) => ({ ...e, level: entryLevel(e), sourceLabel: CONTROL_SOURCES[e.source] ?? CONTROL_SOURCES.other })),
    held: controlledLevels(entries),
    cap,
    over: Math.max(0, controlledLevels(entries) - cap)
  };
}

/**
 * IS THIS CREATURE SOMEBODY'S SUMMONS (3.689.0, H21)? Eldritch Arts' Bound
 * Circle raises DB "against attacks made by either conjured or summoned
 * creatures", and a summoned creature carries no trait of its own: it is one a
 * caster has recorded in their control register as bound (a Binding) or
 * conjured. Answered as the attacker traits the defence rows read —
 * "summoned", and "conjured" for a conjured entry — beside the creature's own.
 * Only world actors' registers are read (a controller is a character).
 *
 * @param {Actor} creature
 * @returns {string[]}
 */
export function summonedTraitsOf(creature) {
  if (!creature) return [];
  const uuid = String(creature.uuid ?? "");
  const tokenId = String(creature.token?.id ?? "");
  const out = new Set();
  for (const controller of Array.from(globalThis.game?.actors ?? [])) {
    for (const entry of controlledOf(controller)) {
      if (!["bound", "conjured"].includes(entry?.source)) continue;
      const handle = entry?.handle ?? {};
      const same = (uuid && String(handle.actorUuid ?? "") === uuid) || (tokenId && String(handle.tokenId ?? "") === tokenId);
      if (!same) continue;
      out.add("summoned");
      if (entry.source === "conjured") out.add("conjured");
    }
  }
  return [...out];
}
