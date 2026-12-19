#!/usr/bin/env node
/**
 * verify-fixes-3721-86 — awareness-based target selection (R-0148).
 * Graham's brief, 19 December 2026: a target list holds only creatures the
 * acting character is aware of, or that are in the current combat.
 *
 *   A  the rule, run: the brief's table, self, allies, the GM's secrecy
 *   B  the Foundry reading: unseen = Undetected/Unnoticed, per-token "detected
 *      by", on the combat tracker (by actor for a linked character), hidden
 *      combatants for the GM only
 *   C  the list, and only the list: it filters and re-checks on confirm; a
 *      token targeted by hand stays (Graham: "Targeting manually (using
 *      shift T) should be unaffected"); nothing else refuses or drops one
 *   D  the list cleared when the creature is seen, the GM's button
 *   E  a hostile NPC placed on a scene starts GM-hidden and Undetected
 *      (Graham: "Both", "Hostile NPCs only")
 *   Z  records
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";
import { targetEligibility, sameSide, detectedByList, startsHidden, UNSEEN_CONDITIONS } from "../module/combat/target-eligibility.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const wf = read("module", "combat", "target-eligibility-workflow.mjs");
const tg = read("module", "combat", "targeting.mjs");
const aw = read("module", "combat", "action-workflow.mjs");
const at = read("module", "combat", "attack-workflow.mjs");
const cw = read("module", "magic", "cast-workflow.mjs");
const boot = read("scripts", "trg-prime.mjs");
const e = (o) => targetEligibility(o).eligible;

/* A — the brief's table, run */
{
  ok("A1 aware and in combat: yes", e({ targetUnseen: false, inCombat: true }));
  ok("A2 aware, not in combat: yes", e({ targetUnseen: false, inCombat: false }));
  ok("A3 unaware, in combat: yes", e({ targetUnseen: true, inCombat: true }));
  ok("A4 unaware, not in combat: no", !e({ targetUnseen: true, inCombat: false }));
  ok("A5 detected by this observer: yes; by another only: no",
    e({ targetUnseen: true, detectedBy: ["Actor.a"], observerKey: "Actor.a" }) && !e({ targetUnseen: true, detectedBy: ["Actor.b"], observerKey: "Actor.a" }));
  ok("A6 the actor itself, always — even GM-hidden and unseen", e({ isSelf: true, targetUnseen: true, gmHiddenFromUser: true }));
  ok("A7 an ally on the same side is known; neutral pairs are not", e({ targetUnseen: true, observerDisposition: 1, targetDisposition: 1 })
    && e({ targetUnseen: true, observerDisposition: -1, targetDisposition: -1 }) && !e({ targetUnseen: true, observerDisposition: 0, targetDisposition: 0 })
    && !sameSide(1, -1));
  ok("A8 a GM-hidden token is never offered to a player, combat or not", !e({ gmHiddenFromUser: true, inCombat: true }));
  ok("A9 a list is cleaned", JSON.stringify(detectedByList(["a", "a", "", null, "b"])) === '["a","b"]' && detectedByList("x").length === 0);
  ok("A10 the unseen conditions are Undetected and Unnoticed only (Hidden, Concealed, Invisible stay known)",
    JSON.stringify([...UNSEEN_CONDITIONS]) === '["undetected","unnoticed"]');
}

/* B — the Foundry reading */
{
  ok("B1 unseen read through hasCondition (Unnoticed's includes counted)", /return UNSEEN_CONDITIONS\.some\(\(id\) => actor\.hasCondition\(id\)\);/.test(wf));
  ok("B2 the list is on the target's TOKEN, the observer keyed by its actor", /detectedBy: detectedByList\(doc\.getFlag\?\.\(SYSTEM_ID, DETECTED_BY_FLAG\)\)/.test(wf) && /return String\(actor\?\.uuid \?\? ""\);/.test(wf));
  ok("B3 on the tracker: a combat not tied to another scene; a hidden combatant for the GM only",
    /if \(combat\.scene && combat\.scene\.id !== sceneId\) continue;/.test(wf) && /if \(!gm && c\.hidden\) continue;/.test(wf)
    && /if \(c\.tokenId === doc\.id && \(c\.sceneId \?\? combat\.scene\?\.id\) === sceneId\) return true;/.test(wf));
  ok("B6 a linked character counts by its actor's combatant; an unlinked token only by its own",
    /const linkedActorId = doc\.actorLink \? doc\.actorId : null;/.test(wf) && /if \(linkedActorId && c\.actorId === linkedActorId\) return true;/.test(wf));
  ok("B4 a GM-hidden token is hidden from players", /gmHiddenFromUser: Boolean\(doc\.hidden\) && !game\.user\?\.isGM/.test(wf));
  ok("B5 the observer is the token this user controls for the actor, else its first", /find\(\(t\) => t\?\.actor === actor\)/.test(wf) && /return mine \?\? actor\.getActiveTokens\?\.\(\)\?\.\[0\] \?\? null;/.test(wf));
}

