#!/usr/bin/env node
/**
 * verify-fixes-3721-22 — four openings for Echoes of Steel's archetype feats (Block 8b; R-0075; Graham, 6 December 2026):
 *   T1 a thrown weapon that returns by declaration     T2 Strikes that provoke nothing
 *   T6 a known critical raised, its damage voided      T7 a conditional's `when.reaction`
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
function ok(label, condition, detail = "") {
  checks += 1;
  if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
}
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");
const load = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const carrier = (flag, value, extra = {}) => ({ name: "Carrier", flags: { "trg-prime": { [flag]: value } }, ...extra });
const attack = read("module", "combat", "attack-workflow.mjs");

/* T1 */
const TW = await load("module", "combat", "thrown-weapons.mjs");
ok("T1a a declared return holds at any increment, or only the first when it says so",
  same(TW.declaredThrownReturn([carrier("thrownReturns", { label: "Returning Stance" })], { increment: 4 }), { returns: true, label: "Returning Stance" })
  && TW.declaredThrownReturn([carrier("thrownReturns", { firstIncrementOnly: true, label: "R" })], { increment: 1 }).returns === true
  && TW.declaredThrownReturn([carrier("thrownReturns", { firstIncrementOnly: true, label: "R" })], { increment: 2 }).returns === false
  && TW.declaredThrownReturn([carrier("thrownReturns", { firstIncrementOnly: true })], {}).returns === true);
ok("T1b nothing returns without a declaration, from a disabled carrier, or from a flag that is not an object; a later carrier may still declare it",
  TW.declaredThrownReturn([], { increment: 1 }).returns === false && TW.declaredThrownReturn([carrier("thrownReturns", { label: "R" }, { disabled: true })]).returns === false
  && TW.declaredThrownReturn([carrier("thrownReturns", true)]).returns === false
  && TW.declaredThrownReturn([carrier("thrownReturns", { firstIncrementOnly: true }), carrier("thrownReturns", { label: "Any" })], { increment: 3 }).label === "Any"
  && TW.declaredThrownReturn([carrier("thrownReturns", {})]).label === "Carrier");
{
  const weapon = { system: { quantity: 3, attackMode: "thrown", traits: "Thrown 20 ft", equipped: true } };
  const spent = await TW.consumeThrownWeapon({ type: "character" }, weapon, true, { declaredReturn: { returns: true, label: "Returning Strike" } });
  ok("T1c a weapon that returns by declaration is not spent, and says which rule returned it", spent.returned === true && spent.returnedBy === "Returning Strike" && spent.remaining === 3 && spent.removed === false, JSON.stringify(spent));
  const idle = await TW.consumeThrownWeapon({ type: "character" }, weapon, false, { declaredReturn: { returns: true, label: "R" } });
  ok("T1d a weapon not thrown is untouched whatever is declared", idle.thrown === false && !idle.returned);
}
ok("T1e the Strike reads the declaration at the increment the target stands in, for a throw only",
  /const thrownIncrement = distanceToTarget !== null && Number\(rangeIncrement\) > 0 \? Math\.max\(1, Math\.ceil\(distanceToTarget \/ Number\(rangeIncrement\)\)\) : 1;/.test(attack)
  && /declaredReturn: thrownAttack \? declaredThrownReturn\(declarationCarriersOf\(actor\), \{ increment: thrownIncrement \}\) : null/.test(attack)
  && /thrownSpend\.returned && thrownSpend\.returnedBy\n\s+\? `<em><strong>\$\{weapon\.name\}<\/strong> returns to your hand after the Strike \(\$\{thrownSpend\.returnedBy\}\), if it is free to\.<\/em>`/.test(attack));

/* T2 */
const RG = await load("module", "combat", "ranged.mjs");
ok("T2a a declared kind provokes nothing: thrown, missile, or ranged for both",
  same(RG.rangedStrikeProvokes([carrier("strikesProvokeNothing", { kinds: ["thrown"], label: "Mobile Thrower" })], { thrown: true }), { provokes: false, label: "Mobile Thrower" })
  && RG.rangedStrikeProvokes([carrier("strikesProvokeNothing", { kinds: ["thrown"] })], { thrown: false }).provokes === true
  && RG.rangedStrikeProvokes([carrier("strikesProvokeNothing", { kinds: ["missile"] })], { thrown: false }).provokes === false
  && RG.rangedStrikeProvokes([carrier("strikesProvokeNothing", { kinds: ["Ranged"] })], { thrown: true }).provokes === false);
