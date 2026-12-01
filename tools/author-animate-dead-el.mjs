#!/usr/bin/env node
/**
 * author-animate-dead-el — Animate Dead's first warping option raises the
 * Effective Level of the undead it may animate.
 *
 * NEW at 3.721.7. Graham, 1 December 2026, asked whether Animate Dead should
 * print the Effective Level line and offer the control record as the conjure
 * spells do, starting from EL 0: "Yes".
 *
 *   "The corpse is animated as a 0 level Skeleton or Zombie (casters choice)."
 *   "+1 PP: increase the maximum level of the animated undead by 1."
 *
 * The option was authored with `mods: {}`: offered, charged, and inert. It
 * prints no "to a maximum of your caster level", unlike the conjure spells,
 * so it is declared uncapped. The second option (an additional target) is
 * left exactly as it is.
 *
 * Old-value matched: a pack whose option is already declared is skipped, and
 * one that reads as neither is refused. The same change is in
 * module/data/pack-repairs.mjs for owned copies.
 */
import path from "node:path";
import { ClassicLevel } from "classic-level";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

export const ANIMATE_DEAD_MODS = Object.freeze({ conjuredLevel: 1, conjuredBase: 0, conjuredUncapped: true, conjuredLabel: "Animated undead" });
const TEXT = "increase the maximum level of the animated undead by 1";

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  const db = new ClassicLevel(path.join(SYSTEM_ROOT, "packs", "spells"), { valueEncoding: "json" });
  await db.open();
  let state = "not found";
  try {
    for await (const [key, value] of db.iterator()) {
      if (!key.startsWith("!items!") || value?.type !== "spell" || String(value.name).trim() !== "Animate Dead") continue;
      const warps = Array.isArray(value.system?.warps) ? value.system.warps : [];
      const first = warps[0];
      if (first?.text !== TEXT) { state = "refused: the first option is not the printed one"; break; }
      if (JSON.stringify(first.mods ?? {}) === JSON.stringify(ANIMATE_DEAD_MODS)) { state = "already declared"; break; }
      if (JSON.stringify(first.mods ?? {}) !== "{}") { state = "refused: the option already carries other data"; break; }
      const next = JSON.parse(JSON.stringify(value));
      next.system.warps[0].mods = { ...ANIMATE_DEAD_MODS };
      await db.put(key, next);
      state = "applied";
      break;
    }
  } finally {
    await db.close();
  }
  console.log(`author-animate-dead-el: ${state}.`);
  process.exit(state === "applied" || state === "already declared" ? 0 : 1);
}
