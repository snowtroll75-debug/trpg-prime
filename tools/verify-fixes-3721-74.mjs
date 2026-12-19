#!/usr/bin/env node
/**
 * verify-fixes-3721-74 — the PC helper (R-0136). Graham, 18 December 2026:
 * "a PC helper to be added to the PC actor sheet. This helper will be an
 * icon that the character can click on and it will show any outstanding
 * resources that have not been spent after a level increase or at
 * character generation."
 *
 *   A  outstandingResources, driven with rows shaped as the sheet's budgets
 *   B  the sheet feeds it the budgets it already shows, characters only
 *   C  the icon and the list
 *   D  starting wealth "Not needed" (Graham, 18 December 2026: "The starting
 *      wealth should have a button to clear it if not needed.")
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
const O = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "outstanding-resources.mjs")).href);
const F = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "feats.mjs")).href);
const AT = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "attributes.mjs")).href);
const KC = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "magic", "known-cantrips.mjs")).href);
const run = O.outstandingResources;
const keys = (rows) => rows.map((r) => r.key);

/* A — the rule */
{
  ok("A1 a finished character has nothing outstanding", run({ missing: {}, abilityPoints: { remaining: 0 }, skillBudget: { available: 20, spent: 20 }, featPicks: { racial: { spent: 2, available: 2 }, class: { spent: 5, available: 5 }, general: { spent: 3, available: 3 } }, languages: { remaining: 0 } }).length === 0);
  const fresh = run({ missing: { race: true, background: true, class: true } });
  ok("A2 character generation: no race, background or class is said, on the Features tab", JSON.stringify(fresh.map((r) => [r.key, r.tab, r.count])) === JSON.stringify([["identity-race", "features", null], ["identity-background", "features", null], ["identity-class", "features", null]]));
  // Real budgets: a 6th-level character with all six creation points placed and the two increases (3rd, 6th) not.
  const ap = AT.abilityPointSummary(6, { strength: 2, dexterity: 2, constitution: 1, intelligence: 1, wisdom: 0, charisma: 0 });
  const a = run({ abilityPoints: ap });
  ok("A3 the level-up ability increases, from abilityPointSummary", a.length === 1 && a[0].key === "ability" && a[0].count === 2 && a[0].tab === "summary" && /2 ability points/.test(a[0].detail), JSON.stringify(a));
  const s = run({ skillBudget: { available: 24, spent: 19 } });
  ok("A4 skill points: what is left of the budget, and the tally", s[0]?.count === 5 && s[0].tab === "skills" && /19 of 24 spent/.test(s[0].detail));
  ok("A5 an overspent skill budget is not 'outstanding'", run({ skillBudget: { available: 10, spent: 12 } }).length === 0);
  const feats = F.featBudget({ level: 5, groups: { racialFeats: [{ type: "feat" }], classFeats: [], generalFeats: [] } });
  const f = run({ featPicks: feats });
  const want = ["racial", "class", "general"].filter((g) => feats[g].available - feats[g].spent > 0).map((g) => `feats-${g}`);
  ok("A6 each feat group with picks left, from featBudget, on the Features tab", JSON.stringify(keys(f)) === JSON.stringify(want) && f.every((r) => r.tab === "features") && f.every((r, i) => r.count === feats[want[i].slice(6)].available - feats[want[i].slice(6)].spent), JSON.stringify([feats, f]));
  ok("A7 a module's archetype pick and a companion's single pool are counted too", JSON.stringify(keys(run({ featPicks: { archetype: { spent: 0, available: 1 }, single: { spent: 1, available: 3 } } }))) === JSON.stringify(["feats-archetype", "feats-single"]));
  ok("A8 languages left to learn, on the Summary tab", (() => { const r = run({ languages: { remaining: 1 } }); return r.length === 1 && r[0].tab === "summary" && /1 language to learn/.test(r[0].detail); })());
  const m = run({ repertoire: { remaining: 2 }, knownCantrips: KC.knownCantripState({ allowed: 3, picked: 1 }), archetypeCasting: [{ label: "Arcanist", permanentRemaining: 1, freeRemaining: 2 }, { label: "Priest", permanentRemaining: 0 }] });
  ok("A9 magic: repertoire, known cantrips, an archetype's cantrips and free spellbook additions, on the Magic tab", JSON.stringify(m.map((r) => [r.key, r.count])) === JSON.stringify([["repertoire", 2], ["cantrips", 2], ["archetype-cantrips-Arcanist", 1], ["archetype-book-Arcanist", 2]]) && m.every((r) => r.tab === "magic"));
  const c = run({ aspectMissing: "Cleric draws on the Divinity tradition, which requires a Divine Aspect (Appendix 4). Add one from Foundations.", wizardSchoolMissing: true, startingWealthUnclaimed: true });
  ok("A10 a missing Divine Aspect (the sheet's own words), a Wizard School and unclaimed starting wealth", JSON.stringify(c.map((r) => [r.key, r.tab])) === JSON.stringify([["divine-aspect", "features"], ["wizard-school", "features"], ["starting-wealth", "items"]]) && /requires a Divine Aspect/.test(c[0].detail));
  ok("A11 nothing given, nothing outstanding; no throw on nulls", run().length === 0 && run({ skillBudget: null, featPicks: null, languages: null, archetypeCasting: null }).length === 0);
}

