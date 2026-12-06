#!/usr/bin/env node
/**
 * verify-fixes-3721-23 — Flourish is once a turn, whoever's turn it is (R-0076; Graham, 6 December 2026: "if it is
 * used at any point during a turn, it should always be available again for the following turn").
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

const TR = await load("module", "combat", "turn-records.mjs");
const traits = await load("module", "traits.mjs");
function actor(uuid, record) {
  const flags = { traitUsage: record };
  const writes = [];
  return { uuid, writes, flags, getFlag: (_s, k) => flags[k], setFlag: async (_s, k, v) => { flags[k] = v; writes.push(k); } };
}
const used = (extra = {}) => ({ ...traits.emptyTraitUsage(), actions: 3, attack: 2, flourish: 1, open: 1, word: 1, wordPenalty: true, ...extra });
{
  const a = actor("A", used()), b = actor("B", used({ flourish: 2, attack: 0 })), c = actor("C", traits.emptyTraitUsage()), d = actor("D", undefined);
  await TR.clearFlourishRecords({ combatants: [{ actor: a }, { actor: b }, { actor: c }, { actor: d }, { actor: null }, { actor: a }] });
  ok("A1 every creature of the encounter has its Flourish cleared, whoever's turn starts", a.flags.traitUsage.flourish === 0 && b.flags.traitUsage.flourish === 0);
  ok("A2 nothing else in the record changes: the attack count, Open, Word and its penalty stay for the creature's own turn",
    same(a.flags.traitUsage, { ...used(), flourish: 0 }) && same(b.flags.traitUsage, { ...used({ attack: 0 }), flourish: 0 }));
  ok("A3 a record with no Flourish costs no write; a creature met twice is written once; one with no actor is passed over",
    c.writes.length === 0 && d.writes.length === 0 && d.flags.traitUsage === undefined && a.writes.length === 1 && b.writes.length === 1);
}
{
  const a = actor("A", used());
  const before = a.flags.traitUsage.flourish;
  await TR.clearFlourishRecords({ combatants: [{ actor: a }] });
  ok("A4 a Flourish used this turn is free the next", before === 1 && a.flags.traitUsage.flourish === 0);
}
await TR.clearFlourishRecords(null);
await TR.clearFlourishRecords({});
ok("A5 no encounter, or one with nobody in it, is no error", true);

const combat = read("module", "documents", "combat.mjs");
const at = combat.indexOf("const { clearFlourishRecords } = await import(\"../combat/turn-records.mjs\");\n      await clearFlourishRecords(this);");
ok("B1 it is called as any turn starts, on the one client that automates, before anything can return early",
  at > 0 && /async _onStartTurn\(combatant\) \{\n    await super\._onStartTurn\(combatant\);\n    if \(!TRGCombat\.automates\) return;\n\n    \/\/ FLOURISH IS ONCE A TURN, ANYBODY'S \(3\.721\.23, R-0076\)/.test(combat)
  && at < combat.indexOf("await expireStaleDelay(combatant);"));
ok("B2 the creature's own turn still clears its whole record", /    await clearTraitUsage\(actor\);\n/.test(combat));
const src = read("module", "combat", "turn-records.mjs");
ok("B3 only the Flourish count is written", /await actor\.setFlag\(SYSTEM_ID, TRAIT_USAGE_FLAG, withoutFlourish\(record\)\);/.test(src) && /return \{ \.\.\.\(record && typeof record === "object" \? record : \{\}\), flourish: 0 \};/.test(src));
ok("B4 the rule still refuses a second Flourish while the record holds one", /if \(hasTrait\(action, "flourish"\) && used\.flourish > 0\) \{/.test(read("module", "traits.mjs")));

ok("R1 the repair log records R-0076 with Graham's words", /## R-0076/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /it should\s+always be available again for the following turn/.test(read("TRG_PRIME_REPAIR_LOG.md")));
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.23 or later, in both files", atLeast(system.version, "3.721.23") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-23: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-23: OK — ${checks} checks.\n`);
