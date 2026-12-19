#!/usr/bin/env node
/**
 * verify-fixes-3721-53 — the seams Dreams & Shadows Block 6 (the racial
 * feats) needs (R-0114; Graham, 14 December 2026: "Go with your
 * recommendations for all").
 *
 *   C1  a declared fall fraction (Softwing Landing: a quarter, not half)
 *   C2  a module's offer on the Dying Check (Nine Lives), with an HP floor
 *   C3  declared Study Target capacity and study times (Memory Palace)
 *   C4  Shadow Stance's condition swapped (Sovereign of the Veil: Hidden)
 *   C5  a declared flanking partner (Pack Hunter's dogs and wolves)
 *   C6  a granted spell's cost, components and traits (Hunter's Gaze)
 *   C7  helpers.naturalHealingHP (Cat Nap)
 *   C8  a check reaction's degree answer (Crackcrawler, Roost Consensus)
 *   C9  a reroll answer's modifiers on the new roll (Fortress of Self)
 *
 * Every seam is opt-in: with nothing declared or registered, nothing changes.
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
const carrier = (flags, name = "X") => ({ name, flags: { "trg-prime": flags } });

/* C1 — falls */
{
  const F = await mod("focus-declarations.mjs");
  const winged = carrier({ fallHalving: { label: "Winged Descent" } }, "Winged Descent");
  const softwing = carrier({ fallHalving: { label: "Softwing Landing", factor: 0.25 } }, "Softwing Landing");
  const one = F.declaredFallHalving([winged]);
  const both = F.declaredFallHalving([winged, softwing]);
  eq("C1a no fraction declared: half, as before", [one.halves, one.factor, F.fallDistanceTreated(60, { halves: one.halves, factor: one.factor })], [true, 0.5, 30]);
  eq("C1b the smallest fraction wins: a quarter", [both.factor, F.fallDistanceTreated(60, { halves: true, factor: both.factor })], [0.25, 15]);
  eq("C1c the fraction before the flat reduction (Block 1 Q2), rounded down", [F.fallDistanceTreated(60, { halves: true, factor: 0.25, feet: 5 }), F.fallDistanceTreated(50, { halves: true, factor: 0.25 })], [10, 12]);
  eq("C1d a nonsense fraction is half", [F.fallFactor(2), F.fallFactor(0), F.fallFactor("x"), F.fallFactor(0.25)], [0.5, 0.5, 0.5, 0.25]);
  eq("C1e nothing declared: the whole fall", [F.declaredFallHalving([]).factor, F.fallDistanceTreated(60, {})], [1, 60]);
  ok("C1f the falling roll passes the fraction", /factor: fallHalf\.factor/.test(read("module", "combat", "falling-workflow.mjs")), "falling-workflow.mjs");
}

