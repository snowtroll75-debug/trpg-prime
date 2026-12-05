#!/usr/bin/env node
/**
 * verify-fixes-3721-19 — found in the live test of 3.721.18 (R-0072):
 *   A  the method of a move is read where Foundry V14 puts it (`options._movement`)
 *   B  stasis is refused in the move gate, before anything is charged (and so asked of the GM)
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
const G = await load("module", "combat", "gm-move.mjs");

// As Foundry V14 passed them live (5 December 2026): a `move` call's method is in `_movement` and at the top, not in `movement`.
const live = { method: "dragging", movement: { t1: { waypoints: [{ x: 1300, y: 600 }] } }, _movement: { t1: { method: "dragging" } } };
ok("A1 the method as Foundry passed it live is found", G.updateMoveMethod(live, "t1") === "dragging");
ok("A2 the resolved method wins over the others; each is read when the ones before are absent", G.updateMoveMethod({ _movement: { t1: { method: "api" } }, movement: { t1: { method: "dragging" } }, method: "dragging" }, "t1") === "api" && G.updateMoveMethod({ movement: { t1: { method: "keyboard" } }, method: "dragging" }, "t1") === "keyboard" && G.updateMoveMethod({ method: "dragging" }, "t1") === "dragging" && G.updateMoveMethod({}, "t1") === "" && G.updateMoveMethod({ _movement: { t2: { method: "dragging" } } }, "t1") === "");
const S = await load("module", "magic", "stasis.mjs");
ok("A3 the stasis the gate reads is the core's own", S.stasisEffectOf([{ flags: { "trg-prime": { stasis: { rounds: 1 } } } }]) !== null && S.stasisEffectOf([]) === null);

const mw = read("module", "combat", "movement-workflow.mjs");
ok("B1 in stasis, refused straight after the GM's question and before the space rules (so before anything is charged)", /      GM_GATE\.inside = false;\n    \}\n  \}\n(?:  \/\/[^\n]*\n)+  if \(stasisEffectOf\(tokenDocument\?\.actor\?\.effects\)\) \{\n    ui\.notifications\.warn\(`\$\{tokenDocument\.name\} is in stasis and cannot be moved\.`\);\n    return false;\n  \}\n/.test(mw) && mw.indexOf("if (stasisEffectOf(tokenDocument?.actor?.effects))") < mw.indexOf("const space = spaceRules(tokenDocument, movement);") && mw.indexOf("if (stasisEffectOf(tokenDocument?.actor?.effects))") < mw.indexOf("if (!chargeable(tokenDocument, movement))") && /import \{ stasisEffectOf \} from "\.\.\/magic\/stasis\.mjs";/.test(mw));
ok("B2 Move anyway still goes through (it is let through above the stasis)", mw.indexOf("if (gmMoveOverridden(tokenDocument)) return true;") < mw.indexOf("if (stasisEffectOf(tokenDocument?.actor?.effects))"));
const st = read("module", "magic", "stasis-workflow.mjs");
ok("B3 stasis's own refusal stays as a backstop", /    ui\.notifications\.warn\(`\$\{doc\.name\} is in stasis and cannot be moved\.`\);\n    return false;\n  \}\);/.test(st));

ok("R1 the repair log records R-0072", /## R-0072/.test(read("TRG_PRIME_REPAIR_LOG.md")));
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.19 or later, in both files", atLeast(system.version, "3.721.19") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-19: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-19: OK — ${checks} checks.\n`);
