#!/usr/bin/env node
/**
 * verify-cp1-level-rule — a level rule a module can supply (CP-1 and CP-2, R-0155).
 * Graham, 23 December 2026: "1. Yes" to the proposal; "2. Yes, class bonus
 * keeps increasing in the same increments".
 * TRG Prime Codex 3.16, Chapter 11: "XP required per level = 10,000 × XP
 * Factor … Current Level = round down (Current accumulated XP ÷ XP required
 * per level)". Chapter 26: "Agree the permitted maximum level for the
 * campaign"; "Class Bonus increases to +7 at 25th level, +8 at 30th level and
 * by +1 every five levels thereafter"; "Use the character's actual class
 * table at 20th level as the starting point."
 *
 * A to C are driven: the registry, the level arithmetic and the class row.
 * D reads the actor document, which needs a running Foundry.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const load = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);

const api = await load("module", "module-api.mjs");
const cfg = await load("module", "config.mjs");
const { resolveClassProgression } = await load("module", "class-progression.mjs");
const rows = Array.from({ length: 20 }, (unused, i) => ({ level: i + 1, bab: i + 1, bdb: i + 1, fortitude: i + 6, reflex: i + 3, will: i, bonusFeats: Math.floor((i + 2) / 2), casterLevel: 0, pp: 0, bsb: 0 }));
const fighter = { name: "Fighter", system: { progression: rows, hitPoints: 12, skillPoints: 4 } };
const quiet = console.warn;

/* A — with nothing registered the core is as it was */
{
  ok("A1 the core's rule: 10,000 XP a level, 20 levels", JSON.stringify(api.levelRuleFor(null)) === JSON.stringify({ xpPerLevel: 10000, maxLevel: 20 }));
  ok("A2 level from XP, never below 1st, never past 20th", [0, 9999, 10000, 54999, 200000, 999999].map((xp) => cfg.levelForXP(xp)).join() === "1,1,1,5,20,20");
  ok("A3 XP for a level and for the next, stopping at 20", cfg.xpForLevel(7) === 70000 && cfg.xpForNextLevel(7) === 80000 && cfg.xpForNextLevel(20) === 200000 && cfg.xpForLevel(25) === 200000);
  ok("A4 Class Bonus stops at 6 unless the campaign plays past 20", cfg.classBonusForLevel(25) === 6 && cfg.classBonusForLevel(40) === 6 && cfg.classBonusForLevel(19) === 5);
  const row = resolveClassProgression(fighter, 25);
  ok("A5 a level past the table reads its last row, and says so", row.bab === 20 && row.capped === true && row.extended === false && row.level === 25 && row.rowLevel === 20);
  const identity = { xp: { value: 231000 }, level: 1 };
  cfg.deriveLevelFromXP(identity, "character", {});
  ok("A6 a character's level and next-level XP derive as before", identity.level === 20 && identity.xp.max === 200000);
}

/* B — a registration, and its faults */
console.warn = () => {};
try {
  ok("B1 a rule needs a key and at least one function", api.registerLevelRule("empty", {}) === false && api.registerLevelRule("", { maxLevel: () => 30 }) === false && api.registerLevelRule("notfn", { maxLevel: 30 }) === false);
  api.registerLevelRule("faulty", { xpPerLevel: () => { throw new Error("a module's fault"); }, maxLevel: () => { throw new Error("a module's fault"); }, extendProgression: () => { throw new Error("a module's fault"); } });
  ok("B2 a rule that throws leaves the core's figures standing", JSON.stringify(api.levelRuleFor({})) === JSON.stringify({ xpPerLevel: 10000, maxLevel: 20 }) && resolveClassProgression(fighter, 25).capped === true);
  api.registerLevelRule("silly", { xpPerLevel: () => 5, maxLevel: () => 3 });
  ok("B3 an XP cost below 1,000 and a maximum below 20 are not answers", JSON.stringify(api.levelRuleFor({})) === JSON.stringify({ xpPerLevel: 10000, maxLevel: 20 }));
  api.registerLevelRule("nothing", { xpPerLevel: () => undefined, maxLevel: () => "many" });
  ok("B4 …nor is an answer that is not a number", JSON.stringify(api.levelRuleFor({})) === JSON.stringify({ xpPerLevel: 10000, maxLevel: 20 }));
} finally { console.warn = quiet; }

