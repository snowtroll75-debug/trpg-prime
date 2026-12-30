/**
 * MOVING GOODS BETWEEN SHEETS (3.721.122, R-0200): the windows and writes.
 * The rules are in item-moves.mjs; every write to a party goes through the
 * party's own transfers (party-transfers.mjs), with their queue and journal.
 */
import { COIN_DENOMINATIONS, coinIsEmpty, coinLine, normaliseCoin, quantityOf } from "./party.mjs";
import { TRANSFER_KINDS, itemSteps, payloadFor, planItemMove, runSteps } from "./party-transfers.mjs";
import { requestTransfer } from "./party-socket.mjs";
import { partiesFor, sendableItems } from "./item-moves.mjs";

const { DialogV2 } = foundry.applications.api;
const esc = (t) => foundry.utils.escapeHTML(String(t ?? ""));

/** The hook a module adds to an item row's right-click menu with: `(sheet, options)`. */
export const ITEM_MENU_HOOK = "getTRGActorItemContextOptions";

/**
 * An item dropped from one sheet onto another. Answers true when it was dealt
 * with here, false when the caller should add a copy as it always has.
 */
export async function moveDroppedItem(dest, item, meaning) {
  if (meaning.kind === "refuse") {
    ui.notifications?.warn(`${meaning.reason}.`);
    return true;
  }
  const have = quantityOf(item);
  const many = have > 1
    ? `<div class="form-group"><label>How many? <span class="hint">(${have} there)</span></label><input type="number" name="qty" value="${have}" min="1" max="${have}" step="1"></div>`
    : "";
  const read = (action) => (event, button) => ({ action, quantity: many ? Math.floor(Number(button.form.elements.qty.value) || 0) : have });
  const buttons = [];
  if (meaning.kind === "party" || meaning.canMove) buttons.push({ action: "move", label: "Move", icon: "fa-solid fa-right-left", default: true, callback: read("move") });
  if (meaning.canCopy) buttons.push({ action: "copy", label: "Copy", icon: "fa-solid fa-copy", callback: () => ({ action: "copy" }) });
  buttons.push({ action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark" });
  const from = item.parent.name;
  const choice = await DialogV2.wait({
    window: { title: `${item.name}: ${from} to ${dest.name}`, icon: "fa-solid fa-right-left" },
    classes: ["trg-prime"], position: { width: 400 },
    content: `<div class="trg-prime trg-check-dialog">
      ${meaning.reason ? `<p class="hint">${esc(meaning.reason)}. It can only be copied.</p>` : `<p class="hint">Move takes it from ${esc(from)}.${meaning.canCopy ? ` Copy leaves ${esc(from)} with it too.` : ""}</p>`}${many}</div>`,
    buttons, rejectClose: false
  });
  if (!choice || choice === "cancel") return true;
  if (choice.action === "copy") return false;
  if (meaning.kind === "party") {
    await requestTransfer({
      kind: TRANSFER_KINDS.WITHDRAW, partyUuid: item.parent.uuid, itemUuid: item.uuid,
      quantity: choice.quantity, destUuid: dest.uuid, override: true, origin: "drag"
    });
    return true;
  }
  await moveBetween(item, dest, choice.quantity);
  return true;
}

/** Take `quantity` of an item from its holder to another actor, undone if either write fails. */
async function moveBetween(item, dest, quantity) {
  const holder = item.parent;
  const move = planItemMove({ item, holder, requested: quantity });
  if (!move.ok) return ui.notifications?.warn(`${item.name}: ${move.reason}.`);
  const result = await runSteps(itemSteps({ item, holder, receiver: dest, take: move.take, payload: payloadFor(item, move.take) }));
  if (result.ok) return ui.notifications?.info(`${move.take > 1 ? `${move.take} × ` : ""}${item.name} moved from ${holder.name} to ${dest.name}.`);
  console.error("TRG Prime | moving an item between actors", result.error);
  return ui.notifications?.error(result.undoFailed.length
    ? `${item.name}: the move failed part-way. Check both ${holder.name} and ${dest.name}.`
    : `${item.name} was not moved: ${result.error?.trgReason ?? "a write failed, and everything was put back"}.`);
}

/**
 * SEND TO PARTY: a list of the actor's goods to tick, and its coin.
 *
 * @param {Actor} actor whose goods
 * @param {string[]|null} ids only these items, or null for all of them
 */
export async function sendToParty(actor, ids = null) {
  const isGM = game.user.isGM === true;
  const parties = partiesFor(actor, game.actors, isGM);
  if (!parties.length) return ui.notifications?.warn(isGM ? "There is no party to send to. Create a Party actor first." : `${actor.name} is not in a party.`);
  const { going, staying } = sendableItems(actor, ids);
  const coin = ids ? normaliseCoin({}) : normaliseCoin(actor.system?.currency);
  if (!going.length && coinIsEmpty(coin)) {
    return ui.notifications?.warn(staying.length ? `${staying[0].reason}.` : `${actor.name} has nothing to send.`);
  }
  // A CREATURE'S GOODS ARE ALL TICKED: it is being looted. A character's are not.
  const ticked = ids || actor.type === "npc" ? "checked" : "";
  const rows = going.map((r) => `<tr>
      <td><input type="checkbox" name="pick.${r.id}" ${ticked} aria-label="Send ${esc(r.name)}"></td>
      <td>${esc(r.name)}${r.equipped ? ` <span class="hint">(in use)</span>` : ""}${r.inside ? ` <span class="hint">(with the ${r.inside} in it)</span>` : ""}</td>
      <td>${r.quantity > 1 ? `<input type="number" name="qty.${r.id}" value="${r.quantity}" min="1" max="${r.quantity}" step="1" aria-label="How many ${esc(r.name)}"> of ${r.quantity}` : "1"}</td></tr>`).join("");
  const purse = coinIsEmpty(coin) ? "" : `<tr><td><input type="checkbox" name="coin" ${ticked} aria-label="Send the coin"></td><td colspan="2">Coin: ${esc(coinLine(coin))}</td></tr>`;
  const choice = await DialogV2.wait({
    window: { title: `Send to Party: ${actor.name}`, icon: "fa-solid fa-people-group" },
    classes: ["trg-prime"], position: { width: 480 },
    content: `<div class="trg-prime trg-check-dialog send-to-party">
      ${parties.length > 1 ? `<div class="form-group"><label>Party</label><select name="party">${parties.map((p) => `<option value="${esc(p.uuid)}">${esc(p.name)}</option>`).join("")}</select></div>` : `<p class="hint">To ${esc(parties[0].name)}.</p>`}
      <div class="send-list"><table><tbody>${rows}${purse}</tbody></table></div>
      ${staying.length ? `<p class="hint">Staying: ${esc(staying.map((r) => r.name).join(", "))}. Natural weapons and what a feature grants stay with their owner.</p>` : ""}</div>`,
    buttons: [
      {
        action: "send", label: "Send", icon: "fa-solid fa-check", default: true,
        callback: (event, button) => {
          const el = button.form.elements;
          return {
            party: el.party?.value ?? parties[0].uuid,
            coin: Boolean(el.coin?.checked),
            items: going.filter((r) => el[`pick.${r.id}`]?.checked).map((r) => ({ ...r, take: Math.floor(Number(el[`qty.${r.id}`]?.value ?? 1) || 0) }))
          };
        }
      },
      { action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark" }
    ],
    rejectClose: false
  });
  if (!choice || choice === "cancel" || (!choice.items.length && !choice.coin)) return null;
  return deposit(actor, choice, coin, isGM);
}

async function deposit(actor, { party, items, coin: withCoin }, coin, isGM) {
  const sent = [];
  // ONE CARD FOR THE LOT, FOR A GM. A player's deposits are each announced by
  // the GM's client, which does not take a player's word for "quietly".
  // CONTAINERS FIRST: each takes what is in it, which is then no longer here to send.
  for (const row of items.toSorted((a, b) => Number(Boolean(b.inside)) - Number(Boolean(a.inside)))) {
    const item = actor.items.get(row.id);
    if (!item) continue;
    const result = await requestTransfer({ kind: TRANSFER_KINDS.DEPOSIT, partyUuid: party, itemUuid: item.uuid, quantity: row.take, quiet: true });
    if (result?.ok) sent.push(`${row.take > 1 ? `${row.take} × ` : ""}${row.name}${row.inside && row.take === row.quantity ? ` (with the ${row.inside} in it)` : ""}`);
  }
  if (withCoin) {
    const request = Object.fromEntries(COIN_DENOMINATIONS.map((key) => [key, coin[key]]));
    const result = await requestTransfer({ kind: TRANSFER_KINDS.COIN_DEPOSIT, partyUuid: party, sourceUuid: actor.uuid, coin: request, quiet: true });
    if (result?.ok) sent.push(coinLine(coin));
  }
  if (!sent.length) return null;
  const to = (await fromUuid(party))?.name ?? "the party";
  if (isGM) {
    await ChatMessage.create({
      content: `<div class="trg-prime trg-check-card"><header class="check-header"><div class="check-heading"><span class="check-actor">${esc(to)}</span><h3>Items gained</h3></div></header><p>From <strong>${esc(actor.name)}</strong>:</p><ul>${sent.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>`
    });
  }
  ui.notifications?.info(`${sent.length} sent from ${actor.name} to ${to}.`);
  return sent;
}

/** The right-click entries of an item row. A module adds its own through ITEM_MENU_HOOK. */
export function itemMenuOptions(sheet) {
  const itemOf = (row) => sheet.actor?.items?.get?.((row?.[0] ?? row)?.closest?.("[data-item-id]")?.dataset.itemId) ?? null;
  return [
    {
      label: "Open", icon: '<i class="fa-solid fa-pen-to-square"></i>',
      visible: (row) => Boolean(itemOf(row)),
      onClick: (event, row) => itemOf(row)?.sheet?.render({ force: true })
    },
    {
      label: "Send to Party…", icon: '<i class="fa-solid fa-people-group"></i>',
      visible: (row) => canSendToParty(sheet.actor) && sendableItems(sheet.actor, [itemOf(row)?.id]).going.length > 0,
      onClick: (event, row) => sendToParty(sheet.actor, [itemOf(row).id])
    }
  ];
}

/** Has this actor somewhere to send its goods? */
export function canSendToParty(actor) {
  return ["character", "npc"].includes(actor?.type) && !actor.pack && actor.isOwner && partiesFor(actor, game.actors, game.user.isGM).length > 0;
}