/* C2 — the Dying Check's offers */
{
  const A = await mod("module-api.mjs");
  const offer = async () => null;
  ok("C2a the register", A.registerDyingCheckOffer("test-offer", offer, "test") === true && A.registeredDyingCheckOffers().some((o) => o.key === "test-offer" && o.offer === offer));
  ok("C2b a bad registration is refused", A.registerDyingCheckOffer("bad", "nope", "test") === false);
  const W = read("module", "module-api-workflow.mjs");
  ok("C2c it is on the module API", /registerDyingCheckOffer: \(key, offer, moduleId\) => registerDyingCheckOffer\(key, offer, moduleId\)/.test(W));
  const C = read("module", "documents", "combat.mjs");
  ok("C2d asked only below a Critical", /if \(degree !== "critical" && degree !== "heroic"\) \{\s*const \{ registeredDyingCheckOffers \}/.test(C));
  ok("C2e the answer's degree replaces the check's, and the first taken ends the asking", /if \(done\.degree\) degree = String\(done\.degree\);/.test(C) && /hpFloor = Math\.max\(0, Math\.floor\(Number\(done\.hpFloor\) \|\| 0\)\);[\s\S]{0,120}break;/.test(C));
  ok("C2f the HP floor after the check, whatever route it leaves by", /\} finally \{[\s\S]{0,400}if \(hpFloor > 0 && hpNow < hpFloor\)[\s\S]{0,200}healActor\(actor, hpFloor - hpNow/.test(C));
  ok("C2g asked after Deathless", C.indexOf("registeredDyingCheckOffers") > C.indexOf("Deathless"));
}

/* C3 — Study Target */
{
  const S = await mod("study-target.mjs");
  const mp = S.declaredStudyTarget([carrier({ studyTarget: { label: "Memory Palace", capacity: 2, timeModifiers: { round: 0 } } })]);
  eq("C3a two more targets declared", mp.capacity, 2);
  const system = { attributes: { intelligence: { total: 2 } }, identity: { level: 3 }, skills: {} };
  eq("C3b the capacity carries them", [S.studiedTargetCapacity(system).total, S.studiedTargetCapacity(system, mp).total], [5, 7]);
  const opts = S.studyTimeOptions(mp);
  const plain = S.studyTimeOptions({});
  eq("C3c a round's study at +0; the others as printed", [opts.find((o) => o.key === "round")?.modifier, plain.find((o) => o.key === "round")?.modifier, opts.length, plain.length], [0, -2, S.STUDY_TIME_OPTIONS.length, S.STUDY_TIME_OPTIONS.length]);
  eq("C3d nothing declared: the table unchanged", plain.map((o) => [o.key, o.modifier]), S.STUDY_TIME_OPTIONS.map((o) => [o.key, o.modifier]));
  ok("C3e the action asks with the actor", /promptStudyTime\(actor\)/.test(read("module", "combat", "action-workflow.mjs")));
}

/* C4 — Shadow Stance */
{
  const src = read("module", "feats-workflow.mjs");
  const m = /export function shadowStanceConditionFor\(carriers = \[\]\) \{[\s\S]*?\n\}/.exec(src)?.[0];
  const fn = m ? new Function(`const SYSTEM_ID = "trg-prime"; ${m.replace("export ", "")}; return shadowStanceConditionFor;`)() : () => ({});
  eq("C4a Hidden when declared; Concealed otherwise; nothing else accepted", [fn([carrier({ shadowStanceCondition: { key: "hidden", label: "Sovereign" } })]).key, fn([]).key, fn([carrier({ shadowStanceCondition: { key: "invisible" } })]).key], ["hidden", "concealed", "concealed"]);
  ok("C4b the stance applies the declared condition", /applyConditionTags\(actor, \[\{ key: swap\.key, label: swap\.label \}\], \{ expiresRound \}\)/.test(src) && !/applyConditionTags\(actor, \[\{ key: "concealed", label: "Concealed" \}\], \{ expiresRound \}\)/.test(src));
}

/* C5 — flanking partner */
{
  const SO = await mod("combat", "strike-options.mjs");
  const pack = [carrier({ flankWith: { label: "Pack Hunter", names: ["dog", "wolf", "hound"] } })];
  eq("C5a a wolf by name or kind; not a word inside another", [
    SO.declaredFlankPartner(pack, [{ id: "a", name: "Grey Wolves", kinds: [] }])?.partner.id,
    SO.declaredFlankPartner(pack, [{ id: "b", name: "Rex", kinds: ["Dog"] }])?.partner.id,
    SO.declaredFlankPartner(pack, [{ id: "c", name: "Dogged Knight", kinds: ["humanoid"] }]),
    SO.declaredFlankPartner([], [{ id: "a", name: "Wolf", kinds: [] }])], ["a", "b", null, null]);
  ok("C5b the strike reads it only when no ally already flanks", /if \(!flankingAlly\) \{\s*const \{ declaredFlankPartner \}/.test(read("module", "combat", "attack-workflow.mjs")));
}

/* C6 — granted spells */
{
  const F = await mod("focus-declarations.mjs");
  const feat = { flags: { "trg-prime": { grantedSpellOverrides: { "Hold Animal": { castAP: 2, components: "none", addTraits: ["Concentrate", "Visual"] } } } } };
  eq("C6a the overrides for the named spell", F.grantedSpellOverridesFor(feat, "hold animal"), { castAP: 2, components: { somatic: false, verbal: false, material: false, focus: false }, addTraits: ["Concentrate", "Visual"] });
  eq("C6b none for another spell or another item", [F.grantedSpellOverridesFor(feat, "Charm Animal"), F.grantedSpellOverridesFor({}, "Hold Animal")], [null, null]);
  eq("C6c traits added once", F.withAddedTraits("Enchantment, Visual", ["Concentrate", "visual"]), "Enchantment, Visual, Concentrate");
  ok("C6d the grant applies them", /const overrides = grantedSpellOverridesFor\(sourceItem, data\.name\);/.test(read("module", "grants-workflow.mjs")));
}

/* C7 — naturalHealingHP */
ok("C7 the helper", /naturalHealingHP: async \(\.\.\.args\) => \(await import\("\.\/rest\/recovery\.mjs"\)\)\.naturalHealingHP\(\.\.\.args\)/.test(read("module", "module-api-workflow.mjs"))
  && /export function naturalHealingHP/.test(read("module", "rest", "recovery.mjs")));

/* C8, C9 — check reactions */
{
  const R = read("module", "reactions", "reactions-workflow.mjs");
  ok("C8a a degree answer replaces the degree, without a reroll", /if \(!out\?\.reroll && typeof out\?\.degree === "string"\) \{[\s\S]{0,200}DEGREE_BY_KEY\[out\.degree\.trim\(\)\.toLowerCase\(\)\]/.test(R));
  ok("C8b and says so on the card", /is treated as <strong>\$\{next\.label\}<\/strong>/.test(R));
  const { DEGREE_BY_KEY } = await mod("dice", "resolution.mjs");
  ok("C8c the degrees it may name", ["failure", "partial", "success", "critical"].every((k) => DEGREE_BY_KEY[k]?.key === k));
  ok("C9 a reroll answer's modifiers go on the new roll only", /const onReroll = reactionModifiersOf\(\{ modifiers: out\.modifiers \}, spec\.key\);\s*for \(const row of onReroll\) next\.applyExtraModifier\(row\);/.test(R)
    && /const added = out\?\.reroll \? \[\] : reactionModifiersOf\(out, spec\.key\);/.test(R));
}

/* C10 — found live: an avoided Strike spends the one-attack defences */
{
  const A = read("module", "combat", "attack-workflow.mjs");
  const avoided = A.slice(A.indexOf("if (avoidance.avoided) {"), A.indexOf("if (avoidance.avoided) {") + 2000);
  ok("C10 a Strike the Hidden/Concealed flat check avoids spends the one-attack defences it answered", /await strikeTaken\(\);[\s\S]{0,700}await consumeOneAttackEffects\(targetActor, \{ kind: "weapon", melee: !isRanged, attackerUuid: actor\?\.uuid \?\? "" \}\);\s*return null;/.test(avoided));
}

/* R — records */
ok("R1 repair log", /## R-0114 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 notes", ["Nine Lives", "Softwing Landing", "Memory Palace", "Sovereign of the Veil", "Pack Hunter", "Fortress of Self"].every((w) => read("Reports/release-notes-3.721.53.md").includes(w)));
ok("R3 the version", (() => { const [a, b, c] = JSON.parse(read("system.json")).version.split(".").map(Number); return a > 3 || b > 721 || c >= 53; })());
ok("R4 the API reference", /registerDyingCheckOffer/.test(read("TRG_CORE_API_REFERENCE.md")) && /naturalHealingHP/.test(read("TRG_CORE_API_REFERENCE.md")));

if (failures.length) { console.log(`verify-fixes-3721-53: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-53: OK — ${checks} checks.`);
