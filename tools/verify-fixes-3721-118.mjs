#!/usr/bin/env node
/**
 * verify-fixes-3721-118 — R-0196: the Summary tab tidied: whole names, a
 * load that warns, personal details behind a button. Graham, 29 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const { loadWarning } = await import("../module/encumbrance.mjs");

eq("A1 at or under the allowance, nothing", [loadWarning({ carried: 80, allowance: 80 }), loadWarning({ carried: 0, allowance: 50 }), loadWarning()], [null, null, null]);
eq("A2 a pound over costs Dexterity and no Speed", loadWarning({ carried: 81, allowance: 80 }), { over: 1, cost: "-1 to Dexterity modifier." });
eq("A3 45 lb over: three steps of one, two of the other", loadWarning({ carried: 125, allowance: 80 }), { over: 45, cost: "-3 to Dexterity modifier, -10 ft Speed." });
eq("A4 immobilised by it", loadWarning({ carried: 300.5, allowance: 50, immobilised: true }), { over: 250.5, cost: "-13 to Dexterity modifier, -60 ft Speed. Immobilised until some of it is put down." });

const hbs = read("templates", "actor", "actor-sheet.hbs");
const start = hbs.indexOf('<article class="ornate-card summary-identity');
const card = hbs.slice(start, hbs.indexOf("</article>", start));
const fold = card.indexOf('<div class="magic-card-body"{{#unless detailsOpen}} hidden{{/unless}}>');
const personal = ["gender", "age", "height", "weight", "loyalties"];
ok("B1 personal details behind the button, each still in the form, once", fold > 0 && personal.every((k) => hbs.split(`name="system.identity.${k}"`).length === 2 && card.indexOf(`name="system.identity.${k}"`) > fold));
ok("B2 what is read in play is not", ["archetypes", "system.identity.ethics", "system.identity.deity", "system.identity.size", "system.identity.classBonus", "trg-language-panel"].every((k) => { const at = card.indexOf(k); return at > 0 && at < fold; }));
ok("B3 the button, for a player who may only look too", card.includes('data-magic-card="identity"') && card.includes('data-action="toggleMagicCard" data-player-ok'));
ok("B4 Age is still in a label, which Inner Tempest puts its own fields after", /<label>\s*<span>Age<\/span>\s*<input type="text" name="system\.identity\.age"/.test(card));
ok("B5 the tags balance", ["div", "label", "button", "h2"].every((t) => (card.match(new RegExp(`<${t}[ >]`, "g")) ?? []).length === (card.match(new RegExp(`</${t}>`, "g")) ?? []).length));
ok("C1 the load is text, with its warning", hbs.includes("{{system.encumbrance.value}} / {{system.encumbrance.max}} lb</strong>") && !hbs.includes('value="{{system.encumbrance.max}}"') && /\{\{#if loadWarning\}\}[\s\S]{0,300}\{\{loadWarning\.over\}\} lb over\.<\/strong> \{\{loadWarning\.cost\}\}/.test(hbs));
ok("C2 the hint says where the Race is", !hbs.includes("add a Race below") && hbs.includes("add a Race at the top of the sheet"));
const sheet = read("module", "sheets", "actor-sheet.mjs");
ok("D1 the sheet hands them over", sheet.includes('context.detailsOpen = this.#openMagicCards.has("identity");') && /context\.loadWarning = loadWarning\(\{\s*carried: system\.encumbrance\?\.value,\s*allowance: system\.encumbrance\?\.max,\s*immobilised: Boolean\(system\.combat\?\.movement\?\.immobilisedByLoad\)/.test(sheet));
const css = read("styles", "trg-prime.css");
const rule = (sel) => { const i = css.indexOf(`${sel} {`); return css.slice(i, css.indexOf("}", i)); };
ok("E1 an attribute's name has the whole width; the figures are three to a row", rule(".trg-prime .attribute-medallion span").includes("width: 100%") && rule(".trg-prime .attribute-medallion").includes("flex-wrap: wrap") && rule(".trg-prime .hero-stat-grid").includes("repeat(3, 1fr)"));

{
  const v = (s) => String(s).split(".").reduce((n, x) => n * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.118 or later, in both places", v(sys.version) >= v("3.721.118") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0196/.test(read("Reports", "release-notes-3.721.118.md")) && /## R-0196/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.118/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-118: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-118: ${checks} checks — all green.`);
