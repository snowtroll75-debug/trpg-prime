#!/usr/bin/env node
/**
 * verify-fixes-3721-85 — every player character's token linked (R-0147).
 *
 *   A  creation: a character's prototype token is linked whatever the data says
 *   B  migration: existing characters linked; placed copies reported, not converted
 *   Z  records
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const actor = read("module", "documents", "actor.mjs");
const mig = read("module", "migration.mjs");

/* A */
{
  const pre = actor.slice(actor.indexOf("async _preCreate(data, options, user) {"), actor.indexOf("const update = { prototypeToken };"));
  ok("A1 linked after the incoming data is merged", /data\.prototypeToken \?\? \{\},\s*\{ inplace: false \}\s*\);[\s\S]*if \(isCharacter\) prototypeToken\.actorLink = true;/.test(pre));
}

/* B */
{
  const fn = mig.slice(mig.indexOf("async function migrateCharacterTokenLinks"), mig.indexOf("export async function migrateLevelXP"));
  ok("B1 only an unlinked character's prototype is linked", /if \(actor\?\.type !== "character" \|\| actor\.prototypeToken\?\.actorLink !== false\) continue;\s*await actor\.update\(\{ "prototypeToken\.actorLink": true \}\);/.test(fn));
  ok("B2 placed unlinked character tokens are listed, never updated", /if \(token\.actorLink\) continue;[\s\S]*if \(base\?\.type === "character"\) placed\.push\(/.test(fn) && !/token\.update\(/.test(fn));
  ok("B3 the pass runs at schema 3.721.85", /export const TRG_SCHEMA_VERSION = "3\.721\.(?:8[5-9]|9\d)";/ /* 3.721.85 or later: raised at 3.721.95 (R-0157) */.test(mig) && /runIf\("3\.721\.85", "every player character's token linked",\s*\(\) => migrateCharacterTokenLinks\(actors\)\)/.test(mig));
  ok("B4 …and its report names both lists", /result\.tokenLinks\?\.length/.test(mig) && /result\.unlinkedPlaced\?\.length/.test(mig));
}

/* Z */
{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.85 or later, in both places", v(sys.version) >= v("3.721.85") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.85/.test(read("CHANGELOG.md")) && /R-0147/.test(read("Reports/release-notes-3.721.85.md")) && /## R-0147/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-85: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-85: ${checks} checks — all green.`);
