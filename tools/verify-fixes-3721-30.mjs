#!/usr/bin/env node
/**
 * verify-fixes-3721-30 — two openings for Echoes of Steel Block 11 (Chapter 8, Magic Items),
 * approved by Graham on 8 December 2026 ("Yes to all"; then "Happy with your rulings"):
 *   D a rune raises its own item's DR (R-0085; Stoneguard, Blocking)
 *   T a shield thrown with Shield Bash (R-0086; Ricochet)
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
function ok(label, condition, detail = "") {
  checks += 1;
  if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
}
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");
const load = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const api = await load("module", "module-api.mjs");
const RD = await load("module", "rune-declarations.mjs");
const IT = await load("module", "items.mjs");
const SB = await load("module", "combat", "shield-bash.mjs");
const FT = await load("module", "data", "fumble-tables.mjs");

api.resetModuleRegistry();
api.registerRunes([
  { key: "vStone", name: "V Stoneguard", on: ["armour"], tiers: [{ level: 6, price: 2000 }, { level: 12, price: 16000 }, { level: 18, price: 180000 }],
    declares: { itemDR: { amount: [1, 2, 3], categories: [["light", "medium", "heavy"], ["medium", "heavy"], ["heavy"]] } } },
  { key: "vBlock", name: "V Blocking", on: ["shield"], tiers: [{ level: 5, price: 1250 }, { level: 10, price: 8000 }, { level: 15, price: 55000 }, { level: 20, price: 500000 }],
    declares: { itemDR: [1, 2, 3, 4] } },
  { key: "vFlat", name: "V Flat", on: ["armour", "shield"], level: 3, price: 100, declares: { itemDR: 2 } },
  { key: "vThrow", name: "V Ricochet", on: ["shield"], level: 7, price: 3500, declares: { thrownBash: { range: 20, returns: true } } },
  { key: "vPlain", name: "V Plain", on: ["armour", "shield"], level: 1, price: 10 }
], "verify");
const armour = (runes, category = "heavy", dr = 6) => ({ type: "armour", name: "Plate", system: { dr, runes, category, quality: "standard", material: "", superiorTraits: "", equipped: true, hp: { value: 10, max: 10 } }, flags: {} });
const shield = (runes, dr = 1) => ({ type: "shield", name: "Shield", system: { dr, runes, category: "heavy", quality: "standard", material: "", superiorTraits: "", equipped: true, hp: { value: 10, max: 10 }, shieldBashDamage: "1d6" }, flags: {} });

/* D — a rune raises its own item's DR */
ok("D1 a rune's itemDR is its tier's figure, read off the item",
  RD.runeItemDR(armour("V Stoneguard I")) === 1 && RD.runeItemDR(armour("V Stoneguard II")) === 2 && RD.runeItemDR(armour("V Stoneguard III")) === 3
  && RD.runeItemDR(shield("V Blocking IV")) === 4 && RD.runeItemDR(armour("V Flat")) === 2,
  JSON.stringify([RD.runeItemDR(armour("V Stoneguard I")), RD.runeItemDR(armour("V Stoneguard III")), RD.runeItemDR(shield("V Blocking IV")), RD.runeItemDR(armour("V Flat"))]));
ok("D2 a tier adds nothing on an item its categories do not allow",
  RD.runeItemDR(armour("V Stoneguard II", "light")) === 0 && RD.runeItemDR(armour("V Stoneguard II", "medium")) === 2
  && RD.runeItemDR(armour("V Stoneguard III", "medium")) === 0 && RD.runeItemDR(armour("V Stoneguard I", "light")) === 1);
ok("D3 no rune, a rune that declares nothing, or no item: nothing",
  RD.runeItemDR(armour("")) === 0 && RD.runeItemDR(armour("V Plain")) === 0 && RD.runeItemDR(null) === 0 && RD.runeItemDR(armour("Potency I")) === 0);
