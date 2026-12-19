#!/usr/bin/env node
/**
 * verify-fixes-3721-36 — the sheet's Rest & Daily Preparation button (R-0093).
 *
 * Graham, 10 December 2026: merge Natural Healing and PP Recovery into the
 * Daily Preparation button; ask how long the character rested; offer Daily
 * Preparation after 8 hours or more; prompt Healing Trance and Power Recovery
 * if applicable. His four rulings are in module/rest/sheet-rest.mjs.
 *
 *   S  the rules, pure
 *   W  the workflow: the party rest, one actor, then the preparation
 *   U  a preparation marks the rest it used
 *   B  the sheet: one button, the two old ones gone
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
const strip = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/[^\n]*/g, "$1 ");
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const sr = await load("module", "rest", "sheet-rest.mjs");

/* S — the rules */
const hurt = { hp: 10, maxHP: 40, maxPP: 20 };
ok("S1 trained in Meditation: both offered (hurt, with a PP pool)", same(sr.meditationRestOffers({ meditationRanks: 1, ...hurt }), { healingTrance: true, powerRecovery: true }));
ok("S2 untrained: neither", same(sr.meditationRestOffers({ meditationRanks: 0, ...hurt }), { healingTrance: false, powerRecovery: false }));
ok("S3 a feature that unlocks one untrained offers that one", same(sr.meditationRestOffers({ meditationRanks: 0, untrainedActions: ["PowerRecovery"], ...hurt }), { healingTrance: false, powerRecovery: true }));
ok("S4 Healing Trance only below full HP", sr.meditationRestOffers({ meditationRanks: 2, hp: 40, maxHP: 40, maxPP: 20 }).healingTrance === false);
ok("S5 Power Recovery only with a PP pool", sr.meditationRestOffers({ meditationRanks: 2, hp: 10, maxHP: 40, maxPP: 0 }).powerRecovery === false);
ok("S6 a full rest offers Daily Preparation, at the character's full-night length",
  sr.restOffersPreparation({ restedHours: 8, requiredHours: 8, activity: "sleeping" })
  && sr.restOffersPreparation({ restedHours: 9, requiredHours: 8, activity: "resting" })
  && sr.restOffersPreparation({ restedHours: 8, requiredHours: 4, activity: "sleeping" })
  && sr.restOffersPreparation({ restedHours: 4, requiredHours: 4, activity: "sleeping" }));
ok("S7 a short rest does not", !sr.restOffersPreparation({ restedHours: 7, requiredHours: 8, activity: "sleeping" }));
ok("S8 an Active stretch is not rest, however long", !sr.restOffersPreparation({ restedHours: 12, requiredHours: 8, activity: "active" }));
ok("S9 nothing recorded (a haunted night) offers nothing", !sr.restOffersPreparation({ restedHours: null, requiredHours: 8, activity: "sleeping" }));
ok("S10 a full rest on record, unused, offers Daily Preparation only",
  sr.unusedFullRest({ hours: 8, at: 0 }, 8) && sr.unusedFullRest({ hours: 4, at: 0 }, 4));
ok("S11b …nor an Active stretch, however long (a record with no activity is read as a rest)",
  !sr.unusedFullRest({ hours: 8, at: 0, activity: "active" }, 8) && sr.unusedFullRest({ hours: 8, at: 0, activity: "sleeping" }, 8) && sr.unusedFullRest({ hours: 8, at: 0 }, 8));
ok("S11 …not once a preparation has used it, not a short one, not none",
  !sr.unusedFullRest({ hours: 8, at: 0, prepared: true }, 8) && !sr.unusedFullRest({ hours: 6, at: 0 }, 8) && !sr.unusedFullRest(null, 8) && !sr.unusedFullRest({ at: 0 }, 8));
ok("S12 a preparation marks the record, and keeps the rest of it",
  same(sr.lastRestPrepared({ hours: 8, at: 122 }), { hours: 8, at: 122, prepared: true }) && sr.lastRestPrepared(null) === null);
