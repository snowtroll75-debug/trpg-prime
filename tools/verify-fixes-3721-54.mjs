#!/usr/bin/env node
/**
 * verify-fixes-3721-54 — the seams Dreams & Shadows Block 7a (the archetypes
 * and their class feats) needs (R-0115; Graham, 15 December 2026: "Your
 * recommendations for all…").
 *
 *   S1  a core feat superseded by a module's feat of the same name (Q3: the
 *       D&S Language Master replaces the core's) — hidden from the feat pickers
 *   S2  an unconscious offer that holds a creature up at 0 HP (Q6: Entity
 *       Control's "prevents you from gaining the dying condition")
 *   S4  a token that is not a creature (found live, 15 December: the Detached
 *       Shadow was judged as a creature striding — AP, Speed, refused squares,
 *       opportunity attacks — and could block, threaten and flank)
 *   S3  flat precision damage from a weapon enhancement (found live, 15
 *       December: Knife Fighter's "2 points of precision damage … with a
 *       knife" was dropped, the packet slot taking dice only)
 *
 * Both opt-in: nothing registered, nothing changes.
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

/* S1 — a superseded core feat */
{
  const A = await mod("module-api.mjs");
  const core = { name: "Language Master", _pack: "trg-prime.feats" };
  const theirs = { name: "Language Master", _pack: "trg-dreams-and-shadows.ds-feats" };
  eq("S1a nothing registered: nothing hidden", A.supersededCoreFeat(core), false);
  ok("S1b the register", A.registerSupersededFeats(["Language Master"], "test") === true && A.registeredSupersededFeats().includes(A.registeredSupersededFeats().find((n) => /language master/.test(n))));
  ok("S1c a bad registration is refused", A.registerSupersededFeats([], "test") === false);
  eq("S1d the core's copy is hidden; the module's, and any other feat, are not", [A.supersededCoreFeat(core), A.supersededCoreFeat(theirs), A.supersededCoreFeat({ name: "Shield Block", _pack: "trg-prime.feats" })], [true, false, false]);
  eq("S1e by uuid too; an entry with no pack is never hidden (fail open)", [A.supersededCoreFeat({ name: "Language Master", uuid: "Compendium.trg-prime.feats.Item.x" }), A.supersededCoreFeat({ name: "Language Master" })], [true, false]);
  ok("S1f the feat pickers ask it", /if \(supersededCoreFeat\(entry\)\) return false;/.test(read("module", "picker-filters.mjs")));
  ok("S1g it is on the module API", /registerSupersededFeats: \(names, moduleId\) => registerSupersededFeats\(names, moduleId\)/.test(read("module", "module-api-workflow.mjs")));
  const PF = await mod("picker-filters.mjs");
  const filter = PF.withFeatGates(null, { items: [] }, "archetypeFeat");
  eq("S1h through the real picker filter", [filter(core), filter(theirs)], [false, true]);
}

