#!/usr/bin/env node
/**
 * verify-fixes-3721-68 — Healing Channel's d10s reach a warped Cure's dice
 * (R-0130). Graham, 17 December 2026: "The die increases to d10 from d8 but is
 * still applying d8's when warped, this should also be d10's."
 *
 *   A  healingChannelWarpMods, driven, and the whole formula with 0–2 warps
 *   B  the cast applies it, after every die is in
 *   Z  records
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const mod = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, "module", ...p)).href);
const H = await mod("magic", "healing-channel.mjs");
const C = await mod("magic", "caster-level-mods.mjs");

/* A — the rule */
{
  eq("A1 the warp's d8s become d10s, healing and damage dice both", H.healingChannelWarpMods({ damageDice: "2d8", healDice: "1d8", rowExtra: 2 }), { damageDice: "2d10", healDice: "1d10", rowExtra: 2 });
  const given = { damageDice: "1d8" };
  H.healingChannelWarpMods(given);
  eq("A2 the mods passed in are not changed", given, { damageDice: "1d8" });
  eq("A3 nothing to change, nothing changed", H.healingChannelWarpMods({ damageDice: "", saveDC: 1 }), { damageDice: "", saveDC: 1 });
  const cure = (row, ranged, steps) => C.warpedHealFormula(H.healingChannelFormula(row, ranged), H.healingChannelWarpMods({ damageDice: steps ? `${steps}d8` : "", rowExtra: steps }));
  eq("A4 touch Cure: 1d10, 2d10, 3d10", [0, 1, 2].map((s) => cure("1d8", false, s)), ["1d10", "2d10", "3d10"]);
  eq("A5 30-foot Cure: 1d10 + 10, then + 1d10 and + 10 per warp", [0, 1, 2].map((s) => cure("1d8 + 8", true, s)), ["1d10 + 10", "1d10 + 20 + 1d10", "1d10 + 30 + 2d10"]);
  ok("A6 no d8 left in any warped Channel Cure", [0, 1, 2, 3].every((s) => !/d8/.test(cure("1d8", false, s)) && !/d8/.test(cure("1d8 + 8", true, s))));
}

/* B — wiring */
{
  const CW = read("module", "magic", "cast-workflow.mjs");
  ok("B1 imported", /healingChannelApplies, healingChannelFormula, healingChannelWarpMods, isRangedCure/.test(CW));
  const at = CW.indexOf("Object.assign(warpMods, healingChannelWarpMods(warpMods));");
  ok("B2 applied only to a Channel Cure", /if \(healingChannelApplies\(spell\.name, hasHealingChannel\)\) \{\n    Object\.assign\(warpMods, healingChannelWarpMods\(warpMods\)\);/.test(CW));
  ok("B3 after the warps, the reagents and the next-spell boost have added their dice", at > CW.indexOf("if (reagentBonus.damageDice) warpMods.damageDice") && at > CW.indexOf("warpMods.damageDice = addDice(warpMods.damageDice, boost.dice);") && at > CW.indexOf("warpMods.damageDice = addDice(warpMods.damageDice, mm.extraDamageDice);"));
}

/* Z — records */
{
  const sys = JSON.parse(read("system.json"));
  const n = (v) => String(v).split(".").map(Number).reduce((t, x) => t * 10000 + x, 0);
  ok("Z1 3.721.68 or later, in both places", n(sys.version) >= n("3.721.68") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.68/.test(read("CHANGELOG.md")) && /R-0130/.test(read("Reports/release-notes-3.721.68.md")) && /## R-0130/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-68: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-68: ${checks} checks — all green.`);
