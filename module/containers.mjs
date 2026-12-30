/**
 * WHAT HOLDS WHAT (3.721.131, R-0209). Pure and Foundry-free.
 *
 * Graham, 30 December 2026, of the Sack, the Backpack, the Quiver and the
 * rest: make them real containers, with items placed inside them.
 *
 * AN ITEM KNOWS WHICH CONTAINER IT IS IN, `flags.trg-prime.inside`, the id of
 * another item its holder carries. A flag and not a `system` field: a new
 * field appears on every item in the world, and nothing outside a container
 * has any use for it. An id that no longer names a container the holder has
 * means the item is loose, so a container removed by any route loses nothing.
 *
 * EQUIPPED IS NEVER INSIDE. You cannot wear the breastplate and have it in the
 * chest. Drawing something clears the mark as well (`leaveChanges`), so it
 * does not slip back when it is put away.
 *
 * THE WEIGHT STILL COUNTS, except in an invested Never-Ending Stash Sack, up to
 * that sack's own capacity: `stashLoad`. Items marked `system.stowed` before
 * this release carry no id; they are read as being in the invested sack that
 * has room for them, and take its id the first time they are moved.
 *
 * WHAT A CONTAINER HOLDS is one of
 *   - `lbs`: a weight, or null for no limit;
 *   - `takes`: kinds of thing, each with how many fill it on its own. "20
 *     bullets or 50 darts" is two kinds, and ten bullets leave room for 25 darts.
 * A GM can type a weight on any piece of gear (`flags.trg-prime.holds.lbs`),
 * which replaces a printed one and makes a container of something that was not.
 */
import { carriedWeightOf } from "./items.mjs";

const SYSTEM_ID = "trg-prime";
export const INSIDE_FLAG = "inside";
const HOLDS_FLAG = "holds";

/** The kinds of thing a player can carry. */
const CARRIED_TYPES = Object.freeze(["weapon", "armour", "shield", "gear", "consumable", "ammunition"]);

const kind = (label, count, types, name) => Object.freeze({ label, count, types: Object.freeze(types), name });
const ARROWS = kind("arrows", 20, ["ammunition"], /\barrows?\b/i);
const BOLTS = kind("bolts", 20, ["ammunition"], /\bbolts?\b/i);
const BULLETS = kind("bullets", 20, ["ammunition"], /\bbullets?\b|\bslugs?\b|\brounds?\b/i);
const DARTS = kind("darts", 50, ["ammunition", "weapon"], /\bdarts?\b|\bneedles?\b/i);

/** The core's ordinary containers, by name, with what each entry prints. */
const CONTAINERS = Object.freeze({
  backpack: Object.freeze({ lbs: null }),
  saddlebags: Object.freeze({ lbs: null }),
  sack: Object.freeze({ lbs: 25 }),
  "chest, small": Object.freeze({ lbs: 100 }),
  "chest, large": Object.freeze({ lbs: 300 }),
  quiver: Object.freeze({ takes: Object.freeze([ARROWS]) }),
  "crossbow bolt case": Object.freeze({ takes: Object.freeze([BOLTS]) }),
  "pouch, ammo": Object.freeze({ takes: Object.freeze([BULLETS, DARTS]) })
});

const flagsOf = (item) => item?.flags?.[SYSTEM_ID] ?? {};
const idOf = (item) => item?.id ?? item?._id ?? null;
const quantityOf = (item) => Math.max(0, Math.floor(Number(item?.system?.quantity ?? 1) || 0));
const round = (n) => Math.round(n * 100) / 100;

/** The capacity a Stash Sack declares, in pounds; 0 for anything else. Authored on the item. */
export function itemStashCapacity(item) {
  const declared = Number(flagsOf(item).container?.capacityLbs ?? 0);
  return Number.isFinite(declared) && declared > 0 ? declared : 0;
}

/**
 * What this item holds, or null if it is not a container.
 *
 * @returns {{lbs: number|null, takes: object[]|null, stash: boolean, set: boolean}|null}
 */
