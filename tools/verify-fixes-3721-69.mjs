#!/usr/bin/env node
/**
 * verify-fixes-3721-69 — a touch warp asks who is touched (R-0131). Graham,
 * 17 December 2026: "the warping option on the spell Invisibility to make it
 * touch does not allow you to select a target."
 *
 *   A  the shape: the eight self-only spells whose warp retargets never asked
 *   B  the cast asks after the warps, before the Spellcraft check and the PP spend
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

/* A — the spells */
{
  const dump = process.env.TRG_PRIME_DUMP_DIR ?? "/home/claude/coredump";
  const file = path.join(dump, "spells.json");
  if (fs.existsSync(file)) {
    const { spellNeedsTarget } = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "magic", "casting.mjs")).href);
    const spells = JSON.parse(fs.readFileSync(file, "utf8")).filter((s) => (s.system.warps ?? []).some((w) => w.mods?.retargetSelfRows));
    eq("A1 the spells a touch warp retargets", spells.map((s) => s.name).sort(), ["Darkvision", "Invisibility", "Jump", "Loremasters Edge", "Nightvision", "Shield Of Faith", "True Seeing", "Unshakable"]);
    ok("A2 none of them asks for a target as printed — the gap this closes", spells.every((s) => !spellNeedsTarget(s.system, s)));
  } else ok("A1 the core's spells (dump not present; skipped)", true);
}

/* B — wiring */
{
  const CW = read("module", "magic", "cast-workflow.mjs");
  const ask = CW.indexOf("if (warpMods.retargetSelfRows && !storingNow && !reaction?.presetTargets && !presetTargets\n    && !spellNeedsTarget(castShape, spell)) {");
  ok("B1 asked when the warp retargets and nothing asked before", ask > 0);
  ok("B2 with the picker, and a cancel ends the cast", /const touched = await promptTargetSelection\(actor, \{\n      title: `\$\{spell\.name\} — Select Target`,\n      prompt: "Range touch: choose the creature you touch\."\n    \}\);\n    if \(!touched\) return null;/.test(CW));
  ok("B3 after the warp dialog, the Distant Spell metamagic and the module metamagic fold", ask > CW.indexOf("warpMods.retargetSelfRows = true;") && ask > CW.indexOf("foldModuleMetamagicMods(warpMods, mmx,") && ask > CW.indexOf("const warpMods = warp.mods;"));
  ok("B4 before the cast's AP is settled, the range gate and the PP spend", ask < CW.indexOf("const warpedCastAP = warpedCastTime(effCastAPWithScale, warpMods);") && ask < CW.indexOf("const casterToken = rangeOrigin?.token") && ask < CW.indexOf("const ppSpent = (isCantrip"));
  ok("B5 the range gate measures the warped range", /targetOnlyNamesWardFoe\(spellData, \{\n    range: warpedRange\(effRange, warpMods\)/.test(CW));
}

/* Z — records */
{
  const sys = JSON.parse(read("system.json"));
  const n = (v) => String(v).split(".").map(Number).reduce((t, x) => t * 10000 + x, 0);
  ok("Z1 3.721.69 or later, in both places", n(sys.version) >= n("3.721.69") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.69/.test(read("CHANGELOG.md")) && /R-0131/.test(read("Reports/release-notes-3.721.69.md")) && /## R-0131/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-69: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-69: ${checks} checks — all green.`);
