#!/usr/bin/env node
/**
 * verify-fixes-3721-115 — R-0193: the Magic tab's cards are one line until
 * opened, and the line says what is owed. Graham, 29 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const { magicFolds } = await import("../module/sheets/magic-folds.mjs");
// Each card's line, as the sheet gets it.
const lineOf = ({ summary, owed }) => ({ summary, owed });
const F = {
  magicFolds,
  repertoireLine: (r) => lineOf(magicFolds({ repertoire: r }).repertoire),
  cantripLine: (c) => lineOf(magicFolds({ knownCantrips: c }).knownCantrips),
  memorisationLine: (m) => lineOf(magicFolds({ memorisation: m }).memorisation),
  slotLine: (g) => lineOf(magicFolds({ featSpellSlots: [g] }).slotCards[0].fold),
  archetypeLine: (a) => lineOf(magicFolds({ archetypeCasting: [a] }).archetypeCards[0].fold),
  controlLine: (magic) => magicFolds({ magic }).power.control
};

eq("A1 a full repertoire owes nothing", F.repertoireLine({ picked: 6, allowed: 6, remaining: 0, swapsLeft: 2 }), { summary: "6 / 6 spells · 2 swaps left", owed: "" });
eq("A2 a pick owed is said", F.repertoireLine({ picked: 5, allowed: 6, remaining: 1 }), { summary: "5 / 6 spells", owed: "1 spell to choose" });
eq("A3 cantrips", F.cantripLine({ picked: 2, allowed: 4, remaining: 2 }), { summary: "2 / 4 known", owed: "2 cantrips to choose" });
eq("A4 slots: empty ones, a spell whose slot has gone, a feat granting nothing", F.slotLine({ total: 3, filled: 2, empty: 1, orphaned: [{}], suppressed: [{}, {}] }), { summary: "2 / 3 filled", owed: "1 slot empty · 1 spell with no slot · 2 feats granting nothing" });
eq("A5 the learned day, a granted tradition's slots with it", F.memorisationLine({ leveledPicked: 3, leveledAllowed: 4, leveledRemaining: 1, cantripsPicked: 4, cantripsAllowed: 4, cantripsRemaining: 0, granted: [{ label: "Divinity", picked: 0, slots: 1 }] }), { summary: "3 / 4 spells · 0 / 1 Divinity · 4 / 4 cantrips", owed: "2 spells to memorise" });
eq("A6 the Arcanist: today's cantrips and slots; an empty book first", [F.archetypeLine({ keepsBookItem: true, permanentPicked: 4, permanentAllowed: 4, dailyPicked: 1, dailyAllowed: 2, slotGroup: { total: 1, filled: 1, empty: 0 } }), F.archetypeLine({ keepsBookItem: true, blockedOnBook: true, permanentAllowed: 4, dailyAllowed: 2 }).owed], [{ summary: "1 / 2 cantrips today · slots 1 / 1 filled", owed: "1 cantrip to prepare" }, "Spellbook has no cantrips"]);
eq("A7 another archetype", F.archetypeLine({ permanentPicked: 1, permanentAllowed: 2 }), { summary: "1 / 2 known", owed: "1 cantrip to choose" });
eq("A8 control is on the line only while something is controlled, and says when it is over", [F.controlLine({ controlLevels: 5 }), F.controlLine({ controlLevels: 5, controlLevelsUsed: 5 }), F.controlLine({ controlLevels: 5, controlLevelsUsed: 6 })], [null, { text: "5 / 5", over: false }, { text: "6 / 5", over: true }]);
const given = [{ key: "arcanist" }, { key: "priest" }];
const folds = F.magicFolds({ repertoire: {}, archetypeCasting: given, featSpellSlots: [{ tradition: "arcane" }] }, new Set(["archetype-priest"]));
eq("B1 closed until opened, each by its own key; a card the caster has not is not made", [folds.power.open, folds.repertoire.open, folds.archetypeCards.map((a) => a.fold.open), folds.slotCards[0].fold.key, folds.memorisation, folds.knownCantrips], [false, false, [false, true], "slots-arcane", null, null]);
ok("B2 the rows handed in are untouched", given.every((a) => !("fold" in a)));

const hbs = read("templates", "actor", "actor-sheet.hbs");
const tab = hbs.slice(hbs.indexOf('<article class="ornate-card magic-summary'), hbs.indexOf('<article class="ornate-card spellbook">'));
const cards = tab.split("data-magic-card=").length - 1;
ok("C1 seven cards, each with a button and a body hidden, not left out", cards === 7 && tab.split('data-action="toggleMagicCard" data-player-ok').length === 8 && (tab.match(/<div class="magic-card-body"\{\{#unless [\w.]+\.open\}\} hidden\{\{\/unless\}\}>/g) ?? []).length === 7);
const line = tab.slice(tab.indexOf('<div class="magic-line">'), tab.indexOf('<div class="magic-card-body"'));
ok("C2 on show: the Spellcraft roll, its DC, Caster Level, and the focus in hand", line.includes('data-action="rollSpellcraft"') && line.includes("system.magic.spellcraft.dc") && line.includes("system.magic.casterLevelValue") && line.includes('name="system.magic.focusReady"') && !/name="system\.magic\.(tradition|castingAbility|casterLevel|bsb|focus|controlLevelsUsed)"/.test(line));
const names = ["system.magic.tradition", "system.magic.castingAbility", "system.magic.casterLevel", "system.magic.bsb", "system.resources.pp.base", "system.magic.focus", "system.magic.focusCasting", "system.magic.controlBonusPerLevel", "system.magic.controlLevelsUsed", ...["racial", "class", "item", "status", "other"].map((k) => `system.magic.spellcraft.${k}`)];
ok("C3 every field is still there, once", names.every((n) => tab.split(`name="${n}"`).length === 2), names.filter((n) => tab.split(`name="${n}"`).length !== 2).join(", "));
ok("C4 the focus in hand is drawn once whichever way", /\{\{#if system\.magic\.focusCasting\}\}[\s\S]*?name="system\.magic\.focusReady"[\s\S]*?\{\{#unless system\.magic\.focusCasting\}\}[\s\S]*?name="system\.magic\.focusReady"/.test(tab) && tab.split('name="system.magic.focusReady"').length === 3);
ok("C5 what is owed is on the line, outside the body", (tab.match(/\.owed\}\}<span class="magic-card-owed">/g) ?? []).length === 6);
ok("C6 the tags balance", ["article", "div", "label", "button"].every((t) => (tab.match(new RegExp(`<${t}[ >]`, "g")) ?? []).length === (tab.match(new RegExp(`</${t}>`, "g")) ?? []).length));
ok("C7 Active Spells and Stored Spell are not folded", /<article class="ornate-card active-spells">/.test(tab) && /<article class="ornate-card stored-spell">/.test(tab));

const sheet = read("module", "sheets", "actor-sheet.mjs");
const fn = sheet.slice(sheet.indexOf("static toggleMagicCard("), sheet.indexOf("static async skillDelete("));
ok("D1 wired, in place, and remembered on the sheet", sheet.includes("toggleMagicCard: TRGActorSheet.toggleMagicCard,") && fn.includes("this.#openMagicCards.add(key)") && fn.includes("panel.hidden = !open;") && !fn.includes("render("));
ok("D2 the folds are made after the cards", sheet.indexOf("context.memorisation = memorisationContext(actor);") < sheet.indexOf("context.magicFolds = magicFolds({ ...context, magic: system.magic }, this.#openMagicCards);"));
ok("D3 hidden stays hidden", /\.trg-prime \.magic-card-body\[hidden\] \{\s*display: none;/.test(read("styles", "trg-prime.css")));

{
  const v = (s) => String(s).split(".").reduce((n, x) => n * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.115 or later, in both places", v(sys.version) >= v("3.721.115") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0193/.test(read("Reports", "release-notes-3.721.115.md")) && /## R-0193/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.115/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-115: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-115: ${checks} checks — all green.`);
