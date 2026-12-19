#!/usr/bin/env node
/**
 * verify-fixes-3721-72 — Pick Lock and Disable Device take the GM's DC, and
 * Gather Herbs the herb's (R-0134). Graham, 17 December 2026: "The system seems to generate this as
 * a level DC at the moment which is wrong. The DC should be determined by
 * the complexity of the lock, thus GM assigned. Disable Device should also
 * be the same." And: "Gather Herbs should have its DC based upon the Herb you
 * are looking for so also needs changing." Cover Tracks "is fine".
 *
 *   A  the default-DC rule, driven
 *   B  the workflow and the card still reach a degree
 *   C  Gather Herbs: the herb's own level DC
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
const D = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "combat", "action-default-dc.mjs")).href);

/* A — the rule */
{
  for (const key of ["pickLock", "disableADevice"]) {
    ok(`A1 ${key}: no level DC is pre-filled, at any level`, [0, 1, 5, 20].every((level) => D.defaultActionDC({ actionKey: key, against: "none", level }) === null));
    ok(`A2 ${key}: so no "Medium (level + 14)" caption`, D.defaultDCCaption({ resolvedDC: null, suggestedDC: D.defaultActionDC({ actionKey: key, against: "none", level: 5 }), finalDC: null, level: 5 }) === null);
    ok(`A3 ${key}: a DC from elsewhere (a peril's Disable DC) still stands`, D.defaultActionDC({ actionKey: key, against: "none", resolvedDC: 23, level: 5 }) === 23);
  }
  ok("A4 the three are listed as not the gatherer's level, and not as defaulting", JSON.stringify([...D.GM_ASSIGNED_DC].sort()) === JSON.stringify(["disableADevice", "gatherHerbs", "pickLock"]) && D.GM_ASSIGNED_DC.every((k) => !D.DEGREE_GATED_WITHOUT_DC.includes(k)));
  ok("A5 Cover Tracks and the other defaulting actions are unchanged (Graham: Cover Tracks \"is fine\")", D.defaultActionDC({ actionKey: "coverTracks", against: "none", level: 4 }) === 18 && D.defaultActionDC({ actionKey: "studyTarget", against: "none", level: 4 }) !== null);
  ok("A6 Gather Herbs gets no level pre-fill either", D.defaultActionDC({ actionKey: "gatherHerbs", against: "none", level: 9 }) === null);
}

