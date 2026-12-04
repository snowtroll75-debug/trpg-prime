#!/usr/bin/env node
/**
 * verify-fixes-3721-13 — two more openings for Echoes of Steel's racial feats (R-0066).
 *
 * Graham, 4 December 2026: "Core changes" for the module's D36 and D38:
 *   A  an oversized grip a feat declares (Titan's Grip): a weapon one size
 *      larger than you in one hand, or two sizes larger in two, each at the
 *      declared penalty;
 *   B  reactions while Flat-Footed once you have acted in the combat
 *      (Regal Defence).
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
const carrier = (flags, disabled = false) => ({ disabled, flags: { "trg-prime": flags } });

/* ---- A. an oversized grip ------------------------------------------------- */
const hi = await load("module", "held-items.mjs");
const titan = carrier({ oversizedGrip: { penalty: 2, label: "Titan's Grip" } });
const actorWith = (effects = []) => ({ documentName: "Actor", appliedEffects: effects, effects, items: [] });
const gripper = actorWith([titan]);
const plain = actorWith([]);
const weapon = (size, owner, { traits = "", oneHand = false } = {}) => ({
  type: "weapon", name: `${size} blade`, system: { size, traits },
  flags: oneHand ? { "trg-prime": { oversizedOneHand: true } } : {}, parent: owner
});

