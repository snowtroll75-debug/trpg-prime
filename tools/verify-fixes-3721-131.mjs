#!/usr/bin/env node
/**
 * verify-fixes-3721-131 — R-0209: containers hold things. Graham, 30 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";
import * as C from "../module/containers.mjs";
import { goesWith, itemSteps, payloadFor, runSteps } from "../module/party-transfers.mjs";
import { findMergeTarget } from "../module/party.mjs";
import { findStackTarget } from "../module/item-stacking.mjs";
import { sheathedWeapons } from "../module/combat/sheathed.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };

let n = 0;
const it = (name, type, system = {}, inside = "", flags = {}) => {
  n += 1;
  return { id: `i${n}`, name, type, system: { quantity: 1, weight: 0, equipped: false, ...system }, flags: { "trg-prime": { ...flags, ...(inside ? { inside: inside.id } : {}) } }, toObject() { const { toObject, ...rest } = this; return JSON.parse(JSON.stringify({ ...rest, _id: this.id })); } };
};
const gear = (name, weight = 0, inside = "", system = {}) => it(name, "gear", { weight, ...system }, inside);
const stash = (cap, invested = true) => it("Never-Ending Stash Sack", "gear", { weight: 15, invested }, "", { container: { capacityLbs: cap } });
const arrows = (quantity, inside = "") => it("Arrows (20)", "ammunition", { quantity, weight: 3, batchSize: 20 }, inside);
const can = (item, box, all) => { const r = C.roomFor(item, box, all); return [r.can, r.fits, r.hard]; };

/* A — what is a container, and what it holds */
{
  const names = ["Backpack", "Saddlebags", "Sack", "Chest, Small", "Chest, Large", "Quiver", "Crossbow Bolt case", "Pouch, Ammo"];
  ok("A1 the core's eight ordinary containers", names.every((name) => C.isContainer(gear(name))) && !C.isContainer(gear("Rope, Hemp")) && !C.isContainer(it("Sack", "weapon")));
  eq("A2 the printed weights; two Sacks hold twice as much", [C.containerSpec(gear("Sack")).lbs, C.containerSpec(gear("Chest, Large")).lbs, C.containerSpec(gear("Backpack")).lbs, C.containerSpec(gear("Sack", 0, "", { quantity: 2 })).lbs], [25, 300, 50, 50]);
  const limited = it("Backpack", "gear", {}, "", { holds: { lbs: 40 } });
  const box = it("Dwarven Strongbox", "gear", {}, "", { holds: { lbs: 60 } });
  eq("A3 a GM's figure limits a Backpack, and makes a container of other gear", [C.containerSpec(limited).lbs, C.containerSpec(box).lbs], [40, 60]);
  eq("A4 a blank or zero figure is no figure", [C.containerSpec(it("Backpack", "gear", {}, "", { holds: { lbs: null } })).lbs, C.isContainer(it("Rope", "gear", {}, "", { holds: { lbs: 0 } }))], [50, false]);
}
/* B — where things are */
{
  const sack = gear("Sack"); const rope = gear("Rope", 5, sack);
  eq("B1 an item is in what it names", C.placement([sack, rope]).get(rope)?.name, "Sack");
  eq("B2 it is loose if that is gone, or it is in use", [C.placement([rope]).size, C.placement([sack, gear("Torch", 1, sack, { equipped: true })]).size], [0, 0]);
  const a = gear("Sack"); const b = gear("Sack", 0, a); a.flags["trg-prime"].inside = b.id;
  ok("B3 a loop is broken, not followed", C.placement([a, b]).size <= 1);
  const s1 = stash(50); const s2 = stash(50); const old = [30, 30].map((w) => gear("Crate", w, "", { stowed: true }));
  eq("B4 what was stowed before goes in the invested sack that has room", old.map((i) => C.placement([s1, s2, ...old]).get(i)?.id), [s1.id, s2.id]);
}
/* C — what fits */
{
  const sack = gear("Sack"); const heavy = gear("Anvil", 30); const rope = gear("Rope", 20, sack);
  eq("C1 a Sack holds 25 lb", [can(gear("Crate", 25), sack, [sack]), can(heavy, sack, [sack, heavy])], [[true, 1, false], [false, 0, false]]);
  const torches = gear("Torch", 1, "", { quantity: 8 });
  eq("C2 as much of a stack as will go", can(torches, sack, [sack, rope, torches]), [false, 5, false]);
  const quiver = gear("Quiver"); const in14 = arrows(14, quiver); const more = arrows(20);
  eq("C3 a Quiver holds 20 arrows, and only arrows", [can(more, quiver, [quiver, in14, more]), can(gear("Rope", 1), quiver, [quiver])], [[false, 6, false], [false, 0, true]]);
  const pouch = gear("Pouch, Ammo"); const ten = it("Sling Bullets (20)", "ammunition", { quantity: 10 }, pouch); const darts = it("Dart", "weapon", { quantity: 40 });
  eq("C4 20 bullets or 50 darts: ten bullets leave room for 25 darts", can(darts, pouch, [pouch, ten, darts]), [false, 25, false]);
  const pack = gear("Backpack", 3); const inner = gear("Sack", 1, pack);
  const inside = gear("Rope", 5, inner);
  eq("C5 a container cannot go in itself, or in what is in it", [can(pack, pack, [pack, inner]), can(pack, inner, [pack, inner])], [[false, 0, true], [false, 0, true]]);
  const chest = gear("Chest, Small"); const full = gear("Sack", 1, chest); const lead = gear("Lead", 90, chest);
  eq("C6 the container around it must hold the weight too", can(gear("Rock", 15), full, [chest, full, lead]), [false, 0, false]);
  eq("C7 a container goes in with the weight of what it holds, whole or not at all", can(pack, gear("Sack"), [pack, inner, inside, gear("Anvil", 20, pack)]), [false, 0, false]);
  const s = stash(200); const t = stash(50); const holder = gear("Backpack"); t.flags["trg-prime"].inside = holder.id;
  eq("C8 no Stash Sack in a Stash Sack, however deep; one in a Backpack is allowed", [can(t, s, [s, t])[2], can(holder, s, [s, t, holder])[2], can(s, holder, [s, holder])[0]], [true, true, true]);
  eq("C9 an uninvested Stash Sack, a thing in use and a natural weapon are refused", [can(rope, stash(50, false), [rope])[2], can(gear("Torch", 1, "", { equipped: true }), sack, [sack])[2], can(it("Bite", "weapon", { natural: true }), sack, [sack])[2]], [true, true, true]);
  eq("C10 moving something about in the container it is in does not count it twice", can(rope, sack, [sack, rope]), [true, 1, false]);
}
/* D — weight */
{
  const s = stash(50); const pack = gear("Backpack", 3); const o = { free: 0 };
  s.flags["trg-prime"].container.capacityLbs = 50;
  const inPack = gear("Crate", 40, pack); const inSack = gear("Crate", 30, s); const box = gear("Sack", 1, s); const deep = gear("Lead", 9, box);
  eq("D1 only a Stash Sack frees weight, and what is in a bag in it", C.stashLoad([s, pack, inPack, inSack, box, deep]).free, 40);
  const t = stash(50); const big = gear("Anvil", 70, s);
  eq("D2 each sack has its own limit", [C.stashLoad([s, t, big]).free, C.stashLoad([s, t, big]).over, C.stashLoad([s, t, big]).capacity], [50, 20, 100]);
  s.system.invested = false;
  eq("D3 and frees nothing until invested", [C.stashLoad([s, inSack]).free, C.stashLoad([s, inSack]).over], [o.free, 30]);
}
/* E — the card */
{
  const pack = gear("Backpack", 3); const quiver = gear("Quiver", 1, pack); const a = arrows(14, quiver); const rope = gear("Rope", 5, pack);
  const rows = C.containerRows([pack, quiver, a, rope]);
  eq("E1 a container is followed by those in it", rows.map((r) => [r.name, r.depth, r.count, r.fill, r.pct, r.totalWeight]), [["Backpack", 0, 3, "8.1 of 50 lb", 16, 11.1], ["Quiver", 1, 1, "14 of 20 arrows", 70, 3.1]]);
  eq("E1b and says how many things are in it", rows.map((r) => r.countLabel), ["3 things", "1 thing"]);
  eq("E2 what is directly inside, containers apart", rows.map((r) => r.itemIds), [[rope.id], [a.id]]);
  const sack = gear("Sack"); eq("E3 one with too much in it is marked", C.containerRows([sack, gear("Anvil", 30, sack)]).map((r) => [r.over, r.fill]), [[true, "30 of 25 lb"]]);
}
/* F — stacks, and drawing */
{
  const quiver = gear("Quiver"); const held = arrows(14, quiver); const loose = arrows(5); const bought = payloadFor(arrows(20), 20);
  eq("F1 arrows bought do not join those in a quiver, but join loose ones", [findStackTarget([held], bought) ?? null, findStackTarget([held, loose], bought)?.id, findMergeTarget([held], bought), findMergeTarget([held, loose], bought)?.id], [null, loose.id, null, loose.id]);
  const out = arrows(5); out.flags["trg-prime"].inside = "";
  ok("F2 one taken out of a container is like any other", findStackTarget([out], bought)?.id === out.id);
  eq("F3 what is taken out loses both marks", C.leaveChanges(it("Sword", "weapon", { stowed: true }, quiver)), { "system.stowed": false, "flags.trg-prime.inside": "" });
  eq("F4 and nothing is written for something loose", C.leaveChanges(it("Sword", "weapon")), {});
  const chest = gear("Chest, Large"); const sword = it("Sword", "weapon", { group: "sword" }, chest);
  eq("F5 a sword in a chest is not sheathed", [sheathedWeapons([chest, sword]).length, sheathedWeapons([sword]).length], [0, 1]);
}
/* G — a container changes hands with what is in it */
{
  const actor = (name, items) => {
    const map = new Map(items.map((i) => [i.id, i]));
    const list = { get: (id) => map.get(id), [Symbol.iterator]: () => map.values() };
    return { name, items: list, fail: false,
      async createEmbeddedDocuments(_t, data) { return data.map((x) => { const doc = { ...x, id: x._id ?? `n${n += 1}` }; map.set(doc.id, doc); return doc; }); },
      async deleteEmbeddedDocuments(_t, ids) { if (this.fail) throw new Error("no"); for (const id of ids) map.delete(id); },
      async updateEmbeddedDocuments() {} };
  };
  const pack = gear("Backpack", 3); const quiver = gear("Quiver", 1, pack); const a = arrows(14, quiver); const rope = gear("Rope", 5);
  const from = actor("A", [pack, quiver, a, rope]); const to = actor("B", []);
  eq("G1 everything in it, however deep, and nothing else", goesWith(pack, from, 1).map((i) => i.name), ["Quiver", "Arrows (20)"]);
  const move = () => itemSteps({ item: pack, holder: from, receiver: to, take: 1, payload: payloadFor(pack, 1) });
  from.fail = true; const failed = await runSteps(move());
  eq("G2 a move that fails leaves the receiver as it was", [failed.ok, [...to.items].length, [...from.items].length], [false, 0, 4]);
  from.fail = false; const done = await runSteps(move());
  const there = [...to.items]; const at = C.placement(there);
  eq("G3 it arrives with the quiver in the backpack and the arrows in the quiver", [done.ok, there.map((i) => [i.name, at.get(i)?.name ?? ""]), [...from.items].map((i) => i.name)], [true, [["Backpack", ""], ["Quiver", "Backpack"], ["Arrows (20)", "Quiver"]], ["Rope"]]);
  const two = gear("Sack", 1, "", { quantity: 2 }); const inTwo = gear("Rope", 5, two);
  eq("G4 one of two Sacks goes empty", goesWith(two, { items: [two, inTwo] }, 1).length, 0);
  ok("G5 a thing taken on its own arrives loose", !C.insideId(payloadFor(quiver, 1)));
}
/* H — the sheet */
{
  const sheet = read("module", "sheets", "actor-sheet.mjs"); const hbs = read("templates", "actor", "actor-sheet.hbs");
  ok("H1 the rows are moved before the drag and the search look for them", sheet.indexOf("nestContents(this.element") > 0 && sheet.indexOf("nestContents(this.element") < sheet.indexOf("markDraggable(this.element") && sheet.indexOf("nestContents(this.element") < sheet.indexOf("wireSheetSearch(this.element"));
  ok("H2 every container's card row can be dropped on, folded, and holds a place for its things", /data-container-id="\{\{box\.id\}\}"/.test(hbs) && /data-action="toggleContainer"/.test(hbs) && /<div class="container-body"><\/div>/.test(hbs) && /toggleContainer: TRGActorSheet\.toggleContainer/.test(sheet));
  ok("H3 deleting one asks about its contents first", /if \(await deleteContainer\(this\.actor, item\)\) return;/.test(sheet));
  ok("H4 only a GM may set what it holds", /name="flags\.trg-prime\.holds\.lbs"[^>]*\{\{#unless holds\.isGM\}\} disabled/.test(read("templates", "item", "item-sheet.hbs")));
}
{
  const v = (s) => String(s).split(".").reduce((m, x) => m * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.131 or later, in both places", v(sys.version) >= v("3.721.131") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0209/.test(read("Reports", "release-notes-3.721.131.md")) && /## R-0209/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.131/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-131: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-131: ${checks} checks — all green.`);