const offered = { healingTrance: true, powerRecovery: true };
const opt = sr.sheetRestOptions({ hours: "8", activity: "resting", safeEnvironment: true, healingTrance: true, powerRecovery: true, sustaining: false, ate: true, drank: false }, offered);
ok("S13 the form reads into the rest's options", same(opt, { hours: 8, activity: "resting", safeEnvironment: true, attemptHealingTrance: true, attemptPowerRecovery: true, sustainingASpell: false, ate: true, drank: false }), JSON.stringify(opt));
ok("S14 an attempt not offered is never passed through",
  sr.sheetRestOptions({ hours: 8, activity: "sleeping", healingTrance: true, powerRecovery: true }, { healingTrance: false, powerRecovery: false }).attemptHealingTrance === false
  && sr.sheetRestOptions({ hours: 8, activity: "sleeping", healingTrance: true, powerRecovery: true }, { healingTrance: false, powerRecovery: false }).attemptPowerRecovery === false);
ok("S15 nor when Active", sr.sheetRestOptions({ hours: 8, activity: "active", healingTrance: true, powerRecovery: true }, offered).attemptPowerRecovery === false);
ok("S16 an unknown activity is Sleeping; hours are whole and not negative",
  sr.sheetRestOptions({ hours: "-3", activity: "dancing" }, offered).activity === "sleeping" && sr.sheetRestOptions({ hours: "7.9" }, offered).hours === 7
  && sr.sheetRestOptions({ hours: "-3" }, offered).hours === 0);

