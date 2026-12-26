#!/usr/bin/env node
/**
 * verify-fixes-3721-100 — R-0169. Graham, 26 December 2026: "Kip Up is not
 * quite correct. If the attempt is a failure, the player still stands but
 * expends 1 AP doing (normal stand action forced on the character). On a
 * Fumble, you expend 1 AP and do nothing. Also, the Stand action should
 * provoke reactions."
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

const C = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "combat", "basic-action-conditions.mjs")).href);
const k = (degree, state) => { const r = C.kipUpAftermath(degree, state); return r && [r.ap, r.stays, r.provokes]; };

// A. Kip Up.
ok("A1 a Failure stands, spends 1 AP and provokes", same(k("failure", { inCombat: true, ap: 3 }), [1, false, true]));
ok("A2 a Failure with no AP left still stands, and still provokes", same(k("failure", { inCombat: true, ap: 0 }), [0, false, true]));
ok("A3 a Fumble spends 1 AP, stays down and provokes nothing", same(k("fumble", { inCombat: true, ap: 2 }), [1, true, false]) && same(k("fumble", { inCombat: true, ap: 0 }), [0, true, false]));
ok("A4 a Success costs nothing", C.kipUpAftermath("success", { inCombat: true, ap: 3 }) === null);
ok("A5 out of an encounter nothing is spent or provoked, and a Failure still stands", same(k("failure", { ap: 3 }), [0, false, false]) && same(k("fumble", { ap: 3 }), [0, true, false]));
ok("A6 the card says the Stand is forced", /forced on you/.test(C.kipUpAftermath("failure", { inCombat: true, ap: 3 }).line) && /no AP left/.test(C.kipUpAftermath("failure", { inCombat: true, ap: 0 }).line));

// B. Standing provokes.
const p = C.standingProvokes;
ok("B1 the Stand action, Prone, in an encounter", p({ actionKey: "stand", wasProne: true, inCombat: true }) === true);
ok("B2 not when the character was not Prone", p({ actionKey: "stand", wasProne: false, inCombat: true }) === false);
ok("B3 not out of an encounter", p({ actionKey: "stand", wasProne: true, inCombat: false }) === false);
ok("B4 a failed Kip Up is the Stand and provokes", p({ actionKey: "kipUp", wasProne: true, inCombat: true, kipUp: C.kipUpAftermath("failure", { inCombat: true, ap: 1 }) }) === true
  && p({ actionKey: "kipUp", wasProne: true, inCombat: true, kipUp: C.kipUpAftermath("failure", { inCombat: true, ap: 0 }) }) === true);
ok("B5 a Kip Up that succeeds or fumbles does not", p({ actionKey: "kipUp", wasProne: true, inCombat: true, kipUp: C.kipUpAftermath("success", { inCombat: true, ap: 1 }) }) === false
  && p({ actionKey: "kipUp", wasProne: true, inCombat: true, kipUp: C.kipUpAftermath("fumble", { inCombat: true, ap: 1 }) }) === false);
ok("B6 no other action", p({ actionKey: "stride", wasProne: true, inCombat: true }) === false && p({ actionKey: "crawl", wasProne: true, inCombat: true }) === false && p() === false);

// C. Wired in both places Prone comes off, before it comes off.
const wf = read("module", "combat", "action-workflow.mjs");
const noCheck = wf.indexOf('if (standingProvokes({ actionKey: action.key, wasProne: Boolean(actor.hasCondition?.("prone")), inCombat: actorInCombat(actor) })) {');
const noCheckApply = wf.indexOf('await applyBasicActionConditionEffects(\n      basicActionConditionEffects(action.key, "success"),');
ok("C1 the Stand action (no check) provokes before Prone comes off", noCheck > 0 && noCheckApply > noCheck && noCheckApply - noCheck < 400
  && /import\("\.\/opportunity\.mjs"\)\.then\(\(m\) => m\.detectStationaryAoO\(actor, "stand"\)\)/.test(wf.slice(noCheck, noCheckApply)));
const rolled = wf.indexOf('if (standingProvokes({ actionKey: action.key, wasProne: Boolean(actor.hasCondition?.("prone")), inCombat: actorInCombat(actor), kipUp })) {');
const rolledApply = wf.indexOf("await applyBasicActionConditionEffects(kipUp?.stays ? [] : applied, actor, targetActor,");
ok("C2 the Stand a failed Kip Up forces provokes before Prone comes off", rolled > 0 && rolledApply > rolled && rolledApply - rolled < 400
  && /detectStationaryAoO\(actor, "stand"\)/.test(wf.slice(rolled, rolledApply)));
ok("C3 the card names it", /stand: "standing up in your reach",/.test(read("module", "combat", "opportunity.mjs")));
ok("C4 a Stand's Attack of Opportunity does not undo the Stand", (await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "combat", "opportunity-rules.mjs")).href)).disruptsOnCritical("stand", true) === false);

{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.100 or later, in both places", v(sys.version) >= v("3.721.100") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes (in Reports/) and repair log", /## 3\.721\.100/.test(read("CHANGELOG.md")) && /R-0169/.test(read("Reports", "release-notes-3.721.100.md")) && /## R-0169/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-100: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-100: ${checks} checks — all green.`);
