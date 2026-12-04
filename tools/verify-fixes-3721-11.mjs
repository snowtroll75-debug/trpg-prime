#!/usr/bin/env node
/**
 * verify-fixes-3721-11 — three more seams for Echoes of Steel's Warmage spells (R-0064).
 *
 * Graham, 4 December 2026: "Yes please" to each of the module's D29 to D31:
 *   A  one blow's HP damage reduced after its defences and before temporary HP,
 *      declared on an effect and spent by the blow (Arcane Brace);
 *   B  an emanation's membership frozen by the spell's own row, not only by a
 *      warp (Bastion Pulse: "may subsequently leave it without losing the
 *      benefits");
 *   C  a warp that says how many times it may be bought (Arcane Footwork's,
 *      Arcane Brace's and Battle Calls' warps; Bastion Pulse's "max +3").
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

/* ---- A. a reduction after the defences, before temporary HP ------------- */
const dr = await load("module", "combat", "damage-reduction.mjs");
ok("A1 a declaration reads its amount and label", same(dr.normaliseDamageReduction({ amount: 4, label: "Arcane Brace" }), { amount: 4, label: "Arcane Brace" }) && same(dr.normaliseDamageReduction({ amount: "6.9" }), { amount: 6, label: "Damage reduction" }));
ok("A2 a malformed or empty declaration is none", [null, undefined, 4, [], Object.assign([], { amount: 4 }), {}, { amount: 0 }, { amount: -2 }, { amount: "x" }].every((v) => dr.normaliseDamageReduction(v) === null));
ok("A3 the reduction takes what it can and leaves the rest", same(dr.damageReductionSplit({ amount: 4 }, 9), { reduced: 4, remaining: 5, spent: true }) && same(dr.damageReductionSplit({ amount: 8 }, 3), { reduced: 3, remaining: 0, spent: true }));
ok("A4 a zero blow spends nothing; no record reduces nothing", same(dr.damageReductionSplit({ amount: 4 }, 0), { reduced: 0, remaining: 0, spent: false }) && same(dr.damageReductionSplit(null, 7), { reduced: 0, remaining: 7, spent: false }));
const fx = (flags, disabled = false) => ({ id: Math.random().toString(36).slice(2), disabled, flags: { "trg-prime": flags } });
const live = fx({ damageReduction: { amount: 4, label: "Arcane Brace" } });
ok("A5 the first enabled carrier is found; a disabled or malformed one is not", dr.reductionCarrier([fx({}), fx({ damageReduction: { amount: 2 } }, true), fx({ damageReduction: { amount: 0 } }), live])?.effect === live && dr.reductionCarrier([fx({})]) === null && dr.reductionCarrier(null) === null);
ok("A6 the card names the rule and the numbers", /Arcane Brace/.test(dr.damageReductionLine("Ana", "Arcane Brace", { reduced: 4, remaining: 5 })) && /9 → 5/.test(dr.damageReductionLine("Ana", "Arcane Brace", { reduced: 4, remaining: 5 })));
const dw = read("module", "combat", "dying-workflow.mjs");
const body = dw.slice(dw.indexOf("async function applyDamageDirect("));
const at = (s) => body.indexOf(s);
const reduce = at("const carrier = reductionCarrier(actor?.effects, \"trg-prime\");");
ok("A7 the shared primitive reads it", reduce > 0 && /import \{ damageReductionSplit, damageReductionLine, reductionCarrier \} from "\.\/damage-reduction\.mjs";/.test(dw));
ok("A8 before Delayed Respite, temporary HP and Sacrificing Shield, and before the damage-since-turn record", reduce < at("const held = await catchWithRespite(") && reduce < at("const absorbed = await spendTemporaryHP(actor, incoming);") && reduce < at("const redirect = await redirectWithShield(actor, amount);") && reduce < at("await actor.setFlag(\"trg-prime\", \"damageSinceTurn\", since + incoming);"));
ok("A9 not for a redirected wound, nor in stasis; spent by the blow; the rest goes on", /if \(!redirected && !inStasis\) \{\n    const carrier/.test(body) && /if \(actor\?\.effects\?\.get\?\.\(carrier\.effect\.id\)\) await carrier\.effect\.delete\(\);/.test(body) && /incoming = split\.remaining;\n      if \(!incoming\) return \{ case: "reduced"/.test(body) && /if \(inStasis\) \{\n    return \{ case: "stasis"/.test(body));
const de = await load("module", "magic", "declared-effect.mjs");
const spec = de.normaliseDeclaredEffect({ kind: "declare", label: "Arcane Brace", flags: { damageReduction: { amount: 4, label: "Arcane Brace" } }, rounds: 1 });
ok("A10 a spell row may declare it", same(spec?.flags?.damageReduction, { amount: 4, label: "Arcane Brace" }) && de.normaliseDeclaredEffect({ kind: "declare", flags: { damageReduction: { amount: 0 } } }) === null && /reduced by 4/.test(de.declaredCastLine(spec)));
const se = read("module", "magic", "spell-effects.mjs");
ok("A11 a bonus warp grows the declared reduction", /if \(spec\.flags\.damageReduction && warpBonus > 0\) \{\n            spec\.flags\.damageReduction = \{ \.\.\.spec\.flags\.damageReduction, amount: spec\.flags\.damageReduction\.amount \+ Math\.trunc\(warpBonus\) \};/.test(se));

/* ---- B. membership frozen by the spell's own row ------------------------ */
const em = await load("module", "magic", "emanation.mjs");
ok("B1 a row carrying freezeMembership freezes the list", em.membershipFrozen(null, [{ kind: "bonus", freezeMembership: true }]) === true && em.membershipFrozen({}, [{ kind: "tempHP" }, { kind: "bonus", value: 1, freezeMembership: true }]) === true);
ok("B2 the warp still does, and nothing else does", em.membershipFrozen({ freezeMembership: true }) === true && em.membershipFrozen(null) === false && em.membershipFrozen({}, [{ kind: "bonus", freezeMembership: "yes" }]) === false && em.membershipFrozen({}, null) === false);
const cw = read("module", "magic", "cast-workflow.mjs");
ok("B3 the cast reads the spell's live rows for both the record and its line", (cw.match(/membershipFrozen\(warpMods, liveEmanationEffects\(spellData\)\)/g) ?? []).length === 2 && !/membershipFrozen\(warpMods\)/.test(cw));

/* ---- C. a warp that says how many --------------------------------------- */
const sw = await load("module", "magic", "spell-warp.mjs");
const mt = (maxTimes) => sw.warpMaxTimes({ ppCost: 1, text: "x", mods: {}, maxTimes });
ok("C1 an authored count is read: a whole number of at least 1, or unlimited", mt(2) === 2 && mt("3") === 3 && mt(2.5) === 2 && mt("Unlimited") === sw.WARP_UNLIMITED && mt(0) === 1 && mt("x") === 1 && mt(undefined) === 1 && mt(null) === 1 && typeof sw.authoredMaxTimes === "undefined");
ok("C2 it wins over the warp's own reckoning", sw.warpMaxTimes({ ppCost: 2, text: "x", mods: {}, maxTimes: "unlimited" }) === Infinity && sw.warpMaxTimes({ ppCost: 4, text: "x", mods: { bonusValue: 1, bonusMax: 3 }, maxTimes: 2 }) === 2 && sw.warpMaxTimes({ ppCost: 4, text: "x", mods: {}, maxTimes: 2 }) === 2);
ok("C3 without it, nothing changes", sw.warpMaxTimes({ ppCost: 4, text: "x", mods: {} }) === 1 && sw.warpMaxTimes({ ppCost: 4, text: "x", mods: { bonusValue: 1, bonusMax: 3 } }) === 3 && sw.warpMaxTimes({ ppCost: 4, text: "x", mods: { once: true } }) === 1 && sw.warpMaxTimes({ ppCost: 4, text: "x", mods: {}, maxTimes: 0 }) === 1);
const html = sw.buildWarpChooser({ system: { warps: [{ ppCost: 2, text: "five feet", mods: {}, maxTimes: "unlimited" }, { ppCost: 4, text: "plus one", mods: {}, maxTimes: 2 }, { ppCost: 1, text: "once", mods: {} }] } }, 1);
ok("C4 the chooser draws a count for it, capped where it says", /<input type="number" name="warp-0" value="0" min="0" style/.test(html) && /<input type="number" name="warp-1" value="0" min="0" max="2"/.test(html) && /<input type="checkbox" name="warp-2"/.test(html));
ok("C5 the PP is charged for every purchase, whatever the mods", sw.aggregateWarpSelection([{ ppCost: 2, text: "x", mods: {}, maxTimes: "unlimited" }], { "warp-0": 3 }).ppSpent === 6);

/* ---- D. the record ------------------------------------------------------- */
const api = read("TRG_CORE_API_REFERENCE.md");
ok("D1 the API reference says all three", /## Added in 3\.721\.11/.test(api) && /damageReduction/.test(api) && /freezeMembership: true/.test(api) && /maxTimes/.test(api));
const log = read("TRG_PRIME_REPAIR_LOG.md");
ok("D2 the repair log records R-0064", /## R-0064/.test(log) && /3\.721\.11/.test(log));

/* ---- Z ------------------------------------------------------------------ */
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.11 or later, in both files", atLeast(system.version, "3.721.11") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-11: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-11: OK — ${checks} checks.\n`);
