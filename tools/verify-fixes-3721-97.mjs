#!/usr/bin/env node
/**
 * verify-fixes-3721-97 — Charge chooses its target from a list (R-0160).
 * Graham, 24 December 2026: "It asks you to select a target first. I would like
 * it to produce a drop down like strikes, hunt prey and death mark from which
 * you select your target."
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// A. The choice itself, run.
const { chargeTargetChoice } = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "combat", "charge.mjs")).href);
ok("A1 one creature targeted is the target, nothing asked", same(chargeTargetChoice(["t1"], "me"), { id: "t1" }));
ok("A2 no target asks", same(chargeTargetChoice([], "me"), { ask: true }));
ok("A3 several targets ask", same(chargeTargetChoice(["t1", "t2"], "me"), { ask: true }));
ok("A4 only itself targeted asks", same(chargeTargetChoice(["me"], "me"), { ask: true }));
ok("A5 itself and one other: the other is the target", same(chargeTargetChoice(["me", "t1"], "me"), { id: "t1" }));
ok("A6 the picker's one creature is the target", same(chargeTargetChoice(["t2"], "me", { asked: true }), { id: "t2" }));
ok("A7 the picker's empty answer stops, and does not ask again", /no creature chosen/.test(chargeTargetChoice([], "me", { asked: true }).reason ?? "") && !chargeTargetChoice([], "me", { asked: true }).ask);
ok("A8 several chosen in the picker are refused", /single creature/.test(chargeTargetChoice(["t1", "t2"], "me", { asked: true }).reason ?? ""));
ok("A9 itself chosen in the picker is refused", /cannot charge yourself/.test(chargeTargetChoice(["me"], "me", { asked: true }).reason ?? ""));
ok("A10 itself and another chosen in the picker are refused as several", /single creature/.test(chargeTargetChoice(["me", "t1"], "me", { asked: true }).reason ?? ""));
ok("A11 a token id twice is one creature", same(chargeTargetChoice(["t1", "t1"], "me"), { id: "t1" }));

// B. The action uses it, before anything is armed or spent.
const wf = read("module", "combat", "action-workflow.mjs");
const start = wf.indexOf('if (action.key === "charge") {\n        const chargerToken = activeToken(actor);');
const block = wf.slice(start, wf.indexOf("await armMovementAction(actor, action.key);", start));
ok("B1 the Charge block is found", start > 0 && block.length > 500);
ok("B2 the old stop is gone", !/warn\("Charge: target the creature you are charging first/.test(wf) && !/const targetToken = game\.user\?\.targets\?\.first\?\.\(\) \?\? null;\s*if \(!chargerToken \|\| !targetToken\)/.test(wf));
ok("B3 the choice is read from the user's targets", /let choice = chargeTargetChoice\(targetedIds\(\), selfId\);/.test(block));
ok("B4 the core's picker asks", /if \(choice\.ask\) \{\s*const \{ promptTargetSelection \} = await import\("\.\/targeting\.mjs"\);\s*const chosen = await promptTargetSelection\(actor, \{\s*title: "Charge — Choose Your Target",/.test(block));
ok("B5 a cancelled picker stops", /if \(!chosen\) return null;\s*choice = chargeTargetChoice\(targetedIds\(\), selfId, \{ asked: true \}\);/.test(block));
ok("B6 a refusal is said and stops", /if \(choice\.reason\) \{\s*ui\.notifications\.warn\(choice\.reason\);\s*return null;/.test(block));
ok("B7 the chosen token is the one armed", /\.find\(\(t\) => \(t\.document\?\.id \?\? t\.id\) === choice\.id\)/.test(block) && /armCharge\(actor, chargerToken\.document \?\? chargerToken, targetToken\.document \?\? targetToken,/.test(block));
ok("B8 chosen before the charge is armed and the action taken",
  block.indexOf("promptTargetSelection") > 0 && block.indexOf("promptTargetSelection") < block.indexOf("armCharge(actor") && block.indexOf("armCharge(actor") < block.indexOf("basicActionTaken(actor"));
ok("B9 Hunt Prey and Death Mark unchanged", /title: "Hunt Prey — Choose Your Prey"/.test(read("module", "feats-workflow.mjs")) && /title: "Death Mark — Choose Your Mark"/.test(read("module", "feats-workflow.mjs")));

{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.97 or later, in both places", v(sys.version) >= v("3.721.97") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes (in Reports/) and repair log", /## 3\.721\.97/.test(read("CHANGELOG.md")) && /R-0160/.test(read("Reports", "release-notes-3.721.97.md")) && /## R-0160/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-97: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-97: ${checks} checks — all green.`);
