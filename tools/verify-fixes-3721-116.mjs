#!/usr/bin/env node
/**
 * verify-fixes-3721-116 — R-0194: the Summary tab's Archetype field names the
 * character's archetype feats. Graham, 29 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const { archetypeNames } = await import("../module/archetype-progression.mjs");
const feat = (name, category, sort = 0, type = "feat") => ({ name, type, sort, system: { category } });

eq("A1 the archetype feats, in the sheet's order; no other feat, and not an archetype's ability", archetypeNames([feat("Priest", "Archetype", 20), feat("Power Attack", "Class"), feat("Arcanist", "Archetype", 10), feat("Turn Undead", "Archetype", 5, "ability")]), ["Arcanist", "Priest"]);
eq("A2 each once; none, none", [archetypeNames([feat("Medic", "Archetype"), feat("Medic", "Archetype", 3)]), archetypeNames([]), archetypeNames(undefined)], [["Medic"], [], []]);
const given = [feat("B", "Archetype", 2), feat("A", "Archetype", 1)];
archetypeNames(given);
eq("A3 the items handed in keep their order", given.map((i) => i.name), ["B", "A"]);
const hbs = read("templates", "actor", "actor-sheet.hbs");
ok("B1 read out where there are any, the box where there are none", /<span>Archetype<\/span>[\s\S]{0,400}?\{\{#if archetypes\}\}\s*<output class="archetype-names"[^>]*>\{\{archetypes\}\}<\/output>\s*\{\{else\}\}\s*<input\s*type="text"\s*name="system\.identity\.archetype"/.test(hbs));
ok("B2 the sheet hands it over", read("module", "sheets", "actor-sheet.mjs").includes('context.archetypes = archetypeNames(actor.items).join(", ");'));

{
  const v = (s) => String(s).split(".").reduce((n, x) => n * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.116 or later, in both places", v(sys.version) >= v("3.721.116") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0194/.test(read("Reports", "release-notes-3.721.116.md")) && /## R-0194/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.116/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-116: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-116: ${checks} checks — all green.`);
