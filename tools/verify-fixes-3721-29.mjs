#!/usr/bin/env node
/**
 * verify-fixes-3721-29 — two things seen in the live test of Echoes of Steel's firearms from a
 * player's screen, approved by Graham on 8 December 2026 ("go with your recommendation on each"):
 *   R a module's forced save is rolled where the creature is owned (R-0083)
 *   W a save a reaction's card cannot name is a "saving throw", not a "Saving save" (R-0084)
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

const CM = await load("module", "dice", "check-modifiers.mjs");
const SR = await load("module", "magic", "save-reaction-spells.mjs");

/* R — a save is rolled where the creature is owned */
const theirs = { isOwner: false, system: {} };
const mine = { isOwner: true, system: {} };
const player = { isGM: false };
const gm = { isGM: true };
ok("R1 a save for a creature this user does not own is somebody else's to roll",
  CM.savesElsewhere({ type: "save", save: "reflex", actor: theirs }, player) === true && CM.savesElsewhere({ type: "Save", actor: theirs }, player) === true);
ok("R2 a save for the user's own creature is rolled here", CM.savesElsewhere({ type: "save", save: "reflex", actor: mine }, player) === false);
ok("R3 the GM answers for every creature: nothing is relayed from the GM's client",
  CM.savesElsewhere({ type: "save", actor: theirs }, gm) === false && CM.savesElsewhere({ type: "save", actor: mine }, gm) === false);
ok("R4 a skill check is the roller's own, whoever the creature is",
  CM.savesElsewhere({ type: "skill", subject: "athletics", actor: theirs }, player) === false && CM.savesElsewhere({ type: "flat", actor: theirs }, player) === false);
ok("R5 no creature, no user, or a creature that does not say who owns it: rolled here",
  CM.savesElsewhere({ type: "save" }, player) === false && CM.savesElsewhere({ type: "save", actor: null }, player) === false
  && CM.savesElsewhere(undefined, player) === false && CM.savesElsewhere({ type: "save", actor: { system: {} } }, player) === false
  && CM.savesElsewhere({ type: "save", actor: theirs }, null) === true);
ok("R6 the config the relay is handed carries the sheet's own modifiers",
  JSON.stringify(CM.withCheckModifiers({ type: "save", save: "Reflex", actor: { isOwner: false, system: { combat: { saves: { reflex: { checkModifiers: [{ label: "Dexterity", value: 4, type: "ability" }] } } } } } }).modifiers)
    === JSON.stringify([{ label: "Dexterity", value: 4, type: "ability" }]));

const wf = read("module", "module-api-workflow.mjs");
ok("R7 the companion helper relays such a save through rollSaveFor, and rolls everything else as it did",
  /rollCheck: async \(config\) => \{\s*const \{ withCheckModifiers \} = await import\("\.\/dice\/check-modifiers\.mjs"\);\s*const full = withCheckModifiers\(config\);\s*if \(savesElsewhere\(full, game\.user\)\) \{\s*const \{ rollSaveFor \} = await import\("\.\/combat\/target-relay-workflow\.mjs"\);\s*return rollSaveFor\(full\.actor, full\);\s*\}\s*return \(await import\("\.\/dice\/check\.mjs"\)\)\.TRGCheck\.roll\(full\);\s*\},/.test(wf)
  && /import \{ savesElsewhere \} from "\.\/dice\/check-modifiers\.mjs";/.test(wf));
const relay = read("module", "combat", "target-relay-workflow.mjs");
ok("R8 rollSaveFor still rolls here for an owner or the GM, asks the GM otherwise, and falls back with a warning",
  /export async function rollSaveFor\(target, params = \{\}\) \{\s*if \(!target \|\| !needsRelay\(target\) \|\| game\.user\?\.isGM\) return rollSaveHere\(target, params\);/.test(relay)
  && /const reply = await ask\(RELAY_ACTIONS\.SAVE, target, \{ params: plain \}\);\s*if \(reply\.ok && reply\.result\?\.outcome\) return reply\.result;/.test(relay)
  && /rolled here instead\./.test(relay));

/* W — the wording of a save a card cannot name */
ok("W1 a named save reads as its name; an unnamed one is a saving throw",
  SR.saveWording("reflex") === "Reflex save" && SR.saveWording("fortitude") === "Fortitude save" && SR.saveWording("Will") === "Will save"
  && SR.saveWording("") === "saving throw" && SR.saveWording(undefined) === "saving throw" && SR.saveWording(null) === "saving throw" && SR.saveWording("  ") === "saving throw");
const sw = read("module", "magic", "save-reaction-spells-workflow.mjs");
ok("W2 the four reaction cards take their wording from it, and none writes \"saving\" as a save's name",
  (sw.match(/const saveName = saveWording\(check\.subject\);/g) ?? []).length === 4 && !/check\.subject \|\| "saving"/.test(sw)
  && /must attempt a \$\{esc\(saveName\)\}\$\{against\}\.<\/p>/.test(sw) && (sw.match(/'s \$\{esc\(saveName\)\} is a <strong>/g) ?? []).length === 3
  && !/\$\{esc\(saveName\)\} save is a/.test(sw));
ok("W3 Unity's question names the save the same way", /must attempt a \$\{esc\(saveWording\(subject\)\)\}\$\{against\}\.<\/p>/.test(sw) && !/\$\{esc\(saveName\)\} save\$\{against\}/.test(sw));

/* D — the record */
const ref = read("TRG_CORE_API_REFERENCE.md");
ok("D1 the API reference says what rollCheck now does with another's save", /## Changed in 3\.721\.29/.test(ref) && /rollCheck/.test(ref.slice(ref.indexOf("## Changed in 3.721.29"))) && /rollSaveFor/.test(ref.slice(ref.indexOf("## Changed in 3.721.29"))));
const log = read("TRG_PRIME_REPAIR_LOG.md");
ok("D2 the repair log carries both entries", /## R-0083 /.test(log) && /## R-0084 /.test(log));
ok("D3 the release notes and the changelog say so", /R-0083/.test(read("Reports/release-notes-3.721.29.md")) && /R-0084/.test(read("Reports/release-notes-3.721.29.md")) && /## 3\.721\.29 — 8 December 2026/.test(read("CHANGELOG.md")));

const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.29 or later, in both files", atLeast(system.version, "3.721.29") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-29: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-29: OK — ${checks} checks.\n`);
