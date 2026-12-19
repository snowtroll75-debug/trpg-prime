#!/usr/bin/env node
/**
 * verify-fixes-3721-38 — consumables stack (R-0095), and an alchemical item
 * is asked its level when it is added (R-0096).
 *
 * Graham, 10 December 2026:
 *   "Consumable item stacking – consumable items of the same type should
 *    have their quantities stack on the sheet"
 *   "When adding an alchemical item, the sheet only allows me to add the
 *    base level one. This can be amended afterwards but that does allow the
 *    item to be bought at its actual cost." … "The above changes would need
 *    to be made to the party sheet as well."
 * Ruled the same day: ask the level on add; consumables and ammunition
 * stack; existing duplicate rows are left alone.
 *
 *   S  stacking, pure (item-stacking.mjs)
 *   L  the level ladder, pure, against the real alchemical pack
 *   W  the wiring: both sheets' drops, the picker, Craft at Level
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ClassicLevel } from "classic-level";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
function ok(label, condition, detail = "") {
  checks += 1;
  if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
}
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");
const load = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);
const strip = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/[^\n]*/g, "$1 ");

async function packDocs(pack) {
  const db = new ClassicLevel(path.join(SYSTEM_ROOT, "packs", pack), { valueEncoding: "json" });
  await db.open();
  const out = [];
  for await (const [key, value] of db.iterator()) {
    if (key.startsWith("!items!") && !key.slice(7).includes("!")) out.push(value);
  }
  await db.close();
  return out;
}

const st = await load("module", "item-stacking.mjs");
const lv = await load("module", "alchemical-levels.mjs");
const { ALCHEMICAL_COST_TABLE } = await load("module", "alchemical.mjs");
const ALCH = await packDocs("alchemical");
const A = (name) => structuredClone(ALCH.find((d) => d.name === name));
const clone = (x) => structuredClone(x);

/* S — stacking */
const health = A("Health");
const held = { ...clone(health), _id: "held1", system: { ...clone(health.system), quantity: 2 } };
ok("S1 a second Health joins the first", st.findStackTarget([held], clone(health)) === held);
ok("S2 a Health made at level 3 does not join a level 1",
  st.findStackTarget([held], lv.withAlchemicalLevel(clone(health), lv.alchemicalChoiceFor(health, "3"))) === null);
const picked = clone(health); picked.flags["trg-prime"].addedFrom = "alchemical";
ok("S3 where it came from does not matter: one from the picker joins one dragged in", st.findStackTarget([held], picked) === held);
const carried = clone(health);
Object.assign(carried.system, { quantity: 7, equipped: true, stowed: true, invested: true });
ok("S4 quantity and carry state are set aside", st.findStackTarget([held], carried) === held);
const coated = clone(health); coated.flags["trg-prime"].oilCoat = { oil: "x" };
ok("S5 any other difference keeps them apart (a flag)", st.findStackTarget([held], coated) === null);
const spent = clone(health); spent.system.uses = 0;
ok("S6 …or a system field", st.findStackTarget([held], spent) === null);
const renamed = clone(health); renamed.name = "Health (spare)";
ok("S7 …or the name", st.findStackTarget([held], renamed) === null);
const rope = { name: "Rope", type: "gear", system: { quantity: 1, price: 1 }, flags: {} };
const sword = { name: "Sword", type: "weapon", system: { quantity: 1 }, flags: {} };
ok("S8 gear and weapons never stack, identical or not",
  st.findStackTarget([clone(rope)], clone(rope)) === null && st.findStackTarget([clone(sword)], clone(sword)) === null
  && !st.isStackable(rope) && !st.isStackable(sword));
const arrow = { name: "Arrows", type: "ammunition", system: { quantity: 20, price: 1 }, flags: {} };
ok("S9 ammunition stacks", st.findStackTarget([clone(arrow)], { ...clone(arrow), system: { quantity: 10, price: 1 } }) !== null);
ok("S10 ruled types: consumable and ammunition", JSON.stringify(st.STACKABLE_ITEM_TYPES) === JSON.stringify(["consumable", "ammunition"]));
const reordered = { flags: clone(health.flags), system: Object.fromEntries(Object.entries(clone(health.system)).reverse()), type: health.type, name: health.name };
ok("S11 key order does not decide a match", st.findStackTarget([held], reordered) === held);
// A document compares by its STORED data: prepared fields (totalWeight) change with quantity (3.708.1).
const doc = { _source: clone(held), system: { ...clone(held.system), totalWeight: 2 }, type: "consumable", name: "Health" };
ok("S12 a document is compared by what it stores, not its prepared data", st.findStackTarget([doc], clone(health)) === doc);
ok("S13 the stack adds what arrives: 2 + 3 = 5", st.stackedQuantity(held, { ...clone(health), system: { ...clone(health.system), quantity: 3 } }) === 5);
ok("S14 an item with no quantity brings one; a nonsense one brings one",
  st.incomingQuantity({ system: {} }) === 1 && st.incomingQuantity({ system: { quantity: -4 } }) === 1 && st.incomingQuantity({ system: { quantity: "x" } }) === 1);
