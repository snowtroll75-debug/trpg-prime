#!/usr/bin/env node
/**
 * verify-fixes-3721-18 — the GM moves freely, asked (R-0071; Graham,
 * 5 December 2026: "The GM should always be able to freely move an icon",
 * and "Ask each time").
 *   A  who is asked, and about what (pure)
 *   B  the catching gate: a refusal asks instead of warning; anything else is said as before
 *   C  the movement hook: the GM's own move runs the rules once, caught; "Move anyway" goes through
 *   D  stasis asks the GM too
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

/* ---- A. who is asked ------------------------------------------------------ */
const gm = { isGM: true }, player = { isGM: false };
ok("A1 the GM's own drag or keyboard move is asked about; a player's, the system's own writes, a teleport, never", G.gmMayBeAsked(gm, "dragging") && G.gmMayBeAsked(gm, "keyboard") && !G.gmMayBeAsked(player, "dragging") && !G.gmMayBeAsked(gm, "api") && !G.gmMayBeAsked(gm, "") && !G.gmMayBeAsked(null, "dragging"));
ok("A2 the method read from an update's options, as Foundry V14 passes it", G.updateMoveMethod({ movement: { t1: { method: "dragging" } } }, "t1") === "dragging" && G.updateMoveMethod({ movement: { t2: { method: "dragging" } } }, "t1") === "" && G.updateMoveMethod({}, "t1") === "" && G.updateMoveMethod(undefined, "t1") === "");
ok("A3 the move made again goes where the refused one was going", JSON.stringify(G.moveDestination({ x: 900, y: 700, elevation: 0, width: 1, height: 1, intermediate: true, cost: 5 })) === JSON.stringify({ x: 900, y: 700, elevation: 0, width: 1, height: 1 }) && G.moveDestination(null) === null && G.moveDestination({ x: "a", y: 1 }) === null);
ok("A4 the GM is told why, and what Move anyway does", G.moveAnywayText("Knight", "Knight: Ironwall Stance forbids it.") === "Knight: Ironwall Stance forbids it. As GM you may move Knight anyway: it is placed there, with no AP charged and no reaction offered." && /^As GM you may move This token anyway/.test(G.moveAnywayText("", "")));
ok("A5 nothing is a GM placement unless Move anyway is moving it", G.gmMoveOverridden({ id: "t1" }) === false && G.gmMoveOverridden(null) === false);

/* ---- B. the catching gate ------------------------------------------------- */
const said = [];
const realWarn = (m) => { said.push(m); };
globalThis.ui = { notifications: { warn: realWarn } };
let asked = null;
const refused = G.gmAskingGate(() => { globalThis.ui.notifications.warn("Knight: Ironwall Stance forbids it."); return false; }, (r) => { asked = r; });
ok("B1 a refusal asks the GM with its reason, and is not also warned", refused === false && asked === "Knight: Ironwall Stance forbids it." && said.length === 0 && globalThis.ui.notifications.warn === realWarn);
asked = null;
const allowed = G.gmAskingGate(() => { globalThis.ui.notifications.warn("noted"); return true; }, (r) => { asked = r; });
ok("B2 an allowed move asks nothing and says what it would have said", allowed === true && asked === null && said.length === 1 && said[0] === "noted");
said.length = 0;
const silent = G.gmAskingGate(() => false, (r) => { asked = r; });
ok("B3 a silent refusal (no reason) asks nothing", silent === false && asked === null && said.length === 0);
let threw = false;
try { G.gmAskingGate(() => { throw new Error("x"); }, () => {}); } catch { threw = true; }
ok("B4 the warning is given back even when the rules throw", threw && globalThis.ui.notifications.warn === realWarn);
delete globalThis.ui;

/* ---- C. the movement hook ------------------------------------------------- */
const mw = read("module", "combat", "movement-workflow.mjs");
ok("C1 straight after the paused check, before any rule: Move anyway goes through, the GM's own move runs the rules once, caught", /  if \(movePausedForUser\(globalThis\.game\)\) return true;\n(?:  \/\/[^\n]*\n)+  if \(gmMoveOverridden\(tokenDocument\)\) return true;\n  if \(!GM_GATE\.inside && gmMayBeAsked\(globalThis\.game\?\.user, movement\?\.method\)\) \{\n    GM_GATE\.inside = true;\n    try \{\n      return gmAskingGate\(\(\) => onPreMoveToken\(tokenDocument, movement\),\n        \(reason\) => \{ void askGmToMoveAnyway\(tokenDocument, movement\?\.destination, reason\); \}\);\n    \} finally \{\n      GM_GATE\.inside = false;\n    \}\n  \}\n/.test(mw));
ok("C2 every rule after it, the space rules first", mw.indexOf("if (gmMoveOverridden(tokenDocument)) return true;") < mw.indexOf("const space = spaceRules(tokenDocument, movement);") && mw.indexOf("const space = spaceRules(tokenDocument, movement);") > 0 && /const GM_GATE = \{ inside: false \};/.test(mw) && /import \{ askGmToMoveAnyway, gmAskingGate, gmMayBeAsked, gmMoveOverridden \} from "\.\/gm-move\.mjs";/.test(mw));
const gmSrc = read("module", "combat", "gm-move.mjs");
ok("C3 Move anyway moves it again to the same place, as a GM placement for that move only", /OVERRIDDEN\.add\(id\);\n    try \{\n      await tokenDocument\.move\(\[point\], \{ method: "api", constrainOptions: \{ ignoreWalls: true, ignoreCost: true \} \}\);\n    \} finally \{\n      OVERRIDDEN\.delete\(id\);\n    \}/.test(gmSrc) && /if \(!yes\) return false;/.test(gmSrc) && /if \(!id \|\| !point \|\| ASKING\.has\(id\)\) return false;/.test(gmSrc));

/* ---- D. stasis ------------------------------------------------------------ */
const st = read("module", "magic", "stasis-workflow.mjs");
ok("D1 stasis lets Move anyway through and asks the GM about their own drag; others refused as before", /if \(!stasisOn\(doc\?\.actor\)\) return true;\n(?:    \/\/[^\n]*\n)+    if \(gmMoveOverridden\(doc\)\) return true;\n    if \(gmMayBeAsked\(globalThis\.game\?\.user, updateMoveMethod\(options, doc\.id\)\)\) \{\n      void askGmToMoveAnyway\(doc, /.test(st) && /    ui\.notifications\.warn\(`\$\{doc\.name\} is in stasis and cannot be moved\.`\);\n    return false;\n  \}\);/.test(st));

/* ---- R / Z ---------------------------------------------------------------- */
ok("R1 the API reference says it", /## Added in 3\.721\.18/.test(read("TRG_CORE_API_REFERENCE.md")));
ok("R2 the repair log records R-0071", /## R-0071/.test(read("TRG_PRIME_REPAIR_LOG.md")));
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.18 or later, in both files", atLeast(system.version, "3.721.18") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-18: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-18: OK — ${checks} checks.\n`);
