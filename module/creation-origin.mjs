/**
 * WHERE AN ITEM CREATION CAME FROM (3.721.42; core finding F1 of the Dreams &
 * Shadows live test, 11 December 2026).
 *
 * The createItem hooks that act on an arriving item (the grant pass, Deep
 * Focus's top-up) used to stand down whenever `keepId` was set, reading it as
 * "an import or a copy, which arrives with its grants and counts already
 * made". But Foundry V14's own sheet drop passes `keepId: true` too, for any
 * item the actor does not hold already, and the core's drop
 * (item-add-workflow `dropItemOntoActor`) does as Foundry does. So a race,
 * heritage, class or feat dropped from a compendium on a sheet applied none
 * of its grants until someone pressed Apply Grants. Seen with the core's own
 * Halfling.
 *
 * The core's sheet drop now says so: `SHEET_DROP` in the creation's options.
 * A creation with `keepId` and without it is still an import or a copy.
 * Pure; no Foundry globals.
 */
export const SHEET_DROP = "trgPrimeSheetDrop";

/** Whether a creation is an import or a copy, which brings its own grants and counts. */
export function isImportOrCopy(options = {}) {
  return Boolean(options?.keepId) && options?.[SHEET_DROP] !== true;
}
