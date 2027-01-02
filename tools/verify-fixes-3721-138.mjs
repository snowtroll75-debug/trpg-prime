#!/usr/bin/env node
/** verify-fixes-3721-138 — R-0216: runes bought on their own. */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";
let checks = 0; const failures = [];
const ok = (label, x) => { checks += 1; if (!x) failures.push(label); };
const equal = (label, a, b) => ok(`${label}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`, JSON.stringify(a) === JSON.stringify(b));
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");
const warned = [];
globalThis.foundry = { applications: { api: { DialogV2: class {} }, ux: {} }, utils: {} };
globalThis.ui = { notifications: { warn: (t) => { warned.push(t); return null; }, info() {}, error() {} } };
globalThis.game = { packs: new Map(), user: {} };
globalThis.Hooks = { on() {}, once() {} };

const rp = await import("../module/rune-purchase.mjs");
const wf = await import("../module/rune-purchase-workflow.mjs");
const { runesFor } = await import("../module/rune-catalogue.mjs");
const tw = await import("../module/rune-transfer-workflow.mjs");
const { transferSources } = await import("../module/rune-transfer.mjs");

/* A: what a rune costs */
const spells = [{ name: "Fireball", ppCost: 6 }];
const of = (kind, key, tier = 1, parameter = "") => { const r = rp.looseRune(kind, { key, tier, parameter }, spells); return [r.text, r.price, r.level, r.problems.length]; };
equal("A1 the printed price and level, and nothing for the Potency it will need", [of("weapon", "flaming"), of("weapon", "flaming", 3)], [["Flaming I", 900, 5, 0], ["Flaming III", 40000, 15, 0]]);
equal("A2 Potency by what it is for", ["weapon", "armour", "shield"].map((k) => of(k, "potency")), [["Potency I", 200, 2, 0], ["Potency I", 250, 2, 0], ["Potency I", 550, 4, 0]]);
equal("A3 a choice left open stops the sale", [of("armour", "energyResistance")[3], of("armour", "energyResistance", 2, "fire")[3], of("armour", "energyResistance", 2, "fire, cold")[3], of("weapon", "bane")[3], of("weapon", "bane", 1, "elves")[3], of("weapon", "spellEffect")[3], of("weapon", "nonsense")[3]].map(Boolean), [true, true, false, true, false, true, true]);
equal("A4 Spell Effect from its spell and how often", of("weapon", "spellEffect", 1, "Fireball, 1/day"), ["Spell Effect (Fireball, 1/day)", 1800, 7, 0]);
let wrong = [];
for (const kind of Object.keys(rp.RUNE_KINDS)) for (const r of runesFor(kind)) for (const t of r.tiers) {
  if (r.spell) continue;
  const parameter = r.parameter?.perTier ? r.parameter.choices.slice(0, t.numeral).join(", ") : r.parameter ? (r.parameter.choices[0] ?? "elves") : "";
  const got = rp.looseRune(kind, { key: r.key, tier: t.numeral, parameter }, spells);
  if (got.price !== t.price || got.level !== t.level || got.problems.length || !got.text) wrong.push(`${kind} ${r.name} ${t.tier}`);
}
equal("A5 every rune of every kind can be bought at its own price and level", wrong, []);

/* B: the stones */
const stone = (id, o = {}) => ({ id, type: "gear", name: "Runestone", system: { quantity: 1, price: 80, itemLevel: 1, runes: "", ...o.system }, flags: { "trg-prime": { runestone: true, ...o.flags } },
  toObject() { return structuredClone({ _id: id, name: this.name, type: this.type, system: this.system, flags: this.flags }); },
  async update(c) { for (const [k, v] of Object.entries(c)) { const p = k.split("."); let t = this; for (const x of p.slice(0, -1)) t = t[x] ??= {}; t[p.at(-1)] = v; } } });
