#!/usr/bin/env node
/**
 * verify-fixes-3721-35 — a caster-level step that REPLACES a spell's duration (R-0092).
 *
 * Graham, 10 December 2026: "The spell Guidance: the CL 4 option does not seem
 * to work (1 minute duration to use the bonus)." Guidance's CL 4 step ("increase
 * duration to 1 minute") and Tame's CL 5 step ("The duration becomes 10
 * minutes") were prose: shown, never applied.
 *
 *   C  the rule, pure: `durationText` on a step, `casterLevelSpellDuration`
 *   W  the cast hands the duration to the effects, unless a warp chose one
 *   P  the pack carries it, and owned copies are repaired, old value matched
 *   R  the record
 */
import fs from "node:fs";
import os from "node:os";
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
const strip = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/[^\n]*/g, "$1 ");

const cl = await load("module", "magic", "caster-level-mods.mjs");
const { parseSpellDuration } = await load("module", "magic", "effect-duration.mjs");
const { CL_DURATIONS } = await load("tools", "declare-caster-level-durations.mjs");

/* C — the rule */
const GUIDANCE = [{ threshold: 4, recurring: false, damageDice: "", saveDC: 0, attack: 0, text: "increase duration to 1 minute.", durationText: "1 minute" }];
const TAME = [{ threshold: 5, recurring: false, damageDice: "", saveDC: 0, attack: 0, text: "The duration becomes 10 minutes.", durationText: "10 minutes" }];
const PRINTED_G = "until the start of your next turn";
ok("C1 below the step, nothing changes", cl.applyCasterLevelMods(GUIDANCE, 3).durationText === "" && cl.casterLevelSpellDuration(PRINTED_G, cl.applyCasterLevelMods(GUIDANCE, 3)) === null);
ok("C2 at the step, Guidance lasts 1 minute", cl.casterLevelSpellDuration(PRINTED_G, cl.applyCasterLevelMods(GUIDANCE, 4)) === "1 minute");
ok("C3 and above it, still 1 minute (\"becomes\" is reached, not repeated)", cl.casterLevelSpellDuration(PRINTED_G, cl.applyCasterLevelMods(GUIDANCE, 20)) === "1 minute");
ok("C4 Tame: 1 minute below CL 5, 10 minutes from it",
  cl.casterLevelSpellDuration("1 minute", cl.applyCasterLevelMods(TAME, 4)) === null && cl.casterLevelSpellDuration("1 minute", cl.applyCasterLevelMods(TAME, 5)) === "10 minutes");
ok("C5 a recurring step that sets a duration still sets it once",
  cl.casterLevelSpellDuration("1 round", cl.applyCasterLevelMods([{ threshold: 4, recurring: true, durationText: "1 minute" }], 12)) === "1 minute");
ok("C6 the highest step reached wins, in the order printed",
  cl.casterLevelSpellDuration("1 round", cl.applyCasterLevelMods([{ threshold: 4, durationText: "1 minute" }, { threshold: 8, durationText: "10 minutes" }], 9)) === "10 minutes"
  && cl.casterLevelSpellDuration("1 round", cl.applyCasterLevelMods([{ threshold: 4, durationText: "1 minute" }, { threshold: 8, durationText: "10 minutes" }], 5)) === "1 minute");
ok("C7 lengthening (3.685.0) still works, alone and on a replaced duration",
  cl.casterLevelSpellDuration("1 hour", cl.applyCasterLevelMods([{ threshold: 4, recurring: true, duration: { amount: 1, unit: "hour" } }], 8)) === "3 hours"
  && cl.casterLevelSpellDuration("1 round", cl.applyCasterLevelMods([{ threshold: 1, durationText: "1 minute" }, { threshold: 1, duration: { amount: 2, unit: "minute" } }], 1)) === "3 minutes");
ok("C8 a spell with no step touching duration passes no override", cl.casterLevelSpellDuration("1 minute", cl.applyCasterLevelMods([{ threshold: 4, recurring: true, damageDice: "1d6" }], 8)) === null);
ok("C9 the card says so", cl.describeCasterLevelMods(cl.applyCasterLevelMods(GUIDANCE, 4)) === "duration 1 minute");
const minute = parseSpellDuration("1 minute");
const turn = parseSpellDuration(PRINTED_G);
ok("C10 and 1 minute is a clock of 60 seconds, not a turn boundary — which is what the held bonus reads",
  Boolean(turn?.untilTurnStart) && !minute?.untilTurnStart && JSON.stringify(minute).includes("60"), JSON.stringify(minute));

