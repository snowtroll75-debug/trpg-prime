#!/usr/bin/env node
/**
 * verify-fixes-3721-21 — two openings from Echoes of Steel 0.11.0's live test (R-0074; Graham, 5 December 2026):
 *   A  a check reaction registered `lateDC` is asked when the GM sets the DC after the roll
 *   B  a sustained spell that damage does not interrupt (Inspiring Tale)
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

/* A — the late DC */
const R = await load("module", "reactions", "reactions.mjs");
const critical = { degree: { key: "critical" }, total: 25, dc: 8 };
ok("A1 a skill check or a save whose degree succeeds or fails is told, marked late; its roll is not offered",
  same(R.lateReactionContext({ type: "skill", subject: "acrobatics", label: "Acrobatics Check" }, critical),
    { type: "skill", subject: "acrobatics", label: "Acrobatics Check", degree: "critical", succeeded: true, failed: false, total: 25, dc: 8, late: true })
  && R.lateReactionContext({ type: "save", subject: "will" }, { degree: { key: "fumble" }, total: 3, dc: 15 }).failed === true
  && R.lateReactionContext({ type: "SKILL" }, critical).type === "skill");
ok("A2 nothing is asked for an attack, a flat check, a Partial, or a card with no degree yet",
  R.lateReactionContext({ type: "attack" }, critical) === null && R.lateReactionContext({ type: "skill", flat: true }, critical) === null
  && R.lateReactionContext({ type: "skill" }, { degree: { key: "partial" } }) === null && R.lateReactionContext({ type: "skill" }, {}) === null
  && R.lateReactionContext(null, critical) === null);

const api = read("module", "module-api.mjs");
ok("A3 a reaction keeps `lateDC` only when it says so and has an `after`",
  /registry\.checkReactions\.set\(k, Object\.freeze\(\{ key: k, before, after, lateDC: Boolean\(after\) && spec\?\.lateDC === true( , partial: Boolean\(after\) && spec\?\.partial === true)? \}\)\);/.test(api.replace(", partial:", " , partial:"))); // re-scoped at 3.721.74 (R-0125): `partial` beside it

