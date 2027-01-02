#!/usr/bin/env node
/** verify-fixes-3721-137 — R-0215: the Custom Spellbook. */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";
let checks = 0; const failures = [];
const ok = (label, x) => { checks += 1; if (!x) failures.push(label); };
const equal = (label, a, b) => ok(`${label}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`, JSON.stringify(a) === JSON.stringify(b));
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");

/* Stub Foundry: what the windows ask of it, with the answers set per check. */
const warned = []; const cards = []; let approve = true; let windowAnswer = null; let windows = 0; let shown = "";
const library = new Map();
const spell = (id, name, tradition, ppCost, extra = {}) => ({ _id: id, id, uuid: `Compendium.trg-prime.spells.Item.${id}`, name, type: "spell", pack: "trg-prime.spells", img: "x.webp", system: { tradition, ppCost, ...extra }, flags: {}, toObject() { return { _id: id, name, type: "spell", system: { ...this.system }, flags: {}, _stats: {} }; } });
for (const s of [
  spell("s1", "Magic Missile", "arcane", 2), spell("s2", "Entangle", "verdant", 2), spell("s3", "Fireball", "arcane, verdant", 6),
  spell("s4", "Daze", "arcane", 0), spell("s5", "Sickly Ray", "arcane", 1, { specialist: true }), spell("s6", "Bless", "divinity", 2),
  spell("s7", "Any", "", 2)
]) library.set(s._id, s);
const pack = { metadata: { packageName: "trg-prime", name: "spells", type: "Item" }, collection: "trg-prime.spells", index: new Map([...library]), getDocument: async (id) => library.get(id) ?? null, getIndex: async () => new Map([...library]) };
class V2 { static async wait(o) { windows += 1; shown = o.content; return windowAnswer; } static async confirm() { return approve; } }
globalThis.foundry = { applications: { api: { DialogV2: V2, ApplicationV2: class {}, HandlebarsApplicationMixin: (c) => c }, ux: {} }, utils: { deepClone: structuredClone, escapeHTML: String, randomID: () => "r" } };
globalThis.ui = { notifications: { warn: (t) => { warned.push(t); return null; }, info() {} } };
globalThis.game = { user: { isGM: true, name: "GM" }, users: { activeGM: null }, packs: new Map([["trg-prime.spells", pack]]), modules: new Map(), settings: { get: () => null } };
globalThis.ChatMessage = { getSpeaker: () => ({}), create: async (d) => cards.push(d) };
const hooked = {};
globalThis.Hooks = { on(k, f) { hooked[k] = f; }, once() {}, callAll() {} };
globalThis.fromUuid = async (uuid) => library.get(uuid.split(".").pop()) ?? null;

const cb = await import("../module/magic/custom-spellbook.mjs");
const lsw = await import("../module/magic/learn-spell-workflow.mjs");
const wf = await import("../module/magic/custom-spellbook-workflow.mjs");
const { spellBookSpells } = await import("../module/magic/spellbook.mjs");
const { author } = { author: await import("./author-custom-spellbook.mjs") };

const set = (o, p, v) => { const k = p.split("."); let t = o; for (const x of k.slice(0, -1)) t = t[x] ??= {}; t[k.at(-1)] = v; };
const made = [];
class Book {
  constructor(tradition, ids = [], quantity = 1) {
    Object.assign(this, { id: "book", type: "gear", name: "Custom Spellbook", actor: null, system: { quantity },
      flags: { "trg-prime": { customSpellbook: { tradition, spells: ids.map((i) => cb.customBookEntry(library.get(i))) } } } });
  }
  toObject() { return structuredClone({ _id: this.id, name: this.name, type: this.type, system: this.system, flags: this.flags }); }
  async update(c) { for (const [k, v] of Object.entries(c)) set(this, k, v); return this; }
  static async create(d) { made.push(d); return d; }
}
const wizard = (items = [], over = {}) => ({
  id: "w", name: "Wiz", type: "character", isOwner: true,
  system: { identity: { level: 3 }, magic: { tradition: "arcane", memorisationStyle: "book", casterLevelValue: 3, ...over }, progression: {}, currency: { gp: 100 } },
  items: Object.assign([{ id: "c", type: "class", name: "Wizard", system: { spellBookFirstPicks: 6 }, flags: {} }, ...items], { get(id) { return this.find((i) => i.id === id); } })
});

