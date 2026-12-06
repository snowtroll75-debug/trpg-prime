#!/usr/bin/env node
/**
 * verify-fixes-3721-24 — three openings for Echoes of Steel's Grimoire spells (Block 9; R-0077; Graham, 6 December 2026):
 *   G2 a warp makes difficult terrain formidable     G3 an ally protects before the roll, without stepping in
 *   G4 a condition relief once a minute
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

/* G2 */
const DT = await load("module", "magic", "difficult-terrain.mjs");
const row = { kind: "difficultTerrain", label: "Riven Ground", target: "area" };
ok("G2a a warp's terrainMultiplier makes the patch formidable; without it, difficult as before",
  DT.normaliseDifficultTerrain(row, { terrainMultiplier: 3 }).multiplier === 3 && DT.normaliseDifficultTerrain(row, {}).multiplier === 2
  && DT.terrainKindLabel(DT.normaliseDifficultTerrain(row, { terrainMultiplier: 3 }).multiplier) === "formidable terrain");
ok("G2b it never eases a row's own multiplier, and never goes below double",
  DT.normaliseDifficultTerrain({ ...row, multiplier: 3 }, { terrainMultiplier: 2 }).multiplier === 3 && DT.normaliseDifficultTerrain(row, { terrainMultiplier: 1 }).multiplier === 2
  && DT.normaliseDifficultTerrain(row, { terrainMultiplier: "x" }).multiplier === 2);
const SW = await load("module", "magic", "spell-warp.mjs");
const riven = [{ ppCost: 4, text: "greater difficult terrain instead (select once)", mods: { terrainMultiplier: 3, once: true }, maxTimes: 1 }];
ok("G2c the warp's own aggregation carries it to the row (found by Echoes of Steel's harness: it was dropped there), as a state and not a product",
  SW.aggregateWarpSelection(riven, { "warp-0": 1 }).mods.terrainMultiplier === 3 && SW.aggregateWarpSelection(riven, {}).mods.terrainMultiplier === 0
  && SW.aggregateWarpSelection([{ ...riven[0], maxTimes: 2, mods: { terrainMultiplier: 3 } }], { "warp-0": 2 }).mods.terrainMultiplier === 3
  && DT.normaliseDifficultTerrain(row, SW.aggregateWarpSelection(riven, { "warp-0": 1 }).mods).multiplier === 3 && SW.emptyWarp().mods.terrainMultiplier === 0);

/* G3 */
const DO = await load("module", "combat", "defence-offer.mjs");
DO.registerDefenceOffer("T24 Veil", { summary: "protects", against: "weapon", forAlly: true, protects: true, reachFeet: 60, rangedOnly: true }, "test");
DO.registerDefenceOffer("T24 Step In", { summary: "steps in", forAlly: true, reachFeet: 5 }, "test");
DO.registerDefenceOffer("T24 Own", { summary: "own", protects: true }, "test");
const spec = (n) => DO.registeredDefenceOffers().find((s) => s.name === n);
ok("G3a an offer may protect, only as an ally's; it may be for ranged attacks only; its reach is its own",
  spec("T24 Veil").protects === true && spec("T24 Veil").rangedOnly === true && spec("T24 Veil").reachFeet === 60
  && spec("T24 Step In").protects === false && spec("T24 Step In").rangedOnly === false && spec("T24 Own").protects === false);
ok("G3b each ally's offer is held to its own reach: at 40 feet the 60-foot offer reaches and the 5-foot one does not",
  DO.defenceOfferReaches(spec("T24 Veil"), { ranged: true, allyDistance: 40 }) === true && DO.defenceOfferReaches(spec("T24 Step In"), { allyDistance: 40 }) === false
  && DO.defenceOfferReaches(spec("T24 Step In"), { allyDistance: 5 }) === true && DO.defenceOfferReaches(spec("T24 Veil"), { ranged: true, allyDistance: 65 }) === false);
ok("G3c a ranged-only offer is not put against a melee attack; an unknown distance refuses nothing; a creature's own offer has no reach to test",
  DO.defenceOfferReaches(spec("T24 Veil"), { ranged: false, allyDistance: 10 }) === false && DO.defenceOfferReaches(spec("T24 Veil"), { allyDistance: 10 }) === false
  && DO.defenceOfferReaches(spec("T24 Step In"), {}) === true && DO.defenceOfferReaches(spec("T24 Step In"), { allyDistance: null }) === true
  && DO.defenceOfferReaches(spec("Nimble Dodge"), { allyDistance: 500 }) === true);
{
  const specs = DO.registeredDefenceOffers();
  ok("G3d only an ally who steps in becomes the target: a protecting answer does not, a mixed one does, none does not",
    DO.takenStepsIn([spec("T24 Veil").key], specs) === false && DO.takenStepsIn([spec("T24 Step In").key], specs) === true
    && DO.takenStepsIn([spec("T24 Veil").key, spec("T24 Step In").key], specs) === true && DO.takenStepsIn([], specs) === false && DO.takenStepsIn(["unknown"], specs) === false);
}
const wf = read("module", "combat", "defence-offer-workflow.mjs");
ok("G3e the offers put to a creature are filtered by reach and kind, here and on the client that answers",
  /const specs = registeredDefenceOffers\(\)\.filter\(\(s\) => Boolean\(s\.forAlly\) === Boolean\(forAlly\) && defenceOfferReaches\(s, event\)\);/.test(wf)
  && /kind: String\(data\.kind \?\? "weapon"\), attackerUuid: String\(data\.attackerUuid \?\? ""\), ranged: data\.ranged === true,\n\s+protectedUuid: String\(data\.protectedUuid \?\? ""\), allyDistance: data\.allyDistance \?\? null/.test(wf));