ok("A1 a declaration is read: a whole penalty and a label; a disabled or malformed carrier is not", same(hi.declaredOversizedGrip([titan]), { penalty: 2, label: "Titan's Grip" }) && same(hi.declaredOversizedGrip([carrier({ oversizedGrip: { penalty: "-2.7" } })]), { penalty: 2, label: "Oversized grip" }) && hi.declaredOversizedGrip([carrier({ oversizedGrip: { penalty: 2 } }, true), carrier({ oversizedGrip: true }), carrier({})]) === null);
ok("A2 the plain rule is unchanged: one larger takes two hands, two larger cannot be held", hi.requiredHands("large", "medium", false) === 2 && hi.requiredHands("huge", "medium", false) === null && hi.requiredHands("medium", "medium", false) === 1 && hi.requiredHands("medium", "medium", true) === 2);
ok("A3 with the grip: two larger in two hands, three larger never", hi.requiredHands("huge", "medium", false, { oversizedGrip: true }) === 2 && hi.requiredHands("gargantuan", "medium", false, { oversizedGrip: true }) === null);
ok("A4 one larger: two hands unless set to one; the 2-Handed trait keeps two", hi.requiredHands("large", "medium", false, { oversizedGrip: true }) === 2 && hi.requiredHands("large", "medium", false, { oversizedGrip: true, oneHanded: true }) === 1 && hi.requiredHands("large", "medium", true, { oversizedGrip: true, oneHanded: true }) === 2 && hi.requiredHands("large", "medium", false, { oneHanded: true }) === 2);
ok("A5 an item reads its own actor's grip; a bare item or a gripless actor holds by the plain rule", hi.itemRequiredHands(weapon("gargantuan", gripper), "large") === 2 && hi.itemRequiredHands(weapon("gargantuan", plain), "large") === null && hi.itemRequiredHands(weapon("gargantuan", undefined), "large") === null && hi.itemRequiredHands(weapon("huge", gripper, { oneHand: true }), "large") === 1 && hi.itemRequiredHands(weapon("huge", plain, { oneHand: true }), "large") === 2);
ok("A6 the penalty only where the grip is what lets it be held so", hi.oversizedGripAttackRow(weapon("huge", gripper), "large") === null && same(hi.oversizedGripAttackRow(weapon("huge", gripper, { oneHand: true }), "large"), { label: "Titan's Grip (one size larger, one hand)", value: -2, type: "untyped" }) && same(hi.oversizedGripAttackRow(weapon("gargantuan", gripper), "large"), { label: "Titan's Grip (two sizes larger)", value: -2, type: "untyped" }) && hi.oversizedGripAttackRow(weapon("large", gripper), "large") === null && hi.oversizedGripAttackRow(weapon("gargantuan", plain), "large") === null);
ok("A7 held in one hand it is not two-handed for the x1.5; held in two it still is", hi.twoHandedStrengthApplies(weapon("huge", gripper, { oneHand: true }), "large") === false && hi.twoHandedStrengthApplies(weapon("huge", gripper), "large") === true && hi.twoHandedStrengthApplies(weapon("huge", plain, { oneHand: true }), "large") === true);
ok("A8 a natural weapon is never oversized", hi.oversizedGripState({ type: "weapon", system: { size: "gargantuan", natural: true }, parent: gripper }, "large").penalty === 0);
const atk = read("module", "combat", "attack-workflow.mjs");
const maneuver = atk.slice(atk.indexOf("export function weaponManeuverModifiers("), atk.indexOf("export async function rollWeaponAttack("));
ok("A9 the Strike carries the penalty row, and so does a maneuver with the weapon", /const oversized = oversizedGripAttackRow\(weapon, system\.identity\?\.size \?\? "medium"\);\n    if \(oversized\) modifiers\.push\(oversized\);/.test(atk) && /const oversized = oversizedGripAttackRow\(weapon, system\.identity\?\.size \?\? "medium"\);\n  if \(oversized\) rows\.push\(oversized\);/.test(maneuver));
ok("A10 the Strike's grip questions see the weapon's own flags and actor", atk.split("{ type: \"weapon\", system: weaponData, flags: weapon?.flags, parent: weapon?.parent ?? actor }").length - 1 === 2 && !/twoHandedStrengthApplies\(\{ type: "weapon", system: weaponData \}/.test(atk));

/* ---- B. reactions while Flat-Footed, once you have acted ----------------- */
const rx = await load("module", "combat", "reactions.mjs");
const regal = carrier({ flatFootedReactions: { label: "Regal Defence" } });
ok("B1 the declaration is read; a disabled carrier is not", rx.declaredFlatFootedReactions([regal]) === "Regal Defence" && rx.declaredFlatFootedReactions([carrier({ flatFootedReactions: true })]) === "Reactions while flat-footed" && rx.declaredFlatFootedReactions([carrier({ flatFootedReactions: { label: "x" } }, true), carrier({})]) === "");
ok("B2 the waiver lifts Flat-Footed and nothing else", rx.reactionBlockReason({ flatFooted: true, flatFootedWaived: true }) === null && rx.reactionBlockReason({ flatFooted: true }) === rx.FLAT_FOOTED_BLOCK && rx.reactionBlockReason({ flatFooted: true, confused: true, flatFootedWaived: true }) === "Confused creatures cannot use Reactions" && rx.reactionBlockReason({ flatFooted: true, fumbled: true, flatFootedWaived: true }) === rx.FUMBLE_REACTION_BLOCK);
const hero = { id: "H", appliedEffects: [regal], effects: [regal], items: [] };
const combatant = (actor, acted) => ({ actor, actorId: actor.id, getFlag: (scope, key) => (scope === "trg-prime" && key === rx.ACTED_IN_COMBAT_FLAG ? acted : undefined) });
const combat = (started, list) => ({ started, combatants: list });
ok("B3 acted means its combatant was stamped, in a started combat", rx.actorHasActedInCombat(hero, combat(true, [combatant(hero, true)])) === true && rx.actorHasActedInCombat(hero, combat(true, [combatant(hero, undefined)])) === false && rx.actorHasActedInCombat(hero, combat(false, [combatant(hero, true)])) === false && rx.actorHasActedInCombat(hero, null) === false && rx.actorHasActedInCombat(hero, combat(true, [combatant({ id: "X" }, true)])) === false);
ok("B4 waived only with both the declaration and the turn", rx.flatFootedReactionsWaived(hero, combat(true, [combatant(hero, true)])) === true && rx.flatFootedReactionsWaived(hero, combat(true, [combatant(hero, false)])) === false && rx.flatFootedReactionsWaived({ id: "H", appliedEffects: [], effects: [], items: [] }, combat(true, [combatant(hero, true)])) === false);
const rxs = read("module", "combat", "reactions.mjs");
ok("B5 the actor's block asks it, and only for a Flat-Footed actor", /flatFootedWaived: Boolean\(actor\?\.hasCondition\?\.\("flatFooted"\)\) && flatFootedReactionsWaived\(actor\)/.test(rxs) && /if \(flatFooted && !flatFootedWaived\) return FLAT_FOOTED_BLOCK;/.test(rxs));
const cmb = read("module", "documents", "combat.mjs");
const start = cmb.indexOf("await TRGCombat.#clearInitialFlatFooted(actor);");
ok("B6 the combat stamps the combatant at the start of its first turn, once", start > 0 && cmb.indexOf("await combatant.setFlag(SYSTEM_ID, ACTED_IN_COMBAT_FLAG, true);") > start && cmb.indexOf("await combatant.setFlag(SYSTEM_ID, ACTED_IN_COMBAT_FLAG, true);") - start < 400 && /if \(combatant\.getFlag\?\.\(SYSTEM_ID, ACTED_IN_COMBAT_FLAG\) !== true\)/.test(cmb) && /import \{ ACTED_IN_COMBAT_FLAG \} from "\.\.\/combat\/reactions\.mjs";/.test(cmb));

/* ---- F. the record -------------------------------------------------------- */
const ref = read("TRG_CORE_API_REFERENCE.md");
ok("F1 the API reference says both", /## Added in 3\.721\.13/.test(ref) && /oversizedGrip/.test(ref) && /oversizedOneHand/.test(ref) && /flatFootedReactions/.test(ref) && /actedInCombat/.test(ref));
const log = read("TRG_PRIME_REPAIR_LOG.md");
ok("F2 the repair log records R-0066", /## R-0066/.test(log) && /3\.721\.13/.test(log));

/* ---- Z ------------------------------------------------------------------- */
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.13 or later, in both files", atLeast(system.version, "3.721.13") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-13: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-13: OK — ${checks} checks.\n`);
