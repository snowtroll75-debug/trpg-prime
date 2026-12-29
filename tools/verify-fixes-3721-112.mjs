#!/usr/bin/env node
/**
 * verify-fixes-3721-112 — R-0186: the grip button on a held Hand & a Half
 * weapon: the first change each round is free, another is an Interact action.
 * Graham, 29 December 2026.
 * R-0187: an item already held takes its sourcebook's icon. R-0188: the Class column under
 * Jack of All Trades. R-0189: a spell only a feat grants is not on offer.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const { regripChange, gripChangeIsFree } = await import("../module/combat/held-change.mjs");
const sword = (twoHandedGrip) => ({ id: "s", name: "Bastard Sword", type: "weapon", system: { traits: "Hand & a Half", equipped: true, twoHandedGrip } });

eq("A1 one hand to two, and the card says so", regripChange(sword(false)), { changes: { "system.twoHandedGrip": true }, line: "<em>Bastard Sword is now held two-handed.</em>" });
eq("A2 two hands to one", regripChange(sword(true)), { changes: { "system.twoHandedGrip": false }, line: "<em>Bastard Sword is now held one-handed.</em>" });

const fight = { id: "c1", round: 3 };
eq("A3 the first change each round is free; another that round is not; the next round, or another fight, is free again", [gripChangeIsFree(null, fight), gripChangeIsFree({ combatId: "c1", round: 3 }, fight), gripChangeIsFree({ combatId: "c1", round: 2 }, fight), gripChangeIsFree({ combatId: "c0", round: 3 }, fight), gripChangeIsFree({ combatId: "c1", round: 3 }, null)], [true, false, true, true, true]);

const wf = read("module", "combat", "held-change-workflow.mjs");
const fn = wf.slice(wf.indexOf("export async function changeGripOnSheet"));
ok("B1 only a held Hand & a Half weapon", fn.includes("if (!actor || !gripChangeCandidates([item]).length) return false;"));
ok("B2 the hands are asked before anything is paid", fn.indexOf("canEquip(actor, asRegripped(item))") > 0 && fn.indexOf("if (!hands.allowed) {") > 0 && fn.indexOf("if (!hands.allowed) {") < fn.indexOf("await resolveAction("));
ok("B3 in combat it is the Interact action", fn.includes('BASIC_ACTIONS.find((a) => a.key === "interact"), { heldChange: { item, equip: true, regrip: true, changes, line } }'));
ok("B4 out of combat, and the round's first, it is just made; the first is remembered", /\} else \{\s*await item\.update\(changes\);\s*if \(inFight && free\) \{\s*await actor\.setFlag\("trg-prime", GRIP_CHANGED_FLAG, \{ combatId: game\.combat\.id, round: game\.combat\.round \}\);/.test(fn) && fn.includes("let isAction = inFight && !free;"));
ok("B5 a GM may just set it", fn.includes('if (how === "set") isAction = false;') && fn.includes('else if (how !== "act") return false;'));
const aw = read("module", "combat", "action-workflow.mjs");
ok("C1 the action's card says the grip, not a draw", aw.includes("lines.push(line(heldChange.line ?? heldChangeLine("));
ok("C2 a handler is told it is a change of grip", aw.includes("...(heldChange.regrip ? { regrip: true } : {})"));
const sheet = read("module", "sheets", "actor-sheet.mjs");
ok("D1 the sheet's action", sheet.includes("toggleWeaponGrip: TRGActorSheet.toggleWeaponGrip,") && sheet.includes("await changeGripOnSheet(this.actor, item);"));
ok("D2 the row shows it for a held Hand & a Half weapon alone", sheet.includes("row.gripButton = gripChangeCandidates([item]).length > 0;"));
ok("D3 the button, saying the grip now, on both tabs (3.721.120)", read("templates", "actor", "actor-sheet.hbs").match(/\{\{#if item\.gripButton\}\}[\s\S]{0,420}data-action="toggleWeaponGrip"[\s\S]{0,320}\{\{#if item\.system\.twoHandedGrip\}\}2H\{\{else\}\}1H\{\{\/if\}\}/g)?.length === 2);

// R-0187. The module imports a Foundry-side helper, so its hooks are read, and its rule is run.
globalThis.foundry ??= { applications: { api: {} }, utils: {} };
const { sourcebookIconFor } = await import("../module/sourcebook-icons.mjs");
const book = { img: "modules/trg-echoes-of-steel/assets/feats/class.png" };
eq("E1 a placeholder or the core's picture gives way to the book's", ["icons/svg/upgrade.svg", "icons/svg/holy-symbol.svg", "systems/trg-prime/assets/spells/soul.svg"].map((img) => sourcebookIconFor({ type: "feat", img }, book)), [book.img, book.img, book.img]);
eq("E2 a chosen picture, the book's own, another kind, or no entry: left alone", [sourcebookIconFor({ type: "feat", img: "worlds/mine/me.webp" }, book), sourcebookIconFor({ type: "feat", img: book.img }, book), sourcebookIconFor({ type: "weapon", img: "icons/svg/book.svg" }, book), sourcebookIconFor({ type: "feat", img: "icons/svg/upgrade.svg" }, null), sourcebookIconFor({ type: "feat", img: "icons/svg/upgrade.svg" }, { img: "icons/svg/book.svg" })], ["", "", "", "", ""]);
const si = read("module", "sourcebook-icons.mjs");
ok("E3 the acting GM, once, writing the picture alone", si.includes('Hooks.once("ready"') && si.includes("if (!isActingGM()) return;") && si.includes("out.push({ _id: item.id, img });") && read("scripts", "trg-prime.mjs").includes("  registerSourcebookIconHooks();"));

// R-0188: the figure beside a skill's box is the one its total takes.
const CS = await import("../module/class-skills.mjs");
const worth = (sources, key) => CS.classSkillBonuses(sources, 3, CS.adjustedClassBonus(3, [{ value: -1, min: 0, exempt: ["stealth"], label: "Jack of All Trades" }], key)).reduce((n, b) => n + b.value, 0);
eq("F1 Jack of All Trades: 2 of a Class Bonus of 3, the Current Obsession's 3, and a second source's full 3 beside it", [worth([{ id: "class:Dilettante", label: "Dilettante" }], "arcana"), worth([{ id: "class:Dilettante", label: "Dilettante" }], "stealth"), worth([{ id: "class:Dilettante", label: "Dilettante" }, { id: "manual", label: "you" }], "arcana")], [2, 3, 5]);
ok("F2 the sheet shows that figure", read("module", "documents", "actor.mjs").includes("skill.classSkillValue = classSkillBonuses(sources, classBonus, classAdjusted).reduce(") && read("module", "sheets", "actor-sheet.mjs").includes("classSkillValue: Number(system.skills?.[key]?.classSkillValue ?? 0)"));

// R-0189: a spell one feat grants is on no list to choose from.
const { grantOnlySpell } = await import("../module/magic/repertoire.mjs");
eq("G1 the declaration", [grantOnlySpell({ flags: { "trg-prime": { grantOnly: true } } }), grantOnlySpell({ flags: {} }), grantOnlySpell({})], [true, false, false]);
const pw = read("module", "picker-workflow.mjs");
const mw = read("module", "magic", "memorisation-workflow.mjs");
ok("G2 no chooser offers one, and each asks the index for it", pw.includes("filter((entry) => listGrantOnly || !grantOnlySpell(entry))") && pw.includes('["flags.trg-prime.grantOnly"]') && mw.split("!grantOnlySpell(entry) && ").length === 3 && mw.split('"flags.trg-prime.grantOnly"').length === 3 && read("module", "feats-workflow.mjs").includes("!entry.system?.specialist) && !grantOnlySpell(entry))"));
ok("G3 Add Spell still lists it", pw.includes("await pickFromPack(packName, { ...pickerOptions, listGrantOnly: true })"));

{
  const v = (s) => { const [a, b, c] = String(s).split(".").map(Number); return a * 1e6 + b * 1e3 + c; };
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.112 or later, in both places", v(sys.version) >= v("3.721.112") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.112/.test(read("CHANGELOG.md")) && /R-0186[\s\S]*R-0187[\s\S]*R-0189/.test(read("Reports", "release-notes-3.721.112.md")) && /## R-0189[\s\S]*## R-0187[\s\S]*## R-0186/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}
if (failures.length) { console.log(`verify-fixes-3721-112: ${checks} checks — ${failures.length} FAILED`); for (const x of failures) console.log(`  ✗ ${x}`); process.exit(1); }
console.log(`verify-fixes-3721-112: ${checks} checks — all green.`);
process.exit(0);
