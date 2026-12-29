/**
 * TRG Prime | A SOURCEBOOK'S OWN ICONS, ON WHAT A CHARACTER ALREADY HAS
 * (3.721.112, R-0187).
 *
 * Graham, 29 December 2026: feats, spells and abilities of a sourcebook "should
 * be the same as core but with a different hue for each sourcebook". A book's
 * compendium now carries them, but an item already on a sheet keeps the picture
 * it was dropped with. When the world opens, the acting GM gives each such item
 * its compendium entry's picture.
 *
 * ONLY A PLACEHOLDER IS REPLACED: the Foundry symbols the books used, or the
 * core's own artwork. A picture somebody chose is left alone. Nothing but
 * `img` is written, and an item that has its picture is not looked at again,
 * so this settles and stays quiet.
 */
import { isActingGM } from "./acting-gm.mjs";

const SYSTEM_ID = "trg-prime";
const KINDS = Object.freeze(["feat", "spell", "ability"]);
const PLACEHOLDER = /^(icons\/svg\/(upgrade|book|aura|holy-symbol|daze|sun)\.svg|systems\/trg-prime\/assets\/(feats|spells|classes)\/[^/]+)$/;

/**
 * The picture this item should take from its compendium entry, or "".
 *
 * @param {{type: string, img: string}} item
 * @param {{img?: string}|null} entry its entry in the compendium's index
 */
export function sourcebookIconFor(item, entry) {
  if (!KINDS.includes(item?.type) || !PLACEHOLDER.test(String(item.img ?? ""))) return "";
  const img = String(entry?.img ?? "");
  return img.startsWith("modules/") ? img : "";
}

/** A collection's updates: the items whose compendium entry has a book's picture. */
function iconUpdates(items) {
  const out = [];
  for (const item of Array.from(items ?? [])) {
    const parts = String(item?._stats?.compendiumSource ?? "").match(/^Compendium\.([^.]+\.[^.]+)\.Item\.([^.]+)$/);
    if (!parts || parts[1].startsWith(`${SYSTEM_ID}.`)) continue;
    const img = sourcebookIconFor(item, globalThis.game?.packs?.get(parts[1])?.index?.get(parts[2]));
    if (img) out.push({ _id: item.id, img });
  }
  return out;
}

export function registerSourcebookIconHooks() {
  Hooks.once("ready", async () => {
    if (!isActingGM()) return;
    for (const actor of Array.from(globalThis.game?.actors ?? [])) {
      try {
        const updates = iconUpdates(actor.items);
        if (updates.length) await actor.updateEmbeddedDocuments("Item", updates, { render: false });
      } catch (error) { console.warn(`${SYSTEM_ID} | sourcebook icons: ${actor?.name ?? "actor"}`, error); }
    }
    try {
      const updates = iconUpdates(globalThis.game?.items);
      if (updates.length) await Item.updateDocuments(updates, { render: false });
    } catch (error) { console.warn(`${SYSTEM_ID} | sourcebook icons: world items`, error); }
  });
}
