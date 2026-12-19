#!/usr/bin/env node
/**
 * verify-fixes-3721-82 — the fumble card's buttons do something (R-0144).
 * Graham, 19 December 2026: a fumble 100's button "when clicked it does nothing".
 *
 *   A  both buttons are listened for, retire once done, and are given the flag
 *   B  the save: weapon damage rolled once, a basic save each, as a weapon's blow
 *   C  the escape: AP checked and spent, the condition removed
 *   Z  records
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const cc = read("module", "dice", "check-card-interactions.mjs");
const fw = read("module", "combat", "fumble-riders-workflow.mjs");
const as = read("module", "magic", "area-save-workflow.mjs");
const R = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "combat", "fumble-riders.mjs")).href);
const { FUMBLE_TABLES } = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "data", "fumble-tables.mjs")).href);
const CA = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "creature-area.mjs")).href);

/* A */
{
  const rows100 = Object.entries(FUMBLE_TABLES).map(([k, rows]) => [k, rows.find((r) => r.min === 100)]);
  ok("A1 every table's 100 is read as a Level DC save", rows100.every(([, r]) => R.levelDCSaveRider(r?.effect)));
  ok("A2 both buttons are listened for, each to its own resolver", /for \(const actionKey of \["fumbleLevelDCSave", "fumbleInteractEscape"\]\) \{/.test(cc) && /const done = actionKey === "fumbleLevelDCSave"\s*\? await resolveFumbleLevelDCSave\(actor, raw\)\s*: await resolveFumbleInteractEscape\(actor, raw\);/.test(cc) && /html\.querySelectorAll\?\.\(`\[data-action="\$\{actionKey\}"\]`\)/.test(cc));
  ok("A3 they retire once done, and stay live when refused", /if \(message\.getFlag\(SYSTEM_ID, actionKey\)\?\.applied\) \{ button\.disabled = true; continue; \}/.test(cc) && /if \(done === false\) \{ button\.disabled = false; return; \}\s*await message\.setFlag\(SYSTEM_ID, actionKey, \{ \.\.\.raw, applied: true \}\);/.test(cc));
  ok("A4 the resolvers exist", /export async function resolveFumbleLevelDCSave\(actor, raw\)/.test(fw) && /export async function resolveFumbleInteractEscape\(actor, raw\)/.test(fw));
}

/* B */
{
  ok("B1 the card keeps the weapon's damage: dice, BAB dice, Strength (none for missile)", /const strength = category === "missile" \? 0 : Number\(actor\.system\?\.attributes\?\.strength\?\.total \?\? 0\);/.test(fw) && /formula: weapon \? weaponDamageFormula\(weapon, \{ bab: Number\(actor\.system\?\.combat\?\.bab\?\.total \?\? 0\), strength \}\)/.test(fw));
  ok("B2 the formula a melee weapon gets", CA.weaponDamageFormula({ system: { damage: "1d8" } }, { bab: 0, strength: 3 }) === "1d8+3");
  const res = fw.slice(fw.indexOf("export async function resolveFumbleLevelDCSave"), fw.indexOf("export async function resolveFumbleInteractEscape"));
  ok("B3 rolled once, every saver against that total", (res.match(/new Roll\(/g) ?? []).length === 1 && /amount: roll\.total,/.test(res));
  ok("B4 each saves through basicSaveHit, as a weapon's blow", /await basicSaveHit\(\{[\s\S]{0,260}magical: false, area: false/.test(res));
  ok("B5 'All targets including yourself': the fumbler and the targeted", /raw\?\.scope === "everyone"\s*\?\s*Array\.from\(game\.user\?\.targets \?\? \[\]\)\.map\(\(t\) => t\.actor\)\.filter\(\(a\) => a && a !== actor\)/.test(res) && /for \(const target of \[actor, \.\.\.others\]\)/.test(res));
  ok("B6 basicSaveHit's spells and areas keep their defences", /magical = true, area = true \}\) \{/.test(as) && /magical: magical !== false,\s*area: area !== false/.test(as));
}

/* C */
{
  const esc = fw.slice(fw.indexOf("export async function resolveFumbleInteractEscape"));
  ok("C1 1 AP per Interact, checked then spent", /if \(!\(await ensureActionPoints\(actor, String\(interacts\), label\)\)\) return false;\s*await spendActionPoints\(actor, String\(interacts\), label\);/.test(esc));
  ok("C2 the condition named is removed", /const held = Boolean\(frees && actor\.hasCondition\?\.\(frees\)\);\s*if \(held\) await actor\.toggleStatusEffect\(frees, \{ active: false \}\);/.test(esc) && /\$\{held \? `: \$\{CONDITIONS\[frees\]\?\.label \?\? frees\} removed` : ""\}/.test(esc));
}

/* Z */
{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.82 or later, in both places", v(sys.version) >= v("3.721.82") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.82/.test(read("CHANGELOG.md")) && /R-0144/.test(read("Reports/release-notes-3.721.82.md")) && /## R-0144/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-82: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-82: ${checks} checks — all green.`);
