#!/usr/bin/env node
/**
 * verify-fixes-3721-75 — "Applied by hand" lists only what is (R-0137).
 * Graham, 18 December 2026: the Magic Items tab's "Applied by hand" card
 * listed "Acts as a Spell Adder +1." and "Holds 50 lbs and always weighs the
 * same, whatever is in it.", though the system applies both.
 *
 *   A  a Spell Adder: rated and on the item's line, not reported; restricted, reported
 *   B  a container: on the item's line, never reported
 *   C  the rest of the reported path is unchanged
 *   Z  records
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const W = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "wondrous-effects.mjs")).href);
const { WONDROUS_ABILITIES: D } = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "wondrous-data.mjs")).href);
const item = (name, abilities) => ({ name, type: "equipment", system: { invested: true, equipped: true }, flags: { "trg-prime": { wondrous: { abilities } } } });
const run = (name, abilities, ctx = {}) => W.wondrousBonusesFor(item(name, abilities), ctx);

/* A — Spell Adder */
{
  const ring = run("Wizardry Ring I", D["Wizardry Ring I"], { tradition: "arcane" });
  ok("A1 the Wizardry Ring's adder is still rated", JSON.stringify(ring.spellAdders) === JSON.stringify([{ label: "Wizardry Ring", value: 1 }]));
  ok("A2 …and is on the item's line", ring.summary.includes("Spell Adder +1"));
  ok("A3 …and is not under Applied by hand", !ring.reported.some((r) => /Spell Adder/.test(r)), JSON.stringify(ring.reported));
  ok("A4 an arcane caster's ring reports nothing at all", ring.reported.length === 0, JSON.stringify(ring.reported));
  const ring4 = run("Wizardry Ring IV", D["Wizardry Ring IV"], { tradition: "arcane" });
  ok("A5 the ring's level carries through", ring4.summary.includes("Spell Adder +4") && ring4.spellAdders[0]?.value === 4 && ring4.reported.length === 0);
  const tesra = [{ kind: "spellAdder", value: 4, label: "Tesra'Anvir", requiresArcaneOrHighMagicCaster: true, reported: true, note: "Acts as a Spell Adder +4." }];
  const refused = run("Tesra'Anvir", tesra, { tradition: "divine" });
  ok("A6 a restricted adder is not rated, not on the line, and reported as not applied", refused.spellAdders.length === 0 && !refused.summary.some((s) => /Spell Adder/.test(s)) && refused.reported.length === 1 && /^Tesra'Anvir: Spell Adder \+4 — not applied, this ability is restricted\.$/.test(refused.reported[0]), JSON.stringify(refused));
  const allowed = run("Tesra'Anvir", tesra, { tradition: "divine", highMagicCaster: true });
  ok("A7 …and for a caster it serves, rated and on the line", allowed.spellAdders[0]?.value === 4 && allowed.summary.includes("Spell Adder +4") && allowed.reported.length === 0);
  const orb = run("Orb", [{ kind: "spellAdder", value: 1, label: "Orb", spellTraits: ["Fire"], reported: true }]);
  ok("A8 a trait-limited adder keeps its traits and says them on the line", JSON.stringify(orb.spellAdders[0]?.spellTraits) === '["fire"]' && orb.summary.includes("Spell Adder +1 (Fire spells)") && orb.reported.length === 0);
}

/* B — container */
{
  const sizes = { I: 50, II: 200, III: 500, IV: 1000, V: 2500 };
  for (const [k, cap] of Object.entries(sizes)) {
    const r = run(`Sack ${k}`, D[`Never-Ending Stash Sack ${k}`]);
    ok(`B1 Stash Sack ${k}: on the line, never reported`, r.reported.length === 0 && r.summary.length === 1 && r.summary[0] === `Holds ${cap.toLocaleString("en-GB")} lbs, weight unchanged`, JSON.stringify(r));
  }
  const bare = run("Bare", [{ kind: "container", value: 0, reported: true, note: "Holds things." }]);
  ok("B2 a container with no capacity shows its note, without the full stop", bare.reported.length === 0 && bare.summary[0] === "Holds things");
}

/* C — the rest unchanged */
{
  const note = run("Note", [{ kind: "note", value: 0, reported: true, note: "Glows faintly." }]);
  ok("C1 a genuinely unmodelled note is still under Applied by hand", note.reported.length === 1 && note.reported[0] === "Glows faintly.");
  const arcana = run("Wizardry Ring I", D["Wizardry Ring I"], { tradition: "divine" });
  ok("C2 the ring's Arcana bonus for a non-arcane caster is still reported as restricted", arcana.reported.length === 1 && /Arcana — not applied, this ability is restricted\./.test(arcana.reported[0]));
  const H = read("templates", "actor", "actor-sheet.hbs");
  ok("C3 the card still lists wondrousReported, and the item line its abilities", /\{\{#each system\.combat\.wondrousReported as \|note\|\}\}/.test(H) && /\{\{#each item\.wondrousAbilities as \|ability\|\}\}/.test(H));
}

/* Z — records */
{
  const sys = JSON.parse(read("system.json"));
  const n = (v) => String(v).split(".").map(Number).reduce((t, x) => t * 10000 + x, 0);
  ok("Z1 3.721.75 or later, in both places", n(sys.version) >= n("3.721.75") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.75/.test(read("CHANGELOG.md")) && /R-0137/.test(read("Reports/release-notes-3.721.75.md")) && /## R-0137/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-75: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-75: ${checks} checks — all green.`);