ok("T2b everything else provokes as before: no carrier, a disabled one, no kinds, an unknown kind",
  RG.rangedStrikeProvokes([], { thrown: true }).provokes === true && RG.rangedStrikeProvokes([carrier("strikesProvokeNothing", { kinds: ["thrown"] }, { disabled: true })], { thrown: true }).provokes === true
  && RG.rangedStrikeProvokes([carrier("strikesProvokeNothing", {})], { thrown: true }).provokes === true && RG.rangedStrikeProvokes([carrier("strikesProvokeNothing", { kinds: ["melee"] })], { thrown: true }).provokes === true);
// Re-seated for 3.721.28 (live test, 8 December 2026): a shot already paid for provokes nothing again, so `!shotPaid` now leads the line. What T2c asks is unchanged.
ok("T2c the ranged Strike's provoke asks it",
  /if \(!shotPaid && isRanged && !isReaction && game\.combat\?\.started && rangedStrikeProvokes\(declarationCarriersOf\(actor\), \{ thrown: Boolean\(thrownAttack\) \}\)\.provokes\) \{\n    import\("\.\/opportunity\.mjs"\)\n      \.then\(\(m\) => m\.detectStationaryAoO\(actor, "ranged"\)\)/.test(attack));

/* T6 */
const CR = await load("module", "combat", "critical-raise.mjs");
ok("T6a raises add, to Deadly at most; a Deadly is not raised; a hit that is no critical is not raised",
  same(CR.criticalKnownVerdict([{ raise: 1, label: "Ambush Predator" }], "minor"), { steps: 1, to: "serious", voidDamage: false, label: "Ambush Predator", lines: [] })
  && CR.criticalKnownVerdict([{ raise: 1 }, { raise: 1 }], "minor").to === "deadly" && CR.criticalKnownVerdict([{ raise: 1 }, { raise: 1 }], "serious").steps === 1
  && CR.criticalKnownVerdict([{ raise: 2 }], "deadly").steps === 0 && CR.criticalKnownVerdict([{ raise: 2 }], "deadly").to === "deadly"
  && CR.criticalKnownVerdict([{ raise: 1 }], "").steps === 0 && CR.criticalKnownVerdict([{ raise: -1 }], "minor").steps === 0);
ok("T6b any answer may void the damage; lines are kept; nothing answered changes nothing",
  CR.criticalKnownVerdict([null, { voidDamage: true, line: "No damage." }, { raise: 1 }], "serious").voidDamage === true && CR.criticalKnownVerdict([{ voidDamage: "yes" }], "minor").voidDamage === false
  && same(CR.criticalKnownVerdict([{ line: " a " }, { line: "b" }], "minor").lines, ["a", "b"])
  && same(CR.criticalKnownVerdict([null, undefined], "minor"), { steps: 0, to: "minor", voidDamage: false, label: "A special rule", lines: [] }));
{
  const hit = { resolved: true, hits: true, critical: { severity: "minor" } };
  const v = CR.criticalKnownVerdict([{ raise: 1, label: "X" }], "minor");
  const raised = CR.raisedStrikeOutcome(hit, { steps: v.steps, label: v.label });
  ok("T6c the raise is the Strike's own: its critical row, and a line that names the rule", raised.outcome.critical.severity === "serious" && /X: a Minor critical is treated as a Serious critical\./.test(raised.line));
}
const api = read("module", "module-api.mjs");
ok("T6d a critical reaction may be { known } alone, and its offers are listed apart",
  /const known = typeof offer === "object" && typeof offer\?\.known === "function" \? offer\.known : null;\n  if \(!k \|\| \(!before && !after && !known\)\)/.test(api)
  && /registry\.criticalReactions\.set\(k, Object\.freeze\(\{ before, after, known \}\)\);/.test(api)
  && /export function registeredCriticalKnownOffers\(\) \{\n  return Array\.from\(registry\.criticalReactions\.values\(\)\)\.map\(\(r\) => r\.known\)\.filter\(Boolean\);/.test(api));
const rw = read("module", "reactions", "reactions-workflow.mjs");
ok("T6e each known offer is asked; one that throws does not stop the rest",
  /for \(const offer of registeredCriticalKnownOffers\(\)\) \{\n    try \{\n      answers\.push\(await offer\(\{ \.\.\.ctx \}\)\);\n    \} catch \(error\) \{\n      console\.error\("TRG Prime \| a critical reaction \(known\) failed", error\);/.test(rw));
const knownAt = attack.indexOf("// A CRITICAL IS KNOWN (3.721.22");
const known = attack.slice(knownAt, knownAt + 2200);
ok("T6f asked only of a resolved hit that is a critical on another creature, after the pre-roll raise and before the injury",
  knownAt > attack.indexOf("const raised = raisedStrikeOutcome(outcome, criticalRaise,") && knownAt < attack.indexOf("injuryReplaced = await offerCriticalReplacement(")
  && /let damageVoided = false;\n  if \(outcome\.resolved && outcome\.hits && outcome\.critical && targetActor && targetActor !== actor\) \{/.test(known));
ok("T6g the offer is told the Strike: severity, melee, thrown, group, form, reaction",
  /attacker: actor, target: targetActor, weapon: weapon \?\? null, severity: String\(outcome\.critical\.severity \?\? ""\),\n\s+melee: !isRanged, thrown: Boolean\(thrownAttack\), attackGroup: String\(weaponData\.group \?\? ""\)\.trim\(\)\.toLowerCase\(\),\n\s+isReaction: Boolean\(isReaction \|\| asReaction\), attackForm: attackFormOf\(abilityData\)\n/.test(known));
ok("T6h the verdict raises the outcome and may void the damage, each said on the card",
  /if \(verdict\.steps > 0\) \{\n\s+const lifted = raisedStrikeOutcome\(outcome, \{ steps: verdict\.steps, label: verdict\.label \}, \{ criticalImmune: Boolean\(critImmunity\) \}\);\n\s+outcome = lifted\.outcome;\n\s+if \(lifted\.line\) reactionDetailLines\.push\(lifted\.line\);/.test(known)
  && /reactionDetailLines\.push\(\.\.\.verdict\.lines\);\n\s+damageVoided = verdict\.voidDamage;/.test(known));
ok("T6i voided damage skips the damage step, says so, and is told to the hook; the injury is still rolled",
  /if \(outcome\.hits && strikeLands && !held && !damageWithheld && !damageVoided\) \{\n    \/\/ Precision Hunter's window/.test(attack)
  && /if \(outcome\.hits && strikeLands && !held && !damageWithheld && damageVoided\) \{\n    await ChatMessage\.create\(/.test(attack)
  && /damageVoided: Boolean\(damageVoided\),/.test(attack) && /  if \(!held && !damageWithheld\) \{\n    if \(strikeLands && outcome\.critical && !outcome\.critical\.injuryImmune && targetActor && !noReactions\) \{/.test(attack));

/* T7 */
const CO = await load("module", "conditionals.mjs");
{
  const src = { id: "f", name: "Longarm Disciple" };
  const on = CO.normaliseConditional({ kind: "modifier", value: 1, type: "class", when: { checkTypes: ["attack"], reaction: true } }, src);
  const off = CO.normaliseConditional({ kind: "modifier", value: 1, when: { checkTypes: ["attack"], reaction: false } }, src);
  const plain = CO.normaliseConditional({ kind: "modifier", value: 1, when: { checkTypes: ["attack"] } }, src);
  const only = CO.normaliseConditional({ kind: "modifier", value: 1, when: { reaction: true } }, src);
  ok("T7a the axis is kept as a boolean, alone or with others, and not invented", on?.when?.reaction === true && off?.when?.reaction === false && !("reaction" in (plain?.when ?? {})) && only?.when?.reaction === true
    && CO.normaliseConditional({ kind: "modifier", value: 1, when: { reaction: "yes" } }, src) === null);
  const ctx = (reaction) => ({ checkType: "attack", reaction });
  ok("T7b true matches a reaction's check only; false any other; absent, both",
    CO.matchesCheck(on, ctx(true)) === true && CO.matchesCheck(on, ctx(false)) === false && CO.matchesCheck(on, { checkType: "attack" }) === false
    && CO.matchesCheck(off, ctx(true)) === false && CO.matchesCheck(off, ctx(false)) === true
    && CO.matchesCheck(plain, ctx(true)) === true && CO.matchesCheck(plain, ctx(false)) === true
    && CO.matchesCheck(on, { checkType: "skill", reaction: true }) === false);
}
ok("T7c an attack of opportunity and a reaction feat's Strike both say so", /    alsoAttackModes,\n    \/\/ A REACTION'S STRIKE \(3\.721\.22, T7\)[^\n]*\n[^\n]*\n    reaction: Boolean\(isReaction \|\| asReaction\),/.test(attack));
const checkSrc = read("module", "dice", "check.mjs");
ok("T7d the check keeps it, and the conditionals' context is told", /this\.reaction = config\.reaction === true;/.test(checkSrc) && /          alsoAttackModes: check\.alsoAttackModes \?\? \[\],\n          reaction: check\.reaction === true,/.test(checkSrc));

ok("R1 the repair log records R-0075, with the three openings that needed nothing", /## R-0075/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /Approved and not needed:\*\* T3 .* T4 .* T5 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the API reference names each opening", ["thrownReturns", "strikesProvokeNothing", "{ known }", "voidDamage", "when.reaction", "damageVoided"].every((w) => read("TRG_CORE_API_REFERENCE.md").includes(w)));
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.22 or later, in both files", atLeast(system.version, "3.721.22") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-22: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-22: OK — ${checks} checks.\n`);
