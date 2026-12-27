#!/usr/bin/env node
/**
 * verify-fixes-3721-102 — R-0173. Graham: "an immunity to damage means you
 * take no damage or critical from that type." Found live, 27 December 2026,
 * testing 3.721.101: a creature immune to mundane attacks took 0 from a sword
 * and then its critical injury; a bomb that did it 0 damage killed it with the
 * injury; and a creature immune to critical injuries took one from a spell.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const load = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);
const D = await load("module", "defences.mjs");
const CT = await load("module", "creature-traits.mjs");
const HS = await load("module", "combat", "held-strike.mjs");
const ask = (immunities, source) => D.injuryImmunity(CT.actorDefences({ combat: { immunities } }), source);

// A. The question.
ok("A1 immune to critical injuries, whatever struck", ask("critical", { type: "fire", magical: true }) === "critical hits (Critical Immunity)" && ask("critical damage", {}) !== "");
ok("A2 immune to the damage type, and only that type", ask("fire", { type: "Fire" }) === "Fire" && ask("fire", { type: "cold" }) === "");
ok("A3 immune to mundane attacks: not from a mundane source", ask("mundane", { type: "slashing", magical: false }) === "non-magical attacks" && ask("non-magical", { magical: false }) !== "");
ok("A4 but from a magical one, or a Ghost Touch", ask("mundane", { type: "slashing", magical: true }) === "" && ask("mundane", { type: "slashing", magical: false, incorporealTouch: true }) === "");
ok("A5 and a route that cannot say is not answered", ask("mundane", { type: "slashing" }) === "" && ask("axe", { type: "slashing" }) === "");
ok("A6 immune to a weapon group", ask("axe", { type: "slashing", magical: true, weaponGroups: ["Axe"] }) === "axe weapons" && ask("axe", { weaponGroups: ["sword"] }) === "");
ok("A7 no immunity, no answer; no defences, no fault", ask("", { type: "slashing", magical: false, weaponGroups: ["axe"] }) === "" && D.injuryImmunity(null, { type: "fire" }) === "" && D.injuryImmunity(undefined) === "");
ok("A8 all damage", D.injuryImmunity({ immunities: new Set([D.ALL_DAMAGE]) }, { type: "slashing" }) === "all damage");

// B. The routes.
const aw = read("module", "combat", "attack-workflow.mjs");
ok("B1 the Strike asks with its own facts", /immuneToThisStrike\(targetActor\.system, weapon, versatileDamageType, ownedCreatureTypeSystem\(targetActor\), \{\n\s+\.\.\.strikeSourceFacts\(\{ actor, weapon, weaponData, ammo, targetActor, damageType: versatileDamageType \|\| weaponData\.damageType \|\| "" \}\),\n\s+weaponGroups: weaponGroupsOf\(weaponData\.group\)/.test(aw)
  && aw.includes('  const immune = injuryImmunity(defences, { type: damageTypeOverride || weapon?.system?.damageType || "", ...source });\n  if (immune) return immune;'));
ok("B2 the damage reads the same facts, worked out in one place", aw.includes("const { magical: strikeIsMagical, incorporealTouch: ghostTouchHere } = strikeSourceFacts({")
  && (aw.match(/const strikeIsMagical = /g) ?? []).length === 1 && (aw.match(/const ghostTouchHere = /g) ?? []).length === 1);
ok("B3 every other route: the injury itself asks, before a cast is interrupted", (() => { const i = aw.indexOf("export async function rollCriticalInjury("); const q = aw.indexOf("injuryImmunity(actorDefences(injured.system, ownedCreatureTypeSystem(injured)), { type: damageType })", i); const c = aw.indexOf("await interruptPendingCast(struck", i); return i > 0 && q > i && c > q; })());
ok("B4 what it answers can be read as an injury", aw.includes("return { result: 0, row: null, save: null, hitLocation: null, locationArmoured: true, armourAmended: false, immune: true };"));
ok("B5 the Gamesmaster's console still inflicts one", read("module", "modifier", "tables.mjs").includes("evenIfImmune: true") && aw.includes('const immune = evenIfImmune || !injured ? ""'));
const al = read("module", "alchemical-workflow.mjs");
ok("B6 a bomb asks as a mundane source", al.includes("criticalImmune: Boolean(injuryImmunity(defences, { type: damageType, magical: false })),"));
ok("B7 a held blow remembers it", HS.heldStrikeRecord({ critical: "minor", injuryImmune: true }).injuryImmune === true && !("injuryImmune" in HS.heldStrikeRecord({ critical: "minor" }))
  && aw.includes("      injuryImmune: Boolean(outcome.critical?.injuryImmune),") && read("module", "combat", "held-strike.mjs").includes("injuryImmune: Boolean(record.injuryImmune)")
  && aw.includes("if (immune || (injuryImmune && !evenIfImmune)) {"));

{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.102 or later, in both places", v(sys.version) >= v("3.721.102") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.102/.test(read("CHANGELOG.md")) && /R-0173/.test(read("Reports", "release-notes-3.721.102.md")) && /## R-0173/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}
if (failures.length) { console.log(`verify-fixes-3721-102: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-102: ${checks} checks — all green.`);
