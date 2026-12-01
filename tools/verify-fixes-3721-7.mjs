#!/usr/bin/env node
/**
 * verify-fixes-3721-7 — a conjured creature counts its own Effective Level
 * against control levels, and Animate Dead's option raises an Effective Level
 * (R-0060).
 *
 * Graham, 1 December 2026, on 3.721.6's two open points: "2. Go with EL
 * rather than Level. 3. Yes."
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ClassicLevel } from "classic-level";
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

const cc = await load("module", "magic", "conjured-creature.mjs");
const sw = await load("module", "magic", "spell-warp.mjs");

/* ---- A. what a conjured creature counts ------------------------------- */
ok("A1 a known creature counts its own Effective Level", cc.conjuredControlLevels(4, 2) === 2 && cc.conjuredControlLevels(4, 4) === 4);
ok("A2 one the GM allowed above the limit counts what it is", cc.conjuredControlLevels(4, 6) === 6);
ok("A3 an Effective Level of 0 counts nothing", cc.conjuredControlLevels(4, 0) === 0);
ok("A4 with no creature the casting's limit is counted", cc.conjuredControlLevels(4) === 4 && cc.conjuredControlLevels(4, null) === 4 && cc.conjuredControlLevels(4, NaN) === 4 && cc.conjuredControlLevels(4, "") === 4);
ok("A5 whole numbers, never below 0", cc.conjuredControlLevels(4.9, 2.7) === 2 && cc.conjuredControlLevels(-3) === 0 && cc.conjuredControlLevels(4, -2) === 0);

/* ---- B. the prompt says what will count -------------------------------- */
const P = (extra) => cc.conjuredControlPrompt({ spellName: "Conjure Animal", casterName: "Mira", ceiling: 4, held: 2, cap: 10, ...extra });
ok("B1 a weaker creature counts less than the limit, and the total follows", P({ selected: { name: "Ape", effectiveLevel: 2, level: 3 } }).includes("Mira holds <strong>2 of 10</strong> control levels; this creature counts 2, which would make it <strong>4</strong>."));
ok("B2 a creature above the limit counts its own, and can tip the cap", P({ held: 5, selected: { name: "Adept", effectiveLevel: 6, level: 2 } }).includes("this creature counts 6, which would make it <strong>11</strong> — over the cap"));
ok("B3 it is the Effective Level that counts, not the level", P({ selected: { name: "Cave Bear", effectiveLevel: 4, level: 6 } }).includes("this creature counts 4, which would make it <strong>6</strong>."));
ok("B4 with no token the limit counts, and the prompt says how to record the creature's own", P({}).includes("this counts 4, which would make it <strong>6</strong>.") && P({}).includes("No token selected — the casting's limit (4) will be recorded without a creature") && P({}).includes("Select the creature's token first to record its own Effective Level."));
ok("B5 a token with no actor counts the limit", P({ selected: { name: "Marker", effectiveLevel: NaN, level: NaN } }).includes("this counts 4, which would make it <strong>6</strong>."));

/* ---- C. Animate Dead: an uncapped Effective Level from 0 ---------------- */
const AD = { conjuredLevel: 1, conjuredBase: 0, conjuredUncapped: true, conjuredLabel: "Animated undead" };
const agg = (times) => sw.aggregateWarpSelection([{ ppCost: 1, text: "x", mods: AD }], { "warp-0": times }).mods;
ok("C1 the option's data survives being bought", same([agg(3).conjuredLevel, agg(3).conjuredBase, agg(3).conjuredUncapped, agg(3).conjuredLabel], [3, 0, true, "Animated undead"]));
ok("C2 a spell without it is capped and unnamed, as before", (() => { const m = sw.aggregateWarpSelection([{ ppCost: 1, text: "x", mods: { conjuredLevel: 1, conjuredBase: 1 } }], { "warp-0": 2 }).mods; return m.conjuredUncapped === false && m.conjuredLabel === ""; })());
ok("C3 three purchases: Effective Level 3 from a printed 0", same(cc.conjuredCreatureLevel(agg(3), 20), { base: 0, warped: 3, level: 3, clamped: false }));
ok("C4 no caster-level ceiling: a 2nd-level caster who pays for 5 gets 5", same(cc.conjuredCreatureLevel(agg(5), 2), { base: 0, warped: 5, level: 5, clamped: false }) && cc.conjuredLevelMaxTimes(AD, 2) === null);
ok("C5 the conjure spells keep theirs", cc.conjuredCreatureLevel({ conjuredLevel: 5, conjuredBase: 1 }, 2).level === 2 && cc.conjuredLevelMaxTimes({ conjuredLevel: 1, conjuredBase: 1 }, 6) === 5);
ok("C6 the chooser offers it as a count with no cap", sw.warpMaxTimes({ ppCost: 1, mods: AD }, "", 2) > 20);
ok("C7 the card names the undead and an Effective Level", cc.conjuredCreatureNote(agg(3), 20) === "Animated undead: up to <strong>Effective Level 3</strong> (printed 0, warped +3).", cc.conjuredCreatureNote(agg(3), 20));
ok("C8 and never says it was capped", !/capped/.test(cc.conjuredCreatureNote(agg(9), 2)) && /Effective Level 9/.test(cc.conjuredCreatureNote(agg(9), 2)));
ok("C9 the conjure spells' line is unchanged", cc.conjuredCreatureNote({ conjuredLevel: 3, conjuredBase: 1 }, 20) === "Conjured creature: up to <strong>Effective Level 4</strong> (printed 1, warped +3).");
ok("C10 unwarped, it prints nothing (a 0-level undead counts nothing)", cc.conjuredCreatureNote(agg(0), 20) === "");

