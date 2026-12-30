#!/usr/bin/env node
/**
 * verify-fixes-3721-132 — R-0210: sheaths, amounts, books and sourcebook containers. Graham, 30 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";
import * as containers from "../module/containers.mjs";
import { registerContainer } from "../module/container-registry.mjs";
import { sheathedWeapons } from "../module/combat/sheathed.mjs";

const C = { ...containers, registerContainer };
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
const can = (item, box, all) => { const r = C.roomFor(item, box, all); return [r.can, r.fits, r.hard]; };

const dagger = (inside) => it("Dagger", "weapon", { size: "tiny", weight: 1, group: "knife" }, inside);
const sword = (inside) => it("Longsword", "weapon", { size: "medium", weight: 4, group: "sword" }, inside);
const poison = (quantity = 1, inside = "") => it("Arsenic", "consumable", { quantity, traits: "Alchemical Consumable Ingested Poison" }, inside);
const potion = (weight = 1) => it("Potion of Cure I", "consumable", { weight, traits: "Consumable Healing" });

/* A — sheaths, the ring and the scabbard */
{
  const s = gear("Wrist Sheath"); const d = dagger(s);
  eq("A1 one Tiny item: a dagger, not a longsword, not a second", [can(dagger(), s, [s]), can(sword(), s, [s]), can(dagger(), s, [s, d])], [[true, 1, false], [false, 0, false], [false, 0, false]]);
  ok("A2 the wrong kind is told apart from a full one", C.roomFor(sword(), s, [s]).unfit === true && !C.roomFor(dagger(), s, [s, d]).unfit);
  const r = gear("Ring, Poison");
  eq("A3 Ring, Poison takes one dose of poison", [can(poison(3), r, [r]), can(potion(), r, [r])[1]], [[false, 1, false], 0]);
  const p = it("Parrying Scabbard", "shield"); const l = sword(p);
  eq("A4 the scabbard is a shield, and takes one weapon", [C.isContainer(p), can(sword(), p, [p])[0], can(sword(), p, [p, l])[0], can(gear("Rope"), p, [p])[0], C.isContainer(it("Buckler", "shield"))], [true, true, false, false, false]);
  const chest = gear("Chest, Large"); const s2 = gear("Wrist Sheath", 1, chest);
  eq("A5 in a sheath is sheathed; in a chest, or in a sheath in a chest, is not", [[s, d], [p, l], [chest, sword(chest)], [chest, s2, dagger(s2)]].map((x) => sheathedWeapons(x).length), [1, 1, 0, 0]);
  eq("A6 only the spring sheath is free to draw from", ["Wrist Sheath (Spring)", "Wrist Sheath", "Sack"].map((x) => C.isQuick(gear(x))), [true, false, false]);
  eq("A7 the card says one of one", C.containerRows([s, d])[0].fill, "1 of 1 Tiny item");
  eq("A8 a GM's odd item in it is counted, not lost", [C.containerRows([s, sword(s)])[0].fill, C.containerRows([s, sword(s)])[0].countLabel], ["1 inside", "1 thing"]);
  const g = it("Wrist Sheath (Spring)", "gear", {}, "", { holds: { lbs: 5 } });
  eq("A9 a GM's weight leaves it a sheath", [C.containerSpec(g).lbs, C.isQuick(g), C.containerSpec(g).takes], [5, true, null]);
}
/* B — size */
{
  const boxes = ["tiny", "small", "medium", "large"].map((size) => { C.registerContainer(`Box ${size}`, { lbs: null, only: { label: size, size } }); return gear(`Box ${size}`); });
  const rank = (item) => boxes.findIndex((b) => C.roomFor(item, b, [b]).can);
  eq("B1 a printed letter, a weapon's word, or the weight", [it("a", "gear", { itemSize: "L", weight: 1 }), it("b", "weapon", { size: "small", weight: 9 }), it("c", "gear", { itemSize: "medium", weight: 1 }), potion(), it("e", "consumable", { weight: 3 }), it("f", "armour", { weight: 1 })].map(rank), [3, 1, 0, 0, 1, 2]);
}
/* C — amounts */
{
  const w = it("Pouch, Coin", "gear", {}, "", { holds: { amount: 34 } }); const at = (x) => { const a = C.containerSpec(x).amount; return [a.value, a.max, a.label]; };
  eq("C1 34 of 50 coins; two pouches take 100", [at(w), at(gear("Pouch, Coin", 0, "", { quantity: 2 }))], [[34, 50, "coins"], [0, 100, "coins"]]);
  eq("C2 a Component Pouch counts its own uses", [at(gear("Component Pouch", 2, "", { uses: { value: 88, max: 100 } })), C.amountChanges(gear("Component Pouch", 2, "", { uses: { value: 88, max: 100 } }), 60)], [[88, 100, "components"], { "system.uses.value": 60 }]);
  eq("C3 a whole step, between nothing and full", [80, -3, "x", 12.4].map((v) => C.amountChanges(w, v)["flags.trg-prime.holds.amount"]).concat(C.amountChanges(gear("Jar/Jug"), 1.4)["flags.trg-prime.holds.amount"]), [50, 0, 0, 12, 1.5]);
  eq("C4 nothing goes in one, and the card has its number", [can(poison(), w, [w]), C.containerRows([w])[0].amount.value, C.containerRows([w])[0].pct], [[false, 0, true], 34, 68]);
}
/* C5 */ eq("C5 one day, two days", [gear("Waterskin"), gear("Waterskin", 0, "", { quantity: 2 })].map((x) => C.containerSpec(x).amount.label), ["day of water", "days of water"]);
/* D — a sourcebook's */
{
  ok("D1 one that says nothing is refused", !C.registerContainer("", { lbs: 1 }) && !C.registerContainer("Bag", {}) && !C.registerContainer("Bag", null) && !C.isContainer(gear("Bag")));
  C.registerContainer("False-Bottom Satchel", { lbs: 2, only: { label: "Tiny items", size: "tiny" } });
  C.registerContainer("Camel Pouch", { takes: [{ label: "Small item that is not a weapon", count: 1, types: ["gear", "consumable"], size: "small" }], quick: true });
  const f = gear("False-bottom satchel"); const c = gear("Camel Pouch");
  eq("D2 a weight of Tiny items, by name in any case", [can(dagger(), f, [f])[0], can(gear("Lute", 1, "", { itemSize: "M" }), f, [f]), can(it("Coins", "gear", { quantity: 5, weight: 1, itemSize: "T" }), f, [f])], [true, [false, 0, false], [false, 2, false]]);
  eq("D3 one small thing that is not a weapon, free to draw", [can(potion(), c, [c])[0], can(dagger(), c, [c])[0], C.isQuick(c)], [true, false, true]);
  ok("D5 the list of them imports nothing, so no circle can form", !/^import /m.test(read("module", "container-registry.mjs")) && !/from "\.\/containers\.mjs"/.test(read("module", "module-api.mjs")));
  ok("D4 the module API has it", /registerContainer: \(name, spec, moduleId\) => registerContainer\(name, spec, moduleId\)/.test(read("module", "module-api-workflow.mjs")));
}
/* E — weights, and the sheet */
{
  eq("E1 the suggested weights", ["Backpack", "Saddlebags"].map((x) => C.containerSpec(gear(x)).lbs), [50, 80]);
  const held = read("module", "combat", "held-change-workflow.mjs"); const hbs = read("templates", "actor", "actor-sheet.hbs");
  ok("E2 a free draw comes before the Interact and the GM's question", held.indexOf("isQuick(from)") > 0 && held.indexOf("isQuick(from)") < held.indexOf("A GM'S CORRECTION"));
  ok("E3 the number box has no name for the sheet's own save", /<input type="number" data-container-amount="\{\{box\.id\}\}"/.test(hbs) && !/data-container-amount[^>]* name=/.test(hbs) && /wireAmounts\(this\.element, this\.actor\)/.test(read("module", "sheets", "actor-sheet.mjs")));
  ok("E4 a book's row says what is written in it", /data-tooltip="\{\{item\.bookTip\}\}">\{\{item\.bookLine\}\}/.test(hbs));
}
{
  const v = (s) => String(s).split(".").reduce((m, x) => m * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.132 or later", v(sys.version) >= v("3.721.132") && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0210/.test(read("Reports", "release-notes-3.721.132.md")) && /## R-0210/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.132/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-132: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-132: ${checks} checks — all green.`);
