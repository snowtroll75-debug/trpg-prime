#!/usr/bin/env node
/**
 * verify-baked-traits — 3.721.95 (R-0157): the stored Creature Traits line no
 * longer gains a copy of what effects grant every time the sheet is saved.
 *
 * Graham, 23 December 2026: "why Vesperyn 51 times?" The Pillars of Faith
 * feat Vesperyn adds ", Vesperyn" to `system.details.traits` by effect; the
 * sheet's box showed the derived line and saved it on every change. The fault
 * 3.666.4 fixed for the three defence lists, on the line it left out.
 *
 *   A  the pure rules, on the traits line
 *   B  the derived line is de-duplicated
 *   C  the sheet's box shows and saves the STORED line, and lists what
 *      effects add under it
 *   D  a migration pass cleans the stored lines copies were baked into,
 *      gated where the stamp reaches it
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
function ok(label, condition, detail = "") { checks += 1; if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ""}`); }
function equal(label, actual, expected) { ok(label, JSON.stringify(actual) === JSON.stringify(expected), `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`); }
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");
const mod = (...p) => import(new URL(`../module/${p.join("/")}`, import.meta.url));

const dl = await mod("defence-lists.mjs");
const fifty = Array.from({ length: 50 }, () => "Vesperyn").join(", ");

/* A — the pure rules */
equal("A1 an effect change on the traits line adds its entries",
  [dl.traitEntriesAddedBy({ key: "system.details.traits", value: ", Vesperyn" }),
    dl.traitEntriesAddedBy({ key: "system.details.traits", value: ", orc, half-orc" })],
  [["Vesperyn"], ["orc", "half-orc"]]);
equal("A2 a change on any other field adds none",
  [dl.traitEntriesAddedBy({ key: "system.combat.immunities", value: ", disease" }),
    dl.traitEntriesAddedBy({ key: "system.details.grantedTraits", value: "beast" }), dl.traitEntriesAddedBy(null)],
  [[], [], []]);
equal("A3 VALMORIUS: fifty baked copies of a trait his feat still grants clean to nothing",
  dl.bakedDefenceList(fifty, ["Vesperyn"]), "");
equal("A4 a baked line keeps what was typed that no effect grants",
  dl.bakedDefenceList(`Evil, ${fifty}`, ["vesperyn"]), "Evil");
equal("A5 a line with no repeat is the GM's typing and is left alone, even matching an effect",
  dl.bakedDefenceList("Vesperyn, Evil", ["Vesperyn"]), null);
equal("A6 the derived line, fifty stored and one granted, reads the trait once",
  dl.tidyDefenceList(`${fifty}, Vesperyn`), "Vesperyn");
equal("A7 what effects add is the derived traits the stored line does not hold",
  dl.grantedDefenceEntries("Evil, Vesperyn, Unliving", "evil"), ["Vesperyn", "Unliving"]);

/* B — the derived line */
const actor = read("module", "documents", "actor.mjs");
ok("B1 the derived traits line is tidied by the de-duplicating rule",
  /if \(system\.details && typeof system\.details\.traits === "string"\) \{\s*system\.details\.traits = tidyDefenceList\(system\.details\.traits\);/.test(actor));

/* C — the sheet */
const sheet = read("module", "sheets", "actor-sheet.mjs");
const hbs = read("templates", "actor", "actor-sheet.hbs");
ok("C1 the sheet reads the STORED traits line, not the derived one",
  /const storedTraits = actor\._source\?\.system\?\.details\?\.traits;\s*context\.traitsStored = tidyDefenceList\(storedTraits\);/.test(sheet));
ok("C2 what effects add to it is worked out",
  /context\.traitsGranted = grantedDefenceEntries\(system\.details\?\.traits, storedTraits\)\.join\(", "\);/.test(sheet));
ok("C3 THE COMPOUNDING: the Creature Traits box is filled from the stored line",
  /name="system\.details\.traits"\s*value="\{\{traitsStored\}\}"/.test(hbs) && !/value="\{\{system\.details\.traits\}\}"/.test(hbs));
ok("C4 what effects add is listed under the box",
  /\{\{#if traitsGranted\}\}\s*<p class="hint trg-defence-granted"[^>]*>Also from effects: \{\{traitsGranted\}\}<\/p>/.test(hbs));

/* D — the migration */
const mig = read("module", "migration.mjs");
ok("D1 the pass reads each actor's stored line and every effect that still applies",
  /const stored = actor\?\._source\?\.system\?\.details\?\.traits;/.test(mig)
  && /\.filter\(\(e\) => !e\?\.disabled\)\s*\.flatMap\(\(e\) => Array\.from\(e\?\.changes \?\? \[\]\)\.flatMap\(\(c\) => traitEntriesAddedBy\(c\)\)\);/.test(mig));
ok("D2 it writes only a baked line, and only when cleaning changes it",
  /const cleaned = bakedDefenceList\(stored, granted\);\s*if \(cleaned === null \|\| cleaned === stored\) continue;/.test(mig));
ok("D3 it is run, gated at 3.721.95, over world actors and unlinked tokens, and reported",
  /runIf\("3\.721\.95", "feat, race and ability traits baked into the stored Creature Traits line",\s*\(\) => migrateBakedTraits\(actors, tokenActors\)\)\)/.test(mig)
  && /result\.bakedTraits = bakedTraits;/.test(mig)
  && /if \(result\.bakedTraits\?\.length\) \{/.test(mig));
ok("D4 the stamp reaches the pass", (() => {
  const m = /export const TRG_SCHEMA_VERSION = "([\d.]+)";/.exec(mig);
  if (!m) return false;
  const [a, b, c] = m[1].split(".").map(Number);
  return a > 3 || (a === 3 && (b > 721 || (b === 721 && c >= 95)));
})());
ok("D5 the pass is internal: not exported", /\nasync function migrateBakedTraits\(/.test(mig));

const EXPECTED = 18;
equal("Z the suite ran every check it is meant to", checks + 1, EXPECTED);
if (failures.length) { console.log(`verify-baked-traits: ${checks} checks — ${failures.length} FAILED\n`); for (const x of failures) console.log(`  ✗ ${x}`); process.exitCode = 1; }
else console.log(`verify-baked-traits: ${checks} checks — all green.`);
