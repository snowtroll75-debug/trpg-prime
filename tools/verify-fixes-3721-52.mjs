#!/usr/bin/env node
/**
 * verify-fixes-3721-52 — the Arcanist's note names the Spellbook (R-0113;
 * Graham, 14 December 2026: "Yes please correct the text").
 *
 * 3.721.51 moved the Arcanist's book into the core Spellbook item; the
 * feat's note still said the book was filled "from the Magic tab (Arcanist
 * card)". The pack text is corrected (tools/data-fixes.json) and an owned
 * copy is repaired by the effect-repairs pass (EFFECT_REPAIRS), re-gated to
 * 3.721.52.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const mod = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, "module", ...p)).href);

const fix = JSON.parse(read("tools", "data-fixes.json")).fixes.find((f) => f.id === "arcanist-note-spellbook");
const PR = await mod("data", "pack-repairs.mjs");
const repair = PR.EFFECT_REPAIRS.find((r) => r.id === "arcanist-note-spellbook");

/* N — the new text */
ok("N1 the pack fix is declared on the Arcanist feat's own note", fix && fix.op === "editEffect" && fix.pack === "feats" && fix.name === "Arcanist" && fix.effect === "Arcanist" && fix.path === "description");
ok("N2 the old text named the Magic tab's Arcanist card", /from the Magic tab \(Arcanist card\)/.test(fix?.from ?? ""));
ok("N3 the new text names the Spellbook and the Memorisation card, and nothing else of the note is lost",
  /Spellbook/.test(fix?.to ?? "") && /Arcanist — Memorisation card/.test(fix?.to ?? "") && !/\(Arcanist card\)/.test(fix?.to ?? "")
  && ["BSB is trued up to half your level", "Arcana, Linguistics, Planes or Power Manipulation", "Wizard (Adept) feats", "uses Intelligence"].every((w) => (fix?.to ?? "").includes(w)));

/* P — the pack carries it */
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "feats-"));
  fs.cpSync(path.join(SYSTEM_ROOT, "packs", "feats"), tmp, { recursive: true });
  fs.rmSync(path.join(tmp, "LOCK"), { force: true });
  const { ClassicLevel } = await import("classic-level");
  const db = new ClassicLevel(tmp, { valueEncoding: "json" });
  await db.open();
  let featId = null;
  const notes = [];
  for await (const [key, value] of db.iterator()) if (key.startsWith("!items!") && value?.name === "Arcanist" && value?.type === "feat") featId = value._id;
  for await (const [key, value] of db.iterator()) if (featId && key.startsWith(`!items.effects!${featId}.`)) notes.push(value);
  await db.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  eq("P1 the pack's Arcanist note reads the new text", notes.map((n) => n.description), [fix?.to]);
}

/* O — an owned copy is repaired */
{
  ok("O1 the owned-copy repair matches the pack fix", repair && repair.itemType === "feat" && repair.name === "Arcanist" && repair.effect === "Arcanist" && repair.since === "3.721.52"
    && repair.from.description === fix?.from && repair.to.description === fix?.to);
  eq("O2 an owned note at the old text is rewritten; at the new text, or another effect, untouched",
    [PR.effectRepairUpdate(repair, { name: "Arcanist", description: fix?.from }), PR.effectRepairUpdate(repair, { name: "Arcanist", description: fix?.to }), PR.effectRepairUpdate(repair, { name: "Arcanist Book", description: fix?.from })],
    [{ description: fix?.to }, null, null]);
  const mg = read("module", "migration.mjs");
  ok("O3 the effect-repairs pass and the schema are re-gated to 3.721.52", /const effectRepairs = \(await runIf\("3\.721\.52", "declared effect repairs on owned items \([^"]*the Arcanist note\)",\s*\(\) => migrateOwnedEffectRepairs\(actors, tokenActors, Array\.from\(game\.items \?\? \[\]\)\)\)\)/.test(mg) && /export const TRG_SCHEMA_VERSION = "3\.721\.(?:52|85|95)";/.test(mg) /* 3.721.85 raised it again (R-0147) */);
}

/* R — records */
ok("R1 repair log", /## R-0113 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 notes", ["Arcanist", "Spellbook", "note"].every((w) => read("Reports/release-notes-3.721.52.md").includes(w)));
ok("R3 the version", (() => { const [a, b, c] = JSON.parse(read("system.json")).version.split(".").map(Number); return a > 3 || b > 721 || c >= 52; })());

if (failures.length) { console.log(`verify-fixes-3721-52: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-52: OK — ${checks} checks.`);
