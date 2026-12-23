#!/usr/bin/env node
/**
 * verify-fixes-3721-81 — In Sunlight is carried switched off, and switched on and off (R-0143).
 * Graham, 19 December 2026: not added on taking Unliving Vampire; should be inactive by
 * default; switching it off left Injured and Slowed.
 *
 *   A  switched on/off on the sheet applies and lifts
 *   B  given, switched off, with the ability; removed without it
 *   C  the toggle switches it rather than deleting it
 *   Z  records
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const sw = read("module", "sunlight-workflow.mjs");
const ac = read("module", "documents", "actor.mjs");
const sheet = read("module", "sheets", "actor-sheet.mjs");

/* A */
{
  ok("A0 the sheet's switch disables (the reason for A1)", /static async effectToggle\(event, target\) \{[\s\S]{0,200}await effect\.update\(\{ disabled: !effect\.disabled \}\);/.test(sheet));
  ok("A1 switched on applies, switched off lifts (unless another is on)", /Hooks\.on\("updateActiveEffect", \(effect, changes, _options, userId\) => \{\s*if \(userId !== game\.user\?\.id \|\| !isInSunlightStatus\(effect\?\.statuses\) \|\| !\("disabled" in \(changes \?\? \{\}\)\)\) return;\s*const actor = actorOf\(effect\);\s*if \(!actor\) return;\s*if \(!effect\.disabled\) applySunlight\(actor\)\.catch\(warn\("apply"\)\);\s*else if \(!inSunlight\(actor\)\) liftSunlight\(actor\)\.catch\(warn\("lift"\)\);/.test(sw));
  ok("A2 added switched off: nothing applied", /Hooks\.on\("createActiveEffect"[\s\S]{0,200}if \(effect\.disabled\) return;\s*const actor = actorOf\(effect\);\s*if \(actor\) applySunlight/.test(sw));
  ok("A3 a switched-off one does not count as in the sun", /\.some\(\(e\) => !e\.disabled && isInSunlightStatus\(e\.statuses\)\)/.test(sw));
}

/* B */
{
  const ens = sw.slice(sw.indexOf("async function ensureInSunlightCondition"), sw.indexOf("async function dropInSunlightCondition"));
  ok("B1 given only with the ability, only once, switched off", /if \(!sunlightAbilityOf\(actor\) \|\| inSunlightEffects\(actor\)\.length\) return false;/.test(ens) && /ActiveEffect\.implementation\.fromStatusEffect\(IN_SUNLIGHT\)/.test(ens) && /data\.disabled = true;/.test(ens) && ens.indexOf("data.disabled = true;") < ens.indexOf("createEmbeddedDocuments"));
  ok("B1b one check at a time per actor (a grant adds several items at once; four were made)", /if \(ensuring\.has\(key\)\) return ensuring\.get\(key\);/.test(ens) && /ensuring\.set\(key, run\);\s*try \{ return await run; \} finally \{ ensuring\.delete\(key\); \}/.test(ens));
  ok("B2 on gaining an item (Unliving Vampire's grant), by the client that added it", /Hooks\.on\("createItem", \(item, _options, userId\) => \{\s*if \(userId !== game\.user\?\.id \|\| item\?\.parent\?\.documentName !== "Actor"\) return;\s*ensureInSunlightCondition\(item\.parent\)/.test(sw));
  ok("B3 creatures already in the world, once, by the active GM", /Hooks\.once\("ready", \(\) => \{\s*if \(!game\.user\?\.isActiveGM\) return;[\s\S]{0,120}for \(const actor of game\.actors \?\? \[\]\) await ensureInSunlightCondition\(actor\);/.test(sw));
  const drop = sw.slice(sw.indexOf("async function dropInSunlightCondition"), sw.indexOf("/**\n * In Sunlight ticked or unticked."));
  ok("B4 losing the ability lifts the weakness, then removes the condition", /if \(!actor \|\| sunlightAbilityOf\(actor\)\) return false;/.test(drop) && drop.indexOf("await liftSunlight(actor);") > 0 && drop.indexOf("await liftSunlight(actor);") < drop.indexOf("deleteEmbeddedDocuments") && /Hooks\.on\("deleteItem"[\s\S]{0,200}dropInSunlightCondition\(item\.parent\)/.test(sw));
  // B4b ADDED with the fix that follows 3.721.95 (R-0158): a template coming off removes its items in one go.
  ok("B4b one removal at a time per actor (a Vampire template coming off logged seventeen failures)", /if \(dropping\.has\(key\)\) return dropping\.get\(key\);/.test(drop) && /dropping\.set\(key, run\);\s*try \{ return await run; \} finally \{ dropping\.delete\(key\); \}/.test(drop) && drop.indexOf("if (dropping.has(key))") < drop.indexOf("inSunlightEffects(actor)"));
}

/* C */
{
  const t = ac.slice(ac.indexOf('if (statusId === "inSunlight") {'), ac.indexOf("if (!condition?.valued) return super.toggleStatusEffect"));
  ok("C1 the toggle switches the one present: on or off, never delete-then-add", /const kept = Array\.from\(this\.effects \?\? \[\]\)\.filter\(\(e\) => e\.statuses\?\.has\?\.\("inSunlight"\)\);/.test(t) && /const want = options\.active \?\? !on;/.test(t) && /for \(const e of kept\) if \(e\.disabled === want\) await e\.update\(\{ disabled: !want \}\);/.test(t) && !/delete/i.test(t.replace(/\/\/.*$/gm, "")));
  ok("C2 …before Foundry's own toggle, and after the immunity and GM-relay guards", ac.indexOf('if (statusId === "inSunlight") {') > ac.indexOf("if (statusRelayNeeded(this, game.user)) {") && ac.indexOf('if (statusId === "inSunlight") {') < ac.indexOf("if (!condition?.valued) return super.toggleStatusEffect"));
}

/* Z */
{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.81 or later, in both places", v(sys.version) >= v("3.721.81") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.81/.test(read("CHANGELOG.md")) && /R-0143/.test(read("Reports/release-notes-3.721.81.md")) && /## R-0143/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-81: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-81: ${checks} checks — all green.`);
