#!/usr/bin/env node
/**
 * verify-fixes-3721-130 — R-0208: a creature already in a world loses pictures that do not exist. Graham, 29 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const { sourcebookIconFor, missingPictureUpdates, MISSING_PICTURES } = await import("../module/sourcebook-icons.mjs");
const CLAW = "icons/svg/claw.svg";
const it = (_id, name, img, type = "weapon") => ({ _id, name, img, type });
const book = [it("a", "Bite", "bite.png"), it("b", "Claw", "claw.png"), it("c", "Claw", "claw2.png"), it("d", "Tail", CLAW)];
eq("A1 a missing picture is taken from the same item on the entry, by id", missingPictureUpdates([it("c", "Claw", CLAW)], book), [{ _id: "c", img: "claw2.png" }]);
eq("A2 or by kind and name, if the entry was rebuilt", missingPictureUpdates([it("x", "Bite", CLAW)], book), [{ _id: "x", img: "bite.png" }]);
eq("A3 an id that now belongs to something else is not trusted", missingPictureUpdates([it("a", "Claw", CLAW)], book), [{ _id: "a", img: "claw.png" }]);
eq("A4 any picture that is not one of the missing five is left alone", missingPictureUpdates([it("a", "Bite", "worlds/mine/bite.webp"), it("b", "Claw", "icons/svg/sword.svg")], book), []);
eq("A5 nothing is written with no entry, no such item, or an entry not yet put right", [missingPictureUpdates([it("a", "Bite", CLAW)], null), missingPictureUpdates([it("q", "Gore", CLAW)], book), missingPictureUpdates([it("d", "Tail", CLAW)], book)], [[], [], []]);
const golem = { img: "modules/fiends-and-fables-prime/assets/creatures/Clay Golem.png" };
ok("A6 an item with its own compendium source takes its entry's picture, whatever its kind", ["heritage", "race", "armour", "weapon"].every((type) => sourcebookIconFor({ type, img: "icons/svg/golem.svg" }, golem) === golem.img) && sourcebookIconFor({ type: "heritage", img: "icons/svg/golem.svg" }, { img: CLAW }) === "");
ok("A7 the five are files the core does not ship", MISSING_PICTURES.length === 5 && MISSING_PICTURES.filter((f) => f.startsWith("systems/trg-prime/")).every((f) => !fs.existsSync(path.join(SYSTEM_ROOT, f.replace("systems/trg-prime/", "")))));
{
  // The hook itself, on a world with a creature, its token, a hand-made creature and one with no missing picture.
  const ready = []; const wrote = []; let asked = 0;
  const doc = (name, items, src) => ({ name, items, _stats: { compendiumSource: src }, updateEmbeddedDocuments: async (_t, u) => { wrote.push([name, u]); for (const x of u) items.find((i) => i._id === x._id).img = x.img; } });
  const roc = doc("Roc", [it("a", "Bite", CLAW)], "Compendium.ff.creatures.Actor.roc");
  const own = doc("Own", [it("z", "Bite", CLAW)], null);
  const fine = doc("Fine", [it("a", "Bite", "bite.png")], "Compendium.ff.creatures.Actor.roc");
  const token = (name, items, link) => ({ name, actorLink: link, delta: { _source: { items } }, actor: doc(name, items, null), baseActor: roc });
  const user = { id: "g", isGM: true, active: true };
  const users = Object.assign([user], { activeGM: user });
  const keep = { Hooks: globalThis.Hooks, game: globalThis.game, fromUuid: globalThis.fromUuid };
  Object.assign(globalThis, { Hooks: { once: (_n, f) => ready.push(f) }, fromUuid: async () => { asked += 1; return { items: book }; }, game: { user, users, packs: new Map(), items: [], actors: [roc, own, fine], scenes: [{ tokens: [token("T1", [it("b", "Claw", CLAW)], false), token("T2", [it("b", "Claw", CLAW)], true), token("T3", [], false)] }] } });
  const { registerSourcebookIconHooks } = await import("../module/sourcebook-icons.mjs");
  registerSourcebookIconHooks(); await ready[0]();
  eq("B1 the creature and its unlinked token are put right, and nobody else is touched", wrote, [["Roc", [{ _id: "a", img: "bite.png" }]], ["T1", [{ _id: "b", img: "claw.png" }]]]);
  const first = asked; wrote.length = 0; await ready[0]();
  ok("B2 the next opening writes nothing and opens no entry", wrote.length === 0 && first === 2 && asked === 2, `${asked}`);
  Object.assign(globalThis, keep);
}

{
  const v = (s) => String(s).split(".").reduce((n, x) => n * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.130 or later, in both places", v(sys.version) >= v("3.721.130") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0208/.test(read("Reports", "release-notes-3.721.130.md")) && /## R-0208/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.130/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-130: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-130: ${checks} checks — all green.`);
