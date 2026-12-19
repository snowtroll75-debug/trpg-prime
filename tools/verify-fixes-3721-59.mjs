#!/usr/bin/env node
/**
 * verify-fixes-3721-59 — the core seams for Dreams & Shadows Block 8 (R-0120).
 *
 * The Block 8 audit's C1 and Graham's Q1 ruling (15 December 2026):
 *
 *   P  C1, coating a weapon for less (Poisoner's Hand)
 *   G  Q1, Pick Pocket's automatic failure for a module's action, and
 *      "unless another ability states otherwise" (Plant Object, Under Their Nose)
 *   Z  records
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const mod = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, "module", ...p)).href);

const PO = await mod("poisons.mjs");
const TH = await mod("thievery.mjs");

/* P — coating a weapon for less */
{
  const dec = (by, extra = {}) => ({ flags: { "trg-prime": { poisonCoatAPDown: { by, label: "Poisoner's Hand" } } }, ...extra });
  eq("P1 a declaration read; a bad one ignored", [PO.poisonCoatApDownOf([dec(1)])?.by, PO.poisonCoatApDownOf([dec(0)]), PO.poisonCoatApDownOf([dec("x")]), PO.poisonCoatApDownOf([{}]), PO.poisonCoatApDownOf([])], [1, null, null, null, null]);
  eq("P2 several do not stack: the largest; a disabled one ignored", [PO.poisonCoatApDownOf([dec(1), dec(2)])?.by, PO.poisonCoatApDownOf([dec(2, { disabled: true }), dec(1)])?.by, PO.poisonCoatApDownOf([dec(1)])?.label], [2, 1, "Poisoner's Hand"]);
  eq("P3 1 AP less, to a minimum of 1; free stays free; none, unchanged", [PO.coatApAfter(2, { by: 1 }), PO.coatApAfter(3, { by: 1 }), PO.coatApAfter(1, { by: 1 }), PO.coatApAfter(0, { by: 1 }), PO.coatApAfter(2, null)], [1, 2, 1, 0, 2]);
  const PW = read("module", "poison-workflow.mjs");
  const coat = PW.slice(PW.indexOf("// 2a. AN INJURY POISON COATS A WEAPON."), PW.indexOf("// 2b. ANY OTHER POISON REACHES ONE CREATURE."));
  ok("P4 the coat reads the actor's items and effects", /const reduction = poisonCoatApDownOf\(\[\.\.\.Array\.from\(actor\.items \?\? \[\]\), \.\.\.Array\.from\(actor\.appliedEffects \?\? actor\.effects \?\? \[\]\)\]\);/.test(coat));
  ok("P5 and spends the reduced AP", /const coatAp = coatApAfter\(cost\.ap, reduction\);\n    if \(coatAp > 0\) \{[\s\S]*?spendActionPoints\(actor, coatAp, item\.name\)/.test(coat) && !/spendActionPoints\(actor, cost\.ap/.test(coat));
  ok("P6 the card says why", /\$\{esc\(reduction\.label\)\}: \$\{cost\.ap - coatAp\} AP less/.test(coat));
  const other = PW.slice(PW.indexOf("// 2b. ANY OTHER POISON REACHES ONE CREATURE."), PW.indexOf("// 4. THE EXPOSURE SAVE."));
  ok("P7 the other deliveries are not reduced", /spendActionPoints\(actor, cost\.ap, item\.name\)/.test(other) && !/coatAp/.test(other));
}

/* G — the automatic failure, for a module's action, and the ability that changes it */
{
  const dec = (actions, dc, extra = {}) => ({ flags: { "trg-prime": { guardedAttemptRaise: { actions, dc, label: "Under Their Nose" } } }, ...extra });
  eq("G1 a declaration for that action only", [TH.guardedAttemptRaiseOf([dec(["dsPlantObject"], 5)], "dsPlantObject"), TH.guardedAttemptRaiseOf([dec(["dsPlantObject"], 5)], "pickPocket"), TH.guardedAttemptRaiseOf([dec(["dsPlantObject"], 5)], "")], [{ dc: 5, label: "Under Their Nose" }, null, null]);
  eq("G2 a bad or disabled one ignored; the smallest raise used", [TH.guardedAttemptRaiseOf([dec("dsPlantObject", 5)], "dsPlantObject"), TH.guardedAttemptRaiseOf([dec(["a"], 5, { disabled: true })], "a"), TH.guardedAttemptRaiseOf([dec(["a"], 10), dec(["a"], 5)], "a")?.dc, TH.guardedAttemptRaiseOf([dec(["a"], 30)], "a")], [null, null, 5, null]);
  eq("G3 Pick Pocket's own rule is unchanged", [TH.pickPocketAutoFail({ inCombat: true }), TH.pickPocketAutoFail({ onGuard: true }), TH.pickPocketAutoFail({})], ["the creature is in combat", "the creature is on guard", ""]);
  const AW = read("module", "combat", "action-workflow.mjs");
  const block = AW.slice(AW.indexOf("  let pickPocketSetup = null;"), AW.indexOf("  // Strike (Chapter 4), per Graham directly"));
  ok("G4 Pick Pocket, or a module's action that declares the rule", /const guardedRule = action\.key === "pickPocket" \|\| action\.guardedAutoFail === true;\n  if \(guardedRule && !skipDialog\(event\)\) \{/.test(block));
  ok("G5 a module's action is asked only whether the creature is on guard", /action\.key === "pickPocket"\n      \? undefined\n      : \{ title: `\$\{action\.name\} — is the creature on guard\?`, askGuarded: false, cite: action\.guardedAutoFailCite \?\? "" \}/.test(block));
  ok("G6 the failure is changed only by a declaration for this action", /const raise = autoFailReason\n      \? guardedAttemptRaiseOf\(\[\.\.\.Array\.from\(actor\.items \?\? \[\]\), \.\.\.Array\.from\(actor\.appliedEffects \?\? actor\.effects \?\? \[\]\)\], action\.key\)\n      : null;/.test(block)
    && /pickPocketSetup = \{ \.\.\.declared, autoFail: raise \? "" : autoFailReason, raisedBy: raise \};/.test(block) && /import \{ GUARDED_OBJECT_DC, disableSuccesses, guardedAttemptRaiseOf, pickPocketAutoFail \} from "\.\.\/thievery\.mjs";/.test(AW));
  ok("G7 otherwise it fails with its AP spent, the module's own citation on the card", /if \(pickPocketSetup\.autoFail\) \{\n      await commitActionCost\(actor, action, readied, action\.apCost, action\.name, \{ traits: action\.traits \}\);/.test(block) && /action\.guardedAutoFailCite \|\|/.test(block) && /return null;\n    \}\n  \}/.test(block));
  ok("G8 the raise lands on the DC", /if \(pickPocketSetup\?\.raisedBy && finalDC !== null\) \{\n    finalDC \+= pickPocketSetup\.raisedBy\.dc;\n  \}/.test(AW));
  ok("G9 Pick Pocket's +5 for a guarded object is still its own", /if \(action\.key === "pickPocket" && pickPocketSetup\?\.guarded && finalDC !== null\) \{\n    finalDC \+= GUARDED_OBJECT_DC;/.test(AW));
  const GS = read("module", "general-skill-options-workflow.mjs");
  const prompt = GS.slice(GS.indexOf("export async function promptPickPocket"), GS.indexOf("export async function promptPickPocket") + 2600);
  ok("G10 the prompt hides the location box for a module's action", /askGuarded = true/.test(prompt) && /const guardedBox = askGuarded/.test(prompt) && /\$\{guardedBox\}/.test(prompt));
}

/* Z — records */
ok("Z1 repair log", /## R-0120 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("Z2 notes", ["Poisoner's Hand", "Plant Object", "Under Their Nose"].every((w) => read("Reports/release-notes-3.721.59.md").includes(w)));
ok("Z3 the version", (() => { const [a, b, c] = JSON.parse(read("system.json")).version.split(".").map(Number); return a > 3 || b > 721 || c >= 59; })());
ok("Z4 the API reference", /## Added in 3\.721\.59/.test(read("TRG_CORE_API_REFERENCE.md")));

if (failures.length) { console.log(`verify-fixes-3721-59: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-59: OK — ${checks} checks.`);
