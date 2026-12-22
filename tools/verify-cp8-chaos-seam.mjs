#!/usr/bin/env node
/**
 * verify-cp8-chaos-seam — a seam for Codex Chapter 28 Chaos Results (CP-8, R-0154).
 * Graham, 22 December 2026: "Yes make the core change please."
 * TRG Prime Codex 3.16, Chapter 28 (optional rules): a skill check or save that
 * is Chaos "is a Success"; and after an attack's unmodified 1, "If [the Fumble
 * Check's] unmodified die shows 1, resolve Chaos instead of a confirmed Fumble."
 * Only while a module has registered the rules and says they are in force.
 *
 * A drives the registry. B and C read the source: the check and the Strike need
 * a running Foundry, and were driven live (see the Codex module's test report).
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };

/* A — the registry, driven */
{
  const api = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "module-api.mjs")).href);
  const quiet = console.warn; console.warn = () => {};
  try {
    ok("A1 nothing registered: the rules are not in force", api.chaosRulesActive() === false);
    ok("A2 a registration needs an active() function", api.registerChaosRules("cp8-bad", {}, null) === false && api.registerChaosRules("cp8-bad", { active: true }, null) === false && api.chaosRulesActive() === false);
    let on = false;
    ok("A3 a module registers", api.registerChaosRules("cp8-a", { active: () => on }, null) === true);
    ok("A4 …and is asked each time: off while its setting is off", api.chaosRulesActive() === false);
    on = true;
    ok("A5 …on while it is on", api.chaosRulesActive() === true);
    on = "yes";
    ok("A6 only a true answer counts", api.chaosRulesActive() === false);
    on = false;
    api.registerChaosRules("cp8-throws", { active: () => { throw new Error("a module's fault"); } }, null);
    ok("A7 a module whose answer throws reads as off, and does not stop the check", api.chaosRulesActive() === false);
    api.registerChaosRules("cp8-b", { active: () => true }, null);
    ok("A8 any one module in force is enough", api.chaosRulesActive() === true);
  } finally { console.warn = quiet; }
  const wf = read("module", "module-api-workflow.mjs");
  ok("A9 published on game.trgPrime.modules", /\bregisterChaosRules,/.test(wf) && /\n\s*registerChaosRules: \(key, spec, moduleId\) => registerChaosRules\(key, spec, moduleId\),/.test(wf));
}

