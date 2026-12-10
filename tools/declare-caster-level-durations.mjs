#!/usr/bin/env node
/**
 * declare-caster-level-durations — the caster-level steps that REPLACE a
 * spell's duration, written into packs/spells (3.721.35, R-0092).
 *
 *   node tools/declare-caster-level-durations.mjs            # write
 *   node tools/declare-caster-level-durations.mjs --print    # print from/to, write nothing
 *
 * Graham, 10 December 2026: "The spell Guidance: the CL 4 option does not
 * seem to work (1 minute duration to use the bonus)." A sweep of every
 * spell's caster-level steps for a duration found two, both prose only:
 *
 *   Guidance  "until the start of your next turn"; CL 4: "increase duration to 1 minute."
 *   Tame      "1 minute";                           CL 5: "The duration becomes 10 minutes."
 *
 * Each step gains `durationText`, the duration it sets, which
 * `applyCasterLevelMods` reads (magic/caster-level-mods.mjs). The owned-copy
 * repairs are in module/data/pack-repairs.mjs. Idempotent: a step already
 * carrying its duration is left alone.
 */
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

/** Spell → the index of its caster-level step, the printed text it must still carry, and the duration it sets. */
export const CL_DURATIONS = Object.freeze({
  Guidance: Object.freeze({ index: 0, threshold: 4, text: "increase duration to 1 minute.", durationText: "1 minute" }),
  Tame: Object.freeze({ index: 0, threshold: 5, text: "The duration becomes 10 minutes.", durationText: "10 minutes" })
});

const PRINT = process.argv.includes("--print");
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const { ClassicLevel } = await import("classic-level");
  const db = new ClassicLevel(path.join(SYSTEM_ROOT, "packs", "spells"), { valueEncoding: "json" });
  await db.open();
  const out = {};
  for await (const [key, value] of db.iterator()) {
    const fix = CL_DURATIONS[value?.name];
    if (!key.startsWith("!items!") || !fix) continue;
    const from = JSON.parse(JSON.stringify(value.system.casterLevelMods ?? []));
    const step = from[fix.index];
    // THE STEP MUST STILL BE THE ONE PRINTED: a house-ruled or re-authored
    // entry is reported and left alone, never overwritten.
    if (!step || Number(step.threshold) !== fix.threshold || String(step.text).trim() !== fix.text) {
      console.error(`${value.name}: caster-level step ${fix.index} is not the printed one; left alone.`);
      process.exitCode = 1;
      continue;
    }
    const to = JSON.parse(JSON.stringify(from));
    to[fix.index] = { ...to[fix.index], durationText: fix.durationText };
    out[value.name] = { from, to };
    if (!PRINT && JSON.stringify(from) !== JSON.stringify(to)) {
      value.system.casterLevelMods = to;
      await db.put(key, value);
    }
  }
  await db.close();
  const missing = Object.keys(CL_DURATIONS).filter((n) => !out[n]);
  if (missing.length) { console.error(`not found: ${missing.join(", ")}`); process.exitCode = 1; }
  console.log(JSON.stringify(out, null, 1));
}
