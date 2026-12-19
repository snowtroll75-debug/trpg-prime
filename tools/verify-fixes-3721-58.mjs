#!/usr/bin/env node
/**
 * verify-fixes-3721-58 — the core seams for Dreams & Shadows Block 7c (R-0119).
 *
 * The Block 7 audit's S5 and S7 and its Q9, on Graham's rulings ("Your
 * recommendations for all", 15 December 2026), and what Venom in the Shadow
 * and Vexing Throw needed of the Strike's announcement.
 *
 *   D  S5, reactions to your movement denied (Decoy Line, Unseen Angle)
 *   M  S5, a move that triggers no reactions (Master of Misdirection)
 *   K  S7, a feat held but not built on (Borrowed Knack)
 *   H  Q9, extra hours of rest for the party (Call of the Road)
 *   V  a poison dose held and delivered later; the Strike's announcement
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

const MD = await mod("combat", "movement-denial.mjs");
const RR = await mod("rest", "rest-rate.mjs");

/* D — reactions to your movement denied */
{
  const deny = (mode, moverUuid = "Actor.v", extra = {}) => ({ id: `e-${mode}`, flags: { "trg-prime": { movementReactionsDenied: { moverUuid, mode, label: `Decoy Line (${mode})` } } }, ...extra });
  eq("D1 the provokes that are movement's, and no others", ["movement", "approach", "movementRule", "enterReach", "manipulate", "ranged", ""].map(MD.isMovementTrigger), [true, true, true, true, false, false, false]);
  const one = (raw) => MD.denialAgainst([{ id: "x", flags: { "trg-prime": { movementReactionsDenied: raw } } }], "a")?.mode ?? null;
  eq("D2 a declaration needs a mover and a mode", [one({ moverUuid: "a", mode: "all" }), one({ moverUuid: "a", mode: "first" }), one({ moverUuid: "", mode: "all" }), one({ moverUuid: "a", mode: "some" }), one(null)], ["all", "first", null, null, null]);
  eq("D3 only that mover; all outranks first; a disabled effect denies nothing",
    [MD.denialAgainst([deny("first")], "Actor.v")?.mode, MD.denialAgainst([deny("first"), deny("all")], "Actor.v")?.mode, MD.denialAgainst([deny("all")], "Actor.x"), MD.denialAgainst([deny("all", "Actor.v", { disabled: true })], "Actor.v"), MD.denialAgainst([deny("first")], "Actor.v")?.effectId],
    ["first", "all", null, null, "e-first"]);
  const a = { actor: { id: "A", name: "A" } }; const b = { actor: { id: "B", name: "B" } }; const c = { actor: { id: "C", name: "C" } };
  const sorted = MD.sortDeniedReactors([a, b, c], (actor) => (actor.id === "A" ? { mode: "all", label: "Decoy Line", effectId: "1" } : actor.id === "B" ? { mode: "first", label: "Decoy Line", effectId: "2" } : null));
  eq("D4 denied outright, told why with the blocked; its first lost, still offered and named", [sorted.reactors.map((r) => r.actor.id), sorted.blocked.map((r) => [r.actor.id, /cannot react to this creature's movement/.test(r.reason)]), sorted.lost], [["B", "C"], [["A", true]], { B: { label: "Decoy Line", effectId: "2" } }]);
  ok("D5 the lost reaction's line says so", /lost without effect/.test(MD.lostReactionLine("Ogre", "Decoy Line")) && /Ogre/.test(MD.lostReactionLine("Ogre", "Decoy Line")));
  const O = read("module", "combat", "opportunity.mjs");
  const offer = O.slice(O.indexOf("async function offerAttacksOfOpportunity"), O.indexOf("const provokerName = provokerToken?.actor?.name"));
  ok("D6 the offer sorts its reactors for a movement provoke only, by the mover's uuid", /if \(isMovementTrigger\(triggerKind\)\) \{/.test(offer) && /sortDeniedReactors\(found\?\.reactors \?\? \[\], \(actor\) => denialAgainst\(Array\.from\(actor\?\.effects \?\? \[\]\), moverUuid\)\)/.test(offer) && /blocked: \[\.\.\.\(found\?\.blocked \?\? \[\]\), \.\.\.sorted\.blocked\]/.test(offer));
  ok("D7 the card's reactor entry carries the lost denial", /\.\.\.\(lost\[actor\.id\] \? \{ lostTo: lost\[actor\.id\] \} : \{\}\)/.test(O));
  const exec = O.slice(O.indexOf("export async function executeAttackOfOpportunity"), O.indexOf("async function loseOpportunityReaction"));
  const answer = O.slice(O.indexOf("async function executeOpportunityAnswer"), O.indexOf("async function executeOpportunityAnswer") + 900);
  ok("D8 taking it, a Strike or another answer, loses the reaction instead", /if \(entry\.lostTo\) return loseOpportunityReaction\(message, card, entry, reactor\);\n  const result = await performOpportunityStrike/.test(exec) && /if \(entry\.lostTo\) return loseOpportunityReaction\(message, card, entry, reactor\);/.test(answer));
  const lose = O.slice(O.indexOf("async function loseOpportunityReaction"), O.indexOf("async function executeOpportunityAnswer"));
  ok("D9 the lost reaction is spent, its denial used up, said, and the button marked", /await spendReaction\(reactor, `Attack of Opportunity \(lost: \$\{entry\.lostTo\.label\}\)`/.test(lose) && /try \{ await effect\.delete\(\); \}/.test(lose) && /lostReactionLine\(reactor\.name, entry\.lostTo\.label\)/.test(lose) && /used: Array\.from\(new Set\(\[\.\.\.\(card\.used \?\? \[\]\), entry\.actorId\]\)\)/.test(lose) && /if \(!eligibleReactor\(/.test(lose));
}

/* M — a move that triggers no reactions */
{
  const MW = read("module", "combat", "movement-workflow.mjs");
  ok("M1 the next move reads and clears the flag", /const nextAvoided = Boolean\(actor\?\.getFlag\?\.\(SYSTEM_ID, "nextMoveReactionsAvoided"\)\);\n    if \(nextAvoided\) actor\?\.unsetFlag\?\.\(SYSTEM_ID, "nextMoveReactionsAvoided"\)/.test(MW));
  ok("M2 and provokes nothing, declared rules included", /const moverImmune = jumpAvoided \|\| nextAvoided \|\| firstFree \|\| Boolean\(/.test(MW) && /if \(!moverImmune\) \{\n      import\("\.\/opportunity\.mjs"\)\n        \.then\(\(m\) => m\.detectMovementRuleAoO/.test(MW));
  ok("M3 a module sets it", /avoidReactionsOnNextMove: async \(actor, label = ""\) => \{/.test(read("module", "module-api-workflow.mjs")) && /await actor\.setFlag\("trg-prime", "nextMoveReactionsAvoided", String\(label \|\| "no reactions"\)\);/.test(read("module", "module-api-workflow.mjs")));
}

/* K — a feat held but not built on */
{
  const S = read("module", "picker-filters.mjs");
  ok("K1 a lent feat counts as nothing to build on", /function countsAsNoPrerequisite\(item\) \{\n  const v = item\?\.flags\?\.\["trg-prime"\]\?\.notPrerequisite;\n  return Boolean\(v\) && String\(v\)\.trim\(\) !== "";\n\}/.test(S));
  ok("K3 prerequisites do not see it", /\.filter\(\(item\) => \(item\?\.type === "feat" \|\| item\?\.type === "ability"\) && !countsAsNoPrerequisite\(item\)\)/.test(S));
  ok("K4 nor do feat gates and exclusive groups", /\.filter\(\(i\) => i\?\.type === "feat" && !countsAsNoPrerequisite\(i\)\)\.map\(\(i\) => String\(i\?\.name \?\? ""\)\)/.test(S));
}

/* H — extra hours of rest for the party */
{
  const decl = (raw) => RR.restExtraOf([{ flags: { "trg-prime": { restExtraHours: raw } } }]);
  const spec = decl({ per: 3, extra: 1, label: "Call of the Road" });
  eq("H1 a declaration: per and extra whole hours", [spec, decl({ per: 0, extra: 1 }), decl({ per: 3, extra: 0 }), decl(null)], [{ per: 3, extra: 1, label: "Call of the Road" }, null, null, null]);
  eq("H2 one more hour for every three full hours", [2, 3, 5, 6, 8, 9].map((h) => RR.hoursWithRestExtra(h, spec)), [2, 4, 6, 8, 10, 12]);
  eq("H3 none declared, none added", RR.hoursWithRestExtra(8, null), 8);
  const best = RR.restExtraOf([{ flags: { "trg-prime": { restExtraHours: { per: 3, extra: 1, label: "a" } } } }, { flags: { "trg-prime": { restExtraHours: { per: 2, extra: 1, label: "b" } } } }, { disabled: true, flags: { "trg-prime": { restExtraHours: { per: 1, extra: 1, label: "c" } } } }]);
  eq("H4 several do not stack: the most generous; a disabled one is not read", best?.label, "b");
  const RW = read("module", "rest", "rest-workflow.mjs");
  ok("H5 the rest reckons its benefit on the extra hours, not for an active night, and never on a denied rest", /const extraApplies = Boolean\(restExtra\) && activity !== "active";\n  const benefitHoursBase = restDenied \? 0 : extraApplies \? hoursWithRestExtra\(realHours, restExtra\) : realHours;/.test(RW));
  ok("H6 the party's rest finds it on anyone in it and gives it to all", /const restExtra = restExtraOf\(\(entries \?\? \[\]\)\.flatMap\(\(e\) => \[/.test(RW) && /performRestForActor\(entry\.actor, \{ \.\.\.shared, \.\.\.entry, restExtra \}\)/.test(RW));
  ok("H7 the card says how many hours and why", /\+\$\{summary\.restExtraHours\} hour\$\{summary\.restExtraHours === 1 \? "" : "s"\} of rest benefit \(\$\{summary\.restExtraLabel\}\)/.test(RW) && /restExtraHours,\n    restExtraLabel: restExtraHours \? String\(restExtra\?\.label \?\? ""\) : ""/.test(RW));
}

/* V — a poison dose held; the Strike's announcement */
{
  const PW = read("module", "poison-workflow.mjs");
  const take = PW.slice(PW.indexOf("export async function takePoisonDose"), PW.indexOf("export async function deliverPoisonDose"));
  ok("V1 one dose of an injury poison is taken, and only an injury poison", /if \(!poison \|\| !data \|\| poison\.delivery !== "injury"\) return null;/.test(take) && /await spendDose\(item\);/.test(take) && /return \{ name, data \};/.test(take));
  ok("V2 delivered as a coated weapon delivers it: by the weapon, its source stamped", /const result = await exposeToAffliction\(targetActor, withAfflictionSource\(dose\.data, attacker, "weapon"\)\);\n  return \{ delivered: true, result \};/.test(PW));
  const API = read("module", "module-api-workflow.mjs");
  ok("V3 modules reach both", /takePoisonDose: async \(item\) =>/.test(API) && /deliverPoisonDose: async \(attacker, dose, target, options = \{\}\) =>/.test(API));
  const AW = read("module", "combat", "attack-workflow.mjs");
  ok("V4 the Strike names its declared precision dice when it lands, and its range band", /declaredPrecision: Boolean\(outcome\?\.hits\) && strikeLands \? declaredPrecision\.map\(\(p\) => String\(p\.label \?\? ""\)\)\.filter\(Boolean\) : \[\],/.test(AW) && /rangeBand: isRanged \? String\(rangeBandOf\(\{ isRanged, distance: distanceToTarget, rangeIncrement \}\) \?\? ""\) : "",/.test(AW));
}

/* Z — records */
ok("Z1 repair log", /## R-0119 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("Z2 notes", ["Decoy Line", "Borrowed Knack", "Call of the Road", "Venom in the Shadow"].every((w) => read("Reports/release-notes-3.721.58.md").includes(w)));
ok("Z3 the version", (() => { const [a, b, c] = JSON.parse(read("system.json")).version.split(".").map(Number); return a > 3 || b > 721 || c >= 58; })());
ok("Z4 the API reference", /## Added in 3\.721\.58/.test(read("TRG_CORE_API_REFERENCE.md")));

if (failures.length) { console.log(`verify-fixes-3721-58: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-58: OK — ${checks} checks.`);
