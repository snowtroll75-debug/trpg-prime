#!/usr/bin/env node
/**
 * verify-fixes-3721-122 — R-0200: goods can be picked up off a sheet, move
 * rather than copy, and go to the party many at once. Graham, 29 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const { dropMeaning, markDraggable, partiesFor, sendableItems } = await import("../module/item-moves.mjs");
const T = await import("../module/party-transfers.mjs");

const actor = (o) => ({ documentName: "Actor", type: "npc", name: "Bandit", isOwner: true, pack: null, items: [], ...o });
const item = (parent, o = {}) => ({ id: "a", name: "Rope", type: "gear", inCompendium: false, parent, system: { quantity: 1 }, flags: {}, ...o });
const npc = actor();
const hero = actor({ type: "character", name: "Hero" });
const party = actor({ type: "party", name: "Party" });
const kind = (i, dest, isGM = true) => dropMeaning({ item: i, dest, isGM }).kind;

/* A. what may be picked up, and what may go */
{
  const goods = ["weapon", "armor", "shield", "gear", "consumable", "ammunition"].filter((type) => {
    const row = { dataset: { itemId: "x" }, classList: { list: [], add(c) { this.list.push(c); } } };
    markDraggable({ querySelectorAll: () => [row] }, { items: new Map([["x", { type, system: {}, flags: {} }]]) });
    return row.classList.list.includes("draggable");
  });
  ok("A1 THE DEFECT: a row of goods is draggable", goods.length >= 5, goods.join());
  const row = { dataset: { itemId: "x" }, classList: { list: [], add(c) { this.list.push(c); } } };
  markDraggable({ querySelectorAll: () => [row] }, { items: new Map([["x", { type: "spell", system: {}, flags: {} }]]) });
  ok("A2 a spell's row is not", !row.classList.list.length);
  const claws = { name: "Claws", type: "weapon", id: "c", system: { quantity: 1, natural: true, traits: ["natural"], weaponGroup: "natural" }, flags: { "trg-prime": { grantedBy: { sourceName: "Beast" } } } };
  const s = sendableItems({ items: [item(npc, { system: { quantity: 4 } }), claws, { name: "Leap", type: "feat", id: "f", system: {}, flags: {} }, item(npc, { id: "z", name: "Arrow", system: { quantity: 0 } })] });
  eq("A3 goods go with their count; what a feature grants and an empty stack stay; a feat is not goods", [s.going.map((r) => [r.id, r.quantity]), s.staying.map((r) => r.name)], [[["a", 4]], ["Claws", "Arrow"]]);
  eq("A4 only the ones asked for", sendableItems({ items: [item(npc), item(npc, { id: "b" })] }, ["b"]).going.map((r) => r.id), ["b"]);
  eq("A5 a GM may send to any party, a player to none it is not in", [partiesFor(npc, [party, npc], true).length, partiesFor(hero, [{ ...party, system: { members: [] } }], false).length], [1, 0]);
}

/* B. a drop on another sheet */
eq("B1 from a compendium, the sidebar or a compendium's actor: added as before", [kind(item(null), hero), kind(item(null, { inCompendium: true }), hero), kind(item(actor({ pack: "x.y" })), hero), kind(item(npc, { type: "spell" }), hero)], ["add", "add", "add", "add"]);
eq("B2 on a party sheet the party's own rules hold", kind(item(npc), party), "add");
eq("B3 from the party: a withdrawal, the GM's", [kind(item(party), hero), kind(item(party), hero, false)], ["party", "refuse"]);
eq("B4 from another actor it is asked, and only a GM may copy", [dropMeaning({ item: item(npc), dest: hero, isGM: true }), dropMeaning({ item: item(npc), dest: hero, isGM: false })].map((m) => [m.kind, m.canMove, m.canCopy]), [["ask", true, true], ["ask", true, false]]);
eq("B5 a player cannot take from an actor they do not own", kind(item(actor({ isOwner: false })), hero, false), "refuse");
{
  const granted = item(npc, { flags: { "trg-prime": { grantedBy: { sourceName: "Beast" } } } });
  const m = dropMeaning({ item: granted, dest: hero, isGM: true });
  eq("B6 what a feature granted cannot move; a GM may copy it", [m.kind, m.canMove, m.canCopy, dropMeaning({ item: granted, dest: hero, isGM: false }).kind], ["ask", false, true, "refuse"]);
}

/* C. the wiring */
eq("C1 quiet is carried only when asked", [T.buildTransferRequest({ quiet: true }).quiet, T.buildTransferRequest({ quiet: "yes" }).quiet, T.buildTransferRequest({}).quiet], [true, false, false]);
const pt = read("module", "party-transfers.mjs");
ok("C2 a player's quiet deposit is announced all the same", pt.includes("if (!(request.quiet && requesterIsGM)) await deps.announce?.(plan.card(who));"));
const sheet = read("module", "sheets", "actor-sheet.mjs");
ok("C3 the rows are marked before Foundry binds its drags", /markDraggable\(this\.element, this\.actor\);\s*super\._onRender\?\.\(context, options\);/.test(sheet));
ok("C4 only an owner may drag from it", /_canDragStart\(selector\) \{\s*return this\.document\.isOwner;/.test(sheet));
ok("C5 the menu is made once, with the hook modules add to", /async _onFirstRender\(context, options\) \{[^}]*_createContextMenu\(\(\) => itemMenuOptions\(this\), ITEM_ROWS, \{ hookName: ITEM_MENU_HOOK/.test(sheet) && (sheet.match(/_onFirstRender\(context, options\) \{/g) ?? []).length === 1);
ok("C6 the party's rows are draggable", read("templates", "actor", "party-sheet.hbs").includes('<tr class="loot-row draggable" data-item-id'));
ok("C7 the button is on the Items tab and wired", read("templates", "actor", "actor-sheet.hbs").includes('data-action="sendToParty"') && sheet.includes("sendToParty: TRGActorSheet.sendToParty,"));
ok("C9 the open tab keeps its place when the sheet is drawn again", sheet.includes('scrollable: [".sheet-tab-panel.active"]'));
const add = read("module", "item-add-workflow.mjs");
ok("C8 the drop is asked about before anything is added, after a re-sort is let through", add.indexOf("return foundryDrop();") < add.indexOf("const meaning = dropMeaning(") && add.indexOf("const meaning = dropMeaning(") > 0 && add.includes("if (await moveDroppedItem(actor, item, meaning)) return null;"));

{
  const v = (s) => String(s).split(".").reduce((n, x) => n * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.122 or later, in both places", v(sys.version) >= v("3.721.122") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0200/.test(read("Reports", "release-notes-3.721.122.md")) && /## R-0200/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.122/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-122: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-122: ${checks} checks — all green.`);
