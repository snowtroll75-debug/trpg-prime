#!/usr/bin/env node
/**
 * verify-fixes-3721-54 — the seams Dreams & Shadows Block 7a (the archetypes
 * and their class feats) needs (R-0115; Graham, 15 December 2026: "Your
 * recommendations for all…").
 *
 *   S1  a core feat superseded by a module's feat of the same name (Q3: the
 *       D&S Language Master replaces the core's) — hidden from the feat pickers
 *   S2  an unconscious offer that holds a creature up at 0 HP (Q6: Entity
 *       Control's "prevents you from gaining the dying condition")
 *
 * Both opt-in: nothing registered, nothing changes.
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

/* S1 — a superseded core feat */
{
  const A = await mod("module-api.mjs");
  const core = { name: "Language Master", _pack: "trg-prime.feats" };
  const theirs = { name: "Language Master", _pack: "trg-dreams-and-shadows.ds-feats" };
  eq("S1a nothing registered: nothing hidden", A.supersededCoreFeat(core), false);
  ok("S1b the register", A.registerSupersededFeats(["Language Master"], "test") === true && A.registeredSupersededFeats().includes(A.registeredSupersededFeats().find((n) => /language master/.test(n))));
  ok("S1c a bad registration is refused", A.registerSupersededFeats([], "test") === false);
  eq("S1d the core's copy is hidden; the module's, and any other feat, are not", [A.supersededCoreFeat(core), A.supersededCoreFeat(theirs), A.supersededCoreFeat({ name: "Shield Block", _pack: "trg-prime.feats" })], [true, false, false]);
  eq("S1e by uuid too; an entry with no pack is never hidden (fail open)", [A.supersededCoreFeat({ name: "Language Master", uuid: "Compendium.trg-prime.feats.Item.x" }), A.supersededCoreFeat({ name: "Language Master" })], [true, false]);
  ok("S1f the feat pickers ask it", /if \(supersededCoreFeat\(entry\)\) return false;/.test(read("module", "picker-filters.mjs")));
  ok("S1g it is on the module API", /registerSupersededFeats: \(names, moduleId\) => registerSupersededFeats\(names, moduleId\)/.test(read("module", "module-api-workflow.mjs")));
  const PF = await mod("picker-filters.mjs");
  const filter = PF.withFeatGates(null, { items: [] }, "archetypeFeat");
  eq("S1h through the real picker filter", [filter(core), filter(theirs)], [false, true]);
}

/* S2 — held at 0 HP */
{
  const Z = await mod("combat", "zero-hp-moment.mjs");
  eq("S2a above 0 holds, as before; 0 holds only when the offer says held", [Z.unconsciousOfferHeld(3), Z.unconsciousOfferHeld(0), Z.unconsciousOfferHeld(0, { held: true }), Z.unconsciousOfferHeld(0, { held: "yes" }), Z.unconsciousOfferHeld(0, null)], [true, false, true, false, false]);
  const W = read("module", "combat", "zero-hp-moment-workflow.mjs");
  ok("S2b the workflow passes the answer, and says who held it", /if \(unconsciousOfferHeld\(hp, answer\)\) \{/.test(W) && /is held at <strong>0 HP<\/strong>\$\{answer\?\.label \? ` by \$\{answer\.label\}` : ""\}/.test(W));
  ok("S2c a held creature neither falls nor gains Dying from the blow", /return \{ case: "unconscious-offer", offer: spec\.key, newHP: hp \};/.test(W));
}

/* R — records */
ok("R1 repair log", /## R-0115 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 notes", ["Language Master", "Entity Control"].every((w) => read("release-notes-3.721.54.md").includes(w)));
ok("R3 the version", (() => { const [a, b, c] = JSON.parse(read("system.json")).version.split(".").map(Number); return a > 3 || b > 721 || c >= 54; })());
ok("R4 the API reference", /registerSupersededFeats/.test(read("TRG_CORE_API_REFERENCE.md")) && /`held: true`/.test(read("TRG_CORE_API_REFERENCE.md")));

if (failures.length) { console.log(`verify-fixes-3721-54: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-54: OK — ${checks} checks.`);
