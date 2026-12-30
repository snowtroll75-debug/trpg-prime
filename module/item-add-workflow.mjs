/**
 * ADDING AN ITEM TO A CHARACTER OR THE PARTY (3.721.38, R-0095, R-0096).
 *
 * Two things now happen when an item lands on a sheet, whether it was
 * dragged there or taken through the picker:
 *
 *   1. An alchemical item with a "Higher Level" ladder asks which level it
 *      was made at (R-0096). The picker's Buy charges that level's price.
 *      Only an item coming from outside play (a compendium or the Items
 *      sidebar) is asked: one dragged from another character or the party
 *      was already made at its level.
 *   2. A consumable or ammunition that matches a row already there joins
 *      that row's quantity instead of making a second row (R-0095,
 *      item-stacking.mjs).
 *
 * Both sheets used Foundry's own drop, which creates a new row every time.
 * The party's checks (planLootDrop: GM only, a type the loot holds) run
 * before this, unchanged.
 */

import { dropMeaning } from "./item-moves.mjs";
import { findStackTarget, stackedQuantity } from "./item-stacking.mjs";
import { clearInside } from "./containers.mjs";
import { SHEET_DROP } from "./creation-origin.mjs";
import { asksLevelOnAdd, withAlchemicalLevel } from "./alchemical-levels.mjs";

/**
 * Put item data on an actor: into a matching stack if there is one, or as
 * a new row. Answers the item it ended up in, as creating one would.
 *
 * @param {Actor} actor
 * @param {object} data the item data, as for createEmbeddedDocuments
 * @param {object} [options] passed on to the creation
 * @returns {Promise<{item: Item|null, stacked: boolean}>}
 */
export async function addOrStackItem(actor, data, options = {}) {
  const target = findStackTarget(Array.from(actor?.items ?? []), data);
  if (target) {
    await target.update({ "system.quantity": stackedQuantity(target, data) });
    return { item: target, stacked: true };
  }
  const created = await Item.implementation.create(data, { ...options, parent: actor });
  return { item: created ?? null, stacked: false };
}

/**
 * A dropped item, as Foundry's ActorSheetV2#_onDropItem would create it, with
 * the level question and stacking added. A drop within the same actor is
 * still a re-sort, handed back to Foundry.
 *
 * @param {Actor} actor the sheet's actor
 * @param {Item} item the dropped item
 * @param {Function} foundryDrop Foundry's own drop, for the re-sort case
 * @returns {Promise<Item|null>}
 */
export async function dropItemOntoActor(actor, item, foundryDrop) {
  if (!actor?.isOwner) return null;
  if (actor.uuid === item?.parent?.uuid) return foundryDrop();

  // FROM ANOTHER SHEET, GOODS MOVE (3.721.122, R-0200). Nothing could be
  // dragged off a sheet before that release, so a copy was never made.
  const meaning = dropMeaning({ item, dest: actor, isGM: game.user?.isGM === true });
  if (meaning.kind !== "add") {
    const { moveDroppedItem } = await import("./item-moves-workflow.mjs");
    if (await moveDroppedItem(actor, item, meaning)) return null;
  }

  const keepId = !actor.items.has(item.id);
  let data = item.inCompendium
    ? game.items.fromCompendium(item, { clearFolder: true, keepId })
    : clearInside(item.toObject());

  // FROM OUTSIDE PLAY ONLY. Owned by an actor means it was made already.
  const fromActor = item?.parent?.documentName === "Actor";
  if (!fromActor && asksLevelOnAdd(item)) {
    const { chooseAlchemicalLevel } = await import("./alchemical-workflow.mjs");
    const choice = await chooseAlchemicalLevel(item, {
      title: `${item.name} — Add at Level`,
      confirmLabel: "Add",
      intro: `Which level is the ${item.name} that ${actor.name} is getting?`
    });
    if (!choice) return null;
    data = withAlchemicalLevel(data, choice);
  }

  // A SHEET DROP SAYS SO (3.721.42, F1): Foundry's `keepId` alone reads as an
  // import to the createItem hooks, which then apply no grants.
  const { item: result, stacked } = await addOrStackItem(actor, data, { keepId, [SHEET_DROP]: true });
  if (stacked) {
    ui.notifications?.info(`${result.name} added to the stack on ${actor.name} (now ${result.system?.quantity}).`);
  }
  return result;
}
