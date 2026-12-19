#!/usr/bin/env node
/**
 * verify-fixes-3721-64 — world-clock frequencies, 1/minute and 1/hour, for rune
 * and wondrous activations, and an unknown frequency refused (R-0125). Dreams &
 * Shadows Block 11, Graham's Q1 ("Core seam 3.721.64"), 16 December 2026.
 *
 *   A  the rune clock (rune-declarations.mjs), driven
 *   B  the wondrous use gate (wondrous-use.mjs), driven
 *   C  the workflows stamp and pass the world time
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
const mod = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, "module", ...p)).href);

/* A — the rune clock */
const R = await mod("rune-declarations.mjs");
{
  const fresh = { usedToday: {}, usedAt: {} };
  const at100 = { usedToday: {}, usedAt: { k: 100 } };
  eq("A1 1/hour: ready when unused", R.runeFrequencyAllows(fresh, "k", "1/hour", 0), true);
  eq("A2 1/hour: refused 59 minutes later, ready after an hour", [R.runeFrequencyAllows(at100, "k", "1/hour", 100 + 3599), R.runeFrequencyAllows(at100, "k", "1/hour", 100 + 3600)], [false, true]);
  eq("A3 1/minute still a minute", [R.runeFrequencyAllows(at100, "k", "1/minute", 159), R.runeFrequencyAllows(at100, "k", "1/minute", 160)], [false, true]);
  eq("A4 an unknown frequency is refused, not unlimited", R.runeFrequencyAllows(fresh, "k", "1/fortnight", 0), false);
  eq("A5 daily and at will unchanged", [R.runeFrequencyAllows(fresh, "k", "daily", 0), R.runeFrequencyAllows({ usedToday: { k: true } }, "k", "1/day", 0), R.runeFrequencyAllows(fresh, "k", "atWill", 0), R.runeFrequencyAllows(fresh, "k", "", 0)], [true, false, true, true]);
  eq("A6 a 1/hour use is stamped with the world time", R.runeUseUpdates(fresh, "k", "1/hour", 500), { runeUsedAt: { k: 500 } });
}

/* B — the wondrous use gate */
const W = await mod("wondrous-use.mjs");
{
  const item = (frequency, flags = {}) => ({
    name: "Bell", type: "gear",
    system: { equipped: true, invested: true },
    flags: { "trg-prime": { wondrous: { noInvestment: true, abilities: [{ kind: "use", automation: "bell", label: "Ring", activation: "Engage (1 AP)", frequency }] }, ...flags } }
  });
  eq("B1 frequency spellings", [W.wondrousFrequencyKey("1/day"), W.wondrousFrequencyKey("at will"), W.wondrousClockSpan("1/hour"), W.wondrousClockSpan("1/minute"), W.wondrousClockSpan("daily")], ["daily", "atwill", 3600, 60, 0]);
  const fresh = W.wondrousUseRefusal(item("1/hour"), 1000);
  const spent = W.wondrousUseRefusal(item("1/hour", { wondrousUsedAt: 1000 }), 1000 + 1800);
  const ready = W.wondrousUseRefusal(item("1/hour", { wondrousUsedAt: 1000 }), 1000 + 3600);
  eq("B2 1/hour: ready, then refused for the hour, then ready", [fresh.ok, spent.ok, ready.ok], [true, false, true]);
  ok("B3 the refusal says how long", /30 minutes/.test(spent.reason ?? ""), spent.reason);
  const odd = W.wondrousUseRefusal(item("thrice"), 0);
  ok("B4 an unknown frequency is refused and named", odd.ok === false && /thrice/.test(odd.reason), odd.reason);
  eq("B5 1/day reads as daily", W.wondrousUseRefusal(item("1/day", { wondrousUsedToday: true }), 0).ok, false);
  ok("B6 the label counts down", /ready again in 30 minutes/.test(W.wondrousUseLabel(item("1/hour", { wondrousUsedAt: 1000 }), 2800)), W.wondrousUseLabel(item("1/hour", { wondrousUsedAt: 1000 }), 2800));
}

