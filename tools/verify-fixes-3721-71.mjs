#!/usr/bin/env node
/**
 * verify-fixes-3721-71 — derived fields are not submitted (R-0133). Graham,
 * 17 December 2026, of a stale stored maximum HP: "please fix the field, I
 * cannot having it displaying the wrong value."
 *
 * Maximum HP, a character's Conviction maximum, the Weight Allowance and Reach
 * are worked out every time the actor is prepared. Their read-only inputs had a
 * `name`, so any edit on the sheet wrote the derived value back into the stored
 * data, where it went stale. They are shown, never submitted.
 *
 *   A  the four inputs, read from the template
 *   B  the derivations they show are unchanged
 *   Z  records
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };

const H = read("templates", "actor", "actor-sheet.hbs");
const inputs = [...H.matchAll(/<input\b[^>]*>/gs)].map((m) => m[0]);
const showing = (expr) => inputs.filter((t) => t.includes(`value="{{${expr}}}"`));
const named = (t) => /\bname="/.test(t.replace(/\{\{#if isNPC\}\}name="[^"]*"\{\{\/if\}\}/g, ""));

/* A — the inputs */
{
  for (const [id, expr] of [["A1", "system.resources.hp.max"], ["A3", "system.combat.reach"]]) {
    const found = showing(expr);
    ok(`${id} ${expr} is shown read-only and not submitted`, found.length === 1 && /\breadonly\b/.test(found[0]) && !/\bname=/.test(found[0]), found.join(" | ") || "no input");
  }
  // Text since 3.721.127 (R-0196), where it was a read-only input.
  ok("A2 the Weight Allowance is shown as text, in no input", H.includes("{{system.encumbrance.max}} lb</strong>") && !inputs.some((t) => t.includes("system.encumbrance.max")));
  const conv = showing("system.resources.conviction.max");
  ok("A4 the Conviction maximum is submitted only on an NPC, whose pool the GM sets", conv.length === 1 && conv[0].includes('{{#if isNPC}}name="system.resources.conviction.max"{{/if}}') && !named(conv[0]) && /\{\{else\}\}readonly\b/.test(conv[0]));
  const all = fs.readdirSync(path.join(SYSTEM_ROOT, "templates"), { recursive: true }).filter((f) => String(f).endsWith(".hbs")).map((f) => read("templates", String(f))).join("\n");
  ok("A5 no template submits the derived HP maximum, Weight Allowance or Reach", !/name="system\.(resources\.hp\.max|encumbrance\.max|combat\.reach)"/.test(all));
  ok("A6 no other read-only input is submitted", inputs.filter((t) => /\breadonly\b/.test(t) && !/\{\{else\}\}readonly/.test(t)).every((t) => !/\bname=/.test(t)));
  ok("A7 current HP is still editable and submitted", showing("system.resources.hp.value").some((t) => t.includes('name="system.resources.hp.value"') && !/\breadonly\b/.test(t)));
}

/* B — the derivations */
{
  const A = read("module", "documents", "actor.mjs");
  ok("B1 maximum HP, Weight Allowance, Reach and Conviction are still derived on prepare", /hp\.max = hitPointMax\(\{/.test(A) && /system\.encumbrance\.max = weightAllowance\(/.test(A) && /combat\.reach = sizeEntry\.reach/.test(A) && /conviction\.max = convictionMax\(baseLevel\)/.test(A));
}

/* Z — records */
{
  const sys = JSON.parse(read("system.json"));
  const n = (v) => String(v).split(".").map(Number).reduce((t, x) => t * 10000 + x, 0);
  ok("Z1 3.721.71 or later, in both places", n(sys.version) >= n("3.721.71") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.71/.test(read("CHANGELOG.md")) && /R-0133/.test(read("Reports/release-notes-3.721.71.md")) && /## R-0133/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-71: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-71: ${checks} checks — all green.`);
