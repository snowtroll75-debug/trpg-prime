/**
 * WHICH ITEMS MAY MOVE, AND WHAT A DROP MEANS (3.721.122, R-0200). Pure.
 *
 * Graham, 29 December 2026: "I cannot move items from an NPC sheet to the
 * party sheet at the moment. This makes distributing items after an encounter
 * really difficult." The party sheet took a deposit from an NPC (3.711.0), but
 * no row of any sheet could be picked up: Foundry makes only an element of the
 * class `draggable` start a drag, and no row had it.
 *
 * Goods only: weapons, armour, shields, gear, consumables, ammunition.
 */
import { isLootItem, quantityOf } from "./party.mjs";
import { goesWith, isPartyMember, transferRestriction } from "./party-transfers.mjs";

/** Rows of the actor sheet that show an item the character carries. */
export const ITEM_ROWS = ".item-row[data-item-id], .attack-row[data-item-id]";

/** Let Foundry's own drag take hold of the rows that are goods. Before its render step binds them. */
export function markDraggable(root, actor) {
  for (const row of root?.querySelectorAll?.(ITEM_ROWS) ?? []) {
    if (isLootItem(actor?.items?.get?.(row.dataset.itemId))) row.classList.add("draggable");
  }
}

/** An actor's goods: what may go, and what stays with the reason. */
export function sendableItems(actor, ids = null) {
  const rows = Array.from(actor?.items ?? []).filter((i) => isLootItem(i) && (!ids || ids.includes(i.id)));
  const going = [];
  const staying = [];
  for (const item of rows) {
    const reason = transferRestriction(item) ?? (quantityOf(item) < 1 ? `there are no ${item.name} left` : null);
    if (reason) staying.push({ name: item.name, reason });
    else going.push({ id: item.id, name: item.name, img: item.img ?? "", type: item.type, quantity: quantityOf(item), equipped: Boolean(item.system?.equipped), inside: goesWith(item, actor, quantityOf(item)).length });
  }
  return { going, staying };
}

/** The parties this user may send this actor's goods to: any for a GM, the character's own for a player. */
export function partiesFor(actor, parties, isGM) {
  return Array.from(parties ?? []).filter((p) => p?.type === "party" && (isGM || isPartyMember(p, actor)));
}

/**
 * What a drop of an item on another actor's sheet means.
 *
 * Foundry's own answer is always a copy, which leaves the giver holding it
 * too: free goods. From a compendium, the sidebar or a compendium's actor that
 * is right; nobody loses it.
 *
 * @returns {{kind: "add"|"party"|"ask"|"refuse", canMove?: boolean, canCopy?: boolean, reason?: string}}
 *   `add` as before; `party` a withdrawal; `ask` move or copy; `refuse` with the reason
 */
export function dropMeaning({ item, dest, isGM }) {
  const source = item?.parent ?? null;
  if (source?.documentName !== "Actor" || item.inCompendium || source.pack || !isLootItem(item)) return { kind: "add" };
  if (dest?.type === "party") return { kind: "add" };
  if (source.type === "party") return isGM ? { kind: "party" } : { kind: "refuse", reason: "Use Take on the party sheet" };
  if (!isGM && !source.isOwner) return { kind: "refuse", reason: "You can only move goods from a character you own" };
  const kept = transferRestriction(item) ?? (quantityOf(item) < 1 ? "There are none left" : null);
  if (kept && !isGM) return { kind: "refuse", reason: kept };
  return { kind: "ask", canMove: !kept, canCopy: isGM === true, reason: kept ?? "" };
}