/* C — the list, and only the list */
{
  ok("C1 the list is the eligible tokens and the ones targeted by hand", /function candidateTokens\(actor\) \{[\s\S]{0,1600}const manual = new Set\(Array\.from\(game\.user\?\.targets \?\? \[\]\)\.map\(\(t\) => t\.id\)\);\s*const eligible = new Set\(eligibleTargetTokens\(actor, canvas\.tokens\.placeables\)\.map\(\(t\) => t\.id\)\);\s*return canvas\.tokens\.placeables\.filter\(\(t\) => eligible\.has\(t\.id\) \|\| manual\.has\(t\.id\)\);/.test(tg)
    && (tg.match(/candidateTokens\(actor\)/g) ?? []).length >= 4 && !/candidateTokens\(\)/.test(tg));
  ok("C2 the ticked ones are checked again on confirm, a hand-targeted one kept", /const selectedIds = new Set\(result\.filter\(stillEligible\)\);/.test(tg) && /return Boolean\(token\) && \(currentlyTargeted\.has\(id\) \|\| tokenEligibility\(actor, token\)\.eligible\);/.test(tg));
  ok("C3 targeting by hand is untouched: no T-key gate, no dropping, no revalidation of a user's targets",
    !/Hooks\.on\("targetToken"/.test(wf) && !/dropIneligibleTargets|setTarget\(false/.test(wf) && !/withoutTargetGate/.test(tg));
  ok("C4 actions, attacks and casts read the user's targets as before",
    ![aw, at, cw].some((src) => /target-eligibility/.test(src)));
  ok("C5 areas are not asked: no area or template module reads the rule",
    !["area-save-workflow.mjs", "kind-gate.mjs", "area-choice.mjs"].some((f) => /target-eligibility/.test(read("module", "magic", f))));
}

/* D — the list cleared when seen; the GM's button */
{
  ok("D1 the list is cleared when the creature is seen again (acting GM)", /if \(UNSEEN_CONDITIONS\.some\(\(id\) => actor\.hasCondition\?\.\(id\)\)\) return;/.test(wf) && /await doc\.unsetFlag\(SYSTEM_ID, DETECTED_BY_FLAG\);/.test(wf) && /if \(!isActingGM\(\)\) return;/.test(wf)
    && /for \(const hook of \["deleteActiveEffect", "updateActiveEffect"\]\)[\s\S]{0,300}clearDetectedByWhenSeen\(actor\)/.test(wf));
  ok("D2 the GM's Detected by button, on an unseen token only", /if \(!game\.user\?\.isGM\) return;\s*const token = hud\?\.object;\s*if \(!token \|\| !isUnseen\(token\)\) return;/.test(wf) && /Hooks\.on\("renderTokenHUD"/.test(wf));
  ok("D3 the hooks are registered", /registerTargetEligibilityHooks\(\);/.test(boot));
}

/* E — hostile NPCs start hidden */
{
  ok("E1 only a hostile NPC, while the setting is on, and not a token a workflow keeps revealed",
    startsHidden({ actorType: "npc", disposition: -1 })
    && !startsHidden({ actorType: "npc", disposition: 0 }) && !startsHidden({ actorType: "npc", disposition: 1 })
    && !startsHidden({ actorType: "character", disposition: -1 })
    && !startsHidden({ actorType: "npc", disposition: -1, enabled: false })
    && !startsHidden({ actorType: "npc", disposition: -1, keepRevealed: true }));
  ok("E2 the GM's hide toggle, set as the token is made", /Hooks\.on\("preCreateToken", \(tokenDocument, data, options\) => \{[\s\S]{0,120}if \(newTokenStartsHidden\(tokenDocument, options\)\) tokenDocument\.updateSource\(\{ hidden: true \}\);/.test(wf));
  ok("E3 and Undetected, written once by the client that placed it", /Hooks\.on\("createToken", async \(tokenDocument, options, userId\) => \{\s*if \(userId !== game\.user\?\.id \|\| !newTokenStartsHidden\(tokenDocument, options\)\) return;[\s\S]{0,200}await actor\.toggleStatusEffect\("undetected", \{ active: true \}\);/.test(wf));
  ok("E4 the world setting, on by default", /game\.settings\.register\(SYSTEM_ID, HOSTILE_NPCS_START_HIDDEN_SETTING, \{[\s\S]{0,400}scope: "world",\s*config: true,\s*type: Boolean,\s*default: true/.test(wf));
  const codex = read("module", "codex-actions-workflow.mjs");
  ok("E5 a Codex creature's split twin and called allies stay revealed", (codex.match(/createEmbeddedDocuments\("Token", (?:\[data\]|placements), \{ trgKeepRevealed: true \}\)/g) ?? []).length === 3);
}

/* Z */
{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.86 or later, in both places", v(sys.version) >= v("3.721.86") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.86/.test(read("CHANGELOG.md")) && /R-0148/.test(read("Reports/release-notes-3.721.86.md")) && /## R-0148/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-86: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-86: ${checks} checks — all green.`);