export function containerSpec(item) {
  if (item?.type !== "gear") return null;
  const stash = itemStashCapacity(item);
  if (stash) return { lbs: stash, takes: null, stash: true, set: false };
  // TWO SACKS HOLD TWICE AS MUCH: one row, a quantity of two.
  const many = Math.max(1, quantityOf(item));
  const set = Number(flagsOf(item)[HOLDS_FLAG]?.lbs ?? 0);
  if (Number.isFinite(set) && set > 0) return { lbs: set * many, takes: null, stash: false, set: true };
  const name = String(item.name ?? "").trim().toLowerCase();
  if (!Object.hasOwn(CONTAINERS, name)) return null;
  const printed = CONTAINERS[name];
  return {
    lbs: printed.lbs ? printed.lbs * many : null,
    takes: printed.takes ? printed.takes.map((k) => ({ ...k, count: k.count * many })) : null,
    stash: false, set: false
  };
}

export const isContainer = (item) => containerSpec(item) !== null;

/** The id an item says it is inside, whether or not that still means anything. */
export const insideId = (item) => String(flagsOf(item)[INSIDE_FLAG] ?? "");

/**
 * Where everything is: each item that is inside something, with what it is in.
 *
 * @param {Iterable<object>} items everything one holder has
 * @returns {Map<object, object>}
 */
export function placement(items) {
  const all = Array.from(items ?? []);
  const byId = new Map(all.filter((i) => idOf(i)).map((i) => [idOf(i), i]));
  const at = new Map();
  for (const item of all) {
    const holder = byId.get(insideId(item));
    if (holder && holder !== item && !item.system?.equipped && CARRIED_TYPES.includes(item.type) && isContainer(holder)) at.set(item, holder);
  }
  // A LOOP HOLDS NOTHING. The sheet never makes one; data written by hand can.
  for (const item of [...at.keys()]) {
    const seen = new Set([item]);
    for (let up = at.get(item); up; up = at.get(up)) {
      if (seen.has(up)) { at.delete(item); break; }
      seen.add(up);
    }
  }
  // STOWED BEFORE SACKS HAD NAMES.
  const old = all.filter((i) => i.system?.stowed && !i.system?.equipped && !at.has(i) && !itemStashCapacity(i));
  if (old.length) {
    const sacks = all.filter((i) => itemStashCapacity(i));
    const invested = sacks.filter((s) => s.system?.invested);
    const choices = invested.length ? invested : sacks;
    for (const item of old) {
      const sack = choices.find((s) => contentsWeight(s, at) + weightWithContents(item, at) <= itemStashCapacity(s)) ?? choices[0];
      if (sack && !holdsDeep(item, sack, at)) at.set(item, sack);
    }
  }
  return at;
}

/** What is directly in a container. */
export function contentsOf(container, at) {
  return [...at].filter(([, holder]) => holder === container).map(([item]) => item);
}

/** What is in a container, and in what is in it. */
export function allContentsOf(container, at) {
  return contentsOf(container, at).flatMap((item) => [item, ...allContentsOf(item, at)]);
}

const holdsDeep = (container, item, at) => allContentsOf(container, at).includes(item);

/** The weight of what is in a container. */
function contentsWeight(container, at) {
  return allContentsOf(container, at).reduce((sum, item) => sum + carriedWeightOf(item), 0);
}

const weightWithContents = (item, at) => carriedWeightOf(item) + contentsWeight(item, at);

/** The kind of thing this container counts the item as, or null. */
function kindIn(spec, item) {
  return spec.takes?.find((k) => k.types.includes(item?.type) && k.name.test(String(item?.name ?? ""))) ?? null;
}

/** How full a counting container is, 1 being full. */
function shareUsed(spec, container, at, except = null) {
  return contentsOf(container, at).filter((i) => i !== except)
    .reduce((sum, i) => sum + quantityOf(i) / (kindIn(spec, i)?.count ?? 1), 0);
}

/** "arrows", or "bullets or darts". */
const takesLabel = (spec) => spec.takes.map((k) => k.label).join(" or ");

/**
 * How many of an item will go into a container, and why no more.
 *
 * The containers this one is in must hold the weight as well: a pouch in a
 * full Sack takes nothing. A full Stash Sack around it is the same.
 *
 * @param {object} item
 * @param {object} container
 * @param {Iterable<object>} items everything the holder has
 * @returns {{can: boolean, fits: number, of: number, reason: string, hard: boolean}}
 *   `can` it all goes in; `hard` no GM's word changes it
 */
