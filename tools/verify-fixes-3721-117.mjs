#!/usr/bin/env node
/**
 * verify-fixes-3721-117 — R-0195: the Summary and Combat tabs draw one set
 * of speeds, the resolved ones, each saying what made it. Graham, 29 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const { speedRows, resolveMovement } = await import("../module/combat/speed-pool.mjs");
const { effectiveLandSpeed } = await import("../module/encumbrance.mjs");

const pool = (base) => ({ base, item: 0, status: 0, circumstance: 0, other: 0, total: base, tooltip: `Base +${base}\nTotal +${base}` });
const rows = (movement, options = {}) => Object.fromEntries(speedRows(resolveMovement({ movement, landSpeed: effectiveLandSpeed, ...options })).map((r) => [r.key, r]));
const lines = (row) => row.tooltip.split("\n");

const armoured = rows({ land: pool(30), fly: pool(0) }, { armourPenalty: 5, encumbrancePenalty: 2 });
eq("A1 the total, its base, and every step", [armoured.land.total, armoured.land.base, armoured.land.changed, lines(armoured.land)], [20, 30, true, ["Base +30", "Armour -5", "Encumbrance -2", "Rounded down to 5 ft", "Total 20 ft"]]);
eq("A2 five rows in order, a speed it has not got said so", [speedRows(resolveMovement({ movement: { land: pool(30) }, landSpeed: effectiveLandSpeed })).map((r) => r.label), armoured.fly.tooltip, armoured.burrow.total], [["Land", "Fly", "Swim", "Climb", "Burrow"], "No fly speed", 0]);
const plain = rows({ land: pool(30) });
eq("A3 nothing done, nothing said", [plain.land.changed, lines(plain.land)], [false, ["Base +30", "Total 30 ft"]]);
eq("A4 a feat's half land speed; one that is better stays as it was", [lines(rows({ land: pool(30), climb: pool(0) }, { halfLandSpeeds: ["climb"] }).climb), lines(rows({ land: pool(30), climb: pool(40) }, { halfLandSpeeds: ["climb"] }).climb)], [["Half land speed 15", "Total 15 ft"], ["Base +40", "Total 40 ft"]]);
eq("A5 a granted speed", lines(rows({ land: pool(30), fly: pool(0) }, { grantedSpeeds: [{ key: "fly", feet: 20, orLand: true }] }).fly), ["Granted by a spell or ability 30", "Total 30 ft"]);
const form = rows({ land: pool(30), swim: pool(10) }, { setSpeeds: [{ key: "land", feet: 20 }, { key: "swim", feet: 40 }], halved: true });
eq("A6 a form's speeds, then halved", [lines(form.land), lines(form.swim)], [["This form's own speed 20", "Halved", "Total 10 ft"], ["This form's own speed 40", "Halved", "Total 20 ft"]]);
eq("A7 slowed to nothing is not 'no speed'", (() => { const r = rows({ land: pool(10) }, { armourPenalty: 10 }).land; return [r.total, r.base, r.tooltip.startsWith("No ")]; })(), [0, 10, false]);
ok("A8 an actor with no movement block does not break the sheet", speedRows(undefined).length === 5);

const hbs = read("templates", "actor", "actor-sheet.hbs");
const summary = hbs.slice(hbs.indexOf("summary-movement"), hbs.indexOf("Armour Check Penalty"));
const combatAt = hbs.indexOf("<h2>Defences & Movement</h2>");
const combat = hbs.slice(combatAt, hbs.indexOf("</article>", combatAt));
ok("B1 both tabs draw the same rows, and neither reads a speed's total itself", [summary, combat].every((t) => t.includes("{{#each speeds}}") && t.includes("{{total}} ft") && t.includes('data-tooltip="{{tooltip}}"')) && !/movement\.\w+\.total/.test(hbs));
const fold = summary.indexOf('<div class="magic-card-body"{{#unless speedsOpen}} hidden{{/unless}}>');
ok("B2 each base is typed in one place, on the Summary tab, behind the button", fold > 0 && ["land", "fly", "swim", "climb", "burrow"].every((k) => hbs.split(`name="system.combat.movement.${k}.base"`).length === 2 && summary.indexOf(`name="system.combat.movement.${k}.base"`) > fold));
ok("B3 the button opens it, for a player who may only look too", summary.includes('data-magic-card="movement"') && summary.includes('data-action="toggleMagicCard" data-player-ok'));
const sheet = read("module", "sheets", "actor-sheet.mjs");
ok("B4 the sheet hands the rows over, and remembers it is open", sheet.includes("context.speeds = speedRows(system.combat?.movement);") && sheet.includes('context.speedsOpen = this.#openMagicCards.has("movement");'));

{
  const v = (s) => String(s).split(".").reduce((n, x) => n * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.117 or later, in both places", v(sys.version) >= v("3.721.117") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0195/.test(read("Reports", "release-notes-3.721.117.md")) && /## R-0195/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.117/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-117: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-117: ${checks} checks — all green.`);
