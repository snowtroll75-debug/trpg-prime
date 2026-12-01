#!/usr/bin/env node
/**
 * author-shape-animal-prompt — Shape Of The Animal's form chooser no longer
 * states a price.
 *
 * NEW at 3.721.8. The chooser said "Both cost the same 2 AP". Echoes of
 * Steel's Animal Shift casts the spell at the 1 or 2 AP its Shifting check
 * gives, so the sentence was wrong there (the right AP was charged). Graham,
 * 1 December 2026: "Yes lets do the cosmetic change here."
 *
 * Old-value matched. The same change is in module/data/pack-repairs.mjs.
 */
import path from "node:path";
import { ClassicLevel } from "classic-level";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

export const OLD_SENTENCE = "Both cost the same 2 AP; the form chooses the numbers.";
export const NEW_SENTENCE = "Both forms cost the same; the form chooses the numbers.";

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  const db = new ClassicLevel(path.join(SYSTEM_ROOT, "packs", "spells"), { valueEncoding: "json" });
  await db.open();
  let state = "not found"; let before = ""; let after = "";
  try {
    for await (const [key, value] of db.iterator()) {
      if (!key.startsWith("!items!") || value?.type !== "spell" || String(value.name).trim() !== "Shape Of The Animal") continue;
      before = String(value.system?.modePrompt ?? "");
      if (before.includes(NEW_SENTENCE)) { state = "already declared"; after = before; break; }
      if (before.split(OLD_SENTENCE).length !== 2) { state = "refused: the prompt is not the one this tool replaces"; break; }
      const next = JSON.parse(JSON.stringify(value));
      next.system.modePrompt = before.replace(OLD_SENTENCE, NEW_SENTENCE);
      after = next.system.modePrompt;
      await db.put(key, next);
      state = "applied";
      break;
    }
  } finally {
    await db.close();
  }
  console.log(`author-shape-animal-prompt: ${state}.`);
  if (process.argv.includes("--print")) console.log(JSON.stringify({ before, after }));
  process.exit(state === "applied" || state === "already declared" ? 0 : 1);
}