const rw = read("module", "reactions", "reactions-workflow.mjs");
const lateFn = rw.slice(rw.indexOf("export async function checkReactionsLate"), rw.indexOf("export async function checkReactionsAfter"));
ok("A4 only the reactions registered lateDC are asked, each told the late context with no check to reroll, and only a line is read",
  /const specs = registeredCheckReactions\(\)\.filter\(\(s\) => s\.after && s\.lateDC\);/.test(lateFn)
  && /const base = actor \? lateReactionContext\(card, outcome\) : null;/.test(lateFn)
  && /if \(!base \|\| !specs\.length\) return \{ asked: 0, lines \};/.test(lateFn)
  && /const ctx = \{ \.\.\.base, check: null, actor, exploded: false, traits: "", target: null, critical: null, token: await tokenOf\(actor\) \};/.test(lateFn)
  && /const out = await spec\.after\(ctx\);\n      if \(said\(out\)\) lines\.push\(said\(out\)\);/.test(lateFn)
  && !/reroll|applyExtraModifier|miss/.test(lateFn.replace(/\/\*\*[\s\S]*?\*\//, "")));
ok("A5 one reaction that throws does not stop the others", /\} catch \(error\) \{\n      console\.error\(`TRG Prime \| check reaction "\$\{spec\.key\}" \(after, late DC\)`, error\);\n    \}/.test(lateFn));
ok("A6 the roll-time asking is unchanged: every `after` reaction, late or not", /export async function checkReactionsAfter\(check, verdict = null\) \{\n  const specs = registeredCheckReactions\(\)\.filter\(\(s\) => s\.after\);/.test(rw));

const ci = read("module", "dice", "check-card-interactions.mjs");
const setDC = ci.slice(ci.indexOf("async function onSetDC"), ci.indexOf("/*\n * VITAL BEACON"));
ok("A7 the GM's Set DC asks once, only for a card rolled without a DC, after the card is redrawn",
  /const rolledWithoutDC = computeDC\(raw\) === null;\n  raw\.baseDC = late\.dc;/.test(setDC)
  && /const askLate = rolledWithoutDC && !raw\.lateReactionsAsked;\n  raw\.lateReactionsAsked = true;\n  await recomputeAndUpdate\(message, raw\);\n  if \(askLate\) await askLateCheckReactions\(raw\);/.test(setDC));
ok("A8 it is asked of the card's own creature, at the DC now set and the degree the card declares",
  /async function askLateCheckReactions\(raw\) \{\n  const actor = await cardActor\(raw\);\n  if \(!actor\) return;\n  const outcome = buildOutcome\(\{ dieTotal: raw\.dieTotal, modifiers: raw\.modifiers, dc: computeDC\(raw\), chaos: raw\.chaosArg, auto: raw\.autoArg \}\);/.test(setDC)
  && /const read = raw\.declaredDegree \? declaredAt\(outcome, raw\.declaredDegree\) : outcome;\n  const \{ checkReactionsLate \} = await import\("\.\.\/reactions\/reactions-workflow\.mjs"\);\n  const \{ lines \} = await checkReactionsLate\(raw, read, actor\);\n  if \(!lines\.length\) return;/.test(setDC));

/* B — a sustain damage does not interrupt */
const AS = await load("module", "magic", "active-spells.mjs");
ok("B1 damage threatens a sustained entry unless its casting said otherwise; never one that is not sustained",
  AS.interruptedByDamage({ sustained: true }) === true && AS.interruptedByDamage({ sustained: true, uninterrupted: false }) === true
  && AS.interruptedByDamage({ sustained: true, uninterrupted: true }) === false && AS.interruptedByDamage({ sustained: false }) === false
  && AS.interruptedByDamage({ sustained: true, uninterrupted: "yes" }) === true && AS.interruptedByDamage(null) === false);
{
  const stored = {};
  const actor = { getFlag: (s, k) => stored[k], setFlag: async (s, k, v) => { stored[k] = v; } };
  const made = await AS.registerActiveSpell(actor, { id: "a", name: "Tale", sustained: true, uninterrupted: true });
  const plain = await AS.registerActiveSpell(actor, { id: "b", name: "Bless", sustained: true });
  const entries = AS.getActiveSpells(actor);
  ok("B2 the entry records it, and an ordinary cast records that it does not", entries.find((e) => e.id === "a")?.uninterrupted === true && entries.find((e) => e.id === "b")?.uninterrupted === false, JSON.stringify([made, plain]).slice(0, 80));
}
const sw = read("module", "magic", "sustain-workflow.mjs");
ok("B3 both lists of threatened spells read it: the hurt creature's own, and those it sustains for others",
  /getActiveSpells\(actor\)\.filter\(\(entry\) => interruptedByDamage\(entry\) && !sustainerOf\(entry\)\);/.test(sw)
  && /getActiveSpells\(caster\)\.filter\(\(e\) => interruptedByDamage\(e\) && sustainerOf\(e\)\?\.uuid === uuid\);/.test(sw));
ok("B4 the entry takes it from the spell as cast" /* re-scoped at 3.721.74: or its Sustain only adds (R-0129) */, /concentrationDC: ritual \? dc : readDC,\n(        \/\/[^\n]*\n)+        uninterrupted: spell\.flags\?\.\[SYSTEM_ID\]\?\.sustainUninterrupted === true( \|\| sustainOnlyAdds\(spellData\))?,/.test(read("module", "magic", "cast-workflow.mjs")));
const apif = read("module", "module-api-workflow.mjs");
ok("B5 castInnateOnce marks the cast only when asked to",
  /castInnateOnce: async \(actor, spellData, \{ ability = "", tradition = "", allowance = 0, uninterrupted = false \} = \{\}\) => \{/.test(apif)
  && /if \(uninterrupted === true\) foundry\.utils\.setProperty\(data, `flags\.\$\{SYSTEM_ID\}\.sustainUninterrupted`, true\);/.test(apif));

ok("R1 the repair log records R-0074", /## R-0074/.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the API reference names each opening", ["lateDC: true", "ctx.late === true", "uninterrupted: true", "sustainUninterrupted"].every((w) => read("TRG_CORE_API_REFERENCE.md").includes(w)));
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.21 or later, in both files", atLeast(system.version, "3.721.21") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-21: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-21: OK — ${checks} checks.\n`);
