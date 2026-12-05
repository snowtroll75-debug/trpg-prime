#!/usr/bin/env node
/**
 * verify-fixes-3721-17 — the declared mounted pool above a creature's own AP
 * maximum (R-0070), found in the live test of 3.721.16 with Echoes of Steel
 * 0.10.0: Ride Like the Wind's pool of 4, written to a rider and a mount of
 * 3 AP each, was clamped back to 3 when each actor was prepared.
 *   A  the allowance record and its reading (pure)
 *   B  the turn start's sync writes it with the value, on both halves
 *   C  the actor's clamp honours it, beside Time Stop's and the turn's grant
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

/* ---- A. the allowance ------------------------------------------------------ */
const MA = await load("module", "combat", "mounted-ap.mjs");
const when = { combatId: "c1", round: 2 };
ok("A1 a pool of 4 over a maximum of 3 allows 1; none when the pool is within it", MA.mountedApAllowanceRecord(4, 3, when).value === 1 && MA.mountedApAllowanceRecord(3, 3, when).value === 0 && MA.mountedApAllowanceRecord(2, 3, when).value === 0 && MA.mountedApAllowanceRecord(4, 3, when).combatId === "c1" && MA.mountedApAllowanceRecord(4, 3, when).round === 2);
ok("A2 read in its own combat and round only; nothing out of combat", MA.mountedApAllowanceNow({ combatId: "c1", round: 2, value: 1 }, when) === 1 && MA.mountedApAllowanceNow({ combatId: "c1", round: 1, value: 1 }, when) === 0 && MA.mountedApAllowanceNow({ combatId: "c2", round: 2, value: 1 }, when) === 0 && MA.mountedApAllowanceNow({ combatId: "c1", round: 2, value: 1 }, { combatId: null, round: null }) === 0 && MA.mountedApAllowanceNow(null, when) === 0);

/* ---- B. the sync ---------------------------------------------------------- */
const mw = read("module", "combat", "mounted-workflow.mjs");
ok("B1 recorded, at the turn start's declared pool, on each half against its own maximum", /if \(rule\) \{\n      update\[`flags\.\$\{SYSTEM_ID\}\.\$\{MOUNTED_AP_ALLOWANCE_FLAG\}`\] = mountedApAllowanceRecord\(\n        shared, who\.system\?\.resources\?\.ap\?\.max, \{ combatId: game\.combat\?\.id \?\? null, round: game\.combat\?\.round \?\? null \}\);/.test(mw) && /for \(const who of \[actor, partner\]\) \{\n    const update = \{\};/.test(mw));
ok("B2 in the same update as the value, so the clamp never sees one without the other", /update\["system\.resources\.ap\.value"\] = shared;/.test(mw) && /if \(Object\.keys\(update\)\.length\) await who\.update\(update\);/.test(mw) && !/await who\.update\(\{ "system\.resources\.ap\.value": shared \}\);/.test(mw));

/* ---- C. the clamp --------------------------------------------------------- */
const actor = read("module", "documents", "actor.mjs");
ok("C1 the actor's clamp lets the AP stand that far above the maximum", /\+ mountedApAllowanceNow\(this\.flags\?\.\["trg-prime"\]\?\.\[MOUNTED_AP_ALLOWANCE_FLAG\],\n          \{ combatId: globalThis\.game\?\.combat\?\.id \?\? null, round: globalThis\.game\?\.combat\?\.round \?\? null \}\),/.test(actor) && /import \{ MOUNTED_AP_ALLOWANCE_FLAG, mountedApAllowanceNow \} from "\.\.\/combat\/mounted-ap\.mjs";/.test(actor));
// THE CLAMP ITSELF, lifted out of actor.mjs as verify-ff30-sweep does (the
// document needs Foundry; the function does not).
const { clampResourceValue, resourcePercentage } = await load("module", "dice", "resolution.mjs");
const fnText = /export function prepareResourcePercentages\([\s\S]*?\n\}\n/.exec(actor)?.[0];
const RP = fnText ? new Function("clampResourceValue", "resourcePercentage", `${fnText.replace("export function", "function")}; return prepareResourcePercentages;`)(clampResourceValue, resourcePercentage) : null;
if (RP) {
  const sys = { resources: { ap: { value: 4, max: 3 } } };
  RP(sys, { apAllowance: MA.mountedApAllowanceNow({ combatId: "c1", round: 2, value: 1 }, when) });
  const sys2 = { resources: { ap: { value: 4, max: 3 } } };
  RP(sys2, { apAllowance: 0 });
  ok("C2 with the allowance the 4 stands; without it, 3", sys.resources.ap.value === 4 && sys2.resources.ap.value === 3, `${sys.resources.ap.value} / ${sys2.resources.ap.value}`);
} else {
  ok("C2 prepareResourcePercentages is exported and loadable", false);
}

/* ---- R. the record ------------------------------------------------------ */
const ref = read("TRG_CORE_API_REFERENCE.md");
ok("R1 the API reference says it", /## Added in 3\.721\.17/.test(ref) && ref.includes("mountedApAllowance"));
const log = read("TRG_PRIME_REPAIR_LOG.md");
ok("R2 the repair log records R-0070", /## R-0070/.test(log) && /3\.721\.17/.test(log));

/* ---- Z ------------------------------------------------------------------- */
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.17 or later, in both files", atLeast(system.version, "3.721.17") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-17: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-17: OK — ${checks} checks.\n`);