/* A: what may go in */
const arcane = new Book("arcane");
equal("A1 an Arcane book takes arcane, shared and universal spells only", [...library.values()].filter((s) => !cb.customBookRefusal(arcane, s)).map((s) => s.id), ["s1", "s3", "s7"]);
equal("A2 a High Magic book takes every tradition, but no cantrip or specialist spell", [...library.values()].filter((s) => !cb.customBookRefusal(new Book("high"), s)).map((s) => s.id), ["s1", "s2", "s3", "s6", "s7"]);
ok("A3 nothing before a tradition is chosen", /Choose/.test(cb.customBookRefusal(new Book(""), library.get("s1"))));
ok("A4 no spell twice", /already/.test(cb.customBookRefusal(new Book("arcane", ["s1"]), library.get("s1"))));
ok("A5 nor one only a feat grants", /granted/.test(cb.customBookRefusal(arcane, { ...library.get("s1"), flags: { "trg-prime": { grantOnly: true } } })));
equal("A6 the tradition can only change to one every spell fits", cb.customBookChoices(new Book("arcane", ["s1", "s3"])).filter((c) => !c.disabled).map((c) => c.value), ["arcane", "high"]);
equal("A7 a blank book may be any", cb.customBookChoices(new Book("")).filter((c) => !c.disabled).length, 5);

/* B: writing */
let b = new Book("arcane");
await wf.dropOnCustomBook(b, { type: "Item", uuid: library.get("s3").uuid });
await wf.dropOnCustomBook(b, { type: "Item", uuid: library.get("s1").uuid });
equal("B1 a dropped spell is written, in order of name", cb.customBookSpells(b).map((s) => s.name), ["Fireball", "Magic Missile"]);
await wf.dropOnCustomBook(b, { type: "Item", uuid: library.get("s6").uuid });
equal("B2 one of another tradition is not", cb.customBookSpells(b).length, 2);
b = new Book("arcane", [], 3);
await wf.dropOnCustomBook(b, { type: "Item", uuid: library.get("s1").uuid });
equal("B3 writing in a stack writes in one book", [b.system.quantity, made.at(-1)?.system.quantity, made.at(-1)?.flags["trg-prime"].customSpellbook.spells.length], [1, 2, 0]);
game.user.isGM = false;
b = new Book("arcane");
await wf.dropOnCustomBook(b, { type: "Item", uuid: library.get("s1").uuid });
equal("B4 a player needs the GM: none connected, nothing written", cb.customBookSpells(b).length, 0);
game.user.isGM = true;
b = new Book("arcane", ["s1", "s3"]);
await wf.removeFromCustomBook(b, "s1");
equal("B5 a spell can be taken out", cb.customBookSpells(b).map((s) => s.id), ["s3"]);

/* C: never memorised */
const held = new Book("high", ["s1", "s2"]);
equal("C1 its spells are not the caster's book spells", spellBookSpells(wizard([held])).length, 0);
ok("C2 nor is it a Spell Book Container", author.CUSTOM_SPELLBOOK.system.spellbookContainer === false);

/* D: learning */
const at = (id) => cb.asIndexEntry(cb.customBookEntry(library.get(id)));
equal("D1 a Wizard of caster level 3 can learn arcane within their PP, and is told why not otherwise",
  ["s1", "s2", "s3"].map((id) => lsw.learnRefusal(wizard(), at(id))), ["", "Not of your tradition.", "Above the PP you can cast."]);