ok("S15 nothing to compare is no stack", st.findStackTarget([held], null) === null && st.findStackTarget([], clone(health)) === null);

/* L — the levels */
const scaling = ALCH.filter((d) => lv.asksLevelOnAdd(d)).map((d) => d.name).sort();
const EXPECTED = ["Acid", "Anti-Plague", "Antitoxin", "Armourguard", "Blood-Block", "Bottled Lightning", "Fire Oil", "Health",
  "Holy Water", "Leaping Juice", "Liquid Ice", "Shard Bomb", "Soothe Syrup", "Speed", "Sulphur Bomb", "Thunderstone", "Toxic Gas", "Violet Haze"];
ok("L1 the eighteen alchemical items with a Higher Level ladder are asked", JSON.stringify(scaling) === JSON.stringify(EXPECTED), JSON.stringify(scaling));
ok("L2 one without a ladder is not, nor a potion or gear",
  !lv.asksLevelOnAdd(A("Fist of Rock")) && !lv.asksLevelOnAdd(A("Arsenic")) && !lv.asksLevelOnAdd(rope)
  && !lv.asksLevelOnAdd({ type: "consumable", name: "Potion of Cure I", system: {}, flags: {} }));
const hc = lv.alchemicalLevelChoices(health);
// ONLY THE LEVELS THAT IMPROVE IT (Graham, 10 December 2026): Health heals
// the same at level 2 as at 1, so 1, 3, 5 … 19.
const levels = (name) => lv.alchemicalLevelChoices(A(name)).map((c) => c.level).join(",");
ok("L3 Health offers only the levels that heal more, 1, 3, 5 … 19, at the cost table's prices",
  hc.map((c) => c.level).join(",") === "1,3,5,7,9,11,13,15,17,19" && hc.every((c) => c.price === ALCHEMICAL_COST_TABLE[c.level - 1]),
  hc.map((c) => c.level).join(","));
ok("L4 …saying what each heals: level 1 1d6+2, level 3 2d6+4, level 5 3d6+6",
  /^Level 1 — 25 gp — heals 1d6\+2$/.test(hc[0].label) && /^Level 3 — 85 gp — heals 2d6\+4$/.test(hc[1].label)
  && /^Level 5 — 215 gp — heals 3d6\+6$/.test(hc[2].label), `${hc[0].label} | ${hc[1].label} | ${hc[2].label}`);
const acid = lv.alchemicalLevelChoices(A("Acid"));
ok("L5 a bomb lists its damage at each level that raises it: 1, 4, 7 … 19",
  levels("Acid") === "1,4,7,10,13,16,19" && /^Level 4 — 130 gp — 2d4 acid, splash 2$/.test(acid[1].label), `${levels("Acid")} ${acid[1]?.label}`);
// A bomb whose recurring damage alone rises: its label (damage, splash) never
// changes, but each step is still an improvement.
const smoulder = { name: "Smoulder", type: "consumable", system: { itemLevel: 1 }, flags: { "trg-prime": { alchemical: {
  baseLevel: 1, bomb: { damage: "1d4", damageType: "fire", persistent: "1", splash: "0", bleed: "0" },
  scaling: { parsed: true, perLevels: 3, damage: "", persistent: "1", splash: "0", bleed: "0", text: "Higher Level …" } } } } };
ok("L5b a bomb counts its recurring damage and bleed, not only what its label shows",
  lv.alchemicalLevelChoices(smoulder).map((c) => c.level).join(",") === "1,4,7,10,13,16,19", lv.alchemicalLevelChoices(smoulder).map((c) => c.level).join(","));
