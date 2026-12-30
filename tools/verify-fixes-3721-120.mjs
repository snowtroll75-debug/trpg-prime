#!/usr/bin/env node
/**
 * verify-fixes-3721-120 — R-0198: the character sheet reviewed: attacks and
 * conditions where they are used, the Combat tab folded, search, narrow sheets. Graham, 29 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
globalThis.foundry ??= { utils: {}, applications: { api: {}, ux: {} } };
const { attackCards } = await import("../module/combat/standing-strike.mjs");
const { conditionStrip } = await import("../module/sheets/condition-strip.mjs");
const { nameMatches, wireSheetSearch } = await import("../module/sheets/list-filters.mjs");

// A character with these weapons, scores and extras.
const weapon = (id, system, flags = {}) => ({ id, name: id, type: "weapon", flags, system: { damage: "1d8", damageType: "slashing", attackMode: "melee", traits: "", group: "sword", equipped: true, size: "medium", category: "martial", quality: "standard", ...system } });
const actorWith = ({ items = [], bab = 0, strength = 0, dexterity = 0, effects = [] }) => {
  const list = Object.assign([...items], { get: (id) => items.find((i) => i.id === id) });
  return {
    type: "character", items: list, effects, appliedEffects: effects, getFlag: () => null, hasCondition: () => false, getConditionValue: () => 0,
    system: { identity: { size: "medium", level: 6 }, attributes: { strength: { total: strength }, dexterity: { total: dexterity } },
      combat: { bab: { total: bab }, attack: { total: bab + strength, ability: strength, checkModifiers: [{ label: "BAB and ability", value: bab + strength, type: "untyped" }] } } }
  };
};
const cardsOf = (spec) => attackCards(actorWith(spec), spec.items.filter((i) => i.type === "weapon").map((i) => ({ id: i.id, name: i.name, system: i.system })));
const said = (c) => c.map((x) => [x.name, x.strikeDamage]);

eq("A1 Graham's greatsword: 2d6 at BAB 6 is 4d6, and Strength ×1.5 in two hands", said(cardsOf({ items: [weapon("Greatsword", { damage: "2d6", size: "large", traits: "Two-Handed" })], bab: 6, strength: 4 })), [["Greatsword", "4d6+6"]]);
eq("A2 one hand adds Strength once; a bow, none", said(cardsOf({ items: [weapon("Longsword", {}), weapon("Longbow", { attackMode: "missile", group: "bow" })], bab: 0, strength: 3 })), [["Longsword", "1d8+3"], ["Longbow", "1d8"]]);
const bow = cardsOf({ items: [weapon("Longbow", { attackMode: "missile", group: "bow", range: "100" }), weapon("Longsword", {})], bab: 4, strength: 1, dexterity: 5 });
eq("A3 a bow attacks with Dexterity, a longsword with Strength", Number(bow[0].attack) - Number(bow[1].attack), 4);
eq("A4 the range is said for what has one", [bow[0].range, bow[1].range], ["100", ""]);
eq("A5 a weapon not in hand is not listed; a natural one always is", cardsOf({ items: [weapon("Dagger", { equipped: false }), weapon("Claw", { equipped: false, natural: true })] }).map((c) => c.name), ["Claw"]);
eq("A6 the weapon's own attack bonus is in the total, and in what made it", (() => { const [a, b] = cardsOf({ items: [weapon("Plain", {}), weapon("Fine", { attackBonus: 2 })] }); return [Number(b.attack) - Number(a.attack), b.attackTooltip.includes("Fine +2")]; })(), [2, true]);
eq("A7 Potency and an old flat bonus are one number", said(cardsOf({ items: [weapon("Runed", { damage: "1d8+1", runeDamageBonus: 2 })], strength: 1 })), [["Runed", "1d8+4"]]);
eq("A8 the creature's own second damage is said beside it", said(cardsOf({ items: [weapon("Bite", { natural: true }, { "trg-prime": { creatureAttack: { secondary: { dice: "2d6", type: "fire" } } } })] })), [["Bite", "1d8 + 2d6 fire"]]);

// WHAT THE ROLLS ADD, COUNTED: a new row in either is a question for the card.
const workflow = read("module", "combat", "attack-workflow.mjs");
const between = (from, to) => workflow.slice(workflow.indexOf(from), workflow.indexOf(to));
eq("B1 the attack roll's rows: a new one must be standing (add it to standingAttack) or the roll's alone", (between("export async function rollWeaponAttack(", "export async function rollCriticalInjury(").match(/modifiers\.push\(/g) ?? []).length, 59);
eq("B2 the damage's additions, likewise (standingDamage)", (between("async function resolveWeaponDamageInScope(", "async function strikeDistanceFeet(").match(/formula \+= /g) ?? []).length, 30);

eq("C1 one chip a condition, the higher value, both sources; a switched-off one is not shown", conditionStrip([
  { conditionLabel: "Prone", origin: "Trip" }, { conditionLabel: "Frightened", valued: true, value: 1, origin: "Dragon", duration: "—" },
  { conditionLabel: "Frightened", valued: true, value: 3, origin: "Ghost" }, { conditionLabel: "Blinded", disabled: true }
]).map((c) => [c.label, c.value, c.tooltip.split("\n").slice(1, -1)]), [["Frightened", 3, ["Dragon", "Ghost"]], ["Prone", null, ["Trip"]]]);
eq("C2 recurring damage by its type", conditionStrip([{ conditionLabel: "Recurring", valued: true, value: 2, damageType: "fire" }, { conditionLabel: "Recurring", valued: true, value: 1, damageType: "acid" }]).map((c) => c.label), ["Recurring (acid)", "Recurring (fire)"]);

eq("C3 Prone has a status and no flag; an effect that is no condition has no chip; \"None\" is not said", conditionStrip([{ name: "Prone", statusLabels: ["Prone"], origin: "None", duration: "None" }, { name: "Bless", statusLabels: [] }]).map((c) => [c.label, c.tooltip]), [["Prone", "Prone\nClick for the Effects tab"]]);

eq("D1 every word, in any order, either case; nothing typed is everything", [nameMatches("Weapon Focus (Bow)", "bow weap"), nameMatches("Weapon Focus (Bow)", "bow axe"), nameMatches("x", "  ")], [true, false, true]);
{
  const cl = () => { const set = new Set(); return { set, toggle: (c, on) => (on ? set.add(c) : set.delete(c)) }; };
  const row = (name) => ({ classList: cl(), querySelector: () => ({ textContent: name }) });
  const cards = [[row("Power Attack"), row("Dodge")], [row("Low-Light Vision")], []].map((rows) => ({ rows, classList: cl(), querySelectorAll: () => rows }));
  const on = {};
  const input = { dataset: { sheetSearch: "features" }, value: "", addEventListener: (k, fn) => { on[k] = fn; }, closest: () => ({ classList: cl(), querySelectorAll: () => cards }) };
  const searches = {};
  wireSheetSearch({ querySelectorAll: () => [input] }, searches);
  const hidden = () => [cards.map((c) => c.classList.set.has("search-hidden")), cards[0].rows.map((r) => r.classList.set.has("search-hidden"))];
  const before = hidden();
  input.value = "power"; on.input();
  let stopped = false; on.change({ stopPropagation: () => { stopped = true; } });
  let held = false; on.keydown({ key: "Enter", preventDefault: () => { held = true; } });
  eq("D2 rows and empty cards go, what is typed is kept, and typing saves nothing", [before, hidden(), searches.features, stopped, held], [[[false, false, false], [false, false]], [[false, true, true], [false, true]], "power", true, true]);
}

const hbs = read("templates", "actor", "actor-sheet.hbs");
const combat = hbs.slice(hbs.indexOf('      data-tab="combat"\n'), hbs.indexOf('      data-tab="actions"\n'));
ok("E1 the Attacks card, not on a vehicle, with its rolls", /\{\{#unless isVehicle\}\}\s*<article class="ornate-card item-section attacks-card">/.test(combat) && combat.includes('data-action="rollWeaponAttack"') && combat.includes('data-action="rollWeaponDamage"') && combat.includes("{{item.attack}}") && combat.includes("{{item.strikeDamage}}"));
for (const key of ["combatAttack", "combatSaves", "combatProtection"]) {
  ok(`E2 ${key} folds, its fields hidden and not left out`, combat.includes(`data-magic-card="${key}"`) && combat.includes(`<div class="magic-card-body"{{#unless cardOpen.${key}}} hidden{{/unless}}>`));
}
const fields = [...combat.matchAll(/name="(system\.[\w.]+)"/g)].map((m) => m[1]);
ok("E3 each field is in the form once", new Set(fields).size === fields.length && ["system.combat.attack.class", "system.combat.deathState", "system.combat.saves.will.other", "system.combat.naturalArmourBase.natural", "system.combat.map"].every((f) => fields.includes(f)), String(fields.length));
const card = (key) => { const i = combat.indexOf(`data-magic-card="${key}"`); const c = combat.slice(i, combat.indexOf("</article>", i)); return c.slice(0, c.indexOf('<div class="magic-card-body"')); };
ok("E4 on show: the totals, what only a roll adds, the saves, Doomed and Soul Drain, the suits warning", ["system.combat.attack.total", "system.combat.defence.total", "system.combat.bab.total", "combatMatrix.attackRollOnly"].every((t) => card("combatAttack").includes(t)) && ['data-save="fortitude"', 'data-save="will"', "promptSetDoomed", "promptSetSoulDrain", "rollLuckCheck"].every((t) => card("combatSaves").includes(t)) && ["totalDR", "system.combat.shield.blockDR", "suitsWarning"].every((t) => card("combatProtection").includes(t)));
ok("E5 the tags balance", ["article", "div", "label", "button", "details"].every((t) => (combat.match(new RegExp(`<${t}[\\s>]`, "g")) ?? []).length === (combat.match(new RegExp(`</${t}>`, "g")) ?? []).length));
const header = hbs.slice(0, hbs.indexOf("</header>"));
ok("F1 conditions are in the header, and open the Effects tab", /\{\{#each activeConditions\}\}\s*<button[^>]*data-action="selectTab" data-player-ok data-tab="effects"/.test(header) && header.indexOf("activeConditions") > header.indexOf('class="resource conviction"'));
ok("F2 no hint names a tab that is not there", !/Character tab|Attributes tab|Identity tab|Foundations below/.test(hbs));
ok("F3 the rare buttons are under More, on both tabs", ["rollExhaustionCheck", "rollSleepingInArmour", "rollFalling", "rollCounteractCheck", "rollFatigueRecovery", "rollFrightenedRecovery", "rollSickenedRetch"].every((a) => { const at = hbs.indexOf(`data-action="${a}"`); return hbs.lastIndexOf('<details class="more-menu">', at) > hbs.lastIndexOf("</details>", at); }));
ok("F4 a search box on both tabs, with no name to save", ["features", "items"].every((t) => new RegExp(`<input type="search" data-sheet-search="${t}" value="\\{\\{searches\\.${t}\\}\\}"`).test(hbs)) && !/data-sheet-search="\w+"[^>]*name=/.test(hbs));
const sheet = read("module", "sheets", "actor-sheet.mjs");
ok("G1 the sheet hands them over", ["context.attackCards = isVehicleActor(actor) ? [] : attackCards(actor, context.itemGroups.weapons);", "context.activeConditions = conditionStrip(Array.from(actor.appliedEffects ?? [])", "statusLabels: Array.from(effect.statuses ?? []).map((id) => CONDITIONS[id]?.label)", "context.cardOpen = Object.fromEntries([...this.#openMagicCards].map((key) => [key, true]));", "wireSheetSearch(this.element, this.#searches);"].every((t) => sheet.includes(t)));
const css = read("styles", "trg-prime.css");
ok("H1 the tab bar takes however many tabs there are", /\.trg-prime \.sheet-tabs \{[^}]*grid-auto-columns: minmax\(0, 1fr\);\s*grid-auto-flow: column;/.test(css) && !/repeat\(10, minmax/.test(css));
ok("H2 narrow is the sheet's own width", css.includes("container: trg-actor-sheet / inline-size;") && css.includes("@container trg-actor-sheet (max-width: 900px)") && css.includes("@container trg-actor-sheet (max-width: 760px)"));

{
  const v = (s) => String(s).split(".").reduce((n, x) => n * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.120 or later, in both places", v(sys.version) >= v("3.721.120") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0198/.test(read("Reports", "release-notes-3.721.120.md")) && /## R-0198/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.120/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-120: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-120: ${checks} checks — all green.`);