/* W — the workflow */
const rwRaw = read("module", "rest", "rest-workflow.mjs");
const rw = strip(rwRaw);
const fn = rw.slice(rw.indexOf("export async function openActorRest(actor) {"));
ok("W1 the button's workflow exists", fn.length > 100);
const onlyAt = fn.indexOf("if (unusedFullRest(lastRest, requiredHours)) {");
const restDialogAt = fn.indexOf('name="hours" value="${requiredHours}"');
const restAt = fn.indexOf("const [summary] = await performRest([{ actor, ...options }], { hours: options.hours, safeEnvironment: options.safeEnvironment });");
const offerAt = fn.indexOf("if (!restOffersPreparation({ restedHours: rested?.hours ?? null, requiredHours, activity: options.activity })) {");
ok("W2 'Daily Preparation only' is asked first, and only for an unused full rest", onlyAt > 0 && onlyAt < restDialogAt
  && /if \(choice === "prepare"\) \{\s*await performDailyPreparation\(actor\);\s*return \{ summary: null, prepared: true \};/.test(fn));
ok("W3 the hours default to the character's full-night length", restDialogAt > 0 && /const requiredHours = fullRestHours\(actor\);/.test(fn));
ok("W4 the activity is asked, Sleeping first", /<option value="sleeping" selected>[\s\S]*?<option value="resting">[\s\S]*?<option value="active">/.test(fn));
ok("W5 Healing Trance and Power Recovery appear only when offered",
  /offers\.healingTrance\s*\? `<div class="form-group"><label><input type="checkbox" name="healingTrance">/.test(fn)
  && /offers\.powerRecovery\s*\? `<div class="form-group"><label><input type="checkbox" name="powerRecovery">/.test(fn));
ok("W6 the offers are read from Meditation's ranks, HP, PP and any untrained unlock",
  /meditationRanks: Number\(actor\.system\?\.skills\?\.meditation\?\.ranks \?\? 0\),\s*untrainedActions,/.test(fn) && /flags\?\.\[SYSTEM_ID\]\?\.untrainedActions/.test(fn));
ok("W7 the rest is the party macro's own, for one actor", restAt > restDialogAt && /const options = sheetRestOptions\(form, offers\);/.test(fn));
ok("W8 Daily Preparation is offered only after a full rest, from the stamp the rest wrote",
  offerAt > restAt && /const rested = actor\.getFlag\?\.\(SYSTEM_ID, "lastRest"\) \?\? null;/.test(fn.slice(restAt, offerAt + 10)));
ok("W9 'yes' prepares; anything else leaves it", /if \(prepare !== "yes"\) return \{ summary, prepared: false \};\s*await performDailyPreparation\(actor\);\s*return \{ summary, prepared: true \};/.test(fn));
ok("W10 a rest under an hour is refused before anything happens", fn.indexOf("if (options.hours < 1) {") > 0 && fn.indexOf("if (options.hours < 1) {") < restAt);

/* U — the preparation marks the rest it used */
const uw = strip(read("module", "uses-workflow.mjs"));
const prep = uw.slice(uw.indexOf("export async function performDailyPreparation(actor) {"));
const markAt = prep.indexOf('const used = lastRestPrepared(actor.getFlag?.(SYSTEM_ID, "lastRest") ?? null);');
ok("U1 a preparation marks the rest it used", markAt > 0 && /if \(used\) await actor\.setFlag\(SYSTEM_ID, "lastRest", used\);/.test(prep));
ok("U2 …after the gate let it through and before the new-day hook", markAt > prep.indexOf("if (!gate.allowed) {") && markAt < prep.indexOf('Hooks.callAll("trgPrimeDailyPreparation", { actor });'));
ok("U3 the gate itself is unchanged: it still reads the rest's hours", /hoursRested: lastRest\?\.hours \?\? null,/.test(prep));
ok("U4 a new rest writes its record unused — `setFlag` merges, so leaving the mark out would keep the last night's",
  /await actor\.setFlag\(SYSTEM_ID, "lastRest", \{\s*hours: wholeHours,\s*at: Number\(globalThis\.game\?\.time\?\.worldTime \?\? 0\),\s*activity: String\(activity \?\? ""\),\s*prepared: false\s*\}\);/.test(rw));

/* B — the sheet */
const hbs = read("templates", "actor", "actor-sheet.hbs");
const sheet = strip(read("module", "sheets", "actor-sheet.mjs"));
ok("B1 the Natural Healing and PP Recovery buttons are gone", !/data-action="rollNaturalHealing"/.test(hbs) && !/data-action="rollPowerPointRecovery"/.test(hbs));
ok("B2 …and their handlers", !/rollNaturalHealing/.test(sheet) && !/rollPowerPointRecovery/.test(sheet));
ok("B3 the sun button opens the rest", /data-action="dailyPreparation" data-tooltip="Rest &amp; Daily Preparation:/.test(hbs)
  && /static async dailyPreparation\(\) \{\s*const \{ openActorRest \} = await import\("\.\.\/rest\/rest-workflow\.mjs"\);\s*return openActorRest\(this\.actor\);/.test(sheet));
ok("B4 the old dialogs are gone, so nothing else reaches the sheet's HP and PP by the old road",
  (() => {
    // Each file read for an absence must still be the file it was: a blank
    // one would pass a bare "not there" (verify-checks-read-source, B1).
    const dw = read("module", "combat", "dying-workflow.mjs");
    const cw = read("module", "magic", "cast-workflow.mjs");
    return /export async function promptSetSoulDrain\(actor\)/.test(dw) && !/export async function rollNaturalHealing/.test(dw)
      && /export async function rollDisbelieveIllusion\(actor\)/.test(cw) && !/export async function rollPowerPointRecovery/.test(cw);
  })());
ok("B5 the party Rest macro is unchanged", /export async function openRestDialog\(\{ candidates = null \} = \{\}\) \{/.test(rw) && /export async function performRest\(entries, shared\) \{/.test(rw));

/* R — the record */
ok("R1 the repair log carries the entry", /## R-0093 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the release notes and the changelog say so", /R-0093/.test(read("Reports/release-notes-3.721.36.md")) && /## 3\.721\.36 — 10 December 2026/.test(read("CHANGELOG.md")));
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.36 or later, in both files", atLeast(system.version, "3.721.36") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stdout.write(`verify-fixes-3721-36: ${failures.length} of ${checks} FAILED\n${failures.map((f) => `  ✗ ${f}`).join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-36: OK — ${checks} checks.\n`);