export function roomFor(item, container, items) {
  const of = quantityOf(item);
  const no = (reason, hard = true, fits = 0) => ({ can: false, fits, of, reason, hard });
  const spec = containerSpec(container);
  const name = String(item?.name ?? "That");
  if (!spec) return no(`${container?.name ?? "That"} does not hold things`);
  if (!CARRIED_TYPES.includes(item?.type)) return no(`${name} is not something to put away`);
  if (item.system?.natural || item.system?.unarmed) return no(`${name} is part of whoever has it`);
  if (item === container) return no(`${name} cannot go inside itself`);
  if (item.system?.equipped) return no(`${name} is in use: put it away or take it off first`);
  if (of < 1) return no(`there are no ${name} left`);
  const at = placement(items);
  if (holdsDeep(item, container, at)) return no(`${container.name} is inside ${name}`);
  const up = [container];
  for (let next = at.get(container); next; next = at.get(next)) up.push(next);
  if (up.some((c) => itemStashCapacity(c)) && [item, ...allContentsOf(item, at)].some((i) => itemStashCapacity(i))) {
    return no("a Stash Sack cannot go inside a Stash Sack");
  }
  if (spec.stash && !container.system?.invested) return no(`${container.name} is not invested`);

  if (spec.takes) {
    const fit = kindIn(spec, item);
    if (!fit) return no(`${container.name} holds ${takesLabel(spec)}`);
    const room = Math.max(0, Math.floor((1 - shareUsed(spec, container, at, item)) * fit.count + 1e-6));
    if (room < of) return no(room ? `${container.name} has room for ${room} more` : `${container.name} is full`, false, room);
  }
  // A CONTAINER GOES IN WHOLE, with what it holds; loose goods go in by the piece.
  const inner = contentsWeight(item, at);
  const each = carriedWeightOf(item) / of;
  let fits = of;
  let reason = "";
  for (const outer of up) {
    const limit = containerSpec(outer)?.lbs;
    if (limit === null || limit === undefined) continue;
    const already = [item, ...allContentsOf(item, at)];
    const used = allContentsOf(outer, at).filter((i) => !already.includes(i)).reduce((sum, i) => sum + carriedWeightOf(i), 0);
    const left = limit - used;
    const n = inner + each * of <= left + 1e-6 ? of : (inner || !each ? 0 : Math.max(0, Math.floor(left / each + 1e-6)));
    if (n < fits) {
      fits = n;
      reason = `${outer.name} has room for ${round(Math.max(0, left))} lb more, and ${of > 1 ? `${of} × ` : ""}${name} weigh${of > 1 ? "" : "s"} ${round(inner + each * of)} lb`;
    }
  }
  return fits < of ? no(reason, false, fits) : { can: true, fits: of, of, reason: "", hard: false };
}

/** The containers this item could be put in, fullest reason first left out: for the picker. */
export function containersFor(item, items) {
  const at = placement(items);
  return Array.from(items ?? []).filter((c) => isContainer(c) && c !== item && at.get(item) !== c)
    .map((c) => ({ container: c, room: roomFor(item, c, items) }))
    .filter(({ room }) => !room.hard);
}

/** The update that puts an item in a container. A Stash Sack's contents keep the older mark too. */
export function insideChanges(container) {
  return { [`flags.${SYSTEM_ID}.${INSIDE_FLAG}`]: idOf(container), "system.stowed": itemStashCapacity(container) > 0 };
}

/** The update that takes an item out of whatever it is in; empty if it is in nothing. */
export function leaveChanges(item) {
  const changes = {};
  if (item?.system?.stowed) changes["system.stowed"] = false;
  if (insideId(item)) changes[`flags.${SYSTEM_ID}.${INSIDE_FLAG}`] = "";
  return changes;
}

/**
 * The flags two rows are compared by when asked whether they are one stack.
 * Taken out of a container leaves an empty mark, which says the same as none;
 * a mark that names a container keeps the rows apart, so arrows bought do not
 * land in a quiver that has no room for them.
 */