ok("D4 two declaring runes on one item are summed", RD.runeItemDR(armour("V Stoneguard I, V Flat")) === 3);
ok("D5 the armour's DR is its printed DR and the rune's, against any damage type",
  IT.effectiveArmourDR(armour("V Stoneguard III")) === 9 && IT.effectiveArmourDR(armour("")) === 6 && IT.effectiveArmourDR(armour("V Stoneguard III"), "fire") === 9
  && IT.effectiveArmourDR(armour("V Stoneguard I", "light", 0)) === 1);
ok("D6 the shield's DR is its printed DR and the rune's; a shield that prints none gains one",
  IT.effectiveShieldDR(shield("V Blocking II")) === 3 && IT.effectiveShieldDR(shield("")) === 1 && IT.effectiveShieldDR(shield("V Blocking I", 0)) === 1
  && IT.shieldBaseDR([shield("V Blocking I", 0), shield("", 0)]) === 1);
ok("D7 a destroyed shield still gives none, and a broken one its broken share",
  IT.effectiveShieldDR({ ...shield("V Blocking IV"), system: { ...shield("V Blocking IV").system, hp: { value: -5, max: 10 } } }) === 0
  && IT.effectiveShieldDR({ ...shield("V Blocking IV"), system: { ...shield("V Blocking IV").system, hp: { value: 0, max: 10 } } }) === 2);
