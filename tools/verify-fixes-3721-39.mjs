#!/usr/bin/env node
/**
 * verify-fixes-3721-39 — a levelled alchemical item says its level in its
 * name (R-0097); the compendium refresh keeps that level (R-0098); every
 * alchemical item but a bomb has a Use button (R-0099).
 *
 * Graham, 10 December 2026: "if an item is created at a higher level this
 * needs to be represented in brackets in the item name so Health (3), Health
 * (5) etc. Otherwise how does the player know which is which. Secondly, there
 * is no button to use a Health elixir and this may affect others."
 * Ruled the same day: the base level keeps its plain name; items already
 * levelled are renamed on Migrate World where they still carry the
 * compendium's name; the refresh keeps a levelled item's level and price.
 *
 *   N  the name, pure, against the real alchemical pack
 *   M  the migration
 *   F  the compendium refresh
 *   U  the Use button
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

const lv = await load("module", "alchemical-levels.mjs");
const st = await load("module", "item-stacking.mjs");
const ALCH = await packDocs("alchemical");
const A = (name) => structuredClone(ALCH.find((d) => d.name === name));
const at = (item, level) => ({ ...structuredClone(item), system: { ...structuredClone(item.system), itemLevel: level } });
const NAMES = new Set(ALCH.map((d) => d.name));

/* N — the name */
const health = A("Health");
ok("N1 the base level keeps the plain name (ruled)", lv.alchemicalLevelName(health) === "Health" && lv.alchemicalLevelName(health, 1) === "Health");
ok("N2 above it, the level in brackets: Health (3), Health (5)",
  lv.alchemicalLevelName(health, 3) === "Health (3)" && lv.alchemicalLevelName(health, 5) === "Health (5)");
ok("N3 a base above 1 is still plain at its base: Toxic Gas, Toxic Gas (5)",
  lv.alchemicalLevelName(A("Toxic Gas"), 2) === "Toxic Gas" && lv.alchemicalLevelName(A("Toxic Gas"), 5) === "Toxic Gas (5)");
ok("N4 re-levelling replaces the bracket rather than adding one",
  lv.alchemicalLevelName({ ...at(health, 3), name: "Health (3)" }, 5) === "Health (5)"
  && lv.alchemicalLevelName({ ...at(health, 3), name: "Health (3)" }, 1) === "Health");
const speed = A("Speed");
const plans = lv.alchemicalLevelChoices(speed).filter((c) => c.level === 6);
const speedNames = plans.map((c) => lv.alchemicalLevelName(speed, c.level, c.plan));
ok("N5 Speed's two level-6 plans are told apart by their names",
  plans.length === 2 && new Set(speedNames).size === 2 && speedNames.every((n) => /^Speed \(6: \+\d+ ft, .+\)$/.test(n)), JSON.stringify(speedNames));
ok("N6 the plain name is recovered from any bracket this adds, and a name without one is left alone",
  lv.plainAlchemicalName("Health (5)") === "Health" && lv.plainAlchemicalName("Speed (6: +10 ft, 1 minute)") === "Speed"
  && lv.plainAlchemicalName("Grandmother's Remedy") === "Grandmother's Remedy" && lv.plainAlchemicalName("Health (spare)") === "Health (spare)");
const made = lv.withAlchemicalLevel(health, lv.alchemicalChoiceFor(health, "5"));
ok("N7 made at a level (picker or drop), it is named for it, and the data handed in is not", made.name === "Health (5)" && health.name === "Health");
ok("N8 made at its base, plain", lv.withAlchemicalLevel(health, lv.alchemicalChoiceFor(health, "1")).name === "Health");
const update = lv.alchemicalLevelUpdate(lv.alchemicalChoiceFor(health, "7"), { ...at(health, 3), name: "Health (3)" });
ok("N9 Craft at Level's update renames it", update.name === "Health (7)" && update["system.itemLevel"] === 7 && update["system.price"] === 525);
ok("N10 without the item, the update is the three fields it always was", !("name" in lv.alchemicalLevelUpdate(lv.alchemicalChoiceFor(health, "7"))));
ok("N11 two Health (5) still stack; a Health (5) and a Health (3) do not",
  st.findStackTarget([made], lv.withAlchemicalLevel(health, lv.alchemicalChoiceFor(health, "5"))) === made
  && st.findStackTarget([made], lv.withAlchemicalLevel(health, lv.alchemicalChoiceFor(health, "3"))) === null);

/* M — the migration */
ok("M1 a Health at level 5 still named 'Health' becomes 'Health (5)'", lv.levelledNameFor(at(health, 5), NAMES) === "Health (5)");
ok("M2 one at its base is left", lv.levelledNameFor(at(health, 1), NAMES) === null);
ok("M3 a name somebody chose is left, levelled or not", lv.levelledNameFor({ ...at(health, 5), name: "Brother Aldo's Tonic" }, NAMES) === null);
ok("M4 one already bracketed is left", lv.levelledNameFor({ ...at(health, 5), name: "Health (5)" }, NAMES) === null);
ok("M5 an item with no ladder, and anything not alchemical, is left",
  lv.levelledNameFor(at(A("Fist of Rock"), 9), NAMES) === null && lv.levelledNameFor({ name: "Health", type: "gear", system: { itemLevel: 5 }, flags: {} }, NAMES) === null);
