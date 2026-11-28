#!/usr/bin/env node
/**
 * verify-fixes-3721-0 — trained fists that deal their Versatile type by
 * default (R-0053).
 *
 * Graham, 28 November 2026, of Inner Tempest's Powerful Fists: "This
 * ability allows the character to select Bludgeoning as a versatile damage.
 * This works well, but in reality most characters will always choose
 * Bludgeoning as default damage. When a character has this ability, can you
 * please make Bludgeoning the default and Subdual the versatile option."
 *
 *   A  the declaration (`unarmedDamage.versatileDefault`) and the Strike's view
 *   B  the choice a Strike offers, in order
 *   C  the Strike and the standalone damage roll read it
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";
import * as up from "../module/combat/unarmed-profile.mjs";
import * as sto from "../module/combat/strike-type-options.mjs";
import { extractVersatileType } from "../module/combat/attack.mjs";
import { stoneFistProfile } from "../module/elixirs.mjs";

let checks = 0;
const failures = [];
function ok(label, condition, detail = "") {
  checks += 1;
  if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
}
function equal(label, actual, expected) { ok(label, JSON.stringify(actual) === JSON.stringify(expected), `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`); }
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");

const FISTS = { natural: true, category: "unarmed", damageType: "subdual", damage: "1d4", traits: "" };
const carrier = (unarmedDamage, name = "Powerful Fists") => ({ name, flags: { "trg-prime": { unarmedDamage } } });
const BASE = { die: "1d6", versatile: "B", perBAB: { every: 3, value: 1 }, countsAs: { magical: 3 } };
const rowsNew = up.declaredUnarmedRows([carrier({ ...BASE, versatileDefault: true })]);
const rowsOld = up.declaredUnarmedRows([carrier(BASE)]);
const viewOf = (weapon, rows, bab = 0) => up.withUnarmedProfile(weapon, up.unarmedProfile(weapon, rows, bab));
const choicesOf = (view, options = []) => sto.strikeTypeChoices(view, options, extractVersatileType(view.traits));

/* A — the declaration ------------------------------------------------- */
equal("A1 declared: the profile says the Versatile type is the default", [up.unarmedProfile(FISTS, rowsNew, 0).versatile, up.unarmedProfile(FISTS, rowsNew, 0).versatileDefault], ["B", true]);
equal("A2 not declared: it is not (a 3.667.0 declaration reads as before)", [up.unarmedProfile(FISTS, rowsOld, 0).versatile, up.unarmedProfile(FISTS, rowsOld, 0).versatileDefault], ["B", false]);
equal("A3 only a real true declares it", ["true", 1, "yes", null].map((v) => up.unarmedProfile(FISTS, up.declaredUnarmedRows([carrier({ ...BASE, versatileDefault: v })]), 0).versatileDefault), [false, false, false, false]);
equal("A4 a default with no Versatile letter is nothing", up.unarmedProfile(FISTS, up.declaredUnarmedRows([carrier({ die: "1d6", versatileDefault: true })]), 0).versatileDefault, false);
equal("A5 the fists stay the subdual Unarmed Strike: the view keeps its type, die and trait, and is marked", (() => { const v = viewOf(FISTS, rowsNew); return [v.damageType, v.damage, v.traits, v.versatileDefault, up.isUnarmedStrike(v), up.countsAsUnarmed(v)]; })(), ["subdual", "1d6", "Versatile B", true, true, true]);
equal("A6 undeclared, the view carries no mark", "versatileDefault" in viewOf(FISTS, rowsOld), false);
equal("A7 a fist with a Versatile trait of its own keeps its own order", (() => { const v = viewOf({ ...FISTS, traits: "Versatile P" }, rowsNew); return [v.traits, "versatileDefault" in v]; })(), ["Versatile P", false]);
equal("A8 a Monastic weapon is given neither the letter nor the default", (() => { const w = { category: "Simple", damageType: "piercing", damage: "1d4", traits: "Monastic" }; const v = viewOf(w, rowsNew, 3); return [v.traits, "versatileDefault" in v, up.unarmedProfile(w, rowsNew, 3).versatileDefault]; })(), ["Monastic", false, false]);
equal("A9 the default goes with the letter that declared it", [
  up.unarmedProfile(FISTS, up.declaredUnarmedRows([carrier({ ...BASE, versatileDefault: true }), carrier({ versatile: "P" }, "Other")]), 0),
  up.unarmedProfile(FISTS, up.declaredUnarmedRows([carrier({ versatile: "P" }, "Other"), carrier({ ...BASE, versatileDefault: true })]), 0)
].map((p) => [p.versatile, p.versatileDefault]), [["P", false], ["B", true]]);
equal("A10 the rest of the profile is unchanged by it", (() => { const a = up.unarmedProfile(FISTS, rowsNew, 9); const b = up.unarmedProfile(FISTS, rowsOld, 9); return [a.damage, a.flat, a.magical, a.flatLabel] .concat([b.damage, b.flat, b.magical, b.flatLabel]); })(), ["1d6", 3, true, "Powerful Fists +3", "1d6", 3, true, "Powerful Fists +3"]);