ok("G3f the event says whether the attack is ranged, whom the ally would protect and how far off the ally stands",
  /kind: String\(attack\.kind \?\? "weapon"\), attackerUuid: attacker\?\.uuid \?\? "", ranged: attack\.ranged === true,\n\s+protectedUuid: String\(attack\.protectedUuid \?\? ""\), allyDistance: attack\.allyDistance \?\? null/.test(wf)
  && /\.\.\.attack, forAlly: true, protectedName: defender\.name, protectedUuid: defender\.uuid, allyDistance: c\.distance/.test(wf)
  && /ranged: event\.ranged, allyDistance: event\.allyDistance\n  \};/.test(wf));
ok("G3g the first ally who answers ends the asking, and the target changes only for one who steps in",
  /if \(taken\.length\) return takenStepsIn\(taken, specs\) \? c\.token : null;/.test(wf));
ok("G3h the question says \"protect\", not \"step in\", when every offer protects",
  /const protecting = Boolean\(protectedName\) && offered\.every\(\(o\) => byKey\.get\(norm\(o\.key\)\)\?\.protects\);/.test(wf)
  && /React to protect \$\{esc\(protectedName\)\} before the attack is rolled\?/.test(wf) && /Step in and take the attack yourself\?/.test(wf));
const attack = read("module", "combat", "attack-workflow.mjs");
ok("G3i the Strike tells both askings whether it is ranged, before anything is rolled",
  /offerIntercepts\(actor, targetToken, attackerToken \?\? null, \{ kind: "weapon", what: weapon\.name, ranged: isRanged \}\);/.test(attack)
  && /await offerDefences\(actor, targetActor, \{ kind: "weapon", what: weapon\.name, ranged: isRanged \}\);/.test(attack)
  && attack.indexOf("const isRanged = inherentRanged || thrownByDistance;") < attack.indexOf("const interceptor = await offerIntercepts("));

/* G4 */
const CR = await load("module", "magic", "condition-relief.mjs");
ok("G4a relieved within the last minute under that key: refused; at 60 seconds, another key, or never: not",
  CR.relievedWithinMinute({ "minute:steadfast": 100 }, "steadfast", 159) === true && CR.relievedWithinMinute({ "minute:steadfast": 100 }, "steadfast", 160) === false
  && CR.relievedWithinMinute({ "minute:steadfast": 100 }, "other", 110) === false && CR.relievedWithinMinute({}, "steadfast", 110) === false
  && CR.relievedWithinMinute(null, "steadfast", 110) === false && CR.relievedWithinMinute({ "minute:steadfast": 100 }, "", 110) === false);
ok("G4b a mark in the future (the clock set back) holds nothing", CR.relievedWithinMinute({ "minute:steadfast": 500 }, "steadfast", 100) === false);
ok("G4c the mark is the world time, beside the daily keys, which it leaves alone",
  same(CR.markRelievedAt({ restoration: true }, "steadfast", 122), { restoration: true, "minute:steadfast": 122 }) && same(CR.markRelievedAt({ a: true }, "", 5), { a: true })
  && CR.alreadyRelievedToday(CR.markRelievedAt({}, "steadfast", 122), "steadfast") === false);
ok("G4d the row keeps the key; a row without it has none",
  CR.normaliseConditionRelief({ kind: "conditionRelief", target: "targets", label: "Steadfast Heart", condition: "frightened", amount: 1, oncePerMinute: "steadfastHeart" })?.oncePerMinute === "steadfastHeart"
  && CR.normaliseConditionRelief({ kind: "conditionRelief", target: "targets", label: "X", condition: "frightened", amount: 1 })?.oncePerMinute === null);
const fx = read("module", "magic", "spell-effects.mjs");
ok("G4e the cast asks before it reduces, says so, and times only a reduction that happened",
  /if \(relievedWithinMinute\(reliefRecord, reliefSpec\.oncePerMinute, Number\(game\.time\?\.worldTime \?\? 0\)\)\) \{\n\s+lines\.push\(line\(relievedThisMinuteLine\(target\.name, spell\.name\)\)\);\n\s+break;/.test(fx)
  && /if \(reliefSpec\.oncePerMinute && target\.setFlag\) \{[\s\S]{0,260}const stamped = markRelievedAt\(reliefRecord, reliefSpec\.oncePerMinute, Number\(game\.time\?\.worldTime \?\? 0\)\);\n\s+await setTargetFlag\(target, RELIEF_FLAG, stamped\);/.test(fx)
  && fx.indexOf("if (relievedWithinMinute(reliefRecord") < fx.indexOf("const left = Math.max(0, had - relief.amount);") && fx.indexOf("const left = Math.max(0, had - relief.amount);") < fx.indexOf("markRelievedAt(reliefRecord"));
ok("G4f the line names the creature and the spell", /Steadfast Heart/.test(CR.relievedThisMinuteLine("Aldo", "Steadfast Heart")) && /Aldo/.test(CR.relievedThisMinuteLine("Aldo", "Steadfast Heart")));

ok("R1 the repair log records R-0077, with what was approved and not needed", /## R-0077/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /Approved and not needed:\*\* G1 .* G5 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the API reference names each opening", ["protects: true", "rangedOnly", "terrainMultiplier", "oncePerMinute", "allyDistance"].every((w) => read("TRG_CORE_API_REFERENCE.md").includes(w)));
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.24 or later, in both files", atLeast(system.version, "3.721.24") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-24: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-24: OK — ${checks} checks.\n`);
