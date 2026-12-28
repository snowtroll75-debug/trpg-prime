#!/usr/bin/env node
/**
 * verify-fixes-3721-10 — three seams for Echoes of Steel's Warmage (R-0063).
 *
 * Graham, 4 December 2026: "Yes please", on the seams the module's Block 5
 * audit proposed (its D26, D27, D28):
 *   A  a class repertoire limited to named schools (Magical Tradition: "only
 *      … Alteration, Invocation, Warding");
 *   B  casting rules for one class's spells: armour tiers not prohibited and a
 *      cheaper Defensive Casting with the focus in hand (Battle Casting);
 *   C  secondary damage offered once a Strike's blow has landed, resolved in
 *      the Strike's own secondary loop (Arcane Impact; Graham's W5-12 (a)).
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

/* ---- A. a repertoire of named schools ------------------------------------ */
const rp = await load("module", "magic", "repertoire.mjs");
const warmage = { flags: { "trg-prime": { repertoire: { traitsAny: ["Alteration", "Invocation", "Warding"] } } } };
const rule = rp.repertoireTraitRule(warmage);
ok("A1 the class declares its schools, read lower-cased", same(rule, ["alteration", "invocation", "warding"]));
ok("A2 no declaration, no limit; an empty or blank one is none", rp.repertoireTraitRule({}) === null && rp.repertoireTraitRule({ flags: { "trg-prime": { repertoire: { traitsAny: [] } } } }) === null && rp.repertoireTraitRule({ flags: { "trg-prime": { repertoire: { traitsAny: " , " } } } }) === null && rp.repertoireTraitRule(null) === null);
ok("A3 a comma string reads as the list; duplicates collapse", same(rp.repertoireTraitRule({ flags: { "trg-prime": { repertoire: { traitsAny: "Warding, Invocation;warding" } } } }), ["warding", "invocation"]));
ok("A4 the actor's declaration is read over the class's", same(rp.repertoireTraitRule(warmage, { flags: { "trg-prime": { repertoire: { traitsAny: ["Soul"] } } } }), ["soul"]));
const has = (traits, r) => rp.repertoirePickEligible({ tradition: "arcane", ppCost: 2, traits }, { firstPick: true, traitsAny: r });
ok("A5 any one of the traits admits a spell, by trait not by substring", has("Invocation, Fire", rule) && has(["Warding"], rule) && !has("Enchantment, Mental", rule) && !has("Invocations", rule) && !has("", rule) && has("anything", null) && has("", []) && typeof rp.spellHasAnyTrait === "undefined");
const pick = (traits, pp, extra = {}) => rp.repertoirePickEligible({ tradition: "arcane", category: "save", ppCost: pp, specialist: false, traits }, { tradition: "", category: "", firstPick: true, casterLevel: 1, traitsAny: rule, ...extra });
ok("A6 a pick must be of a named school, and the PP band still holds", pick("Invocation, Fire", 2) && !pick("Enchantment", 2) && !pick("Invocation", 4) && !pick("Alteration", 1));
ok("A7 without a limit every school is open, as before", rp.repertoirePickEligible({ tradition: "arcane", ppCost: 2, traits: "Enchantment" }, { firstPick: true, casterLevel: 1 }) && rp.repertoirePickEligible({ tradition: "arcane", ppCost: 2, traits: "Enchantment" }, { firstPick: true, casterLevel: 1, traitsAny: null }));
ok("A8 a specialist spell is never a pick, whatever its school", !rp.repertoirePickEligible({ tradition: "arcane", ppCost: 2, specialist: true, traits: "Invocation" }, { firstPick: true, traitsAny: rule }));
ok("A9 the pick's title names the schools", rp.repertoireTraitLabel(rule) === "of the Alteration, Invocation or Warding school" && rp.repertoireTraitLabel(["warding"]) === "of the Warding school" && rp.repertoireTraitLabel(null) === "" && rp.repertoireTraitLabel([]) === "");
const rw = read("module", "magic", "repertoire-workflow.mjs");
ok("A10 the class's pick and swap read the limit", /  \/\/ NAMED SCHOOLS ONLY \(3\.721\.10, D26; the Warmage\)\. See repertoireTraitRule\.\n  const traitsAny = repertoireTraitRule\(classItem, actor\);\n  return \(entry\) =>\n    !alreadyKnownSpell\(known, entry\) &&\n    pickAllowed\(/.test(rw));
ok("A11 a further track reads it too", /  const traitsAny = repertoireTraitRule\(classItem, actor\);\n  return \(entry\) =>\n    !alreadyKnownSpell\(known, entry\) &&\n    traditionAllowed\(/.test(rw));
ok("A12 both filters hand the spell's traits and the limit to the rule", (rw.match(/        specialist: entry\.system\?\.specialist,\n        traits: entry\.system\?\.traits\n      \},\n      \{ tradition: "", category, firstPick, casterLevel, traitsAny \}/g) ?? []).length === 2);
ok("A13 the pack index carries the traits for the pick and the swap", (rw.match(/fields: \["system\.tradition", "system\.category", "system\.ppCost", "system\.specialist", "system\.traits"\],/g) ?? []).length === 2);
ok("A14 the pick's and the track's words name the schools", /const schools = repertoireTraitLabel\(repertoireTraitRule\(classItem, actor\)\);\n  const spell = `\$\{kind \? `\$\{kind\} ` : ""\}spell\$\{rule === "any" \? " of any tradition" : ""\}\$\{schools \? ` \$\{schools\}` : ""\}`;/.test(rw) && /const schools = repertoireTraitLabel\(repertoireTraitRule\(classItem, actor\)\);\n  const kind = `/.test(rw));

/* ---- B. one class's casting rules ---------------------------------------- */
const cc = await load("module", "magic", "class-casting.mjs");
const { OTHER_ARMOUR_TIERS } = await load("module", "proficiency-rules.mjs");
const battle = { name: "Battle Casting", flags: { "trg-prime": { classCasting: { class: "Warmage", label: "Battle Casting", armourAllowed: ["light", "medium"], defensiveDcAdd: 2, defensiveNeedsFocus: true } } } };
const decl = cc.declaredClassCasting([battle]);
ok("B1 a declaration is read, its class lower-cased", decl.length === 1 && decl[0].class === "warmage" && same(decl[0].armourAllowed, ["light", "medium"]) && decl[0].defensiveDcAdd === 2 && decl[0].defensiveNeedsFocus === true && decl[0].label === "Battle Casting");
ok("B2 a disabled carrier, a missing class or a bad tier is not read", cc.declaredClassCasting([{ ...battle, disabled: true }]).length === 0 && cc.declaredClassCasting([{ flags: { "trg-prime": { classCasting: { armourAllowed: ["light"] } } } }, null, {}]).length === 0 && same(cc.declaredClassCasting([{ flags: { "trg-prime": { classCasting: { class: "X", armourAllowed: ["plate", "Heavy"] } } } }])[0].armourAllowed, ["heavy"]));
ok("B3 the label falls back to the carrier's name; an unset price is none", cc.declaredClassCasting([{ name: "Feat", flags: { "trg-prime": { classCasting: { class: "X" } } } }])[0].label === "Feat" && cc.declaredClassCasting([{ name: "Feat", flags: { "trg-prime": { classCasting: { class: "X" } } } }])[0].defensiveDcAdd === null);
const rpick = (sourceName) => ({ system: { innate: false }, flags: { "trg-prime": { repertoirePick: true, grantedBy: { sourceName } } } });
ok("B4 a repertoire pick of the class is the class's spell; another class's is not", cc.isClassSpell(rpick("Warmage"), "Warmage") && cc.isClassSpell(rpick("warmage"), "Warmage") && !cc.isClassSpell(rpick("Bard"), "Warmage"));
ok("B5 a specialist spell of the class is (the Specialist Spell feat's too: Graham's W5-18)", cc.isClassSpell({ system: { specialist: true, specialistClass: "Warmage" }, flags: {} }, "Warmage") && cc.isClassSpell({ system: { specialist: true, specialistClass: "Wizard, Warmage" }, flags: {} }, "Warmage") && !cc.isClassSpell({ system: { specialist: true, specialistClass: "Wizard" }, flags: {} }, "Warmage"));
ok("B6 innate, granted or loose spells are not, nor anything with no class", !cc.isClassSpell({ system: { innate: true, specialist: true, specialistClass: "Warmage" }, flags: { "trg-prime": { repertoirePick: true, grantedBy: { sourceName: "Warmage" } } } }, "Warmage") && !cc.isClassSpell({ system: {}, flags: { "trg-prime": { grantedBy: { sourceName: "Warmage" } } } }, "Warmage") && !cc.isClassSpell(rpick("Warmage"), "") && !cc.isClassSpell(null, "Warmage"));
const rules = (classSpell, focusInHand, d = decl) => cc.classCastingRules(d, { className: "Warmage", classSpell, focusInHand });
ok("B7 a Warmage spell: light and medium armour allowed, +2 defensive with the focus in hand", same(rules(true, true).armourAllowed, ["light", "medium"]) && rules(true, true).armourLabel === "Battle Casting" && same(rules(true, true).defensive, { dcAdd: 2, label: "Battle Casting" }));
ok("B8 without the focus the armour still holds and the defensive price does not", same(rules(true, false).armourAllowed, ["light", "medium"]) && rules(true, false).defensive === null);
ok("B9 not the class's spell, or another class: nothing", same(rules(false, true), { armourAllowed: [], armourLabel: "", defensive: null }) && same(cc.classCastingRules(decl, { className: "Wizard", classSpell: true, focusInHand: true }).armourAllowed, []));
const heavyFeat = { name: "Heavy feat", flags: { "trg-prime": { classCasting: { class: "Warmage", label: "Heavy feat", armourAllowed: ["heavy"] } } } };
const cheaper = { name: "Cheap", flags: { "trg-prime": { classCasting: { class: "Warmage", defensiveDcAdd: 1 } } } };
ok("B10 declarations join: tiers by union, the cheapest defensive price that applies", same(rules(true, true, cc.declaredClassCasting([battle, heavyFeat])).armourAllowed, ["light", "medium", "heavy"]) && rules(true, true, cc.declaredClassCasting([battle, heavyFeat])).armourLabel === "Battle Casting, Heavy feat" && rules(true, false, cc.declaredClassCasting([battle, cheaper])).defensive.dcAdd === 1 && rules(true, true, cc.declaredClassCasting([battle, cheaper])).defensive.dcAdd === 1);
const tierKept = (piece, tier) => cc.piecesStillProhibited([piece], [tier], OTHER_ARMOUR_TIERS).length === 0;
ok("B11 a piece's tier: its category, or the Other table's by name", tierKept({ category: "Medium" }, "medium") && tierKept({ category: "Other", name: "Chain Greaves" }, "medium") && !tierKept({ category: "Other", name: "Chain Greaves" }, "light") && tierKept({ category: "Other", name: "Full Helmet" }, "heavy") && tierKept({ category: "Other", name: "Leather Helmet" }, "light") && !tierKept({ category: "Other", name: "A Hat" }, "light") && !tierKept({}, "light") && typeof cc.armourPieceTier === "function"); // 3.721.12: exported for the declared ACP reduction (D32), its second caller
const worn = [{ name: "Chainmail", category: "Medium" }, { name: "Full Plate", category: "Heavy" }, { name: "Metal Helmet", category: "Other" }, { name: "Full Helmet", category: "Other" }];
ok("B12 only the pieces outside the allowed tiers still penalise", same(cc.piecesStillProhibited(worn, ["light", "medium"], OTHER_ARMOUR_TIERS).map((p) => p.name), ["Full Plate", "Full Helmet"]) && cc.piecesStillProhibited(worn, [], OTHER_ARMOUR_TIERS).length === 4 && cc.piecesStillProhibited(worn, ["light", "medium", "heavy"], OTHER_ARMOUR_TIERS).length === 0);
ok("B13 the cheaper of two defensive prices stands", cc.cheaperDefensive({ dcAdd: 0, label: "Faultless" }, { dcAdd: 2, label: "Battle" }).label === "Faultless" && cc.cheaperDefensive({ dcAdd: 5, label: "x" }, { dcAdd: 2, label: "Battle" }).label === "Battle" && cc.cheaperDefensive(null, { dcAdd: 2, label: "Battle" }).label === "Battle" && cc.cheaperDefensive({ dcAdd: 0, label: "F" }, null).label === "F" && cc.cheaperDefensive(null, null) === null);
const cw = read("module", "magic", "cast-workflow.mjs");
ok("B14 the cast reads the rules for its own spell, its class and the focus in hand, and never for an item cast", /const classCast = classCastingRules\(declaredClassCasting\(declarationCarriers\(actor\)\), \{\n    className: castClassName,\n    classSpell: !isItemCast && isClassSpell\(spell, castClassName\),\n    focusInHand: Boolean\(system\.magic\?\.focusCasting && system\.magic\?\.focusReady\)\n  \}\);/.test(cw) && /const castClassName = \(await import\("\.\.\/class-progression\.mjs"\)\)\.classItemOf\(actor\)\?\.name \?\? "";/.test(cw));
ok("B15 the excused pieces leave both armour readings, Transcend Armour's included", /const classAllowedArmourItems = piecesStillProhibited\(\n    equippedArmourItems\.map\(\(item\) => \(\{ name: item\.name, category: item\.system\?\.category, item \}\)\),\n    classCast\.armourAllowed, OTHER_ARMOUR_TIERS\n  \)\.map\(\(p\) => p\.item\);/.test(cw) && /  const penalisingArmour = transcendArmour\n    \? classAllowedArmourItems\n      \.filter\(\(item\) => !isProficientWith\(casterProficiency, item\)\)\n      \.map\(\(item\) => item\.system\)\n    : classAllowedArmourItems\.map\(\(item\) => item\.system\);/.test(cw));
ok("B16 High Magic's armour rule is untouched by it", /  const armourPenalty = highMagicArmour\n    \? highMagicArmourPenalty\(equippedArmour\)\n    : armourCastingPenalty\(armourTraditionOf\(actor, spell, spellData\), penalisingArmour\);/.test(cw));
ok("B17 the cheaper defensive price is taken only when the caster chose to cast defensively", /const castDefensivePrice = cheaperDefensive\(declaredDefensive, defensive && classCast\.defensive \? \{ label: classCast\.defensive\.label, dcAdd: classCast\.defensive\.dcAdd \} : null\);/.test(cw) && /    defensive: defensive && !castDefensivePrice,\n    declaredDefensive: castDefensivePrice,/.test(cw));
ok("B18 the card says what was excused", /armourExcused: !highMagicArmour && classAllowedArmourItems\.length < equippedArmourItems\.length\n      \? `\$\{classCast\.armourLabel\}: \$\{classCast\.armourAllowed\.join\(", "\)\} armour not prohibited` : "",/.test(cw));
ok("B19 the prompt names the price before the box is ticked", /if \(rules\.defensive && rules\.defensive\.dcAdd < 5\) defensivePrice = `DC \$\{rules\.defensive\.dcAdd >= 0 \? "\+" : ""\}\$\{rules\.defensive\.dcAdd\}, \$\{esc\(rules\.defensive\.label\)\}`;/.test(cw) && /check\("defensive", `Defensive Casting — avoid reactions \(\$\{defensivePrice\}\)`\)/.test(cw));
const dcm = await load("module", "magic", "casting-dc.mjs");
const dcOf = (o) => dcm.assembledCastingDC({ totalPP: 2, casterLevel: 3, ...o });
const base = dcOf({}).dc;
ok("B20 the DC: Battle Casting's +2 in place of +5, and the excused armour said at +0", dcOf({ defensive: true }).dc === base + 5 && dcOf({ defensive: false, declaredDefensive: { label: "Battle Casting", dcAdd: 2 } }).dc === base + 2 && dcOf({ armourExcused: "Battle Casting: light, medium armour not prohibited" }).dc === base && dcOf({ armourExcused: "Battle Casting: light, medium armour not prohibited" }).parts.some((p) => p.value === 0 && /Battle Casting/.test(p.label)) && !dcOf({ armourExcused: " " }).parts.length);

/* ---- C. secondary damage offered after the blow ------------------------- */
const so = await load("module", "combat", "strike-secondary-offer.mjs");
const packets = so.offeredSecondaryPackets({ packets: [{ dice: "3d6", type: "Force", label: "Arcane Impact" }, { dice: "x", type: "force" }, { dice: "2d6", type: "" }, { dice: "0d6", type: "force" }, { dice: "1d6 + 1", type: "fire", mundane: true }] });
ok("C1 a well-formed packet is the shape the Strike's loop reads; a malformed one is dropped", packets.length === 2 && packets[0].dice === "3d6" && packets[0].type === "force" && packets[0].label === "Arcane Impact (3d6 force)" && packets[0].conditional === false && packets[0].applies === true && packets[0].secondaryCritical === null && packets[0].mundane === false && packets[1].dice === "1d6+1" && packets[1].mundane === true);
ok("C2 no answer, no packets", so.offeredSecondaryPackets(null).length === 0 && so.offeredSecondaryPackets({}).length === 0 && so.offeredSecondaryPackets({ packets: "3d6" }).length === 0);
ok("C3 asked only when HP damage was taken and the creature is not in stasis", so.strikeOffersAsked({ taken: 4, damageCase: "damaged" }) && so.strikeOffersAsked({ taken: 1, damageCase: null }) && !so.strikeOffersAsked({ taken: 0 }) && !so.strikeOffersAsked({ taken: 5, damageCase: "stasis" }) && !so.strikeOffersAsked({}));
const api = await load("module", "module-api.mjs");
ok("C4 the register takes a key and a function, and lists what it holds", api.registerStrikeSecondaryOffer("verify-3721-10", () => null, "verify") === true && api.registerStrikeSecondaryOffer("", () => null) === false && api.registerStrikeSecondaryOffer("x", "no") === false && api.registeredStrikeSecondaryOffers().some((o) => o.key === "verify-3721-10" && typeof o.offer === "function"));
const apiFlow = read("module", "module-api-workflow.mjs");
ok("C5 modules reach it through the API", /registerStrikeSecondaryOffer: \(key, offer, moduleId\) => registerStrikeSecondaryOffer\(key, offer, moduleId\),/.test(apiFlow) && /registerDamageReaction, registerStrikeSecondaryOffer, registerCastReaction,/.test(apiFlow));
const aw = read("module", "combat", "attack-workflow.mjs");
const applied = aw.indexOf("    const damageResult = await applyDamageAndCheckDying(targetActor, packet.taken, {");
const asked = aw.indexOf("        for (const { key, offer } of registeredStrikeSecondaryOffers()) {");
const loop = aw.indexOf("...areaPackets, ...typedExtras, ...unguentPackets, ...enhancementPackets, ...offeredPackets");
ok("C6 asked after the blow's damage has landed and before the secondary loop, which resolves the answers", applied > 0 && asked > applied && loop > asked && /    const offeredPackets = \[\];\n    \{\n      const \{ offeredSecondaryPackets, strikeOffersAsked \} = await import\("\.\/strike-secondary-offer\.mjs"\);/.test(aw));
ok("C7 asked with what a module needs, not on a flat replacement, a thrown offer skipped", /if \(!replacingFlat && strikeOffersAsked\(\{ taken: packet\.taken, damageCase: damageResult\?\.case \?\? null \}\)\) \{/.test(aw) && /damageTaken: Number\(packet\.taken\) \|\| 0, critical: critical \|\| null, melee: Boolean\(isMelee\),\n              attackForm: attackFormOf\(weaponData\), damageType: String\(effectiveDamageType \?\? ""\),\n              damageCase: damageResult\?\.case \?\? null/.test(aw) && /offeredPackets\.push\(\.\.\.offeredSecondaryPackets\(answer\)\);\n            if \(answer\?\.line\) lines\.push\(line\(String\(answer\.line\)\)\);\n          \} catch \(err\) \{\n            console\.error\(`TRG Prime \| strike secondary offer "\$\{key\}" failed`, err\);/.test(aw));
ok("C8 the offered packets meet the target as a rune's do: the same loop, the same hook", /\.\.\.offeredPackets\n    \]\) \{\n      if \(rune\.conditional && \(!rune\.resolved \|\| !rune\.applies\)\) \{/.test(aw) && /Hooks\.callAll\("trgPrimeSecondaryDamage", \{ attacker: actor, target: targetActor, amount: runePacket\.taken, type: rune\.type, weapon \}\);/.test(aw) && /magical: rune\.mundane \? strikeIsMagical : true,/.test(aw));

/* ---- F. the seams are written down -------------------------------------- */
const apiDoc = read("TRG_CORE_API_REFERENCE.md");
ok("F1 the API reference names all three", ["traitsAny", "classCasting", "registerStrikeSecondaryOffer"].every((w) => apiDoc.includes(w)) && /3\.721\.10(?!\d)/.test(apiDoc));
const log = read("TRG_PRIME_REPAIR_LOG.md");
ok("F2 the repair log records R-0063", /R-0063/.test(log) && /3\.721\.10/.test(log));

/* ---- Z ------------------------------------------------------------------ */
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.10 or later, in both files", atLeast(system.version, "3.721.10") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-10: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-10: OK — ${checks} checks.\n`);