/* ---- D. the pack and the repair table ---------------------------------- */
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "v3721-7-"));
fs.cpSync(path.join(SYSTEM_ROOT, "packs", "spells"), tmp, { recursive: true });
const db = new ClassicLevel(tmp, { valueEncoding: "json" });
let animate = null; const declared = [];
for await (const [key, value] of db.iterator()) {
  if (!key.startsWith("!items!") || value?.type !== "spell") continue;
  if (value.name === "Animate Dead") animate = value;
  if ((value.system?.warps ?? []).some?.((w) => w?.mods?.conjuredUncapped !== undefined || w?.mods?.conjuredLabel !== undefined)) declared.push(value.name);
}
await db.close();
fs.rmSync(tmp, { recursive: true, force: true });
ok("D1 Animate Dead is in the pack with its two printed options", animate?.system?.warps?.length === 2 && animate.system.warps[0].text === "increase the maximum level of the animated undead by 1" && animate.system.warps[0].ppCost === 1);
ok("D2 the first option is declared", same(animate?.system?.warps?.[0]?.mods, AD));
ok("D3 the second option is untouched", same(animate?.system?.warps?.[1]?.mods, { extraTargets: 1 }) && /additional target/.test(animate?.system?.warps?.[1]?.text ?? ""));
ok("D4 the book's text is as printed: a 0 level Skeleton or Zombie", /animated as a 0 level Skeleton or Zombie/.test(String(animate?.system?.description).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")));
ok("D5 no other spell is declared uncapped or renamed", same(declared, ["Animate Dead"]), declared.join());
const { PACK_REPAIRS } = await load("module", "data", "pack-repairs.mjs");
const repair = PACK_REPAIRS.find((r) => r.id === "animate-dead-el-warp");
ok("D6 owned copies are repaired, old value matched", repair?.pack === "spells" && repair.name === "Animate Dead" && repair.field === "warps" && repair.since === "3.721.7" && same(repair.from[0].mods, {}) && same(repair.to, animate?.system?.warps) && same(repair.from[1], repair.to[1]));
const author = await load("tools", "author-animate-dead-el.mjs");
ok("D7 the authoring tool declares the same data", same({ ...author.ANIMATE_DEAD_MODS }, AD));

/* ---- E. the wiring ------------------------------------------------------ */
const wf = read("module", "magic", "control-register-workflow.mjs");
ok("E1 the register takes the creature's own Effective Level, the limit when there is none", /level: conjuredControlLevels\(level, fit\?\.effectiveLevel\),/.test(wf) && /const fit = selected\?\.actor \? conjuredFit\(effectiveLevelOf\(selected\.actor\.system\), level\) : null;/.test(wf));
ok("E2 the prompt and the register count alike", /const counts = conjuredControlLevels\(ceiling, selected\?\.effectiveLevel\);\n  const after = held \+ counts;/.test(read("module", "magic", "conjured-creature.mjs")));
const cast = read("module", "magic", "cast-workflow.mjs");
ok("E3 any cast with the option prints the line and offers the record (Animate Dead needs no code of its own)", /const conjuredNote = conjuredCreatureNote\(warpMods, casterLevel\);/.test(cast) && /if \(conjured\?\.level > 0\) \{\n      const \{ offerConjuredControl \}/.test(cast));

/* ---- Z ------------------------------------------------------------------ */
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.7 or later, in both files", atLeast(system.version, "3.721.7") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-7: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-7: OK — ${checks} checks.\n`);