const mig = strip(read("module", "migration.mjs"));
ok("M6 the schema is raised and the pass gated at 3.721.39",
  /export const TRG_SCHEMA_VERSION = "3\.721\.(?:39|51|52|85|95)";/.test(mig) /* 3.721.51 raised it again (R-0112) */
  && /runIf\("3\.721\.39", "levelled alchemical items take their level in their name",\s*\(\) => migrateLevelledNames\(\[\.\.\.actors, \.\.\.tokenActors\], Array\.from\(game\.items \?\? \[\]\)\)\)\)/.test(mig));
const pass = mig.slice(mig.indexOf("async function migrateLevelledNames("));
ok("M7 the pass reads the plain names from the alchemical pack and renames through levelledNameFor",
  /const pack = contentPack\("alchemical"\);/.test(pass) && /new Set\(Array\.from\(index \?\? \[\]\)\.map\(\(entry\) => entry\.name\)\)/.test(pass)
  && (pass.match(/levelledNameFor\(item, plainNames\)/g) ?? []).length === 2);
ok("M8 the GM is told what was renamed", /Levelled alchemical items renamed/.test(read("module", "migration.mjs")) && /if \(result\.levelledNames\?\.length\) \{/.test(mig));

/* F — the refresh */
ok("F1 a levelled item's level and price are kept", lv.refreshKeepsField(at(health, 5), health, "itemLevel") && lv.refreshKeepsField(at(health, 5), health, "price"));
ok("F2 at its base they refresh as before", !lv.refreshKeepsField(at(health, 1), health, "itemLevel") && !lv.refreshKeepsField(at(health, 1), health, "price"));
ok("F3 every other field refreshes", !lv.refreshKeepsField(at(health, 5), health, "weight") && !lv.refreshKeepsField(at(health, 5), health, "description"));
ok("F4 an item with no ladder refreshes its level as before", !lv.refreshKeepsField(at(A("Fist of Rock"), 9), A("Fist of Rock"), "itemLevel"));
const refresh = strip(read("module", "compendium-refresh.mjs"));
ok("F5 the refresh asks it, field by field", /if \(refreshKeepsField\(item, source, path\)\) continue;/.test(refresh)
  && refresh.indexOf("if (refreshKeepsField(item, source, path)) continue;") < refresh.indexOf("record(path, current[path], value);"));

/* U — the Use button */
const sheet = strip(read("module", "sheets", "actor-sheet.mjs"));
const block = sheet.slice(sheet.indexOf("const bomb = bombAt(item);"), sheet.indexOf("groups.consumables.push(row);"));
ok("U1 an alchemical item that is not a bomb gets the Use button",
  /if \(!bomb\) \{\s*const verb = alchemicalUseVerb\(alchemical\.section\);\s*const does = [^;]+;\s*row\.canUseConsumable = true;/.test(block));
ok("U2 …saying what it does at its level", /const does = alchemicalLevelSummary\(item, Number\(item\.system\?\.itemLevel \?\? alchemical\.baseLevel \?\? 1\)\);/.test(block)
  && /row\.consumableTip = `\$\{verb\} it\$\{does \? ` — \$\{does\}` : ""\}`;/.test(block));
ok("U3 a bomb keeps its throw button and gets no Use button", /if \(bomb\) \{\s*row\.isBomb = true;/.test(block) && block.indexOf("if (!bomb) {") > -1);
ok("U4 the verbs: Drink an elixir, Apply an oil or poison, Use a herb",
  /if \(key === "elixir"\) return "Drink";/.test(sheet) && /if \(key === "oil" \|\| key === "poison"\) return "Apply";/.test(sheet) && /return "Use";\s*\}/.test(sheet));
const hbs = read("templates", "actor", "actor-sheet.hbs");
ok("U5 the button's tooltip is the item's own when it has one",
  /data-action="useConsumable" data-tooltip="\{\{#if item\.consumableTip\}\}\{\{item\.consumableTip\}\}\{\{else\}\}/.test(hbs));
const use = strip(read("module", "consumable-use-workflow.mjs"));
ok("U6 the button reaches what already drinks, applies and coats them",
  /if \(poisonAfflictionOf\(item\)\) return usePoison\(actor, item\);/.test(use) && /if \(oilOf\(item\)\) return useOil\(actor, item\);/.test(use)
  && /if \(isAlchemicalConsumable\(item\) && !isBomb\(item\)\) return useAlchemical\(actor, item\);/.test(use));

/* R — the record */
const log = read("TRG_PRIME_REPAIR_LOG.md");
ok("R1 the repair log carries the three entries", /## R-0097 /.test(log) && /## R-0098 /.test(log) && /## R-0099 /.test(log));
ok("R2 the release notes and the changelog say so", /R-0097/.test(read("Reports/release-notes-3.721.39.md")) && /## 3\.721\.39 — 10 December 2026/.test(read("CHANGELOG.md")));
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.39 or later, in both files", atLeast(system.version, "3.721.39") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stdout.write(`verify-fixes-3721-39: ${failures.length} of ${checks} FAILED\n${failures.map((f) => `  ✗ ${f}`).join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-39: OK — ${checks} checks.\n`);
