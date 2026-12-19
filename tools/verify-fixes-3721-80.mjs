#!/usr/bin/env node
/**
 * verify-fixes-3721-80 — Press the Advantage does what it says (R-0142).
 * Graham, 19 December 2026: "It displays in the chat log but doesn't do anything."
 *
 *   A  the legs: Step 5 ft no reactions; 13th, Stride half Speed provoking; both the next action
 *   B  the prompt: asked of the owner; Step/Stride armed free; Interact at 0 AP; declined spent
 *   C  unchanged: the four triggers, once a round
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
const F = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "fighter.mjs")).href);
const aw = read("module", "combat", "attack-workflow.mjs");
const ask = aw.slice(aw.indexOf("async function askPressTheAdvantage"), aw.indexOf("/**\n * The weapon attack workflow."));
const prompt = aw.slice(aw.indexOf("export async function maybePromptPressTheAdvantage"), aw.indexOf("async function askPressTheAdvantage"));

/* A */
{
  const step = F.pressTheAdvantageLeg("step", 30, 3);
  ok("A1 the Step: 5 ft, land, no reactions, counts as a Step, the next action", step.maxFeet === 5 && step.speedKey === "land" && step.provokes === false && step.countsAs === "step" && step.nextAction === true && step.apAtArm === 3);
  const s35 = F.pressTheAdvantageLeg("stride", 35), s30 = F.pressTheAdvantageLeg("stride", 30), s25 = F.pressTheAdvantageLeg("stride", 25);
  ok("A2 the Stride: half land Speed, down to a 5-ft square", s35.maxFeet === 15 && s30.maxFeet === 15 && s25.maxFeet === 10);
  ok("A3 a Stride provokes as a Stride does, and is the next action", s30.provokes === true && s30.countsAs === "stride" && s30.nextAction === true);
  ok("A4 no Speed, no Stride", F.pressTheAdvantageLeg("stride", 5) === null && F.pressTheAdvantageLeg("stride", 0) === null);
  ok("A5 the Stride only from 13th", F.pressTheAdvantageStride(12) === false && F.pressTheAdvantageStride(13) === true);
}

/* B */
{
  ok("B1 the owner is asked; another client keeps the card", /if \(actor\.isOwner\) \{\s*const chosen = await askPressTheAdvantage\(actor, trigger, stride\);\s*if \(chosen\) return true;\s*\}\s*await postCard\(actor, "Press the Advantage"/.test(prompt));
  ok("B2 the use is spent before asking (declined is spent)", prompt.indexOf('await actor.setFlag(SYSTEM_ID, "pressAdvantageUsed", true);') > 0 && prompt.indexOf('await actor.setFlag(SYSTEM_ID, "pressAdvantageUsed", true);') < prompt.indexOf("askPressTheAdvantage(actor"));
  ok("B3 the choices: Step, Stride only when 13th and a Speed, Interact, Not now", /\{ action: "step", label: "Step 5 ft"/.test(ask) && /\.\.\.\(strideLeg \? \[\{ action: "stride", label: `Stride \$\{strideLeg\.maxFeet\} ft`/.test(ask) && /const strideLeg = stride \? pressTheAdvantageLeg\("stride", speed\) : null;/.test(ask) && /\{ action: "interact", label: "Interact"/.test(ask) && /\{ action: "no", label: "Not now"/.test(ask));
  ok("B4 Step or Stride is armed free for the next drag, with the pool as it stands", /const leg = pressTheAdvantageLeg\(choice === "stride" \? "stride" : "step", speed, Number\(actor\.system\?\.resources\?\.ap\?\.value \?\? 0\)\);\s*const \{ armCompoundLeg \} = await import\("\.\/compound-action-workflow\.mjs"\);\s*await armCompoundLeg\(actor, leg, "Press the Advantage"\);/.test(ask));
  ok("B5 Interact is the core's own, at 0 AP", /BASIC_ACTIONS\.find\(\(a\) => a\.key === "interact"\)/.test(ask) && /await resolveAction\(actor, \{ \.\.\.interact, apCost: "0", name: "Interact \(Press the Advantage\)" \}\);/.test(ask));
  ok("B6 Not now (or closed) is said, and nothing is armed", /if \(!choice \|\| choice === "no"\) \{[\s\S]{0,220}return "no";\s*\}/.test(ask) && ask.indexOf('return "no";') < ask.indexOf("armCompoundLeg"));
  ok("B7 the Speed is read as the compound legs read it", /const speed = Number\(typeof land === "object" \? land\?\.total \?\? land\?\.base : land\) \|\| 0;/.test(ask));
}

/* C */
{
  ok("C1 the triggers still call it: a critical hit, a manoeuvre, an enemy disabled, the Use button", /if \(outcome\.critical\) \{\s*await maybePromptPressTheAdvantage\(/.test(aw) && /maybePromptPressTheAdvantage\(/.test(read("module", "combat", "action-workflow.mjs")) && /m\.maybePromptPressTheAdvantage\(/.test(read("module", "combat", "reaction-feat-detection.mjs")) && /await maybePromptPressTheAdvantage\(actor, label\);/.test(read("module", "feats-workflow.mjs")));
  ok("C2 once a round, in combat, with the ability", /if \(!game\.combat\?\.started\) return false;\s*if \(!pressTheAdvantageAvailable\(\{\s*hasAbility: hasPressTheAdvantage\(actor\),\s*usedThisRound: Boolean\(actor\.getFlag\?\.\(SYSTEM_ID, "pressAdvantageUsed"\)\)/.test(prompt) && F.pressTheAdvantageAvailable({ hasAbility: true, usedThisRound: true }) === false);
}

/* Z */
{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.80 or later, in both places", v(sys.version) >= v("3.721.80") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.80/.test(read("CHANGELOG.md")) && /R-0142/.test(read("Reports/release-notes-3.721.80.md")) && /## R-0142/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-80: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-80: ${checks} checks — all green.`);
