#!/usr/bin/env node
/**
 * verify-fixes-3721-90 — the aura toggle reads a trait printed in the text (R-0152).
 * Graham, 19 December 2026: "Okay I have just added a Marilith to the map and
 * cannot turn aura off anywhere?" Aura of Command's Traits field is blank; its
 * text prints "(aura, divinity, enchantment)".
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";
import { hasAuraTrait, auraToggleable } from "../module/aura-toggle.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };

const desc = "<p>Aura of Command (aura, divinity, enchantment) The Marilith emanates a 100 feet radius aura of confidence.</p>";
const command = { name: "Aura of Command", type: "ability", system: { traits: "", description: { value: desc } } };
ok("A1 a blank Traits field reads the list printed after the name", hasAuraTrait(command) && auraToggleable(command, true));
ok("A2 a filled Traits field is the only source", !hasAuraTrait({ ...command, system: { traits: "Divinity", description: { value: desc } } }));
ok("A3 the list must follow the item's own name", !hasAuraTrait({ ...command, name: "Aura of Comfort" }) && !hasAuraTrait({ ...command, name: "Other" }));
ok("A4 a text that prints no Aura trait gets none",
  !hasAuraTrait({ name: "Harmonious Aura", type: "feat", system: { traits: "", description: { value: "<p>Harmonious Aura (divinity) You emanate an aura.</p>" } } })
  && !hasAuraTrait({ name: "Beacon of Hope", type: "feat", system: { traits: "", description: { value: "<p>Your aura of hope…</p>" } } }));
ok("A5 a plain-text description and a filled Traits field still work",
  hasAuraTrait({ name: "Aura of Paranoia", system: { traits: "", description: "Aura of Paranoia (aura, divinity, mental) The Khavar emanates…" } })
  && hasAuraTrait({ name: "Stench", system: { traits: "Aura, Olfactory" } }));

{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.90 or later, in both places", v(sys.version) >= v("3.721.90") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes (in Reports/) and repair log", /## 3\.721\.90/.test(read("CHANGELOG.md")) && /R-0152/.test(read("Reports", "release-notes-3.721.90.md")) && /## R-0152/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-90: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-90: ${checks} checks — all green.`);
