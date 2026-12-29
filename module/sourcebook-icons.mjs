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
 *
 * RACES TOO (3.721.125, R-0203), now that every sourcebook race has a portrait.
 * What a race gives up is the grey figure, or a picture out of the same book:
 * Pillars of Faith had lent its races the core's portraits.
 *
 * AND CLASSES (3.721.126, R-0204), the core's eight as well: each gives up the
 * plain book, or the picture its own book or the core had for it before.
 *
 * AND A SOURCEBOOK'S BACKGROUNDS (3.721.127, R-0205), as its races. The core's
 * own are new pictures in the old files, so nothing on a character changes.
 *
 * AND ARCHETYPES (3.721.128, R-0206), on the feat that begins each, the core's
 * as well: over a placeholder, or the book's own earlier picture.
 *
 * AND A SOURCEBOOK'S HERITAGES (3.721.129, R-0207), as its races, with the
 * feats that have the Heritage trait, the core's five as well, as archetypes.
 */
import { isActingGM } from "./acting-gm.mjs";

const SYSTEM_ID = "trg-prime";
/** What a kind of item with a portrait of its own showed before it had one. */
const PLAIN = Object.freeze({ race: "icons/svg/mystery-man.svg", heritage: "icons/svg/mystery-man.svg", background: "icons/svg/book.svg" });
const KINDS = Object.freeze(["feat", "spell", "ability"]);
const PLACEHOLDER = /^(icons\/svg\/(upgrade|book|aura|holy-symbol|daze|sun)\.svg|systems\/trg-prime\/assets\/(feats|spells|classes)\/[^/]+)$/;

/**
 * The picture this item should take from its compendium entry, or "".
 *
 * @param {{type: string, img: string}} item
 * @param {{img?: string}|null} entry its entry in the compendium's index
 */
export function sourcebookIconFor(item, entry) {
  const img = String(entry?.img ?? "");
  const held = String(item?.img ?? "");
  if (!img || img === held) return "";
  if (item?.type === "class") return img.includes("/assets/class-portraits/") && (held === "icons/svg/book.svg" || held.startsWith(`${img.split("/").slice(0, 3).join("/")}/`)) ? img : "";
  if (item?.type === "feat" && /\/assets\/(archetypes|heritages)\//.test(img)) return PLACEHOLDER.test(held) || (img.startsWith("modules/") && held.startsWith(`${img.split("/").slice(0, 2).join("/")}/assets/`)) ? img : "";
  if (!img.startsWith("modules/")) return "";
  const plain = PLAIN[item?.type];
  if (plain) return held === plain || held.startsWith(`${img.split("/").slice(0, 3).join("/")}/`) ? img : "";
  return KINDS.includes(item?.type) && PLACEHOLDER.test(held) ? img : "";
}

/** A collection's updates: the items whose compendium entry has a newer picture. */
function iconUpdates(items) {
  const out = [];
  for (const item of Array.from(items ?? [])) {
    const parts = String(item?._stats?.compendiumSource ?? "").match(/^Compendium\.([^.]+\.[^.]+)\.Item\.([^.]+)$/);
    // Of the core's own packs only the classes, archetypes and Heritage feats: its other pictures are not new.
    if (!parts || (parts[1].startsWith(`${SYSTEM_ID}.`) && !["class", "feat"].includes(item.type))) continue;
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
