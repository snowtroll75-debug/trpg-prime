/**
 * PUTTING THINGS IN AND TAKING THEM OUT (3.721.131, R-0209): the windows and
 * the writes. What holds what, and how much, is containers.mjs.
 *
 * WHAT WILL NOT FIT IS REFUSED (Graham, 30 December 2026), and a GM may put it
 * in all the same; the card then says the container is over. What can never go
 * in (a sack inside itself, a sword in a quiver) is refused to everybody.
 *
 * IN COMBAT IT IS AN INTERACT, 1 AP, as drawing and stowing already are
 * (Chapter 6, Carrying & Using Items: changing the way something is carried
 * "usually demands" one). Drawing something straight out of a container goes
 * through the draw, and is that one Interact, not two.
 */
import { actorInCombat } from "./combat/action-points-workflow.mjs";
import {
  allContentsOf, amountChanges, clearInside, containerRows, containerSpec, containersFor, contentsOf, insideChanges, isQuick, leaveChanges, placement, roomFor
} from "./containers.mjs";
import { isStackable, stackFingerprint } from "./item-stacking.mjs";

const { DialogV2 } = foundry.applications.api;
const esc = (t) => foundry.utils.escapeHTML(String(t ?? ""));
const quantity = (item) => Math.max(0, Math.floor(Number(item?.system?.quantity ?? 1) || 0));
const CANCEL = { action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark" };

const ask = (title, content, buttons) => DialogV2.wait({
  window: { title, icon: "fa-solid fa-box-open" }, classes: ["trg-prime"], position: { width: 420 },
  content: `<div class="trg-prime trg-check-dialog">${content}</div>`, buttons: [...buttons, CANCEL], rejectClose: false
}).then((answer) => (answer === "cancel" ? null : answer));

/** Write the change, as an Interact when the holder is fighting. Answers whether it was made. */
async function change(actor, item, changes, line, free = false) {
  const made = () => {
    const now = actor.items.get(item.id);
    return Object.entries(changes).every(([key, value]) => foundry.utils.getProperty(now ?? {}, key) === value);
  };
  if (!free && game.combat?.started && actorInCombat(actor)) {
    let act = true;
    if (game.user?.isGM) {
      const how = await ask(`${item.name}: in Combat`, `<p>${line} During combat that is an action.</p>`, [
        { action: "act", label: "As an Interact (1 AP)", default: true },
        { action: "set", label: "Just set it (no action)" }
      ]);
      if (!how) return false;
      act = how === "act";
    }
    if (act) {
      const { BASIC_ACTIONS } = await import("./data/basic-actions.mjs");
      const { resolveAction } = await import("./combat/action-workflow.mjs");
      await resolveAction(actor, BASIC_ACTIONS.find((a) => a.key === "interact"), { heldChange: { item, equip: false, contained: true, changes, line: `<em>${line}</em>` } });
      return made();
    }
  }
  await item.update(changes);
  return made();
}

/** Two rows of the same goods in one place become one. */
async function join(actor, item, others) {
  if (!isStackable(item)) return item;
  const print = (i) => {
    const data = clearInside(i.toObject());
    return stackFingerprint(data);
  };
  const same = others.find((i) => i.id !== item.id && print(i) === print(item));
  if (!same) return item;
  await same.update({ "system.quantity": quantity(same) + quantity(item) });
  await item.delete();
  return same;
}

/**
 * Put an item in a container, all of it or as much as will go.
 *
 * @returns {Promise<boolean>} whether any of it went in
 */
export async function putInside(actor, item, container) {
  if (!actor?.isOwner || !item || !container) return false;
  const room = roomFor(item, container, actor.items);
  if (room.hard) {
    ui.notifications.warn(`${room.reason[0].toUpperCase()}${room.reason.slice(1)}.`);
    return false;
  }
  let take = room.of;
  if (!room.can) {
    const buttons = [];
    if (room.fits) buttons.push({ action: "some", label: `Put in ${room.fits}`, default: true });
    if (game.user.isGM) buttons.push({ action: "all", label: room.of > 1 ? `Put in all ${room.of} anyway` : "Put it in anyway", default: !room.fits });
    if (!buttons.length) {
      ui.notifications.warn(`${room.reason}.`);
      return false;
    }
    const how = await ask(`${item.name}: ${container.name}`, `<p>${esc(room.reason)}.</p>`, buttons);
    if (!how) return false;
    if (how === "some") take = room.fits;
  }

  const line = `${esc(actor.name)} puts ${room.of > 1 ? `${take} × ` : ""}${esc(item.name)} in the ${esc(container.name)}.`;
  const there = contentsOf(container, placement(actor.items));
  if (take === room.of) {
    if (!await change(actor, item, insideChanges(container), line)) return false;
    await join(actor, item, there);
    return true;
  }
  // PART OF A STACK: what goes in is a row of its own, or joins one there.
  if (!await change(actor, item, { "system.quantity": room.of - take }, line)) return false;
  const data = clearInside(item.toObject());
  delete data._id;
  data.system.quantity = take;
  const [part] = await actor.createEmbeddedDocuments("Item", [foundry.utils.mergeObject(data, foundry.utils.expandObject(insideChanges(container)))]);
  if (part) await join(actor, part, there);
  return true;
}

/** Take an item out of whatever it is in. */
async function takeOut(actor, item) {
  const at = placement(actor.items);
  const container = at.get(item);
  if (!actor.isOwner || !container) return false;
  if (!await change(actor, item, leaveChanges(item), `${esc(actor.name)} takes ${esc(item.name)} out of the ${esc(container.name)}.`, isQuick(container))) return false;
  await join(actor, item, Array.from(actor.items).filter((i) => i.type === item.type && !i.system?.equipped && !placement(actor.items).has(i)));
  return true;
}

/** The row's button: take it out, or choose what to put it in. */
export async function toggleInside(actor, item) {
  if (placement(actor.items).has(item)) return takeOut(actor, item);
  if (item.system?.equipped) {
    ui.notifications.warn(`${item.name} is in use: put it away or take it off first.`);
    return false;
  }
  const isGM = game.user.isGM === true;
  const choices = containersFor(item, actor.items);
  const open = choices.filter(({ room }) => !room.hard && (isGM || room.fits > 0));
  if (!open.length) {
    const why = choices.map(({ room }) => room.reason).join("; ");
    ui.notifications.warn(why ? `${why}.` : `${actor.name} has nothing to put ${item.name} in.`);
    return false;
  }
  // STRAIGHT IN only when there is nothing else it could have gone in.
  if (choices.length === 1 && open[0].room.can) return putInside(actor, item, open[0].container);
  const fill = new Map(containerRows(actor.items).map((r) => [r.id, r]));
  const rows = choices.map((choice) => {
    const { container, room } = choice;
    const note = room.can ? "" : room.shut ? "not invested" : room.fits ? `room for ${room.fits}` : "no room";
    return `<label class="container-choice"><input type="radio" name="into" value="${container.id}" ${choice === open[0] ? "checked" : ""} ${open.includes(choice) ? "" : "disabled"}>
      <span>${esc(container.name)}</span><span class="hint">${[esc(fill.get(container.id)?.fill ?? ""), note].filter(Boolean).join(", ")}</span></label>`;
  }).join("");
  const into = await ask(`${item.name}: Put In`, rows, [{
    action: "put", label: "Put in", icon: "fa-solid fa-check", default: true, callback: (event, button) => button.form.elements.into.value
  }]);
  return into ? putInside(actor, item, actor.items.get(into)) : false;
}

/**
 * Delete a container, asking first what becomes of the things in it.
 *
 * @returns {Promise<boolean>} false when it is empty or no container, for the caller to ask its own question
 */
export async function deleteContainer(actor, item) {
  if (!containerSpec(item)) return false;
  const at = placement(actor.items);
  const direct = contentsOf(item, at);
  if (!direct.length) return false;
  const all = allContentsOf(item, at);
  const names = all.slice(0, 6).map((i) => esc(i.name)).join(", ") + (all.length > 6 ? ` and ${all.length - 6} more` : "");
  const how = await ask(`Delete ${item.name}`, `<p>The <strong>${esc(item.name)}</strong> has things in it: ${names}.</p>`, [
    { action: "keep", label: "Delete it, keep what is inside", default: true },
    { action: "all", label: "Delete it and everything inside" }
  ]);
  if (how === "keep") {
    await actor.updateEmbeddedDocuments("Item", direct.map((i) => ({ _id: i.id, ...leaveChanges(i) })));
    await item.delete();
  } else if (how === "all") {
    await actor.deleteEmbeddedDocuments("Item", [item.id, ...all.map((i) => i.id)]);
  }
  return true;
}

/**
 * A drop on the character's own sheet: into the container it landed on, or out
 * of the one it was in.
 *
 * @returns {Promise<boolean>} true when it was dealt with here
 */
export async function dropInside(actor, item, target) {
  const box = actor.items.get(target?.closest?.("[data-container-id]")?.dataset.containerId);
  const now = placement(actor.items).get(item);
  if (box && box !== item && box !== now) {
    await putInside(actor, item, box);
    return true;
  }
  if (!box && now) {
    await takeOut(actor, item);
    return true;
  }
  return false;
}

/** The number box of a coin pouch or a waterskin. It has no name, so the sheet's own save passes it by. */
export function wireAmounts(root, actor) {
  for (const input of root?.querySelectorAll?.("[data-container-amount]") ?? []) {
    input.addEventListener("change", async (event) => {
      event.stopPropagation();
      const item = actor.items.get(input.dataset.containerAmount);
      if (!item || !actor.isOwner) return;
      const changes = amountChanges(item, input.value);
      // What was typed may round to what is there already, and then nothing redraws.
      input.value = Object.values(changes)[0];
      await item.update(changes);
    });
  }
}

/**
 * Move each contained item's own row, with all its buttons, under its
 * container on the Items tab, and each inner container into the one it is in.
 *
 * @param {HTMLElement} root the sheet
 * @param {object[]} rows from `containerRows`
 */
export function nestContents(root, rows) {
  const panel = (tab) => root?.querySelector?.(`.sheet-tab-panel[data-tab="${tab}"]`);
  const items = panel("items");
  if (!items) return;
  const boxOf = (id) => items.querySelector(`[data-container-id="${id}"]`);
  for (const row of rows) {
    const body = boxOf(row.id)?.querySelector(":scope > .container-body");
    if (!body) continue;
    for (const id of row.itemIds) {
      const own = [items, panel("magicItems")].map((p) => p?.querySelector(`.item-row[data-item-id="${id}"]:not(.container-head)`)).find(Boolean);
      if (!own) continue;
      // IT KEEPS ITS OWN TABLE'S COLUMNS, whose headings stay behind: each says what it is when pointed at.
      const headings = own.closest("article")?.querySelector(".item-list-header")?.children ?? [];
      for (const n of [1, 2]) {
        const [cell, heading] = [own.children[n], headings[n]?.textContent.trim()];
        if (cell && heading && !cell.dataset.tooltip) cell.dataset.tooltip = heading;
      }
      body.append(own);
    }
    if (row.parentId) boxOf(row.parentId)?.querySelector(":scope > .container-body")?.append(boxOf(row.id));
  }
}
