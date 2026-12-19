#!/usr/bin/env node
/**
 * verify-fixes-3721-89 — an aura toggle on every Aura-trait feat or ability (R-0151).
 * Graham, 19 December 2026: "Any ability with the Aura trait needs a toggle
 * button so that the aura can be turned off. This would be a free action."
 *
 *   A  the rule, run: trait, switch, update, chat line
 *   B  wired: aurasOf obeys it, the circle follows it, the sheet shows it
 *   Z  records
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";
import { hasAuraTrait, auraSwitchedOff, auraToggleable, auraToggleUpdate, auraToggleLine, touchesAuraSwitch } from "../module/aura-toggle.mjs";
import { aurasOf } from "../module/creature-auras.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };

const aura = { id: "stench", name: "Stench", radius: 10, save: "fortitude", triggers: ["turnStart", "enter"] };
const feat = (flags = {}) => ({ id: "f1", name: "Lich Aura", type: "feat", system: { traits: "Aura, Fear, Save", active: true }, flags: { "trg-prime": { auras: [aura], ...flags } } });
const ability = (active, flags = {}) => ({ id: "a1", name: "Stench", type: "ability", system: { traits: "Aura, Olfactory", active }, flags: { "trg-prime": { auras: [aura], ...flags } } });

/* A */
{
  ok("A1 the Aura trait read from a comma list or an array, whole words only",
    hasAuraTrait(feat()) && hasAuraTrait({ system: { traits: ["Fear", "aura"] } }) && !hasAuraTrait({ system: { traits: "Auras, Aural" } }) && !hasAuraTrait({}));
  ok("A2 on by default; off by the flag; an ability's unticked Active still off",
    !auraSwitchedOff(feat()) && auraSwitchedOff(feat({ auraOff: true })) && auraSwitchedOff(ability(false)) && !auraSwitchedOff(ability(true)) && !auraSwitchedOff({ type: "feat", system: { active: false }, flags: {} }));
  ok("A3 a toggle only for a feat or ability with the trait that emits",
    auraToggleable(feat(), true) && auraToggleable(ability(true), true) && !auraToggleable(feat(), false)
    && !auraToggleable({ type: "spell", system: { traits: "Aura" } }, true) && !auraToggleable({ type: "feat", system: { traits: "Fear" } }, true));
  const off = auraToggleUpdate(feat(), false), on = auraToggleUpdate(ability(false), true);
  ok("A4 the update: the flag, and an ability's Active ticked when turned on",
    off["flags.trg-prime.auraOff"] === true && !("system.active" in off) && on["flags.trg-prime.auraOff"] === false && on["system.active"] === true, JSON.stringify({ off, on }));
  ok("A5 the chat line names a free action", auraToggleLine("Lich", "Lich Aura", false) === "Lich turns Lich Aura off (a free action, 0 AP).");
  ok("A6 both update shapes flip the circle",
    touchesAuraSwitch({ "flags.trg-prime.auraOff": true }) && touchesAuraSwitch({ flags: { "trg-prime": { auraOff: false } } })
    && touchesAuraSwitch({ "system.active": false }) && touchesAuraSwitch({ system: { active: true } }) && !touchesAuraSwitch({ name: "x" }));
}

/* B */
{
  ok("B1 aurasOf: an aura switched off emits nothing; switched on it does",
    aurasOf([feat({ auraOff: true })]).length === 0 && aurasOf([feat()]).length === 1 && aurasOf([ability(false)]).length === 0 && aurasOf([ability(true)]).length === 1);
  ok("B2 the circle redrawn on a switch", /if \(!touchesAuraSource\(changed\) && !touchesAuraSwitch\(changed\)\) return;/.test(read("module", "creature-aura-workflow.mjs")));
  const sheet = read("module", "sheets", "actor-sheet.mjs");
  ok("B3 the sheet asks a switched-on copy whether the item emits", /flags: \{ "trg-prime": \{ \.\.\.own, auraOff: false \} \} \};/.test(sheet) && /if \(auraToggleable\(item, emits\)\) \{/.test(sheet));
  ok("B4 the button's action updates the item and posts the free action", /toggleAura: TRGActorSheet\.toggleAura,/.test(sheet) && /await item\.update\(auraToggleUpdate\(item, turnOn\)\);/.test(sheet) && /auraToggleLine\(this\.actor\.name, item\.name, turnOn\)/.test(sheet));
  const hbs = read("templates", "actor", "actor-sheet.hbs");
  ok("B5 a toggle on all seven feat and ability tables", (hbs.match(/data-action="toggleAura"/g) ?? []).length === 7);
}

/* Z */
{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.89 or later, in both places", v(sys.version) >= v("3.721.89") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes (in Reports/) and repair log", /## 3\.721\.89/.test(read("CHANGELOG.md")) && /R-0151/.test(read("Reports", "release-notes-3.721.89.md")) && /## R-0151/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-89: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-89: ${checks} checks — all green.`);