/* B — a skill check or save that is Chaos is a Success */
{
  const src = read("module", "dice", "check.mjs");
  const start = src.indexOf("  async #chaosIsSuccess() {");
  const body = src.slice(start, src.indexOf("\n  }\n", start));
  ok("B1 the rule is found", start > 0 && body.length > 300);
  ok("B2 only a check flagged Chaos, with no automatic result of its own, not flat, and not opted out", /if \(!args\?\.chaos \|\| args\.auto \|\| this\.flat \|\| this\.chaosSuccess === false\) return;/.test(body));
  ok("B3 only skill checks and saves (spells, Initiative and the rest keep their own Chaos)", /if \(!\["skill", "save"\]\.includes\(this\.type\)\) return;/.test(body));
  ok("B4 only while a module's rules are in force", /const \{ chaosRulesActive \} = await import\("\.\.\/module-api\.mjs"\);\s*if \(!chaosRulesActive\(\)\) return;/.test(body));
  ok("B5 the result is a Success, and the card says so once", /args\.auto = "success";\s*this\.#sayOnce\(said\);/.test(body) && /const said = "Chaos \(Codex Chapter 28\): the result is a Success, whatever the total\.";/.test(body));
  ok("B6 a reroll's earlier line does not outlive it", /if \(\(this\.extraDetailLines \?\? \[\]\)\.includes\(said\)\) this\.extraDetailLines = this\.extraDetailLines\.filter\(\(text\) => text !== said\);/.test(body) && body.indexOf("filter((text) => text !== said)") < body.indexOf("if (!args?.chaos"));
  const asked = [...src.matchAll(/await this\.#chaosIsSuccess\(\);\s*this\.outcome = this\.#conditionForced\(applyDegreeShift\(buildOutcome\(\{/g)].length;
  ok("B7 asked before the outcome is built, in the roll and in the reroll in place", asked === 2, `found ${asked}`);
  ok("B8 the reroll reads the difficulty's own automatic result afresh", /auto: DIFFICULTY_BY_KEY\[this\.difficulty\]\?\.auto \?\? null\s*\};\s*await this\.#chaosIsSuccess\(\);/.test(src));
  ok("B9 a caller may opt out", /this\.chaosSuccess = config\.chaosSuccess;/.test(src));
  ok("B10 the resolved check says it was Chaos", /Hooks\?\.callAll\?\.\("trgPrimeCheckResolved", \{[^}]*chaos: Boolean\(check\.outcome\.chaos\)\s*\}\);/.test(src));
}

/* C — an unmodified 1, then a 1 on the Fumble Check: Chaos, not a fumble */
{
  const aw = read("module", "combat", "attack-workflow.mjs");
  const start = aw.indexOf("async function confirmAttackFumble(");
  const body = aw.slice(start, aw.indexOf("\nasync function fumbleTableAfterConfirmation(", start));
  ok("C1 the Fumble Check is found, and is told the attack's die and how it was made", start > 0 && /^async function confirmAttackFumble\(actor, weapon, \{ dcHalved = false, weaponData = null, attackFace = 0, melee = true, thrown = false \} = \{\}\) \{/.test(body));
  ok("C2 Chaos only when the attack showed a 1, the Fumble Check shows a 1, and the rules are in force", /if \(check && attackFace === 1 && Number\(check\.dice\?\.unmodified\) === 1 && chaosRulesActive\(\)\) \{/.test(body));
  ok("C3 it says so, tells modules, and leaves as an averted fumble: no table", /await postCard\(actor, "Chaos", \[[\s\S]{0,220}\]\);\s*Hooks\.callAll\("trgPrimeAttackChaos", \{ attacker: actor, weapon, trigger: "fumble-check", melee: Boolean\(melee\), thrown: Boolean\(thrown\) \}\);\s*return false;\s*\}/.test(body));
  ok("C4 decided before a passed Fumble Check is read (a 1 is never a pass), and after Vicious's automatic fumble", body.indexOf("chaosRulesActive()") > body.indexOf("const check = starved ? null : await TRGCheck.roll({") && body.indexOf("chaosRulesActive()") < body.indexOf("if (check?.outcome?.degree?.success) {"));
  ok("C5 the Strike passes them at the end", /rollFumbleCheck\(actor, weapon, \{ dcHalved: outcome\.fumbleDcHalved, weaponData, thrown: thrownAttack, confirmed: fumbleConfirmedEarly, attackFace: Math\.floor\(Number\(check\?\.dice\?\.unmodified \?\? 0\) \|\| 0\), melee: !isRanged \}\);/.test(aw));
  ok("C6 …and at the early confirmation", /confirmAttackFumble\(actor, weapon, \{ dcHalved, weaponData, attackFace: face, melee: !isRanged, thrown: thrownAttack \}\);/.test(aw));
  ok("C7 …and the exported check hands them on", /export async function rollFumbleCheck\(actor, weapon, \{ dcHalved = false, weaponData = null, thrown = false, confirmed = null, attackFace = 0, melee = true \} = \{\}\) \{/.test(aw) && /confirmAttackFumble\(actor, weapon, \{ dcHalved, weaponData, attackFace, melee, thrown \}\)\)\) return null;/.test(aw));
  ok("C8 the resolved Strike carries its unmodified die", /Hooks\.callAll\("trgPrimeStrikeResolved", \{[\s\S]{0,700}?unmodified: Math\.floor\(Number\(check\?\.dice\?\.unmodified \?\? 0\) \|\| 0\),/.test(aw));
  ok("C9 the rules are asked of the module API", /import \{ nonCreatureToken, chaosRulesActive \} from "\.\.\/module-api\.mjs";/.test(aw));
}

/* Z — the record */
{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z0 3.721.92 or later, in both places", v(sys.version) >= v("3.721.92") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
}
ok("Z1 changelog, notes, repair log and API reference", /## 3\.721\.92/.test(read("CHANGELOG.md")) && /R-0154/.test(read("Reports", "release-notes-3.721.92.md")) && /## R-0154/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /registerChaosRules/.test(read("TRG_CORE_API_REFERENCE.md")) && /trgPrimeAttackChaos/.test(read("TRG_CORE_API_REFERENCE.md")));

if (failures.length) { console.log(`verify-cp8-chaos-seam: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-cp8-chaos-seam: ${checks} checks — all green.`);
