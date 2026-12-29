#!/usr/bin/env node
/**
 * verify-fixes-3721-112 — R-0186: the grip button on a held Hand & a Half
 * weapon is an Interact action in combat. Graham, 29 December 2026.
 * R-0187: an item already held takes its sourcebook's icon.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const { regripChange } = await import("../module/combat/held-change.mjs");
const sword = (twoHandedGrip) => ({ id: "s", name: "Bastard Sword", type: "weapon", system: { traits: "Hand & a Half", equipped: true, twoHandedGrip } });

eq("A1 one hand to two, and the card says so", regripChange(sword(false)), { changes: { "system.twoHandedGrip": true }, line: "<em>Bastard Sword is now held two-handed.</em>" });
eq("A2 two hands to one", regripChange(sword(true)), { changes: { "system.twoHandedGrip": false }, line: "<em>Bastard Sword is now held one-handed.</em>" });

const wf = read("module", "combat", "held-change-workflow.mjs");
const fn = wf.slice(wf.indexOf("export async function changeGripOnSheet"));
ok("B1 only a held Hand & a Half weapon", fn.includes("if (!actor || !gripChangeCandidates([item]).length) return false;"));
ok("B2 the hands are asked before anything is paid", fn.indexOf("canEquip(actor, asRegripped(item))") > 0 && fn.indexOf("if (!hands.allowed) {") > 0 && fn.indexOf("if (!hands.allowed) {") < fn.indexOf("await resolveAction("));
ok("B3 in combat it is the Interact action", fn.includes('BASIC_ACTIONS.find((a) => a.key === "interact"), { heldChange: { item, equip: true, regrip: true, changes, line } }'));
ok("B4 out of combat it is free", /\} else \{\s*await item\.update\(changes\);\s*\}/.test(fn));
ok("B5 a GM may just set it", fn.includes('if (how === "set") isAction = false;') && fn.includes('else if (how !== "act") return false;'));
const aw = read("module", "combat", "action-workflow.mjs");
ok("C1 the action's card says the grip, not a draw", aw.includes("lines.push(line(heldChange.line ?? heldChangeLine("));
ok("C2 a handler is told it is a change of grip", aw.includes("...(heldChange.regrip ? { regrip: true } : {})"));
const sheet = read("module", "sheets", "actor-sheet.mjs");
ok("D1 the sheet's action", sheet.includes("toggleWeaponGrip: TRGActorSheet.toggleWeaponGrip,") && sheet.includes("await changeGripOnSheet(this.actor, item);"));
ok("D2 the row shows it for a held Hand & a Half weapon alone", sheet.includes("row.gripButton = gripChangeCandidates([item]).length > 0;"));
ok("D3 the button, saying the grip now", /\{\{#if item\.gripButton\}\}[\s\S]{0,420}data-action="toggleWeaponGrip"[\s\S]{0,320}\{\{#if item\.system\.twoHandedGrip\}\}2H\{\{else\}\}1H\{\{\/if\}\}/.test(read("templates", "actor", "actor-sheet.hbs")));

// R-0187. The module imports a Foundry-side helper, so its hooks are read, and its rule is run.
globalThis.foundry ??= { applications: { api: {} }, utils: {} };
const { sourcebookIconFor } = await import("../module/sourcebook-icons.mjs");
const book = { img: "modules/trg-echoes-of-steel/assets/feats/class.png" };
eq("E1 a placeholder or the core's picture gives way to the book's", ["icons/svg/upgrade.svg", "icons/svg/holy-symbol.svg", "systems/trg-prime/assets/spells/soul.svg"].map((img) => sourcebookIconFor({ type: "feat", img }, book)), [book.img, book.img, book.img]);
eq("E2 a chosen picture, the book's own, another kind, or no entry: left alone", [sourcebookIconFor({ type: "feat", img: "worlds/mine/me.webp" }, book), sourcebookIconFor({ type: "feat", img: book.img }, book), sourcebookIconFor({ type: "weapon", img: "icons/svg/book.svg" }, book), sourcebookIconFor({ type: "feat", img: "icons/svg/upgrade.svg" }, null), sourcebookIconFor({ type: "feat", img: "icons/svg/upgrade.svg" }, { img: "icons/svg/book.svg" })], ["", "", "", "", ""]);
const si = read("module", "sourcebook-icons.mjs");
ok("E3 the acting GM, once, writing the picture alone", si.includes('Hooks.once("ready"') && si.includes("if (!isActingGM()) return;") && si.includes("out.push({ _id: item.id, img });") && read("scripts", "trg-prime.mjs").includes("  registerSourcebookIconHooks();"));

{
  const v = (s) => { const [a, b, c] = String(s).split(".").map(Number); return a * 1e6 + b * 1e3 + c; };
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.112 or later, in both places", v(sys.version) >= v("3.721.112") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.112/.test(read("CHANGELOG.md")) && /R-0186[\s\S]*R-0187/.test(read("Reports", "release-notes-3.721.112.md")) && /## R-0187[\s\S]*## R-0186/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}
if (failures.length) { console.log(`verify-fixes-3721-112: ${checks} checks — ${failures.length} FAILED`); for (const x of failures) console.log(`  ✗ ${x}`); process.exit(1); }
console.log(`verify-fixes-3721-112: ${checks} checks — all green.`);
process.exit(0);
