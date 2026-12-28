#!/usr/bin/env node
/**
 * verify-fixes-3721-45 — Graham, 12 December 2026 (R-0106), on 3.721.44's
 * Actions tab: "The Choose Actions button is hardly visible and pushed too far
 * to the right of the sheet … Also, any basic action that involves firearms
 * should be hidden by default and only show if the character selects it to."
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
function ok(label, condition, detail = "") {
  checks += 1;
  if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
}
const eq = (label, actual, expected) => ok(label, JSON.stringify(actual) === JSON.stringify(expected), `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const load = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);
const strip = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/[^\n]*/g, "$1 ");

const H = await load("module", "sheets", "hidden-actions.mjs");
const sheet = strip(read("module", "sheets", "actor-sheet.mjs"));
const hbs = read("templates", "actor", "actor-sheet.hbs");

/* B — the button */
{
  const at = hbs.indexOf("<h2>Basic Actions</h2>");
  const heading = hbs.slice(at, hbs.indexOf("</div>\n        {{#if choosingActions}}", at) + 6);
  ok("B1 Choose actions sits in a button group, as the other headings' text buttons do",
    /<div class="button-group compact">\s*<button type="button" data-action="chooseActions"/.test(heading), heading.slice(0, 300));
  ok("B2 not a bare heading button (the 28 px round icon button)", !/<\/h2>\s*\{\{#if editable\}\}\s*<button/.test(heading));
  const css = read("styles", "trg-prime.css");
  ok("B4 the hint lines up with the heading's text", /<p class="hint actions-hint">\{\{hiddenActionCount\}\} hidden on this sheet\.<\/p>/.test(hbs)
    && /\.trg-prime \.actions-hint \{\s*margin: 6px 11px 0;/.test(read("styles", "trg-prime.css")));
  ok("B5 one with a label is as wide as its label (R-0177)", /\.trg-prime \.card-heading > \.gold-button \{\s*flex: 0 0 auto;\s*width: auto;\s*height: auto;\s*white-space: nowrap;/.test(css)
    && css.indexOf(".trg-prime .card-heading > .gold-button {") > css.indexOf(".trg-prime .card-heading > button {"));
  ok("B6 a note in a card's heading is dark red on the cream (R-0178)", /\.trg-prime \.card-heading \.eyebrow,\s*\.trg-prime \.section-subheading \.eyebrow \{\s*color: var\(--trg-burgundy\);/.test(css));
  ok("B3 a heading's bare button is still the round icon button, which is why", /\.trg-prime \.card-heading > button \{\s*width: 28px;/.test(css));
}

/* D — hidden by default */
{
  const hidden = new Set(["strike"]);
  const shown = new Set(["eosClearJam"]);
  const jam = { key: "eosClearJam", hiddenByDefault: true };
  const scatter = { key: "eosScatterShot", hiddenByDefault: true };
  eq("D1 a hidden-by-default action is hidden until shown", H.isActionHidden(scatter, hidden, shown), true);
  eq("D2 and shown once the character shows it", H.isActionHidden(jam, hidden, shown), false);
  eq("D3 any other action is shown unless hidden", [H.isActionHidden({ key: "stride" }, hidden, shown), H.isActionHidden({ key: "strike" }, hidden, shown)], [false, true]);
  eq("D4 the hidden list does not hide a hidden-by-default action the character showed", H.isActionHidden(jam, new Set(["eosClearJam"]), shown), false);
  eq("D5 showing one writes the shown list", H.toggleFlagFor(jam), "shownActions");
  eq("D6 hiding any other writes the hidden list", H.toggleFlagFor({ key: "stride" }), "hiddenActions");
  eq("D7 the shown list is read clean", H.shownActionKeys({ flags: { "trg-prime": { shownActions: ["a", "a", " "] } } }), ["a"]);
  ok("D8 the sheet decides hidden with both lists", /hidden: isActionHidden\(action, hidden, shown\)/.test(sheet) && /const shown = new Set\(shownActionKeys\(this\.actor\)\);/.test(sheet));
  ok("D9 the toggle picks its list by the action", /const flag = toggleFlagFor\(action\);/.test(sheet)
    && /const current = flag === SHOWN_ACTIONS_FLAG \? shownActionKeys\(this\.actor\) : hiddenActionKeys\(this\.actor\);/.test(sheet));
  ok("D10 the hint says firearm actions start hidden", /Firearm actions start hidden: click one to show it\./.test(hbs));
}

/* R — the records */
ok("R1 the repair log names it", /## R-0106 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the release notes say hiddenByDefault", /hiddenByDefault/.test(read("Reports/release-notes-3.721.45.md")));
ok("R3 the API reference documents it", /hiddenByDefault/.test(read("TRG_CORE_API_REFERENCE.md")));

if (failures.length) {
  process.stdout.write(`verify-fixes-3721-45: ${failures.length} of ${checks} FAILED\n${failures.map((f) => `  ✗ ${f}`).join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-45: OK — ${checks} checks.\n`);