ok("L6 an item based above level 1 starts at its base: Toxic Gas 2, 5 … 20", levels("Toxic Gas") === "2,5,8,11,14,17,20", levels("Toxic Gas"));
ok("L6b an item that improves every level lists every level (Leaping Juice)", levels("Leaping Juice") === Array.from({ length: 20 }, (_, i) => i + 1).join(","));
ok("L6c a ladder with a cap stops at the cap (Soothe Syrup: max 5 hours, at level 9)", levels("Soothe Syrup") === "1,3,5,7,9", levels("Soothe Syrup"));
ok("L6d the rest as read: Antitoxin, Anti-Plague, Armourguard, Blood-Block",
  levels("Antitoxin") === "1,5,9,13,17" && levels("Anti-Plague") === "1,5,9,13,17" && levels("Armourguard") === "4,8,12,16,20"
  && levels("Blood-Block") === "2,5,8,11,14,17,20", `${levels("Antitoxin")} | ${levels("Armourguard")} | ${levels("Blood-Block")}`);
const madeAt2 = { ...clone(health), system: { ...clone(health.system), itemLevel: 2 } };
ok("L6e the level an item is already at stays on offer, so Craft at Level opens on it",
  lv.alchemicalLevelChoices(madeAt2).map((c) => c.level).join(",").startsWith("1,2,3,5") && lv.currentAlchemicalChoice(madeAt2).level === 2);
const flat = [1, 2, 3].map((level) => ({ level, does: "as printed" }));
ok("L6f an effect never read at any level keeps every level", lv.improvingLevels(flat).length === 3);
const bombLike = [{ level: 1, does: "a" }, { level: 2, does: "a" }, { level: 3, does: "b" }, { level: 4, does: "b" }];
ok("L6g the rule itself: the first, and each that differs from the one below", lv.improvingLevels(bombLike).map((c) => c.level).join(",") === "1,3"
  && lv.improvingLevels(bombLike, 4).map((c) => c.level).join(",") === "1,3,4");
const speed = A("Speed");
const sc = lv.alchemicalLevelChoices(speed);
ok("L7 Speed lists its plans, each with the bonus and duration it buys",
  sc.length > 1 && sc.every((c) => c.plan && Number.isFinite(c.plan.bonus) && c.plan.duration && c.value === `${c.level}|${c.plan.bonus}|${c.plan.duration}`));
const three = lv.alchemicalChoiceFor(health, "3");
const before = JSON.stringify(health);
const made = lv.withAlchemicalLevel(health, three);
ok("L8 made at level 3: level 3, 85 gp, and the data handed in is untouched",
  made.system.itemLevel === 3 && made.system.price === 85 && JSON.stringify(health) === before);
const fast = lv.withAlchemicalLevel(speed, sc[sc.length - 1]);
ok("L9 Speed carries the plan chosen", JSON.stringify(fast.flags["trg-prime"].alchemical.plan) === JSON.stringify(sc[sc.length - 1].plan)
  && fast.flags["trg-prime"].alchemical.baseLevel === speed.flags["trg-prime"].alchemical.baseLevel);
ok("L10 Craft at Level's update writes the same three things",
  JSON.stringify(lv.alchemicalLevelUpdate(three)) === JSON.stringify({ "system.itemLevel": 3, "system.price": 85 })
  && Object.keys(lv.alchemicalLevelUpdate(sc[0])).includes("flags.trg-prime.alchemical.plan") && lv.alchemicalLevelUpdate(null) === null);
ok("L11 the list opens on what the item is now", lv.currentAlchemicalChoice(made).level === 3 && lv.currentAlchemicalChoice(health).level === 1);
ok("L12 a value not on offer is no choice", lv.alchemicalChoiceFor(health, "0") === null && lv.alchemicalChoiceFor(health, "21") === null
  && lv.alchemicalChoiceFor(health, "") === null);
ok("L13 level 1 and level 3 of the same elixir are two stacks, two of level 3 one",
  st.findStackTarget([made], lv.withAlchemicalLevel(clone(health), three)) === made && st.findStackTarget([made], clone(health)) === null);

/* W — the wiring */
const sheet = strip(read("module", "sheets", "actor-sheet.mjs"));
ok("W1 the character sheet's drop goes through dropItemOntoActor, Foundry's kept for a re-sort",
  /async _onDropItem\(event, item\) \{\s*return dropItemOntoActor\(this\.actor, item, \(\) => super\._onDropItem\(event, item\)\);\s*\}/.test(sheet)
  && /import \{ dropItemOntoActor \} from "\.\.\/item-add-workflow\.mjs";/.test(sheet));