const empty = stone("e"); const full = stone("f", { system: { runes: "Flaming I" } }); const cracked = stone("c", { flags: { runestoneCracked: true } });
equal("B1 only an empty, whole stone can take one", rp.emptyRunestones([empty, full, cracked, { id: "s", type: "weapon", name: "Sword", system: {} }]).map((i) => i.id), ["e"]);
const etched = rp.etchedStone(empty.system, "weapon", rp.looseRune("weapon", { key: "flaming", tier: 1 }));
equal("B2 it is worth the two together, at the higher level", [etched.runes, etched.price, etched.itemLevel, etched.stored], ["Flaming I", 980, 5, { kind: "weapon", entry: "Flaming I", price: 900, level: 1 }]);
const bought = stone("b", { system: { runes: "Flaming I", price: 980, itemLevel: 5 }, flags: { storedRune: etched.stored } });
ok("B3 and stays so while the rune is there", rp.emptiedStone(bought, "Flaming I") === null);
ok("B4 a stone nobody bought a rune for is left alone", rp.emptiedStone(full, "") === null);
equal("B5 and goes back when it leaves", rp.emptiedStone(bought, ""), { price: 80, itemLevel: 1 });

/* C: paying */
const buyer = (gp, items = []) => { const a = { name: "B", system: { currency: { gp } }, items, async update(c) { this.system.currency = c["system.currency"]; }, async createEmbeddedDocuments(t, d) { this.made = d[0]; return d; } }; return a; };
const packStone = stone("p"); packStone.uuid = "x";
const flaming = rp.looseRune("weapon", { key: "flaming", tier: 1 });
const purse = (a) => { const c = a.system.currency; return (c.mp ?? 0) * 100 + (c.pp ?? 0) * 10 + (c.gp ?? 0); };
let a = buyer(1000);
await wf.deliverRune(a, { action: "buy", rune: flaming, total: 980, kind: "weapon" }, packStone);
equal("C1 a new stone: the money taken, the rune on it", [purse(a), a.made?.system.runes, a.made?.system.price, a.made?.flags["trg-prime"].storedRune.kind], [20, "Flaming I", 980, "weapon"]);
a = buyer(900);
ok("C2 too little money: nothing made, nothing taken", await wf.deliverRune(a, { action: "buy", rune: flaming, total: 980, kind: "weapon" }, packStone) === null && !a.made && purse(a) === 900);
let own = stone("o"); a = buyer(900, [own]);
await wf.deliverRune(a, { action: "buy", rune: flaming, total: 900, kind: "weapon", stoneId: "o" }, packStone);
equal("C3 one's own empty stone is used, and costs nothing more", [purse(a), own.system.runes, own.system.price, Boolean(a.made)], [0, "Flaming I", 980, false]);
own = stone("o", { system: { quantity: 3 } }); a = buyer(900, [own]);
await wf.deliverRune(a, { action: "add", rune: flaming, total: 900, kind: "weapon", stoneId: "o" }, packStone);
equal("C4 one stone of a stack; Add takes no money", [own.system.quantity, own.system.runes, a.made?.system.quantity, a.made?.system.runes, purse(a)], [2, "", 1, "Flaming I", 900]);
own = stone("o", { system: { runes: "Frost I" } }); a = buyer(900, [own]);
ok("C5 a stone filled meanwhile is not written over", await wf.deliverRune(a, { action: "buy", rune: flaming, total: 900, kind: "weapon", stoneId: "o" }, packStone) === null && own.system.runes === "Frost I" && purse(a) === 900);