const items = read("module", "items.mjs");
ok("D8 both figures are read where the item's own DR is, and nowhere else is the rune asked",
  /const baseDR = Math\.max\(0, Number\(item\.system\?\.dr\) \|\| 0\) \+ runeItemDR\(item\);/.test(items)
  && /const dr = Math\.max\(0, Number\(item\?\.system\?\.dr \?\? 0\) \+ mods\.drBonus \+ runeItemDR\(item\)\);/.test(items)
  && (items.match(/runeItemDR\(/g) ?? []).length === 2);

/* T — a shield thrown */
ok("T1 a shield carrying the declaration may be thrown; one that does not, may not",
  same(RD.runeThrownBash(shield("V Ricochet")), { range: 20, returns: true, label: "V Ricochet" }) && RD.runeThrownBash(shield("")) === null
  && RD.runeThrownBash(shield("V Blocking I")) === null && RD.runeThrownBash(null) === null);
ok("T2 a thrown bash is met at its range increments: none within the first, -4 for each beyond, refused beyond the sixth",
  same(SB.thrownBashRange(20, 20), { increments: 1, outOfRange: false, row: null })
  && same(SB.thrownBashRange(25, 20), { increments: 2, outOfRange: false, row: { label: "Range (25 ft, increment 20 ft)", value: -4, type: "untyped" } })
  && SB.thrownBashRange(120, 20).row.value === -20 && SB.thrownBashRange(125, 20).outOfRange === true && SB.thrownBashRange(125, 20).row === null);
ok("T3 with nothing to measure there is no row and no refusal",
  same(SB.thrownBashRange(null, 20), { increments: 1, outOfRange: false, row: null }) && same(SB.thrownBashRange(undefined, 20), { increments: 1, outOfRange: false, row: null }));
ok("T4 a thrown bash fumbles on the thrown weapons' table, a melee one on the melee table",
  /\nfunction shieldBashFumbleTable\(thrown = false\) \{\s*return thrown \? FUMBLE_TABLES\.thrown : FUMBLE_TABLES\.melee;\s*\}/.test(read("module", "combat", "shield-bash.mjs"))
  && FT.FUMBLE_TABLES.thrown !== FT.FUMBLE_TABLES.melee);
const sb = read("module", "combat", "shield-bash.mjs");
ok("T5 the fumble roll reads that table", /export async function rollShieldBashFumble\(actor, shield, \{ thrown = false \} = \{\}\) \{/.test(sb) && /const row = lookupTableRow\(shieldBashFumbleTable\(thrown\), roll\.total\);/.test(sb));
const aw = read("module", "combat", "action-workflow.mjs");
const bash = aw.slice(aw.indexOf("// A SHIELD THROWN (3.721.30, R-0086"), aw.indexOf("// Ambush and Sniping (Chapter 8 reactions)"));
ok("T6 Shield Bash asks melee or thrown only of a shield that declares it, before reach is asked, and a cancel spends nothing",
  /if \(action\.key === "shieldBash"\) \{\s*const \{ runeThrownBash \} = await import\("\.\.\/rune-declarations\.mjs"\);\s*const carried = equippedBashableShield\(Array\.from\(actor\.items \?\? \[\]\)\);\s*const spec = carried \? runeThrownBash\(carried\) : null;\s*if \(spec\) \{/.test(bash)
  && /const choice = skipDialog\(event\) \? "melee" : await DialogV2\.wait\(/.test(bash) && /if \(!choice \|\| choice === "cancel"\) return null;/.test(bash)
  && bash.indexOf("thrownBash = spec;") > 0 && bash.indexOf("thrownBash = spec;") < bash.indexOf("if (thrownBash) reachExempt = true;"));
ok("T7 thrown, it is refused beyond its range and carries its range row; reach is not asked",
  /const range = thrownBashRange\(distanceBetween\(mine, targetToken\), spec\.range\);\s*if \(range\.outOfRange\) \{\s*ui\.notifications\.warn\([^\n]*\);\s*return null;\s*\}\s*if \(range\.row\) actionReachRows\.push\(range\.row\);/.test(bash)
  && /\n  if \(thrownBash\) reachExempt = true;\n  if \(ACTION_REACH\[action\.key\] && !reachExempt\) \{/.test(bash) && /\.\.\.actionReachRows,/.test(aw));
ok("T8 the choice travels with the roll: to the outcome, through a held card, and back",
  /bashShield,\n    thrownBash,\n    repairTarget,/.test(aw) && /bashShield = null,\n    thrownBash = null,\n    repairTarget = null,/.test(aw)
  && /bashShieldId: ctx\.bashShield\?\.id \?\? null,\n    thrownBash: ctx\.thrownBash \?\? null,/.test(aw) && /bashShield: item\(stored\?\.bashShieldId\),\n      thrownBash: stored\?\.thrownBash \?\? null,/.test(aw));
ok("T9 the card says it was thrown and where the shield goes; it provokes as a ranged attack; its fumble is the thrown one",
  /if \(thrownBash\) \{\s*lines\.push\(line\(`<em>Thrown \(\$\{thrownBash\.label\}, range \$\{thrownBash\.range\} ft\)\.\$\{thrownBash\.returns \? ` \$\{bashShield\.name\} returns to your hand at the end of your turn; if your hands are full then, it falls in your space\.` : ""\}<\/em>`\)\);\s*if \(game\.combat\?\.started\) \{\s*import\("\.\/opportunity\.mjs"\)\.then\(\(m\) => m\.detectStationaryAoO\(actor, "ranged"\)\)\.catch\(\(\) => \{\}\);/.test(aw)
  && /const fumbleResult = await rollShieldBashFumble\(actor, bashShield, \{ thrown: Boolean\(thrownBash\) \}\);/.test(aw)
  && /on the \$\{thrownBash \? "thrown" : "melee"\} fumble table\./.test(aw));

/* The record */
const ref = read("TRG_CORE_API_REFERENCE.md");
const added = ref.slice(ref.indexOf("## Added in 3.721.30"));
ok("R1 the API reference names both declarations under its own heading", /## Added in 3\.721\.30/.test(ref) && /itemDR/.test(added) && /thrownBash/.test(added));
const log = read("TRG_PRIME_REPAIR_LOG.md");
ok("R2 the repair log carries both entries", /## R-0085 /.test(log) && /## R-0086 /.test(log));
ok("R3 the release notes and the changelog say so", /R-0085/.test(read("Reports/release-notes-3.721.30.md")) && /R-0086/.test(read("Reports/release-notes-3.721.30.md")) && /## 3\.721\.30 — 8 December 2026/.test(read("CHANGELOG.md")));

const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.30 or later, in both files", atLeast(system.version, "3.721.30") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

api.resetModuleRegistry();
if (failures.length) {
  process.stderr.write(`verify-fixes-3721-30: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-30: OK — ${checks} checks.\n`);
