#!/usr/bin/env node
/**
 * verify-fixes-3721-31 — a repair found in Echoes of Steel Block 11a's live test, approved by
 * Graham on 8 December 2026 ("Please fix spellshot"):
 *   B a weapon rule's base dice are asked again for the hit (R-0087; Spellshot)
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

const we = await load("module", "weapon-enhancements.mjs");
const aw = read("module", "combat", "attack-workflow.mjs");

/* B — the base dice, asked again for the hit */
// A rule that settles its dice after the Strike has begun: nothing the first time it is asked, two dice the second.
let armed = 0;
const late = [{ key: "late", fn: () => (armed > 0 ? { label: "Late Dice", baseDice: armed } : null) }];
const first = we.weaponEnhancementsFor({ id: "w" }, {}, late, { charge: false });
armed = 2;
const second = we.weaponEnhancementsFor({ id: "w" }, {}, late, { charge: false });
ok("B1 a rule may answer differently the second time it is asked, and its answer is not kept from the first",
  first.baseDice === 0 && first.baseDiceLabels.length === 0 && second.baseDice === 2 && /Late Dice: \+2 dice of the weapon's base damage/.test(second.baseDiceLabels.join(" ")),
  JSON.stringify([first.baseDice, second.baseDice, second.baseDiceLabels]));
ok("B2 what the rules answer is an object the Strike may write to", !Object.isFrozen(first) && (() => { const o = we.weaponEnhancementsFor({ id: "w" }, {}, late); o.baseDice = 9; return o.baseDice === 9; })());

const start = aw.indexOf("  const strikeEnhancement = weaponEnhancementsFor(weapon, actor, null, { charge: Boolean(charge) });");
const again = aw.indexOf("      const hitEnhancement = weaponEnhancementsFor(weapon, actor, null, { charge: Boolean(charge) });");
const attackRoll = aw.indexOf("  let check = await TRGCheck.roll(attackCheckConfig);");
const hitBranch = aw.indexOf("  if (outcome.hits && strikeLands && !held && !damageWithheld && !damageVoided) {");
const declared = aw.indexOf("    const declaredDamage = await declaredDamageBonus(actor, weapon, {", again);
const damage = aw.indexOf("    damageOutcome = await resolveWeaponDamage(actor, weapon, {", again);
ok("B3 the Strike asks the weapon rules as it begins, and again for the hit, after the attack roll's own questions and before the damage is made",
  start > 0 && again > start && hitBranch > attackRoll && again > hitBranch && again - hitBranch < 900 && declared > again && damage > declared && damage - declared < 4700 && attackRoll > start && attackRoll < again,
  JSON.stringify([start, attackRoll, again, damage]));
ok("B4 the second answer's base dice and their lines replace the first's",
  /const hitEnhancement = weaponEnhancementsFor\(weapon, actor, null, \{ charge: Boolean\(charge\) \}\);\n      strikeEnhancement\.baseDice = hitEnhancement\.baseDice;\n      strikeEnhancement\.baseDiceLabels = hitEnhancement\.baseDiceLabels;\n    \}\n    \/\/ A COMPOUND STRIKE'S FLAT DAMAGE/.test(aw));
ok("B5 the damage still reads the base dice and their lines where it did",
  /extraBaseDiceOverride\(weaponData\.damage, extraBaseDice \+ \(brace\?\.extraDice \?\? 0\) \+ runeBaseDice\.dice \+ strikeEnhancement\.baseDice\),/.test(aw) && /\.\.\.strikeEnhancement\.baseDiceLabels\],/.test(aw));
ok("B6 the rules are asked once more, not for every use: twice in the Strike", (aw.match(/weaponEnhancementsFor\(weapon, actor, null, \{ charge: Boolean\(charge\) \}\)/g) ?? []).length === 2);
ok("B7 the traits, the thrown range and the engaged rule are still the first answer's",
  /traitsWithGranted\(grouped\.traits, \[\.\.\.grantTraits, \.\.\.strikeEnhancement\.traits\]\);/.test(aw) && !/strikeEnhancement\.traits = /.test(aw) && !/strikeEnhancement\.rangeMultiplier = /.test(aw));

/* The record */
const ref = read("TRG_CORE_API_REFERENCE.md");
const changed = ref.slice(ref.indexOf("## Changed in 3.721.31"));
ok("R1 the API reference says when a weapon rule's base dice are read", /## Changed in 3\.721\.31/.test(ref) && /baseDice/.test(changed) && /registerWeaponEnhancement/.test(changed));
ok("R2 the repair log carries the entry", /## R-0087 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R3 the release notes and the changelog say so", /R-0087/.test(read("Reports/release-notes-3.721.31.md")) && /## 3\.721\.31 — 8 December 2026/.test(read("CHANGELOG.md")));

const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.31 or later, in both files", atLeast(system.version, "3.721.31") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-31: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-31: OK — ${checks} checks.\n`);
