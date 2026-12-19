#!/usr/bin/env node
/**
 * verify-fixes-3721-91 — Hunt Prey chooses its prey from a list (R-0153).
 * Graham, 19 December 2026: "a target can instead be selected from the target
 * drop down the same way Death Mark is implemented."
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const wf = read("module", "feats-workflow.mjs");
const start = wf.indexOf('"hunt prey": {');
const block = wf.slice(start, wf.indexOf('"hunter\'s method"', start) > 0 ? wf.indexOf('"hunter\'s method"', start) : start + 6000);

ok("A1 the Hunt Prey handler is found", start > 0 && block.length > 500);
ok("A2 one target set is the prey", /let targetToken = game\.user\?\.targets\?\.size === 1 \? game\.user\.targets\.first\(\) : null;/.test(block));
ok("A3 otherwise the core's target picker asks", /if \(!targetToken\) \{\s*const \{ promptTargetSelection \} = await import\("\.\/combat\/targeting\.mjs"\);\s*const chosen = await promptTargetSelection\(actor, \{/.test(block));
ok("A4 a cancelled choice stops", /if \(!chosen\) return;/.test(block));
ok("A5 more than one creature is refused", /if \(picked\.length > 1\) \{\s*ui\.notifications\.warn\("Hunt Prey: you designate a single creature as your prey — choose one\."\);\s*return;/.test(block));
ok("A6 the old stop is gone", !/target the creature first, then press Use/.test(block));
ok("A7 chosen before the trait check and the AP", block.indexOf("promptTargetSelection") < block.indexOf("traitGate(actor") && block.indexOf("traitGate(actor") < block.indexOf('spendActionPoints(actor, "1", "Hunt Prey")'));
ok("A8 the prey is still recorded from the chosen token", /tokenId: targetToken\.id,\s*actorId: targetToken\.actor\.id,/.test(block) && /await actor\.setFlag\(SYSTEM_ID, "huntedPrey", prey\);/.test(block));
ok("A9 Death Mark unchanged", /title: "Death Mark — Choose Your Mark"/.test(wf));

{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.91 or later, in both places", v(sys.version) >= v("3.721.91") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes (in Reports/) and repair log", /## 3\.721\.91/.test(read("CHANGELOG.md")) && /R-0153/.test(read("Reports", "release-notes-3.721.91.md")) && /## R-0153/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-91: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-91: ${checks} checks — all green.`);