const party = strip(read("module", "sheets", "party-sheet.mjs"));
const pdrop = party.slice(party.indexOf("async _onDropItem(event, item) {"));
ok("W2 the party sheet's checks run first, then the same drop",
  /const plan = planLootDrop\(\{[^}]*\}\);\s*if \(!plan\.ok\) \{\s*ui\.notifications\?\.warn\(plan\.reason\);\s*return null;\s*\}\s*return dropItemOntoActor\(this\.actor, item, \(\) => super\._onDropItem\(event, item\)\);/.test(pdrop));
const add = strip(read("module", "item-add-workflow.mjs"));
ok("W3 a drop within the same actor is still Foundry's re-sort", /if \(actor\.uuid === item\?\.parent\?\.uuid\) return foundryDrop\(\);/.test(add));
ok("W4 built as Foundry builds it", /item\.inCompendium\s*\? game\.items\.fromCompendium\(item, \{ clearFolder: true, keepId \}\)\s*: item\.toObject\(\);/.test(add)
  && /const keepId = !actor\.items\.has\(item\.id\);/.test(add));
ok("W5 only an item from outside play is asked its level; cancelling adds nothing",
  /const fromActor = item\?\.parent\?\.documentName === "Actor";\s*if \(!fromActor && asksLevelOnAdd\(item\)\) \{/.test(add)
  && /if \(!choice\) return null;\s*data = withAlchemicalLevel\(data, choice\);/.test(add));
ok("W6 then it stacks or is created", /const target = findStackTarget\(Array\.from\(actor\?\.items \?\? \[\]\), data\);\s*if \(target\) \{\s*await target\.update\(\{ "system\.quantity": stackedQuantity\(target, data\) \}\);/.test(add)
  && /Item\.implementation\.create\(data, \{ \.\.\.options, parent: actor \}\)/.test(add)
  // RE-PINNED 3.721.42 (R-0103): the drop also marks itself a sheet drop.
  && /addOrStackItem\(actor, data, \{ keepId, \[SHEET_DROP\]: true \}\)/.test(add));
const picker = strip(read("module", "picker-workflow.mjs"));
const pfn = picker.slice(picker.indexOf("export async function addItemFromPicker("));
ok("W7 the picker asks the level before it charges, and charges that level's price",
  /if \(asksLevelOnAdd\(document\)\) \{[\s\S]*?if \(!levelChoice\) return null;\s*\}/.test(pfn)
  && /const finalPrice = customisation\?\.price \?\? levelChoice\?\.price \?\? Number\(document\.system\?\.price \?\? 0\);/.test(pfn)
  && pfn.indexOf("asksLevelOnAdd(document)") < pfn.indexOf("deductCurrency(actor.system?.currency, finalPrice)"));
ok("W8 the picker's item is made at that level, and stacks", /const levelled = levelChoice \? withAlchemicalLevel\(data, levelChoice\) : data;\s*const stack = findStackTarget\(Array\.from\(actor\.items \?\? \[\]\), levelled\);\s*if \(stack\) \{\s*await stack\.update\(\{ "system\.quantity": stackedQuantity\(stack, levelled\) \}\);\s*return stack;\s*\}\s*const \[created\] = await actor\.createEmbeddedDocuments\("Item", \[levelled\]\);/.test(pfn));
const aw = strip(read("module", "alchemical-workflow.mjs"));
ok("W9 Craft at Level offers the same list and writes the same update",
  /const choice = await chooseAlchemicalLevel\(item, \{ title: `\$\{item\.name\} — Craft at Level`, confirmLabel: "Craft" \}\);/.test(aw)
  && /await item\.update\(alchemicalLevelUpdate\(choice, item\)\);/.test(aw) /* the item since 3.721.39: its name follows its level */
  && /const choices = alchemicalLevelChoices\(item\);/.test(aw) && /return alchemicalChoiceFor\(item, chosen\);/.test(aw));

/* R — the record */
ok("R1 the repair log carries both entries", /## R-0095 /.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## R-0096 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the release notes and the changelog say so", /R-0095/.test(read("Reports/release-notes-3.721.38.md")) && /R-0096/.test(read("Reports/release-notes-3.721.38.md"))
  && /## 3\.721\.38 — 10 December 2026/.test(read("CHANGELOG.md")));
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.39 or later, in both files", atLeast(system.version, "3.721.39") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stdout.write(`verify-fixes-3721-38: ${failures.length} of ${checks} FAILED\n${failures.map((f) => `  ✗ ${f}`).join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-38: OK — ${checks} checks.\n`);