export function flagsToCompare(flags) {
  const copy = JSON.parse(JSON.stringify(flags ?? {}));
  if (copy[SYSTEM_ID] && !copy[SYSTEM_ID][INSIDE_FLAG]) delete copy[SYSTEM_ID][INSIDE_FLAG];
  if (copy[SYSTEM_ID] && !Object.keys(copy[SYSTEM_ID]).length) delete copy[SYSTEM_ID];
  return copy;
}

/** Item data about to be created for somebody else: not in anything. Changes it in place. */
export function clearInside(data) {
  const own = data?.flags?.[SYSTEM_ID];
  if (own && INSIDE_FLAG in own) {
    delete own[INSIDE_FLAG];
    if (!Object.keys(own).length) delete data.flags[SYSTEM_ID];
  }
  return data;
}

/**
 * THE STASH SACKS' LOAD. Only what fits in an INVESTED sack is free; what is
 * over its capacity, and everything in a sack nobody has invested, is carried
 * (Graham's R22 of block 37). Each sack has its own limit.
 */
export function stashLoad(items) {
  const all = Array.from(items ?? []);
  const at = placement(all);
  let stowed = 0; let capacity = 0; let free = 0; let count = 0;
  for (const sack of all.filter((i) => itemStashCapacity(i))) {
    const weight = contentsWeight(sack, at);
    stowed += weight;
    count += allContentsOf(sack, at).length;
    if (!sack.system?.invested) continue;
    capacity += itemStashCapacity(sack);
    free += Math.min(weight, itemStashCapacity(sack));
  }
  // Marked stowed, with no sack at all: carried, and said to be.
  for (const item of all.filter((i) => i.system?.stowed && !i.system?.equipped && !at.has(i) && !itemStashCapacity(i))) {
    stowed += carriedWeightOf(item);
    count += 1;
  }
  return { stowed, capacity, free, count, over: Math.max(0, stowed - free) };
}

/**
 * THE CONTAINERS CARD: every container the holder has, each followed by the
 * ones inside it.
 *
 * @returns {object[]} rows with `depth`, `parentId`, `itemIds` directly inside
 *   (other containers not among them), `fill` in words, `pct`, `over`
 */
export function containerRows(items) {
  const all = Array.from(items ?? []);
  const at = placement(all);
  const rows = [];
  const add = (container, depth, parentId) => {
    const spec = containerSpec(container);
    const inside = contentsOf(container, at);
    const weight = contentsWeight(container, at);
    const count = allContentsOf(container, at).length;
    const row = {
      id: idOf(container), name: container.name, img: container.img, depth, parentId,
      quantity: quantityOf(container), equipped: Boolean(container.system?.equipped),
      stash: spec.stash, invested: Boolean(container.system?.invested),
      itemIds: inside.filter((i) => !isContainer(i)).map(idOf),
      count,
      countLabel: !count ? "Empty" : count === 1 ? "1 thing" : `${count} things`,
      totalWeight: round(carriedWeightOf(container) + (spec.stash && container.system?.invested ? Math.max(0, weight - spec.lbs) : weight))
    };
    if (spec.takes) {
      const held = spec.takes.map((k) => ({ k, n: inside.filter((i) => kindIn(spec, i) === k).reduce((sum, i) => sum + quantityOf(i), 0) })).filter((h) => h.n);
      const used = shareUsed(spec, container, at);
      row.fill = held.length === 1 ? `${held[0].n} of ${held[0].k.count} ${held[0].k.label}`
        : held.length ? held.map((h) => `${h.n} ${h.k.label}`).join(", ") : `holds ${spec.takes.map((k) => `${k.count} ${k.label}`).join(" or ")}`;
      row.pct = Math.min(100, Math.round(used * 100));
      row.over = used > 1 + 1e-6;
    } else {
      row.fill = spec.lbs === null ? `${round(weight)} lb` : `${round(weight)} of ${spec.lbs.toLocaleString("en-GB")} lb`;
      row.pct = spec.lbs === null ? null : Math.min(100, Math.round((weight / spec.lbs) * 100));
      row.over = spec.lbs !== null && weight > spec.lbs + 1e-6;
    }
    rows.push(row);
    for (const inner of inside.filter(isContainer)) add(inner, depth + 1, row.id);
  };
  for (const container of all.filter((i) => isContainer(i) && !at.has(i))) add(container, 0, "");
  return rows;
}