/* B — the choice ------------------------------------------------------ */
equal("B1 declared: bludgeoning first as the normal type, subdual as the Versatile one", choicesOf(viewOf(FISTS, rowsNew)), [{ type: "bludgeoning", source: "normal" }, { type: "subdual", source: "Versatile" }]);
equal("B2 not declared: subdual first, bludgeoning the Versatile one, as before", choicesOf(viewOf(FISTS, rowsOld)), [{ type: "subdual", source: "normal" }, { type: "bludgeoning", source: "Versatile" }]);
equal("B3 an ordinary Versatile weapon is untouched", choicesOf({ damageType: "slashing", traits: "Versatile P" }), [{ type: "slashing", source: "normal" }, { type: "piercing", source: "Versatile" }]);
equal("B4 the mark without a Versatile type changes nothing", sto.strikeTypeChoices({ damageType: "subdual", versatileDefault: true }, [], null), [{ type: "subdual", source: "normal" }]);
equal("B5 only a real true is the mark", sto.strikeTypeChoices({ damageType: "subdual", versatileDefault: "true" }, [], "bludgeoning").map((c) => c.type), ["subdual", "bludgeoning"]);
const essence = sto.declaredStrikeTypeOptions([{ name: "Essence Attacks", flags: { "trg-prime": { strikeTypeOption: { type: "essence", label: "Essence Attacks", magical: true } } } }]);
equal("B6 a declared option still follows the two", choicesOf(viewOf(FISTS, rowsNew), essence).map((c) => c.type), ["bludgeoning", "subdual", "essence"]);
equal("B7 neither of the fists' own two types is made magical by the order", [sto.strikeTypeIsMagical(viewOf(FISTS, rowsNew), [], "bludgeoning", "bludgeoning"), sto.strikeTypeIsMagical(viewOf(FISTS, rowsNew), [], "subdual", "bludgeoning")], [false, false]);
equal("B8 Fist of Rock still wins: bludgeoning and nothing to ask", (() => { const v = { ...viewOf(FISTS, rowsNew), ...stoneFistProfile(FISTS, true) }; return choicesOf(v).map((c) => c.type); })(), ["bludgeoning"]);

/* C — the workflow ---------------------------------------------------- */
const aw = read("module", "combat", "attack-workflow.mjs");
ok("C1 the Strike asks from the view the profile marked, and deals what is chosen",
  /const trainedFist = withUnarmedProfile\(armouredFist\.data, unarmedHere\);/.test(aw)
  && /const damageTypeChoices = forcedTypes\.length \? forcedTypes : strikeTypeChoices\(abilityData, strikeTypeOptions, versatileAlternate\);/.test(aw)
  && /versatileDamageType = await promptVersatileDamageType\(weapon\.name, damageTypeChoices\);/.test(aw));
ok("C2 the first choice is the one the dialog has ticked, and the one a closed form falls back to",
  /\$\{i === 0 \? " checked" : ""\}/.test(aw) && /const normalType = choices\[0\]\?\.type \?\? "";/.test(aw) && /return result\.damageType \|\| normalType;/.test(aw));
ok("C3 the standalone damage roll reads the trained fists too, Fist of Rock over them",
  /const standaloneTrained = withUnarmedProfile\(weaponData, unarmedProfileFor\(actor, weaponData\)\);\n  const standaloneTypeData = standaloneFist \? \{ \.\.\.standaloneTrained, \.\.\.standaloneFist \} : standaloneTrained;\n  const versatileAlternate = extractVersatileType\(standaloneTypeData\.traits\);/.test(aw)
  && /const standaloneAbilityData = abilityStrikeView\(standaloneTypeData, /.test(aw));
ok("C4 …and with nothing chosen deals the default type, only for a view so marked",
  /damageTypeOverride: showVersatile \? result\.damageType \|\| \(standaloneTypeData\.versatileDefault \? standaloneTypeChoices\[0\]\.type : null\)\n/.test(aw));
ok("C5 Fist of Rock is read once on that roll", aw.split("const standaloneFist = stoneFistProfile(").length - 1 === 1 && aw.indexOf("const standaloneFist = stoneFistProfile(") < aw.indexOf("const standaloneTrained = "));

const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.0 or later, in both files", atLeast(system.version, "3.721.0") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-0: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-0: OK — ${checks} checks.\n`);
