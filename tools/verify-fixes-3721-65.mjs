#!/usr/bin/env node
/**
 * verify-fixes-3721-65 — the sheet reads the item's own automation variant
 * (R-0127). Dreams & Shadows Block 12, Graham 17 December 2026: "Yes make the
 * sheet change". Echoes of Steel's Carnivaleur and the Dreams & Shadows
 * Explorer each have a "Mobile Strike"; the Use already went by the item's
 * class, but the sheet asked by name only, so the Explorer's passive showed a
 * Use button and both classes saw the two hints joined.
 *
 *   A  module-api: a variant may be passive; the item's variant, driven
 *   B  feats-workflow: hasFeatAutomation / isPassiveAutomation / featAutomationHint take the item
 *   C  the sheet and the grants nudge pass the item; the flush keeps the variants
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
const A = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "module-api.mjs")).href);

/* A — module-api */
{
  const use = async () => {};
  ok("A1 registration keeps passive: true", A.queueFeatAutomation("zz r0127 one", { hint: "x", use, passive: true, sourceClass: "Explorer" }) && A.queuedFeatAutomation().get("zz r0127 one").passive === true);
  ok("A2 a single passive registration carries its variants, so the sheet can read it", A.queuedFeatAutomation().get("zz r0127 one").variants?.length === 1);
  A.queueFeatAutomation("zz r0127 two", { hint: "Carnivaleur 2 AP", use });
  A.queueFeatAutomation("zz r0127 two", { hint: "Explorer automatic", use, sourceClass: "Explorer", passive: true });
  const e = A.queuedFeatAutomation().get("zz r0127 two");
  const v = (cls) => A.featAutomationVariantFor(e, { system: { sourceClass: cls } });
  eq("A3 the item's own variant: Explorer → passive, Carnivaleur and none → the action", [v("Explorer")?.hint, v("Explorer")?.passive === true, v("Carnivaleur")?.hint, v("")?.passive === true], ["Explorer automatic", true, "Carnivaleur 2 AP", false]);
  eq("A4 no item, or no variants: null (the caller reads the entry as before)", [A.featAutomationVariantFor(e, null), A.featAutomationVariantFor({ hint: "h", use }, { system: {} })], [null, null]);
  A.queueFeatAutomation("zz r0127 three", { hint: "plain", use });
  ok("A5 an ordinary single registration is unchanged (no variants, not passive)", !A.queuedFeatAutomation().get("zz r0127 three").variants && A.queuedFeatAutomation().get("zz r0127 three").passive === undefined);
}

/* B — feats-workflow (needs Foundry to import; read) */
{
  const F = read("module", "feats-workflow.mjs");
  ok("B1 hasFeatAutomation takes the item and says no for a passive variant", /export function hasFeatAutomation\(name, type = "", item = null\) \{[\s\S]{0,260}return featAutomationVariantFor\(entry, item\)\?\.passive !== true;/.test(F));
  ok("B2 isPassiveAutomation says yes for a passive variant", /export function isPassiveAutomation\(name, type = "", item = null\) \{[\s\S]{0,120}if \(featAutomationVariantFor\(FEAT_AUTOMATION\[normalise\(name\)\], item\)\?\.passive === true\) return true;/.test(F));
  ok("B3 featAutomationHint gives the variant's own hint", /export function featAutomationHint\(name, type = "", item = null\) \{[\s\S]{0,300}if \(variant\) return variant\.hint \?\? "";/.test(F));
  ok("B4 imported from module-api", /import \{[^}]*featAutomationVariantFor[^}]*\} from "\.\/module-api\.mjs";/.test(F));
}

/* C — callers and the flush */
{
  const S = read("module", "sheets", "actor-sheet.mjs");
  ok("C1 ability rows pass the item (button, hint, passive)", S.includes('hasFeatAutomation(item.name, "", item)') && S.includes('featAutomationHint(item.name, "", item)') && S.includes("isPassiveAutomation(item.name, item.type, item)") && S.includes("featAutomationHint(item.name, item.type, item);"));
  ok("C2 foundation rows pass the item", S.includes("hasFeatAutomation(item.name, item.type, item) || hasCreatureActivation(item)") && S.includes("? (featAutomationHint(item.name, item.type, item)"));
  ok("C3 no sheet call left without the item", !/hasFeatAutomation\(item\.name(, item\.type)?\)|featAutomationHint\(item\.name(, item\.type)?\)|isPassiveAutomation\(item\.name, item\.type\)/.test(S));
  const G = read("module", "grants-workflow.mjs");
  ok("C4 the grants nudge names the item's own hint", G.includes("featAutomationHint(sourceItem.name, sourceItem.type, sourceItem)") && G.includes("featAutomationHint(granted.name, granted.type, granted)"));
  const W = read("module", "module-api-workflow.mjs");
  ok("C5 the flush keeps the variants, first time and on a later merge", (W.match(/variants: entry\.variants/g) ?? []).length === 2);
}

/* Z — records */
{
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.65 or later, in both places", (() => { const n = (v) => String(v).split(".").map(Number).reduce((t, x) => t * 10000 + x, 0); return n(sys.version) >= n("3.721.65"); })() && sys.download.includes(`/v${sys.version}/`)); // re-scoped at 3.721.66
  ok("Z2 changelog, notes and repair log", /## 3\.721\.65/.test(read("CHANGELOG.md")) && /R-0127/.test(read("Reports/release-notes-3.721.65.md")) && /## R-0127/.test(read("TRG_PRIME_REPAIR_LOG.md")));
  ok("Z3 the API reference says a variant may be passive", /`passive: true`/.test(read("TRG_CORE_API_REFERENCE.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-65: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-65: ${checks} checks — all green.`);