/* B — a degree is still reached */
{
  const W = read("module", "combat", "action-workflow.mjs");
  const C = read("module", "dice", "check-card-interactions.mjs");
  ok("B1 the dialog opens on the GM's DC: it is given no suggestion for these", /dc: resolved\.dc \?\? suggestedDC,/.test(W) && /const suggestedDC = defaultActionDC\(\{/.test(W));
  ok("B2 the roll carries its outcome for a late DC", /const pendingOutcome = pendingOutcomeContext\(actor, action, outcomeContext\);/.test(W) && /TRGCheck\.roll\(\{ pendingOutcome, \.\.\.rollConfig \}\)/.test(W));
  ok("B3 the card's Set DC applies it once the GM enters the lock's DC", /async function onSetDC\(/.test(C) && /await resumeActionOutcome\(/.test(C));
  ok("B4 the successes are still counted on the degree", /action\.key === "disableADevice" \|\| action\.key === "pickLock"\) && degree\)/.test(W));
  ok("B5 a targeted peril still sets Disable Device's DC", /if \(perilTarget\?\.dc\) \{\s*\n\s*resolved\.dc = perilTarget\.dc;/.test(W));
}

/* C — Gather Herbs */
{
  const S = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "survival-rules.mjs")).href);
  const dcOf = (level) => S.herbChoices([{ name: "H", traits: "Consumable Herb", level }])[0]?.dc ?? null;
  ok("C1 a herb's DC is its own level DC", dcOf(1) === 15 && dcOf(2) === 16 && dcOf(12) === 26 && dcOf(0) === 14);
  ok("C2 no level, no DC: the herb is not offered", [null, undefined, "", "x", -1].every((v) => dcOf(v) === null));
  const list = S.herbChoices([
    { name: "Moly", traits: "Consumable Herb", level: 11, uuid: "a" },
    { name: "Angelstep", traits: "Consumable Herb", level: 2, uuid: "b" },
    { name: "Firqueline", traits: "Consumable Herb Uncommon", level: 7, uuid: "c" },
    { name: "Rope", traits: "Gear", level: 0, uuid: "d" },
    { name: "Herbalism Kit", traits: "Gear", level: 1, uuid: "e" },
    { name: "Angelstep", traits: "Consumable Herb", level: 9, uuid: "f" },
    { name: "Nameless", traits: "Herb", level: null, uuid: "g" }
  ]);
  ok("C3 only herbs, by the printed trait; lowest level first; one per name; each with its DC", JSON.stringify(list.map((h) => [h.name, h.level, h.dc, h.uuid])) === JSON.stringify([["Angelstep", 2, 16, "b"], ["Firqueline", 7, 23, "c"], ["Moly", 11, 25, "a"]]), JSON.stringify(list));
  const rare = S.herbChoices([{ name: "R", traits: ["Consumable", "Herb", "Rare"], level: 3 }, { name: "U", traits: "Consumable, Herb, Uncommon", level: 3 }, { name: "C", traits: "Consumable Herb", level: 3 }]);
  ok("C3b an Uncommon herb is +2 to find, a Rare one +5 (Graham: \"it should be harder to find\")", JSON.stringify(rare.map((h) => [h.name, h.dc, h.rarity])) === JSON.stringify([["C", 17, 0], ["R", 22, 5], ["U", 19, 2]]), JSON.stringify(rare));
  const isHerb = (traits) => S.herbChoices([{ name: "H", traits, level: 1 }]).length === 1;
  ok("C4 traits as an array are read too", isHerb(["Consumable", "Herb"]) && !isHerb(["Consumable", "Herbal"]));
  const W = read("module", "combat", "action-workflow.mjs");
  ok("C5 the declared herb sets the DC, as an override the ratchet can see", /if \(action\.key === "gatherHerbs" && gatherHerbsSetup\?\.herb\) \{\n\s*resolved\.dc = gatherHerbsSetup\.herb\.dc;/.test(W) && W.indexOf("resolved.dc = gatherHerbsSetup.herb.dc") < W.indexOf("const suggestedDC = defaultActionDC({"));
  ok("C6 the dialog is given the compendiums' herbs", /promptGatherHerbs\(\s*\n\s*herbsAtOnce\([^\n]*\),\s*\n\s*await compendiumHerbs\(\)/.test(W) && /async function compendiumHerbs\(\)[\s\S]{0,600}herbChoices\(entries\)/.test(W));
  const G = read("module", "general-skill-options-workflow.mjs");
  ok("C7 the dialog offers each herb with its DC, and a herb not listed for the GM", /<select name="herbChoice"/.test(G) && G.includes(", DC ${h.dc})</option>") && G.includes("Uncommon\"} +${h.rarity}") && G.includes("A herb not listed: the GM sets the DC") && /herb: result\.herbChoice === "" \? null : \(list\[Number\(result\.herbChoice\)\] \?\? null\)/.test(G));
  ok("C8 the card names the herb gathered", W.includes("of ${gatherHerbsSetup.herb ? foundry.utils.escapeHTML(gatherHerbsSetup.herb.name) : \"this herb\"}"));
}

/* Z — records */
{
  const sys = JSON.parse(read("system.json"));
  const n = (v) => String(v).split(".").map(Number).reduce((t, x) => t * 10000 + x, 0);
  ok("Z1 3.721.72 or later, in both places", n(sys.version) >= n("3.721.72") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.72/.test(read("CHANGELOG.md")) && /R-0134/.test(read("Reports/release-notes-3.721.72.md")) && /## R-0134/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-72: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-72: ${checks} checks — all green.`);
