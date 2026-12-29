#!/usr/bin/env node
/**
 * verify-fixes-3721-78 — the item sheet saves entered values, not worked-out ones (R-0140).
 * Graham, 19 December 2026: a Potency I weapon reached +6 item bonus in a session.
 *
 *   A  the derivation still starts from the entered value (unchanged)
 *   B  the sheet: the three boxes show _source; the derived totals shown beside them
 *   C  the loop is closed: saving what the box shows leaves the entered value unchanged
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
const ITEM = read("module", "documents", "item.mjs");
const SH = read("module", "sheets", "item-sheet.mjs");
const H = read("templates", "item", "item-sheet.hbs");
const R = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "runes.mjs")).href);

/* A — the derivation */
{
  ok("A1 the attack bonus is the entered value plus the runes', read from _source", /const authored = Number\(this\._source\?\.system\?\.attackBonus \?\? 0\) \|\| 0;/.test(ITEM) && /this\.system\.attackBonus = authored \+ modifiers\.attack;/.test(ITEM));
  ok("A2 Potency I is +1 to attack", R.computeRuneModifiers({ kind: "weapon", runes: "Potency I", quality: "normal" }).attack === 1);
}

/* B — the sheet */
{
  ok("B1 the context carries the stored values", /context\.source = this\.item\._source\?\.system \?\? \{\};/.test(SH));
  ok("B2 Attack Bonus shows the entered value", /<input type="number" name="system\.attackBonus" value="\{\{source\.attackBonus\}\}"/.test(H) && !/name="system\.attackBonus" value="\{\{system\.attackBonus\}\}"/.test(H));
  ok("B3 …and the runes' share and the total beside it", /context\.runeAttackBonus = Number\(this\.item\.system\?\.runeAttackBonus \?\? 0\) \|\| 0;/.test(SH) && /\+\{\{runeAttackBonus\}\} from runes: \+\{\{system\.attackBonus\}\} in all/.test(H));
  ok("B4 Damage shows the printed damage, the grown one beside it", /name="system\.damage" value="\{\{source\.damage\}\}"/.test(H) && !/name="system\.damage" value="\{\{system\.damage\}\}"/.test(H) && /\{\{grownNaturalDamage\}\} at \{\{system\.naturalSize\}\}/.test(H));
  ok("B5 Equipped shows the stored box, 'always ready' beside it", /name="system\.equipped" \{\{checked source\.equipped\}\}/.test(H) && !/name="system\.equipped" \{\{checked system\.equipped\}\}/.test(H) && /context\.naturalAlwaysReady = Boolean\(this\.item\.system\?\.equipped\) && !context\.source\.equipped;/.test(H + SH));
  // Every input named for a field the item derives must read _source.
  // Not `uses` (3.721.126, R-0199): it is the stored PP read as one number, with
  // nothing added, so saving what the box shows cannot grow it.
  const derived = [...new Set([...ITEM.matchAll(/this\.system\.([a-zA-Z]+) = /g)].map((m) => m[1]))].filter((f) => f !== "uses");
  const leaks = derived.filter((f) => new RegExp(`name="system\\.${f}"[^>]*(value="\\{\\{system\\.${f}\\}\\}"|\\{\\{checked system\\.${f}\\}\\})`).test(H));
  ok("B6 no item-sheet box shows a derived field's worked-out value", leaks.length === 0, leaks.join(", "));
}

/* C — the loop */
{
  // The cycle: entered e, runes r. Derived d = e + r. The box submits what it shows.
  const cycle = (shows, e, r, saves) => { let entered = e; for (let i = 0; i < saves; i++) { const derived = entered + r; entered = shows === "source" ? entered : derived; } return entered + r; };
  ok("C1 the old box (derived) climbs +1 a save: five saves of Potency I make +6", cycle("derived", 0, 1, 5) === 6);
  ok("C2 the new box (entered) stays at +1 however often it is saved", cycle("source", 0, 1, 50) === 1);
}

/* Z — records */
{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.78 or later, in both places", v(sys.version) >= v("3.721.78") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.78/.test(read("CHANGELOG.md")) && /R-0140/.test(read("Reports/release-notes-3.721.78.md")) && /## R-0140/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-78: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-78: ${checks} checks — all green.`);
