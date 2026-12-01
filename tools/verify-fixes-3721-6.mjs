#!/usr/bin/env node
/**
 * verify-fixes-3721-6 — what a conjuring spell may call is measured in
 * Effective Level, not level (R-0059).
 *
 * Graham, 1 December 2026: "conjure spells (and other spells such as animate
 * dead) are currently using the creatures level to determine what can be
 * summoned. This in fact should be EL and not level."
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

const cc = await load("module", "magic", "conjured-creature.mjs");
const { effectiveLevelOf } = await load("module", "rewards.mjs");

/* ---- A. does a creature fit a casting? -------------------------------- */
ok("A1 a creature at the ceiling fits", same(cc.conjuredFit(4, 4), { effectiveLevel: 4, ceiling: 4, fits: true, over: 0 }));
ok("A2 one below fits, and is over by nothing", cc.conjuredFit(3, 4).fits === true && cc.conjuredFit(3, 4).over === 0 && cc.conjuredFit(0, 1).fits === true);
ok("A3 one above does not, and says by how much", same(cc.conjuredFit(6, 4), { effectiveLevel: 6, ceiling: 4, fits: false, over: 2 }));
ok("A4 an Effective Level of 0 is a number, and fits a ceiling of 0", same(cc.conjuredFit(0, 0), { effectiveLevel: 0, ceiling: 0, fits: true, over: 0 }));
ok("A5 no number, no verdict", cc.conjuredFit(NaN, 4) === null && cc.conjuredFit(3, undefined) === null && cc.conjuredFit("x", 4) === null);
ok("A6 numbers typed as text are read", cc.conjuredFit("5", "4").over === 1);

/* ---- B. it is the EL that is read, as the core's encounter tools read it */
const sys = (level, gm = {}) => ({ identity: { level }, gm });
const caveBear = sys(6, { challenge: 4 });      // Fiends & Fables: level 6, EL 4
const adept = sys(2, { challenge: 5 });          // a low-level creature with a high EL
const mote = sys(1, { challenge: 0, challengeZero: true });
const plain = sys(3);
ok("B1 the stored EL, above or below the level", effectiveLevelOf(caveBear) === 4 && effectiveLevelOf(adept) === 5);
ok("B2 a stored 0, and the level where no EL is stored", effectiveLevelOf(mote) === 0 && effectiveLevelOf(plain) === 3);
ok("B3 a level 6 creature of EL 4 answers a casting that allows 4 (level would refuse it)", cc.conjuredFit(effectiveLevelOf(caveBear), 4).fits === true && cc.conjuredFit(caveBear.identity.level, 4).fits === false);
ok("B4 a level 2 creature of EL 5 does not (level would allow it)", cc.conjuredFit(effectiveLevelOf(adept), 4).fits === false && cc.conjuredFit(adept.identity.level, 4).fits === true);
ok("B5 not the higher of the two, which is what the book's box prints", cc.conjuredFit(effectiveLevelOf(caveBear), 5).fits === true && Math.max(caveBear.identity.level, effectiveLevelOf(caveBear)) > 5);

/* ---- C. the card line -------------------------------------------------- */
const note = cc.conjuredCreatureNote({ conjuredLevel: 3, conjuredBase: 1 }, 20);
ok("C1 the card names an Effective Level", note === "Conjured creature: up to <strong>Effective Level 4</strong> (printed 1, warped +3).", note);
ok("C2 and no longer a bare level", !/up to <strong>level/.test(note));
ok("C3 the caster-level cap is still said", cc.conjuredCreatureNote({ conjuredLevel: 3, conjuredBase: 1 }, 3) === "Conjured creature: up to <strong>Effective Level 3</strong> (printed 1, warped +3) — capped at your caster level 3.");
ok("C4 the number itself is unchanged", same(cc.conjuredCreatureLevel({ conjuredLevel: 3, conjuredBase: 1 }, 20), { base: 1, warped: 4, level: 4, clamped: false }) && cc.conjuredCreatureNote({ conjuredLevel: 0, conjuredBase: 1 }, 20) === "");