/* B — the sheet */
{
  const S = read("module", "sheets", "actor-sheet.mjs");
  const at = S.indexOf("this._outstanding = outstandingResources({");
  ok("B1 computed after the feat budget (and the companion's), so every count it reads is ready", at > S.indexOf("context.featPicks = companionFeatBudget({") && at > S.indexOf("context.languages = languagePanel(actor);") && at > S.indexOf("context.archetypeCasting = merged.archetypes;"));
  ok("B2 characters only", /if \(context\.isCharacter\) \{\n\s*const has = /.test(S) && /context\.outstanding = null;/.test(S));
  ok("B3 fed the sheet's own budgets", ["skillBudget: system.progression?.skillBudget", "featPicks: context.featPicks", "languages: context.languages", "repertoire: context.repertoire", "knownCantrips: context.knownCantrips", "archetypeCasting: context.archetypeCasting", "aspectMissing: context.aspectMissingWarning ?? null", "startingWealthUnclaimed: Boolean(context.showStartingWealth)"].every((t) => S.includes(t)));
  ok("B4 ability points only where the sheet shows the pool", S.includes("abilityPoints: context.hideAbilityPoints ? null : system.identity?.abilityPoints,"));
  ok("B5 the Wizard School only while none is held", S.includes('wizardSchoolMissing: Boolean(context.needsWizardSchool) && !has("wizard-school"),'));
  ok("B6 the action is registered", S.includes("showOutstanding: TRGActorSheet.showOutstanding,") && /static async showOutstanding\(\) \{/.test(S));
  ok("B7 each row's button opens its tab through the sheet's own tab button (Foundry's changeTab finds none here; found live)", S.includes('sheet.element?.querySelector(`[data-action="selectTab"][data-group="primary"][data-tab="${button.dataset.tab}"]`)?.click();') && !S.includes("sheet.changeTab("));
}

/* C — the icon */
{
  const H = read("templates", "actor", "actor-sheet.hbs");
  ok("C1 the icon is in the header, beside the Level DC, only when the sheet prepared it", /<div class="level-dc-badge"[\s\S]{0,900}\{\{#if outstanding\}\}\s*\n\s*<button type="button" class="pc-helper/.test(H));
  ok("C2 it opens the list, a player may click it, and it counts what is left", /data-action="showOutstanding" data-player-ok/.test(H) && /<span class="pc-helper-count">\{\{outstanding\.count\}\}<\/span>/.test(H) && H.includes("{{#if outstanding.count}} has-outstanding{{/if}}"));
  const C = read("styles", "trg-prime.css");
  ok("C3 styled, and highlighted while anything is left", /\.trg-prime \.pc-helper \{/.test(C) && /\.trg-prime \.pc-helper\.has-outstanding \{/.test(C) && /\.trg-outstanding-dialog \.trg-outstanding-list li \{/.test(C));
}

/* D — starting wealth, not needed */
{
  const W = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "starting-wealth.mjs")).href);
  const actor = (flags) => ({ flags: { "trg-prime": flags } });
  ok("D1 taken or waived both settle it; neither leaves it owed", W.startingWealthSettled(actor({ startingWealthGranted: true })) && W.startingWealthSettled(actor({ startingWealthDismissed: true })) && !W.startingWealthSettled(actor({})) && !W.startingWealthSettled(null));
  ok("D2 waiving is its own flag: a waived character has not been paid", W.startingWealthSettled(actor({ startingWealthDismissed: true })) && !W.startingWealthGranted(actor({ startingWealthDismissed: true })));
  const SW = read("module", "starting-wealth-workflow.mjs");
  ok("D3 'Not needed' asks first, pays nothing, and sets only the waiver", /export async function dismissStartingWealth\(actor\) \{[\s\S]{0,300}if \(startingWealthSettled\(actor\)\) return false;[\s\S]{0,700}DialogV2\.confirm\([\s\S]{0,500}if \(!yes\) return false;\n  await actor\.setFlag\(SYSTEM_ID, "startingWealthDismissed", true\);/.test(SW));
  const S = read("module", "sheets", "actor-sheet.mjs");
  ok("D4 the sheet stops offering it once waived", S.includes("context.startingWealthTaken = startingWealthSettled(actor);") && S.includes("dismissStartingWealth: TRGActorSheet.dismissStartingWealth,"));
  const H = read("templates", "actor", "actor-sheet.hbs");
  ok("D5 the Items tab has a Not needed button beside Take starting wealth, for whoever may edit", /Take starting wealth\s*\n\s*<\/button>[\s\S]{0,200}<button type="button" data-action="dismissStartingWealth"[\s\S]{0,200}Not needed\s*\n\s*<\/button>\s*\n\s*\{\{\/if\}\}/.test(H));
  const row = run({ startingWealthUnclaimed: true })[0];
  ok("D6 the helper's starting-wealth row offers the clear, and says so", row?.clear === "startingWealth" && /Clear it if it is not needed/.test(row.detail) && run({ languages: { remaining: 1 } })[0].clear === undefined);
  ok("D7 the list's clear button, editable sheets only, calls the same waiver", S.includes("${r.clear && this.isEditable ? `<button type=\"button\" class=\"trg-outstanding-clear\"") && S.includes("if (await dismissStartingWealth(sheet.actor)) dialog.close?.();"));
}

/* Z — records */
{
  const sys = JSON.parse(read("system.json"));
  const n = (v) => String(v).split(".").map(Number).reduce((t, x) => t * 10000 + x, 0);
  ok("Z1 3.721.74 or later, in both places", n(sys.version) >= n("3.721.74") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.74/.test(read("CHANGELOG.md")) && /R-0136/.test(read("Reports/release-notes-3.721.74.md")) && /## R-0136/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-74: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-74: ${checks} checks — all green.`);
