#!/usr/bin/env node
/**
 * verify-fixes-3721-79 — Sunlight Weakness is the In Sunlight condition (R-0141).
 * Graham, 19 December 2026: the per-round card "is very busy … create this as a
 * condition that the player can check on or off manually."
 *
 *   A  the condition exists, on the HUD, unvalued
 *   B  ticked: injured 2 and slowed 2, once, only for a creature with the ability
 *   C  unticked: restored, no card
 *   D  turn start: no card but Vulnerability's damage while ticked
 *   E  the scene and token settings are gone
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
const imp = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);
const { CONDITIONS } = await imp("module", "conditions", "registry.mjs");
const SU = await imp("module", "sunlight.mjs");
const TS = await imp("module", "creature-turn-start.mjs");
const sw = read("module", "sunlight-workflow.mjs");
const ts = read("module", "creature-turn-start-workflow.mjs");

/* A */
{
  const c = CONDITIONS.inSunlight;
  ok("A1 In Sunlight is a condition, unvalued, on the HUD", c && c.label === "In Sunlight" && c.valued === false && c.hud === true && !c.includes?.length);
  ok("A2 its key is the one the sunlight code reads", SU.IN_SUNLIGHT === "inSunlight");
}

/* B */
{
  // 3.721.81: a switched-off In Sunlight added is not applied (R-0143); the body grew by that line.
  ok("B1 ticking runs applySunlight, on the client that ticked it", /Hooks\.on\("createActiveEffect", \(effect, _options, userId\) => \{\s*if \(userId !== game\.user\?\.id \|\| !isInSunlightStatus\(effect\?\.statuses\)\) return;[\s\S]{0,260}applySunlight\(actor\)/.test(sw));
  ok("B2 only a creature with the ability, and only once", /const found = sunlightAbilityOf\(actor\);\s*if \(!found \|\| actor\.getFlag\?\.\(SYSTEM_ID, SUNLIGHT_STATE_FLAG\)\?\.active\) return false;/.test(sw));
  ok("B3 it applies the sun's conditions after recording what they replaced", sw.indexOf("await actor.setFlag(SYSTEM_ID, SUNLIGHT_STATE_FLAG") < sw.indexOf("await applyConditionTags(actor, SUNLIGHT_CONDITIONS.map"));
  ok("B4 injured 2 and slowed 2", JSON.stringify(SU.SUNLIGHT_CONDITIONS) === JSON.stringify([{ key: "injured", value: 2 }, { key: "slowed", value: 2 }]));
  const ab = (name, severity) => ({ name, flags: { "trg-prime": { creatureAbility: { derives: { turnStart: { kind: "sunlight", severity } } } } } });
  const weak = TS.turnStartAnnouncements([ab("Sunlight Weakness", "weakness")], 3).find((a) => a.kind === "sunlight");
  const vuln = TS.turnStartAnnouncements([ab("Sunlight Weakness", "weakness"), ab("Sunlight Vulnerability", "vulnerability")], 3).filter((a) => a.kind === "sunlight");
  ok("B5 the ability is found as the turn-start reader finds it; Vulnerability stands for both", /return turnStartAnnouncements\(Array\.from\(actor\.items \?\? \[\]\), level\)\.find\(\(a\) => a\.kind === "sunlight"\) \?\? null;/.test(sw) && weak?.severity === "weakness" && weak.amount === 0 && vuln.length === 1 && vuln[0].severity === "vulnerability" && vuln[0].amount === 6);
}

/* C */
{
  ok("C1 unticking lifts it, unless still ticked by another effect", /Hooks\.on\("deleteActiveEffect", \(effect, _options, userId\) => \{\s*if \(userId !== game\.user\?\.id \|\| !isInSunlightStatus\(effect\?\.statuses\)\) return;[\s\S]{0,120}if \(actor && !inSunlight\(actor\)\) liftSunlight\(actor\)/.test(sw));
  const lift = sw.slice(sw.indexOf("async function liftSunlight"), sw.indexOf("export async function sunlightVulnerabilityAtTurnStart"));
  ok("C2 restored through sunlightRestore, and no card", /const restore = sunlightRestore\(state\.before \?\? \{\}, current, state\.after \?\? null\);/.test(lift) && !/ChatMessage|card\(/.test(lift));
  ok("C3 ticking posts no card either", !/ChatMessage|card\(/.test(sw.slice(sw.indexOf("async function applySunlight"), sw.indexOf("async function liftSunlight"))));
  // Found in the live test: Injured adds, so injured 1 became 3, and the old restore kept the 3.
  const r = (b, c, a) => JSON.stringify(SU.sunlightRestore(b, c, a));
  ok("C4 unticking takes off exactly the sun's share: injured 1 → 3 in the sun → 1 again", r({ injured: 1, slowed: 0 }, { injured: 3, slowed: 2 }, { injured: 3, slowed: 2 }) === JSON.stringify({ injured: 1, slowed: 0 }));
  ok("C5 what was added since the sun stays", r({ injured: 1, slowed: 0 }, { injured: 5, slowed: 2 }, { injured: 3, slowed: 2 }) === JSON.stringify({ injured: 3, slowed: 0 }));
  ok("C6 a higher value the sun did not raise is untouched", r({ injured: 0, slowed: 3 }, { injured: 2, slowed: 3 }, { injured: 2, slowed: 3 }) === JSON.stringify({ injured: 0 }));
  ok("C7 the workflow records what it held after, and hands it to the restore", /await actor\.setFlag\(SYSTEM_ID, SUNLIGHT_STATE_FLAG, \{ active: true, before, after, source: found\.ability \}\);/.test(sw) && /sunlightRestore\(state\.before \?\? \{\}, current, state\.after \?\? null\)/.test(sw));
  ok("C8 a weakness recorded before 3.721.79 (no after) is restored the old way", r({ injured: 1, slowed: 0 }, { injured: 2, slowed: 2 }) === JSON.stringify({ injured: 1, slowed: 0 }) && r({ injured: 0, slowed: 0 }, { injured: 4, slowed: 2 }) === JSON.stringify({ slowed: 0 }));
}

/* D */
{
  ok("D1 the turn start posts no sunlight card", /if \(a\.kind === "sunlight"\) \{\s*const \{ sunlightVulnerabilityAtTurnStart \} = await import\("\.\/sunlight-workflow\.mjs"\);\s*await sunlightVulnerabilityAtTurnStart\(actor, a\);\s*continue;\s*\}/.test(ts));
  const vul = sw.slice(sw.indexOf("export async function sunlightVulnerabilityAtTurnStart"), sw.indexOf("export function registerSunlightHooks"));
  ok("D2 only while ticked; Weakness alone ends there", /if \(!actor \|\| !inSunlight\(actor\)\) return false;/.test(vul) && /if \(announcement\?\.severity !== "vulnerability" \|\| !\(announcement\.amount > 0\)\) return false;/.test(vul));
  ok("D3 Vulnerability: 2 Essence a level, with one short card", /applyTypedDamage\(actor, \{ amount: announcement\.amount, type: "essence" \}\)/.test(vul) && (vul.match(/ChatMessage\.create/g) ?? []).length === 1 && TS.sunlightEssenceDamage(4) === 8);
}

/* E */
{
  ok("E1 no Sunlight field in Scene or Token configuration", !/renderSceneConfig|renderTokenConfig|SUNLIGHT_FLAG/.test(sw) && !/"sunlit"|sunlightState\b/.test(read("module", "sunlight.mjs")));
  const users = ["module/documents/combat.mjs", "module/creature-turn-start-workflow.mjs"].filter((f) => /sunlightStateOfToken/.test(read(...f.split("/"))));
  ok("E2 nothing reads the old token state", users.length === 0, users.join(", "));
}

/* Z */
{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.79 or later, in both places", v(sys.version) >= v("3.721.79") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.79/.test(read("CHANGELOG.md")) && /R-0141/.test(read("Reports/release-notes-3.721.79.md")) && /## R-0141/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-79: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-79: ${checks} checks — all green.`);