/* ---- D. the Control Levels prompt -------------------------------------- */
const P = (extra) => cc.conjuredControlPrompt({ spellName: "Conjure Animal", casterName: "Mira", ceiling: 4, held: 2, cap: 10, ...extra });
ok("D1 the ceiling is an Effective Level", P({}).includes("<strong>Conjure Animal</strong> conjures a creature of up to <strong>Effective Level 4</strong>."));
ok("D2 the tally is as before", P({}).includes("Mira holds <strong>2 of 10</strong> control levels; this would make it <strong>6</strong>.") && P({ held: 8 }).includes("<strong>12</strong> — over the cap, so it will pull to break free each round"));
ok("D3 with no token it says so, and gives no verdict", P({}).includes("No token selected") && !P({}).includes("more than this casting may conjure"));
const bear = P({ selected: { name: "Cave Bear", effectiveLevel: 4, level: 6 } });
ok("D4 a selected creature's EL and level are both shown", bear.includes("The selected token <strong>Cave Bear</strong> (Effective Level 4, level 6) will be recorded as the creature."));
ok("D5 a creature within the ceiling draws no warning, though its level is above it", !bear.includes("more than this casting may conjure"));
const over = P({ selected: { name: "Adept", effectiveLevel: 5, level: 2 } });
ok("D6 a creature above it is named, with how far over", over.includes("<strong>Adept is Effective Level 5: 1 more than this casting may conjure.</strong> What may be conjured is set by Effective Level, not level."));
ok("D7 it is a warning and the question is still asked (the GM chooses the creature)", over.includes("Record it against Mira's control levels?") && bear.endsWith("<p>Record it against Mira's control levels?</p>"));
ok("D8 a token with no actor behind it is recorded without a verdict", P({ selected: { name: "Marker", effectiveLevel: NaN, level: NaN } }).includes("The selected token <strong>Marker</strong> will be recorded as the creature.") && !P({ selected: { name: "Marker", effectiveLevel: NaN, level: NaN } }).includes("Effective Level NaN"));
ok("D9 names are escaped", P({ spellName: "<i>x</i>", selected: { name: "A & B", effectiveLevel: 1, level: 1 } }).includes("&lt;i&gt;x&lt;/i&gt;") && P({ selected: { name: "A & B", effectiveLevel: 9, level: 1 } }).includes("A &amp; B is Effective Level 9"));

/* ---- E. the wiring ------------------------------------------------------ */
const wf = read("module", "magic", "control-register-workflow.mjs");
ok("E1 the prompt is the one above, fed the selected creature's EL as the core reads it", /content: conjuredControlPrompt\(\{\n      spellName, casterName: actor\.name, ceiling: level, held, cap,/.test(wf) && /selected: selected\?\.actor\n        \? \{ name: selected\.name, effectiveLevel: effectiveLevelOf\(selected\.actor\.system\), level: Number\(selected\.actor\.system\?\.identity\?\.level \?\? NaN\) \}/.test(wf));
ok("E2 the EL reader is the encounter tools' own", /const \{ effectiveLevelOf \} = await import\("\.\.\/rewards\.mjs"\);/.test(wf));
ok("E3 what is recorded against the control levels is unchanged: the ceiling", /return recordControlled\(actor, \{\n    target: selected\?\.actor \?\? null,\n    token: selected,\n    level,\n    name: `\$\{spellName\} \(up to EL \$\{level\}\)`,\n    source: "conjured"/.test(wf));
ok("E4 the old wording is gone", !/conjures a level \$\{level\} creature/.test(wf) && !/\(level \$\{level\}\)`/.test(wf));
ok("E4b a creature above the ceiling is still recorded, with a warning that outlasts the prompt", /const fit = selected\?\.actor \? conjuredFit\(effectiveLevelOf\(selected\.actor\.system\), level\) : null;/.test(wf) && /if \(!take\) return null;[\s\S]{0,220}if \(fit && !fit\.fits\) \{\n    ui\.notifications\.warn\(`\$\{selected\.name\} is Effective Level \$\{fit\.effectiveLevel\}: \$\{fit\.over\} more than \$\{spellName\} may conjure \(Effective Level \$\{fit\.ceiling\}\)\.`\);\n  \}\n\n  return recordControlled\(/.test(wf));
const cast = read("module", "magic", "cast-workflow.mjs");
ok("E5 the cast still prints the line and offers the record", /const conjuredNote = conjuredCreatureNote\(warpMods, casterLevel\);/.test(cast) && /await offerConjuredControl\(actor, conjured\.level, spell\.name\);/.test(cast));

/* ---- Z ------------------------------------------------------------------ */
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.6 or later, in both files", atLeast(system.version, "3.721.6") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-6: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-6: OK — ${checks} checks.\n`);