/* S2 — held at 0 HP */
{
  const Z = await mod("combat", "zero-hp-moment.mjs");
  eq("S2a above 0 holds, as before; 0 holds only when the offer says held", [Z.unconsciousOfferHeld(3), Z.unconsciousOfferHeld(0), Z.unconsciousOfferHeld(0, { held: true }), Z.unconsciousOfferHeld(0, { held: "yes" }), Z.unconsciousOfferHeld(0, null)], [true, false, true, false, false]);
  const W = read("module", "combat", "zero-hp-moment-workflow.mjs");
  ok("S2b the workflow passes the answer, and says who held it", /if \(unconsciousOfferHeld\(hp, answer\)\) \{/.test(W) && /is held at <strong>0 HP<\/strong>\$\{answer\?\.label \? ` by \$\{answer\.label\}` : ""\}/.test(W));
  ok("S2c a held creature neither falls nor gains Dying from the blow", /return \{ case: "unconscious-offer", offer: spec\.key, newHP: hp \};/.test(W));
}

/* S3 — a weapon enhancement's flat precision */
{
  const E = await mod("weapon-enhancements.mjs");
  const knife = { name: "Dagger", system: { group: "Knife" } };
  const provider = [{ key: "kf", fn: (w) => (w.system.group === "Knife" ? { label: "Knife Fighter", attack: 1, attackType: "class", precision: 2 } : null) }];
  const got = E.weaponEnhancementsFor(knife, {}, provider);
  eq("S3a the answer's precision is kept, with its label", [got.precision, got.labels], [[{ label: "Knife Fighter", flat: 2 }], ["Knife Fighter"]]);
  eq("S3b none for another weapon, none for zero or nonsense", [E.weaponEnhancementsFor({ system: { group: "Sword" } }, {}, provider).precision, E.weaponEnhancementsFor(knife, {}, [{ key: "z", fn: () => ({ precision: 0 }) }, { key: "n", fn: () => ({ precision: "a lot" }) }]).precision], [[], []]);
  const R = await mod("combat", "damage-riders.mjs");
  const riders = E.enhancementPrecisionRiders(got);
  eq("S3c as flat precision riders: +2, none if immune, 1 if resistant", [R.riderPrecisionFormula(riders, {}), R.riderPrecisionAmount(riders[0], { precisionImmune: true }), R.riderPrecisionAmount(riders[0], { precisionResisted: true }), riders[0].oncePerRound], [" + 2", 0, 1, false]);
  ok("S3d every Strike adds them to its riders", /damageRiders\.push\(\.\.\.enhancementPrecisionRiders\(weaponEnhancementsFor\(weapon, actor, null, \{ charge: Boolean\(charge\), thrown: Boolean\(thrownAttack\) \}\)\)\);/.test(read("module", "combat", "attack-workflow.mjs")));
}

/* S4 — a token that is not a creature */
{
  const A = await mod("module-api.mjs");
  const shadow = { getFlag: (m, k) => (m === "test" && k === "shadowOf" ? "Actor.x" : undefined) };
  const plain = { getFlag: () => undefined };
  eq("S4a nothing registered: every token is a creature", [A.nonCreatureToken(shadow), A.nonCreatureToken(plain)], [false, false]);
  ok("S4b the register, and a bad one refused", A.registerNonCreatureTokens("test-shadow", (d) => Boolean(d.getFlag("test", "shadowOf")), "test") === true && A.registerNonCreatureTokens("bad", null, "test") === false);
  eq("S4c the shadow is not a creature; a plain token, a placeable's document and nonsense as they should be", [A.nonCreatureToken(shadow), A.nonCreatureToken(plain), A.nonCreatureToken({ document: shadow }), A.nonCreatureToken(null)], [true, false, true, false]);
  A.registerNonCreatureTokens("throws", () => { throw new Error("x (expected: S4d)"); }, "test");
  A.registerNonCreatureTokens("after-the-throw", (d) => Boolean(d.getFlag("test", "wisp")), "test");
  const wisp = { getFlag: (m, k) => (m === "test" && k === "wisp" ? true : undefined) };
  eq("S4d a claim that throws counts as a creature, and the claims after it still answer", [A.nonCreatureToken(plain), A.nonCreatureToken(wisp)], [false, true]);
  const MW = read("module", "combat", "movement-workflow.mjs");
  ok("S4e it moves freely: no Stride, AP, Speed or opportunity attack", /is in stasis and cannot be moved\.`\);\n    return false;\n  \}\n(?:  \/\/[^\n]*\n)+  if \(nonCreatureToken\(tokenDocument\)\) return true;\n/.test(MW) && MW.indexOf("if (nonCreatureToken(tokenDocument)) return true;") < MW.indexOf("const space = spaceRules(tokenDocument, movement);"));
  ok("S4f it occupies no square in anyone's path", /if \(other\.id === moverToken\.id\) return false;\n\s*\/\/ A token that is not a creature \(3\.721\.54\) occupies nothing\.\n\s*if \(nonCreatureToken\(other\)\) return false;/.test(MW));
  ok("S4g it makes no opportunity attack", /t\?\.actor && !nonCreatureToken\(t\) && keepByDisposition/.test(read("module", "combat", "opportunity.mjs")));
  ok("S4h it never flanks", /tokensAlliedWith\(attackerToken, \[targetToken\]\)\n[\s\S]{0,160}\.filter\(\(token\) => !nonCreatureToken\(token\)\)/.test(read("module", "combat", "attack-workflow.mjs")));
  ok("S4i on the module API", /registerNonCreatureTokens: \(key, claims, moduleId\) => registerNonCreatureTokens\(key, claims, moduleId\)/.test(read("module", "module-api-workflow.mjs")));
}

/* R — records */
ok("R1 repair log", /## R-0115 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 notes", ["Language Master", "Entity Control", "Knife Fighter", "Detached Shadow"].every((w) => read("Reports/release-notes-3.721.54.md").includes(w)));
ok("R3 the version", (() => { const [a, b, c] = JSON.parse(read("system.json")).version.split(".").map(Number); return a > 3 || b > 721 || c >= 54; })());
ok("R4 the API reference", /registerSupersededFeats/.test(read("TRG_CORE_API_REFERENCE.md")) && /`held: true`/.test(read("TRG_CORE_API_REFERENCE.md")) && /`precision: n`/.test(read("TRG_CORE_API_REFERENCE.md")) && /registerNonCreatureTokens/.test(read("TRG_CORE_API_REFERENCE.md")));

if (failures.length) { console.log(`verify-fixes-3721-54: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-54: OK — ${checks} checks.`);