ok("D2 not one already known", lsw.learnRefusal(wizard([{ id: "k", type: "spell", name: "Magic Missile", system: { ppCost: 2 }, flags: {} }]), at("s1")) === "Already known.");
ok("D3 nor anyone who keeps no book", /keeps no spell book/.test(lsw.learnRefusal(wizard([], { memorisationStyle: "list" }), at("s1"))));
windows = 0;
const setup = await lsw.promptLearnSpellSetup(wizard([held]), { bookId: "book", spellId: "s1" });
equal("D5 the Learn button asks nothing more: the spell, from a spellbook, DC 20, 10 gp", [windows, setup?.spellId, setup?.sourceKey, setup?.cost.dc, setup?.cost.gp, lsw.learnSpellSetupModifier(setup)?.value], [0, "s1", "spellbook", 20, 10, 2]);
ok("D6 a spell they cannot learn is not set up", await lsw.promptLearnSpellSetup(wizard([held]), { bookId: "book", spellId: "s2" }) === null);
windowAnswer = "cancel"; windows = 0;
ok("D7 carrying one, Learn a Spell asks which book; cancelling stops", await lsw.promptLearnSpellSetup(wizard([held])) === null && windows === 1);
ok("D4 and only the learnable ones are counted", /Custom Spellbook \(1 you can learn\)/.test(shown));
const learner = wizard([held]);
learner.update = async () => {}; learner.createEmbeddedDocuments = async (t, d) => { learner.items.push(...d); return d; };
await lsw.applyLearnSpellOutcome(learner, setup, "success");
equal("D8 learned: in the caster's own book, and still in this one", [spellBookSpells(learner).map((s) => s.name), cb.customBookSpells(held).length], [["Magic Missile"], 2]);
equal("D9 the skill is the caster's tradition's, or the spell's for a caster of any", [cb.learningTraditions(["arcane"], "arcane, verdant"), cb.learningTraditions("any", "arcane, verdant"), cb.learningTraditions(["arcane"], "")], [["arcane"], ["arcane", "verdant"], ["arcane"]]);

/* An open book is drawn again when its reader gains or loses a spell; a shut one is not. */
wf.registerCustomSpellbookHooks();
const drawn = [];
const open = Object.assign(new Book("arcane", ["s1"]), { id: "o", apps: { a: 1 }, render: () => drawn.push("open") });
const shut = Object.assign(new Book("arcane"), { id: "x", apps: {}, render: () => drawn.push("shut") });
for (const k of ["createItem", "deleteItem"]) hooked[k]({ type: "spell", parent: { items: [open, shut] } });
hooked.createItem({ type: "gear", parent: { items: [open, shut] } });
equal("D10 an open book keeps up with its reader", drawn, ["open", "open"]);
ok("D11 and that is switched on", /^ {2}registerCustomSpellbookHooks\(\);$/m.test(read("scripts", "trg-prime.mjs")));

/* E: wired */
const sheet = read("module", "sheets", "item-sheet.mjs"); const hbs = read("templates", "item", "item-sheet.hbs"); const act = read("module", "combat", "action-workflow.mjs"); const as = read("module", "sheets", "actor-sheet.mjs");
for (const a of ["addToCustomBook", "learnFromCustomBook", "removeFromCustomBook", "openCustomBookSpell"]) ok(`E1 ${a}`, hbs.includes(`data-action="${a}"`) && sheet.includes(`${a}: TRGItemSheet.${a}`));
ok("E2 the action carries the choice", /learnFrom = null,/.test(act) && /promptLearnSpellSetup\(actor, learnFrom\)/.test(act));
ok("E3 the item row counts its spells", /isCustomSpellbook\(item\) \? customBookSpells\(item\)/.test(as));
const { ClassicLevel } = await import("classic-level");
const db = new ClassicLevel(path.join(SYSTEM_ROOT, "packs", "gear"), { valueEncoding: "json" });
await db.open();
const packed = await db.get(`!items!${author.CUSTOM_SPELLBOOK_ID}`);
let gear = 0; for await (const k of db.keys()) if (k.startsWith("!items!")) gear += 1;
await db.close();
ok("E4 the compendium has it, blank, and everything it had before", cb.isCustomSpellbook(packed) && cb.customBookSpells(packed).length === 0 && gear >= 103);

const v = (s) => String(s).split(".").reduce((m, x) => m * 1000 + Number(x), 0);
const sys = JSON.parse(read("system.json"));
ok("Z1 3.721.137 or later", v(sys.version) >= v("3.721.137") && JSON.parse(read("package.json")).version === sys.version);
ok("Z2 the notes and the log", /R-0215/.test(read("Reports", "release-notes-3.721.137.md")) && /## R-0215/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.137/.test(read("CHANGELOG.md")));
if (failures.length) { console.log(`verify-fixes-3721-137: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-137: ${checks} checks — all green.`);