/* D: where it may go */
const sword = { type: "weapon", name: "Sword", system: { runes: "" } }; const mail = { type: "armour", name: "Mail", system: { runes: "" } }; const shield = { type: "shield", name: "Shield", system: { runes: "" } };
const potency = (kind) => stone("x", { system: { runes: "Potency I" }, flags: { storedRune: { kind, entry: "Potency I" } } });
ok("D1 a weapon rune goes on no armour", !rp.runeMisfit(bought, "Flaming I", sword) && rp.runeMisfit(bought, "Flaming I", mail) && rp.runeMisfit(bought, "Flaming I", shield));
ok("D2 a Potency goes only on the kind it was made for", !rp.runeMisfit(potency("weapon"), "Potency I", sword) && rp.runeMisfit(potency("weapon"), "Potency I", shield) && rp.runeMisfit(mail, "Potency I", shield) && !rp.runeMisfit(potency("shield"), "Potency I", shield));
ok("D3 one that costs the same on armour and shields goes on either; the GM's own, and another stone, anywhere", !rp.runeMisfit(stone("x", { flags: { storedRune: { kind: "armour", entry: "Dreadcarve I" } } }), "Dreadcarve I", shield) && !rp.runeMisfit(full, "Homebrew I", mail) && !rp.runeMisfit(sword, "Flaming I", empty));
equal("D4 a second Potency destroys the first, and leaves the rest", rp.inscribeRune({ system: { runes: "Potency I, Flaming I, Bane (elves, dwarves)" } }, "Potency II"), { field: "Flaming I, Bane (elves, dwarves), Potency II", destroyed: ["Potency I"] });
equal("D5 a specific item keeps its printed spells", rp.inscribeRune({ system: { runes: "Spell Effect (Light, 1/day)" }, flags: { "trg-prime": { specificItem: true } } }, "Spell Effect (Haste, 1/day)").destroyed, []);

equal("D6 a rune on ammunition stays there; one on a weapon or a stone may move", transferSources([{ type: "ammunition", name: "Arrows", system: { runes: "Potency I" } }, { type: "weapon", name: "Sword", system: { runes: "Potency I" } }, full]).map((s) => s.item.name), ["Sword", "Runestone"]);

/* E: wired */
const held = stone("h", { system: { runes: "Potency II" }, flags: { storedRune: { kind: "weapon", entry: "Potency II", price: 1400, level: 1 } } });
const blade = Object.assign(stone("w"), { type: "weapon", name: "Blade", flags: {}, system: { runes: "Potency I" } });
const owner = { items: { get: (id) => ({ h: held, w: blade })[id] } };
const out = await tw.applyRuneTransfer(owner, "success", { sourceId: "h", targetId: "w", entry: "Potency II", sourceName: "Runestone", targetName: "Blade", kind: "runestone" });
ok("E1 Transfer Runes: the new Potency alone, and the card says so", blade.system.runes === "Potency II" && held.system.runes === "" && out.lines.some((l) => /Potency I, which was on it, is destroyed/.test(l)));
foundry.applications.api.DialogV2 = { wait: async (o) => (foundry.shown = o.content) && ({ rune: "h::Potency II", target: "m", timeKey: "tenMinutes" }) };
held.system.runes = "Potency II"; mail.id = "m";
const list = [held, mail]; list.get = (id) => list.find((i) => i.id === id);
ok("E2 and refuses the wrong item before the roll", await tw.promptRuneTransfer({ name: "B", items: list }) === null && /made for a weapon/.test(warned.at(-1) ?? ""));
ok("E5 the list says what each stone's rune is for", /Potency II — Runestone, for a weapon</.test(foundry.shown));
const doc = read("module", "documents", "item.mjs"); const as = read("module", "sheets", "actor-sheet.mjs"); const hbs = read("templates", "actor", "actor-sheet.hbs");
ok("E3 the stone is set back as its rune leaves", /const emptied = emptiedStone\(this, changed\.system\.runes\);\n {6}if \(emptied\) \{/.test(doc));
ok("E4 the buttons", /data-action="buyRune" data-kind="weapon"/.test(hbs) && /data-action="buyRune" data-kind="armour"/.test(hbs) && /buyRune: TRGActorSheet\.buyRune,/.test(as));

const v = (s) => String(s).split(".").reduce((m, x) => m * 1000 + Number(x), 0);
const sys = JSON.parse(read("system.json"));
ok("Z1 3.721.138 or later", v(sys.version) >= v("3.721.138") && JSON.parse(read("package.json")).version === sys.version);
ok("Z2 the notes and the log", /R-0216/.test(read("Reports", "release-notes-3.721.138.md")) && /## R-0216/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.138/.test(read("CHANGELOG.md")));
if (failures.length) { console.log(`verify-fixes-3721-138: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-138: ${checks} checks — all green.`);