/* C — a module's rule: Chapter 11 and Chapter 26's own figures */
console.warn = () => {}; // the faulty rule from B is still registered, and still passed over
{
  let top = 30;
  api.registerLevelRule("codex", {
    xpPerLevel: (actor) => (actor?.factor ? 10000 * actor.factor : undefined),
    maxLevel: () => top,
    extendProgression: ({ level, row, rows: table, classItem }) => (classItem?.name === "Fighter" && table.length === 20 ? { bab: row.bab + level - 20, fortitude: row.fortitude + level - 20 } : null)
  });
  const gifted = { factor: 1.1 };
  const rule = api.levelRuleFor(gifted);
  ok("C1 the rule is asked per character", JSON.stringify(rule) === JSON.stringify({ xpPerLevel: 11000, maxLevel: 30 }) && api.levelRuleFor({}).xpPerLevel === 10000 && api.levelRuleFor({}).maxLevel === 30);
  ok("C2 280 DP, XPM +0.1: Level 21 at 231,000 XP and Level 25 at 275,000", cfg.levelForXP(230999, rule) === 20 && cfg.levelForXP(231000, rule) === 21 && cfg.levelForXP(275000, rule) === 25);
  ok("C3 XPM 0: Level 21 at 210,000 and Level 25 at 250,000", cfg.levelForXP(209999, api.levelRuleFor({})) === 20 && cfg.levelForXP(210000, api.levelRuleFor({})) === 21 && cfg.levelForXP(250000, api.levelRuleFor({})) === 25);
  ok("C4 excess XP is retained but grants no level past the campaign limit", cfg.levelForXP(999999, rule) === 30 && cfg.xpForNextLevel(30, rule) === 330000 && cfg.xpForNextLevel(21, rule) === 242000);
  const identity = { xp: { value: 231000 }, level: 1 };
  cfg.deriveLevelFromXP(identity, "character", gifted);
  ok("C5 a character's level and next-level XP follow its rule", identity.level === 21 && identity.xp.max === 242000);
  const npc = { xp: { value: 231000 }, level: 7 };
  cfg.deriveLevelFromXP(npc, "npc", gifted);
  ok("C6 an NPC's level is still its own", npc.level === 7);
  ok("C7 Class Bonus: +7 at 25th, +8 at 30th, +1 every five thereafter", [20, 24, 25, 29, 30, 35, 40].map((l) => cfg.classBonusForLevel(l, { epic: true })).join() === "6,6,7,7,8,9,10" && [1, 5, 10, 15].map((l) => cfg.classBonusForLevel(l, { epic: true })).join() === [1, 5, 10, 15].map((l) => cfg.classBonusForLevel(l)).join());
  const row = resolveClassProgression(fighter, 25);
  ok("C8 a row past the table: the answer's columns over the 20th row", row.bab === 25 && row.fortitude === 30 && row.reflex === 22 && row.bdb === 20 && row.capped === false && row.extended === true && row.level === 25);
  ok("C9 a level on the table is never extended", resolveClassProgression(fighter, 20).bab === 20 && resolveClassProgression(fighter, 20).extended === false && resolveClassProgression(fighter, 12).bab === 12);
  ok("C10 a class the rule does not answer for keeps the clamp", resolveClassProgression({ name: "Other", system: { progression: rows } }, 25).capped === true);
  top = 20;
  ok("C11 the campaign limit is asked each time", api.levelRuleFor(gifted).maxLevel === 20 && cfg.levelForXP(999999, api.levelRuleFor(gifted)) === 20);
}
console.warn = quiet;

/* D — the actor document passes its rule */
{
  const actor = read("module", "documents", "actor.mjs");
  ok("D1 the level is derived under the character's rule", /deriveLevelFromXP\(identity, actor\?\.type, actor\);/.test(actor));
  ok("D2 Class Bonus runs past 6 only where the campaign plays past 20, for every creature", /identity\.classBonus = classBonusForLevel\(identity\.level \?\? 0, \{ epic: levelRuleFor\(actor\)\.maxLevel > 20 \}\);/.test(actor));
  const reads = [...actor.matchAll(/levelForXP\(([^()]*(?:\([^()]*\))?[^()]*)\)/g)].map((m) => m[1]);
  ok("D3 every level read from XP in the actor document passes the rule", reads.length === 3 && reads.every((args) => /, levelRuleFor\(this\)$/.test(args)), reads.join(" | "));
  ok("D4 published on game.trgPrime.modules", /\n\s*registerLevelRule: \(key, spec, moduleId\) => registerLevelRule\(key, spec, moduleId\),/.test(read("module", "module-api-workflow.mjs")));
}

/* Z — the record */
{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z0 3.721.93 or later, in both places", v(sys.version) >= v("3.721.93") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
}
ok("Z1 changelog, notes, repair log and API reference", /## 3\.721\.93/.test(read("CHANGELOG.md")) && /R-0155/.test(read("Reports", "release-notes-3.721.93.md")) && /## R-0155/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /registerLevelRule/.test(read("TRG_CORE_API_REFERENCE.md")));

if (failures.length) { console.log(`verify-cp1-level-rule: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-cp1-level-rule: ${checks} checks — all green.`);