/* C — the workflows */
{
  const WF = read("module", "wondrous-use-workflow.mjs");
  ok("C1 the gate is asked with the world time", /wondrousUseRefusal\(item, Number\(game\.time\?\.worldTime \?\? 0\)\)/.test(WF));
  ok("C2 a clock use is stamped once it ran", /if \(wondrousClockSpan\(fk\) > 0\) await item\.setFlag\(SYSTEM_ID, WONDROUS_USED_AT_FLAG, Number\(game\.time\?\.worldTime \?\? 0\)\);/.test(WF));
  ok("C3 1/day spends the daily marker", /const fk = wondrousFrequencyKey\(use\.frequency\);\s*if \(fk === "daily"\) await item\.setFlag\(SYSTEM_ID, WONDROUS_USED_FLAG, true\);/.test(WF));
  ok("C4 the sheet's label counts down with the world time", /row\.wondrousUse = wondrousUseLabel\(item, Number\(game\.time\?\.worldTime \?\? 0\)\);/.test(read("module", "sheets", "actor-sheet.mjs")));
  const RA = read("module", "rune-actions.mjs");
  ok("C5 a declared rune action carries its clock frequency", /clockFrequency: \["1\/minute", "1\/hour"\]\.includes\(frequency\.trim\(\)\.toLowerCase\(\)\)/.test(RA));
  const RW = read("module", "rune-actions-workflow.mjs");
  ok("C6 refused before anything is paid", /if \(clock && !clock\.runeFrequencyAllows\(clock\.runeMarkersOf\(item\), action\.key, action\.clockFrequency, clockNow\)\) \{[\s\S]{0,200}return null;\s*\}\s*if \(!await payRuneActivation/.test(RW));
  ok("C7 stamped once paid", /if \(clock\) \{\s*const marks = clock\.runeUseUpdates\(/.test(RW));
}

/* D — a check reaction told of a Partial (found in the live drive: Bastion of the Waking Self never asked) */
{
  const API = read("module", "module-api.mjs");
  ok("D1 a check reaction may ask for Partials", /partial: Boolean\(after\) && spec\?\.partial === true/.test(API));
  const RW = read("module", "reactions", "reactions-workflow.mjs");
  ok("D2 a Partial goes on to be asked", /const partial = !verdict && degree === "partial";\s*if \(!succeeded && !failed && !partial\) return/.test(RW));
  ok("D3 only to the reactions that asked", /const asking = partial \? specs\.filter\(\(s\) => s\.partial === true\) : specs;/.test(RW) && /for \(const spec of asking\) \{/.test(RW));
}

/* E — Death Mark chooses its mark from the scene (Graham, 16 Dec 2026: "It does not seem to allow the character to target their opponent") */
{
  const F = read("module", "feats-workflow.mjs");
  const dm = F.slice(F.indexOf('"death mark": {'), F.indexOf('"agile display": {'));
  ok("E1 a single Foundry target is the mark", /let markedToken = game\.user\?\.targets\?\.size === 1 \? game\.user\.targets\.first\(\) : null;/.test(dm));
  ok("E2 with none, the core's own picker is shown before any name is asked", /if \(!markedToken\) \{\s*const \{ promptTargetSelection \} = await import\("\.\/combat\/targeting\.mjs"\);/.test(dm)
    && dm.indexOf("promptTargetSelection(actor") < dm.indexOf('await enterText("Death Mark"'));
  ok("E3 a cancelled picker spends nothing", /if \(!chosen\) return;/.test(dm) && dm.indexOf("if (!chosen) return;") < dm.indexOf("system.resources.ap.value"));
  ok("E4 a single creature: two chosen is refused", /if \(picked\.length > 1\) \{\s*ui\.notifications\.warn\("Death Mark: you designate a single creature — choose one\."\);\s*return;\s*\}/.test(dm));
}

/* Z — records */
ok("Z1 repair log", /## R-0125 /.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## R-0126 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("Z2 notes", ["1/hour", "1/minute", "unknown"].every((w) => read("Reports/release-notes-3.721.64.md").includes(w)));
ok("Z3 the version", (() => { const [a, b, c] = JSON.parse(read("system.json")).version.split(".").map(Number); return a > 3 || b > 721 || c >= 64; })());

if (failures.length) {
  process.stdout.write(`verify-fixes-3721-64: ${failures.length} of ${checks} FAILED\n${failures.map((f) => `  ✗ ${f}`).join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-64: OK — ${checks} checks.\n`);