/* W — the cast */
const cw = strip(read("module", "magic", "cast-workflow.mjs"));
ok("W1 the cast hands the effects the duration the steps set, unless a warp chose one",
  /\.\.\.\(casterLevelSpellDuration\(spellData\.duration, clMods\) !== null && !String\(warpMods\?\.durationText \?\? ""\)\.trim\(\)\s*\? \{ durationOverride: casterLevelSpellDuration\(spellData\.duration, clMods\) \}\s*: \{\}\),/.test(cw));
ok("W2 it is the one effects call, which every save and no-save spell goes through", (cw.match(/await applySpellEffects\(actor, spell, \{/g) ?? []).length === 1);
const fx = strip(read("module", "magic", "spell-effects.mjs"));
ok("W3 the override becomes each row's duration, the held bonus's included",
  /const spellDurationSource = durationOverride \|\| warpedDurationText\(spell\.system\?\.duration, warpMods\);/.test(fx)
  && /const durationSource = effectDurationText\(effect, spellDurationSource\);\s*const parsedDuration = parseSpellDuration\(durationSource\);/.test(fx)
  && /case "heldBonus": \{[\s\S]{0,900}const timing = spellExpiryTiming\(parsedDuration\);/.test(fx));

/* P — the pack, and the copies already owned */
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vf372135-"));
  fs.cpSync(path.join(SYSTEM_ROOT, "packs", "spells"), tmp, { recursive: true });
  try { fs.rmSync(path.join(tmp, "LOCK")); } catch { /* none */ }
  const { ClassicLevel } = await import("classic-level");
  const db = new ClassicLevel(tmp, { valueEncoding: "json" });
  const found = {};
  for await (const [k, v] of db.iterator()) if (k.startsWith("!items!") && CL_DURATIONS[v.name]) found[v.name] = v.system;
  await db.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  for (const [name, fix] of Object.entries(CL_DURATIONS)) {
    const step = found[name]?.casterLevelMods?.[fix.index];
    ok(`P1 ${name}'s pack step carries its duration, beside its printed text`, step?.durationText === fix.durationText && step?.text === fix.text && step?.threshold === fix.threshold, JSON.stringify(step));
  }
  ok("P2 Guidance's printed duration is unchanged", found.Guidance?.duration === PRINTED_G);
  ok("P3 cast from the pack, Guidance at CL 4 lasts 1 minute and at CL 3 until the next turn",
    cl.casterLevelSpellDuration(found.Guidance?.duration, cl.applyCasterLevelMods(found.Guidance?.casterLevelMods, 4)) === "1 minute"
    && cl.casterLevelSpellDuration(found.Guidance?.duration, cl.applyCasterLevelMods(found.Guidance?.casterLevelMods, 3)) === null);
  ok("P4 and Tame at CL 5 lasts 10 minutes", cl.casterLevelSpellDuration(found.Tame?.duration, cl.applyCasterLevelMods(found.Tame?.casterLevelMods, 5)) === "10 minutes");
}
const { PACK_REPAIRS } = await load("module", "data", "pack-repairs.mjs");
for (const [name, fix] of Object.entries(CL_DURATIONS)) {
  const rep = PACK_REPAIRS.find((r) => r.pack === "spells" && r.name === name && r.field === "casterLevelMods" && r.since === "3.721.35");
  const want = { ...rep?.from?.[fix.index], durationText: fix.durationText };
  ok(`P5 ${name}: owned copies are repaired, old value matched (from the printed step, to the step with its duration)`,
    rep && rep.from?.[fix.index]?.text === fix.text && !("durationText" in (rep.from?.[fix.index] ?? {}))
    && JSON.stringify(rep.to?.[fix.index]) === JSON.stringify(want));
}
const mig = read("module", "migration.mjs");
ok("P6 the owned-copy pass and the schema are re-gated, so every world reads its copies again",
  /export const TRG_SCHEMA_VERSION = "3\.721\.(?:3[5-9]|[4-9]\d)";/.test(mig) /* 3.721.35 or later: raised again at 3.721.39 (R-0097) */ && /runIf\("3\.721\.35", "stale owned copies of repaired pack items"/.test(mig));

/* R — the record */
ok("R1 the repair log carries the entry", /## R-0092 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the release notes and the changelog say so", /R-0092/.test(read("Reports/release-notes-3.721.35.md")) && /## 3\.721\.35 — 10 December 2026/.test(read("CHANGELOG.md")));

const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.35 or later, in both files", atLeast(system.version, "3.721.35") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stdout.write(`verify-fixes-3721-35: ${failures.length} of ${checks} FAILED\n${failures.map((f) => `  ✗ ${f}`).join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-35: OK — ${checks} checks.\n`);
