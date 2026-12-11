/**
 * The Foundry side of `focusExtraTopUps` (focus-declarations.mjs), 3.667.1.
 *
 * When an item that declares `focusExtraUses` arrives on an actor (Inner
 * Tempest's Deep Focus), every Focus item it reaches gains those uses at
 * once. An item arriving AFTER the carrier is primed in full by
 * TRGItem._preCreate; this covers the ones already there, and the ones
 * created in the same batch as the carrier. Found in the live test of
 * 3.667.0: a Disciple's techniques held 1 of 2 until daily preparation.
 *
 * One acting client writes the top-up. A user id does not identify a
 * browser connection: two tabs belonging to the creator see the same
 * createItem event. Imports and duplicates (`keepId`) already have counts;
 * a sheet drop passes `keepId` too and is not one (3.721.42, F1;
 * creation-origin.mjs).
 */
import { focusExtraTopUps } from "./focus-declarations.mjs";
import { isActingClientFor } from "./acting-gm.mjs";
import { isImportOrCopy } from "./creation-origin.mjs";

export function registerFocusExtraTopUps() {
  Hooks.on("createItem", async (item, options) => {
    if (isImportOrCopy(options)) return;
    const actor = item?.parent;
    if (!actor || actor.documentName !== "Actor") return;
    if (!isActingClientFor(actor)) return;
    const updates = focusExtraTopUps(item, Array.from(actor.items ?? []).filter((i) => i.id !== item.id));
    if (updates.length) await actor.updateEmbeddedDocuments("Item", updates);
  });
}
