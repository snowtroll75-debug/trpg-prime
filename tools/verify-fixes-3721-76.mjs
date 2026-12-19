#!/usr/bin/env node
/**
 * verify-fixes-3721-76 — a built wondrous item can be carried, not worn (R-0138).
 * Graham, 18 December 2026: "the item is a book and only needs to be invested
 * to add the bonus, not held."
 *
 *   A  the gate: carried items work invested; every other item as before
 *   B  the build: the tick box, stored, described, kept for editing
 *   C  one phrase for what an item needs, used everywhere it is said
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
const B = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "wondrous-build.mjs")).href);
const W = await import(pathToFileURL(path.join(SYSTEM_ROOT, "module", "wondrous-effects.mjs")).href);
const fields = (opts) => B.builtWondrousFields({ name: "Tome", lines: [{ kind: "spellAdder", value: 1 }], ...opts }, (k) => k);
const item = (f, inv, eq) => ({ name: "Tome", system: { invested: inv, equipped: eq }, flags: { "trg-prime": { wondrous: f.wondrous } } });
const grid = (f) => [[false, false], [true, false], [false, true], [true, true]].map(([i, e]) => W.wondrousBonusesForActor([item(f, i, e)]).spellAdders.length).join("");

/* A — the gate */
{
  ok("A1 an ordinary built item: invested and worn only (R16 unchanged)", grid(fields({})) === "0001", grid(fields({})));
  ok("A2 carried: invested is enough, worn or not; never uninvested", grid(fields({ carried: true })) === "0101", grid(fields({ carried: true })));
  ok("A3 no investment: worn is enough (3.721.56 unchanged)", grid(fields({ noInvestment: true })) === "0011");
  ok("A4 no investment and carried: whenever it is carried", grid(fields({ noInvestment: true, carried: true })) === "1111");
  const ring = { name: "Wizardry Ring I", system: { invested: true, equipped: false }, flags: { "trg-prime": { wondrous: { base: "Wizardry Ring" } } } };
  ok("A5 a shipped ring invested but not worn still does nothing", W.wondrousBonusesForActor([ring]).spellAdders.length === 0 && W.wondrousActive({ ...ring, system: { invested: true, equipped: true } }));
  const sack = { name: "Never-Ending Stash Sack I", system: { invested: true, equipped: false }, flags: { "trg-prime": { wondrous: {} } } };
  ok("A6 the sack stays active carried (3.617.0)", W.wondrousActive(sack));
  const book = fields({ carried: true });
  ok("A7 the carried book's adder reaches the cast's list", JSON.stringify(W.wondrousBonusesForActor([item(book, true, false)]).spellAdders) === JSON.stringify([{ label: "Tome", value: 1 }]));
}

/* B — the build */
{
  const f = fields({ carried: true });
  ok("B1 stored on the item's wondrous flag and in its build", f.wondrous.carried === true && f.wondrous.build.carried === true);
  ok("B2 left off, it is false in both", fields({}).wondrous.carried === false && fields({}).wondrous.build.carried === false);
  ok("B3 still an Invested item (it is invested)", f.system.traits === "Invested" && fields({ noInvestment: true, carried: true }).system.traits === "");
  ok("B4 the description says so", /<strong>Invested \(carried; need not be worn\)<\/strong>/.test(f.system.description) && /<strong>Invested<\/strong>/.test(fields({}).system.description) && /<strong>Works without investment, carried<\/strong>/.test(fields({ noInvestment: true, carried: true }).system.description));
  const WF = read("module", "wondrous-build-workflow.mjs");
  ok("B5 the builder has the tick box, opened on the build's own value", /<input type="checkbox" class="wb-carried"\$\{start\.carried \? " checked" : ""\}> Carried, not worn/.test(WF));
  ok("B6 …and reads it", /carried: Boolean\(root\.querySelector\("\.wb-carried"\)\?\.checked\),/.test(WF));
  ok("B7 an edit writes the whole wondrous flag, so the box reaches an existing item", /\[`flags\.\$\{SYSTEM_ID\}\.wondrous`\]: fields\.wondrous,/.test(WF));
}

/* C — one phrase */
{
  const n = (o) => W.wondrousNeeds(item(fields(o), false, false));
  ok("C1 the four phrases", [n({}), n({ carried: true }), n({ noInvestment: true }), n({ noInvestment: true, carried: true })].join("|") === "invest and wear it|invest it|wear it|carry it");
  const U = read("module", "wondrous-use.mjs");
  ok("C2 the Use refusals say it", /reason: `works only once you \$\{wondrousNeeds\(item\)\}`/.test(U) && /\$\{use\.label\}: \$\{wondrousNeeds\(item\)\} to use \(/.test(U) && /\$\{use\.label\}: \$\{wondrousNeeds\(item\)\} to heal \(/.test(U) && !/invest and wear it/.test(U.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "")));
  const S = read("module", "sheets", "actor-sheet.mjs");
  const H = read("templates", "actor", "actor-sheet.hbs");
  ok("C3 the item line's tooltip says it", /row\.wondrousNeeds = wondrousNeeds\(item\);/.test(S) && /\{\{else\}\}To gain these: \{\{item\.wondrousNeeds\}\}\{\{\/if\}\}/.test(H) && !/Invest and wear the item to gain these/.test(H));
  const M = read("module", "magic-item-builder-workflow.mjs");
  ok("C4 the build card says it", /"invest it": "Invest it for it to work; it need not be worn\."/.test(M) && /\[wondrousNeeds\(\{ flags: \{ \[SYSTEM_ID\]: \{ wondrous: fields\.wondrous \} \} \}\)\]/.test(M));
}

/* Z — records */
{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.76 or later, in both places", v(sys.version) >= v("3.721.76") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.76/.test(read("CHANGELOG.md")) && /R-0138/.test(read("Reports/release-notes-3.721.76.md")) && /## R-0138/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-76: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-76: ${checks} checks — all green.`);
