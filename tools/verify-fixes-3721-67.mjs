#!/usr/bin/env node
/**
 * verify-fixes-3721-67 — a Sustain that only adds asks no Spell Concentration
 * check (R-0129). Graham, 17 December 2026, on Protective Ward: "the sustain is
 * only used as an action each round to increase the radius, not continue the
 * spell which has a static duration when cast."
 *
 *   A  sustainOnlyAdds, driven, and against the core's spells
 *   B  the cast registers such a spell uninterrupted; damage then asks nothing
 *   C  Extend Spell and Temporal Extension lengthen it (Graham: "Yes")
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
const AS = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "magic", "active-spells.mjs")).href);
const SOA = path.join("module", "magic", "sustain-only-adds.mjs");

/* A — the rule */
{
  const f = AS.sustainOnlyAdds;
  eq("A1 a plain duration on a sustained spell: only adds", [f({ sustained: true, duration: "1 minute" }), f({ sustained: true, duration: "1 minute (D)" })], [true, true]);
  eq("A2 \"(S)\" and \"Sustained\" spells still need sustaining", [f({ sustained: true, duration: "1 minute (S)" }), f({ sustained: true, duration: "Sustained (1 minute)" }), f({ sustained: true, duration: "sustained" })], [false, false, false]);
  eq("A3 a spell that is not sustained is not asked", f({ sustained: false, duration: "1 minute" }), false);
  const dump = process.env.TRG_PRIME_DUMP_DIR ?? "/home/claude/coredump";
  const spells = fs.existsSync(path.join(dump, "spells.json")) ? JSON.parse(fs.readFileSync(path.join(dump, "spells.json"), "utf8")) : null;
  if (spells) eq("A4 in the core: Blink, Luminance and Protective Ward, no other", spells.filter((s) => f(s.system)).map((s) => s.name).sort(), ["Blink", "Luminance", "Protective Ward"]);
  else ok("A4 the core's spells (dump not present; skipped)", true);
}

/* B — wiring */
{
  const CW = read("module", "magic", "cast-workflow.mjs");
  ok("B1 the cast registers it uninterrupted", /uninterrupted: spell\.flags\?\.\[SYSTEM_ID\]\?\.sustainUninterrupted === true \|\| sustainOnlyAdds\(spellData\),/.test(CW));
  ok("B2 imported from active-spells", /sustainAfterWarp, sustainOnlyAdds\n\} from "\.\/active-spells\.mjs";/.test(CW));
  eq("B3 an uninterrupted sustained entry is not threatened by damage; an ordinary one is", [AS.interruptedByDamage({ sustained: true, uninterrupted: true }), AS.interruptedByDamage({ sustained: true })], [false, true]);
  ok("B4 the damage hook still asks interruptedByDamage", /getActiveSpells\(actor\)\.filter\(\(entry\) => interruptedByDamage\(entry\) && !sustainerOf\(entry\)\)/.test(read("module", "magic", "sustain-workflow.mjs")));
}

/* C — metamagic */
{
  const MM = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "magic", "metamagic.mjs")).href);
  eq("C1 not a sustained duration for metamagic; (S) and Sustained still are", [MM.isSustainedDuration({ sustained: true, duration: "1 minute" }), MM.isSustainedDuration({ sustained: true, duration: "1 minute (S)" }), MM.isSustainedDuration({ sustained: true, duration: "Sustained (1 minute)" })], [false, true, true]);
  const ids = (spellData) => MM.buildMetamagicOptions({ spellData, featNames: ["extend spell", "temporal extension"], basePP: 1 }).map((o) => o.id);
  eq("C2 Extend and Temporal are offered on Protective Ward's shape", ids({ sustained: true, sustainType: "round", duration: "1 minute" }), ["extend", "temporal"]);
  eq("C3 and still not on a Sustained spell", ids({ sustained: true, sustainType: "duration", duration: "Sustained (1 minute)" }), []);
  ok("C4 one rule, one source", /export function sustainOnlyAdds/.test(read("module", "magic", "sustain-only-adds.mjs")) && /export \{ sustainOnlyAdds \} from "\.\/sustain-only-adds\.mjs";/.test(read("module", "magic", "active-spells.mjs")) && /import \{ sustainOnlyAdds \} from "\.\/sustain-only-adds\.mjs";/.test(read("module", "magic", "metamagic.mjs")));
}

/* Z — records */
{
  const sys = JSON.parse(read("system.json"));
  const n = (v) => String(v).split(".").map(Number).reduce((t, x) => t * 10000 + x, 0);
  ok("Z1 3.721.67 or later, in both places", n(sys.version) >= n("3.721.67") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.67/.test(read("CHANGELOG.md")) && /R-0129/.test(read("Reports/release-notes-3.721.67.md")) && /## R-0129/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-67: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-67: ${checks} checks — all green.`);
