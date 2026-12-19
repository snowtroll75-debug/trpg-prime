#!/usr/bin/env node
/**
 * verify-fixes-3721-32 — what Echoes of Steel's Block 11b asked of the core (R-0088):
 *   S a specific item is read for every Spell Effect it prints, and a specific shield is read at all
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

const se = await load("module", "rune-spell-effect.mjs");
const wf = await load("module", "rune-spell-workflow.mjs");

const item = (type, runes, specific = null, extra = {}) => ({
  id: `${type}-1`, name: `A ${type}`, type, system: { equipped: true, runes, ...extra },
  flags: specific ? { "trg-prime": { specificItem: specific } } : {}
});
const names = (list) => list.map((r) => `${r.spell}|${r.frequency}|${r.kind}`).join("; ");

const TWO = "Potency II, Spell Effect (Light, Constant), Spell Effect (Sunburst, 1/day)";
const FOUR = "Spell Effect (Air Walk, 3/day), Spell Effect (Shape of the Elemental, 1/day), Spell Effect (Gust, At Will), Spell Effect (Misty Step, 3/day)";

/* S — the spells a specific item prints */
ok("S1 a specific armour is read for every Spell Effect it carries, each with its own spell and frequency",
  names(se.spellEffectRunesOf(item("armour", TWO, {}))) === "Light|constant|armour; Sunburst|daily|armour", names(se.spellEffectRunesOf(item("armour", TWO, {}))));
ok("S2 an armour that is not a specific item is read for one, the first, as it always was",
  names(se.spellEffectRunesOf(item("armour", TWO))) === "Light|constant|armour", names(se.spellEffectRunesOf(item("armour", TWO))));
ok("S3 a specific shield is read, for all four, on the armour table",
  names(se.spellEffectRunesOf(item("shield", FOUR, {}))) === "Air Walk|thrice|armour; Shape of the Elemental|daily|armour; Gust|atWill|armour; Misty Step|thrice|armour",
  names(se.spellEffectRunesOf(item("shield", FOUR, {}))));
ok("S4 a shield that is not a specific item still takes no Spell Effect", se.spellEffectRunesOf(item("shield", FOUR)).length === 0);
ok("S5 a specific weapon is read on the weapon table, and one rune is one spell",
  names(se.spellEffectRunesOf(item("weapon", "Potency II, Spell Effect (Breeze Strike, 3/day)", {}))) === "Breeze Strike|thrice|weapon");
ok("S6 a rune with no spell named is no rune, on a specific item too",
  se.spellEffectRunesOf(item("armour", "Potency I, Spell Effect", {})).length === 0 && se.spellEffectRunesOf(item("armour", "Potency I, Spell Effect ()", {})).length === 0);
ok("S7 an item with no Spell Effect rune grants nothing, whatever else is in brackets, and another rune's brackets are never a spell",
  se.spellEffectRunesOf(item("armour", "Potency I, Energy Resistance I (electricity)", {})).length === 0
  && names(se.spellEffectRunesOf(item("armour", "Potency II, Energy Resistance I (electricity), Spell Effect (Fly, At Will)", {}))) === "Fly|atWill|armour");
ok("S15 a rune whose name only ends in those words is not this rune, on a specific item or any other",
  se.spellEffectRunesOf(item("armour", "Potency I, Greater Spell Effect (Fly, 1/day)", {})).length === 0 && se.spellEffectRunesOf(item("armour", "Potency I, Greater Spell Effect (Fly, 1/day)")).length === 0);
ok("S8 gear that is not runed clothing is not read, specific or not", se.spellEffectRunesOf(item("gear", FOUR, {})).length === 0);

const grants = wf.spellEffectGrants([item("shield", FOUR, { activationAP: 2 })]);
ok("S9 the grants follow: four spells from the one shield, each at its own uses a day and the item's printed activation",
  grants.length === 4 && grants.map((g) => `${g.spell}:${g.usesPerDay}:${g.castAP}`).join(", ") === "Air Walk:3:2, Shape of the Elemental:1:2, Gust:unlimited:2, Misty Step:3:2",
  grants.map((g) => `${g.spell}:${g.usesPerDay}:${g.castAP}`).join(", "));
ok("S10 each grant signs for itself, so the sheet keeps all four", new Set(grants.map(wf.grantSignature)).size === 4);
ok("S11 an unequipped specific shield grants nothing", wf.spellEffectGrants([item("shield", FOUR, {}, { equipped: false })]).length === 0);
const aegis = wf.spellEffectGrants([item("armour", TWO, {})]);
ok("S12 a constant spell and a daily one from the same armour", aegis.length === 2 && aegis[0].constant === true && aegis[1].constant === false && aegis[1].usesPerDay === "1");
const plan = wf.reconcileSpellGrants(grants, []);
ok("S13 reconciling from nothing creates all four and removes none", plan.create.length === 4 && plan.remove.length === 0);

const src = read("module", "rune-spell-effect.mjs");
ok("S14 the reading is gated on the specific-item flag, in one place",
  /const specific = Boolean\(item\?\.flags\?\.\[SYSTEM_ID\]\?\.specificItem\);/.test(src) && /specific \? parameters : parameters\.slice\(0, 1\)/.test(src) && /!\(specific && kind === "shield"\)/.test(src));

/* The record */
const ref = read("TRG_CORE_API_REFERENCE.md");
const changed = ref.slice(ref.indexOf("## Changed in 3.721.32"));
ok("R1 the API reference says what a specific item's rune line may carry", /## Changed in 3\.721\.32/.test(ref) && /Spell Effect/.test(changed) && /specificItem/.test(changed));
ok("R2 the repair log carries the entry", /## R-0088 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R3 the release notes and the changelog say so", /R-0088/.test(read("Reports/release-notes-3.721.32.md")) && /## 3\.721\.32 — 8 December 2026/.test(read("CHANGELOG.md")));

const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.32 or later, in both files", atLeast(system.version, "3.721.57") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-32: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-32: OK — ${checks} checks.\n`);
