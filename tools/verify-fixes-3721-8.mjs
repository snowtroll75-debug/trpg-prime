#!/usr/bin/env node
/**
 * verify-fixes-3721-8 — an innate spell is cast, warping included, at a PP
 * equal to the level; Shape Of The Animal's form prompt names no price
 * (R-0061).
 *
 * Graham, 1 December 2026: "For any innate spell it is cast (and potentially
 * warped) at a PP cost equal to the level of the character. This should apply
 * to any innate spell or ability that produces an innate spell effect (such
 * as wildshape)." And, on the reading that the warping comes out of the
 * level: "Yes you have the innate rules correct."
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ClassicLevel } from "classic-level";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
function ok(label, condition, detail = "") {
  checks += 1;
  if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
}
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");
const load = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const cpp = await load("module", "magic", "cast-pp.mjs");
const sw = await load("module", "magic", "spell-warp.mjs");

/* ---- A. the PP an innate spell is cast at ------------------------------ */
ok("A1 it is the level", same([1, 6, 20].map(cpp.innateCastPP), [1, 6, 20]));
ok("A2 a whole number, never below 0", same([6.9, 0, -3, undefined, "4"].map(cpp.innateCastPP), [6, 0, 0, 0, 4]));

/* ---- B. the room left for warping -------------------------------------- */
ok("B1 the level less the spell's own PP: a 6th-level PP 4 spell has 2", cpp.innateWarpRoom(6, 4) === 2);
ok("B2 at the spell's own PP there is none", cpp.innateWarpRoom(4, 4) === 0);
ok("B3 a spell printed above the level (cast by an allowance) has none, not less than none", cpp.innateWarpRoom(1, 4) === 0 && cpp.innateWarpRoom(3, 4) === 0);
ok("B4 a cantrip's PP is 0, so its room is the level", cpp.innateWarpRoom(5, 0) === 5);
ok("B5 the whole level is no longer free on top of the spell (what 3.721.7 did)", cpp.innateWarpRoom(6, 4) !== sw.innateWarpBudget(6) && cpp.innateWarpRoom(20, 4) === 16);
ok("B6 the fit is judged against the room", (() => { const room = sw.innateWarpBudget(cpp.innateWarpRoom(6, 4)); return sw.innateWarpFits({ ppSpent: 2, rawPP: 0 }, room).ok === true && same(sw.innateWarpFits({ ppSpent: 3, rawPP: 0 }, room), { ok: false, spent: 3, budget: 2, over: 1 }); })());

/* ---- C. what counts as "PP expended" for a rule that counts them -------- */
ok("C1 an innate cast counts its level, whatever it printed or warped", cpp.castRiderPP({ innate: true, spellPP: 4, warpPP: 2, metamagicPP: 0, innateLevel: 6 }) === 6 && cpp.castRiderPP({ innate: true, spellPP: 4, warpPP: 0, innateLevel: 6 }) === 6);
ok("C2 below the printed cost it is still the level", cpp.castRiderPP({ innate: true, spellPP: 4, innateLevel: 1 }) === 1);
ok("C3 metamagic paid from the caster's own pool is PP on top", cpp.castRiderPP({ innate: true, spellPP: 4, warpPP: 2, metamagicPP: 3, innateLevel: 6, poolPP: 3 }) === 9);
ok("C4 an item's cast is untouched: the PP the item releases it at", cpp.castRiderPP({ innate: true, itemCast: true, itemPP: 5, spellPP: 3, metamagicPP: 2, innateLevel: 12 }) === 7);
ok("C5 an ordinary cast is untouched", cpp.castRiderPP({ totalPP: 7, innateLevel: 12, poolPP: 3 }) === 7);
ok("C6 a cantrip is 0", cpp.castRiderPP({ cantrip: true, innate: true, innateLevel: 9 }) === 0);
ok("C7 a caller that gives no level gets the old count", cpp.castRiderPP({ innate: true, spellPP: 3, warpPP: 2, metamagicPP: 1 }) === 6);
ok("C8 a module metamagic's apply() is told the same", cpp.metamagicCastPP({ innate: true, spellPP: 4, basePP: 0, warpPP: 2, metamagicPP: 2, innateLevel: 9, poolPP: 2 }) === 11 && cpp.metamagicCastPP({ basePP: 3, warpPP: 2, metamagicPP: 1 }) === 6);

/* ---- D. the cast workflow ---------------------------------------------- */
const cw = read("module", "magic", "cast-workflow.mjs");
ok("D1 the cast's PP and its warping room are worked out together, for an innate and not an item's", /const innatePP = \(isInnate && !isItemCast\) \? innateCastPP\(innateLevel\) : 0;\n  const innateBudget = \(isInnate && !isItemCast\) \? innateWarpBudget\(innateWarpRoom\(innateLevel, spellData\.ppCost\)\) : 0;/.test(cw));
ok("D2 what the spell's own effects read as its PP: the level for an innate cast, what was paid otherwise", /const castAtPP = \(isInnate && !isItemCast\) \? innatePP : totalPP;/.test(cw));
ok("D3 the effects' roll data reads it", /level: characterLevel, casterLevel, pp: castAtPP, saveDC: nominalSaveDC,/.test(cw) && !/pp: totalPP, saveDC: nominalSaveDC/.test(cw));
ok("D4 so do a shape change arriving and Spell Turning", (cw.match(/castTotal: shapeTotal, castPP: castAtPP, castId/g) ?? []).length === 2 && /spellPP: castAtPP, castTotal:/.test(cw));
ok("D5 paying is untouched: an innate cast still costs nothing", /const totalPP = Math\.max\(\n    \(isCantrip \|\| isInnate\) \? 0 : 1,/.test(cw) && /if \(!isInnate && totalPP > cap\) \{/.test(cw));
ok("D6 the rider count is given the level and the pool's part", /innateLevel: \(isInnate && !isItemCast\) \? innateLevel : null, poolPP: Number\(mmx\?\.ppSpent \?\? 0\)\n  \}\);/.test(cw) && /innateLevel: \(isInnate && !isItemCast\) \? innateLevel : null, poolPP: moduleTakenPP\(mmxOffers, mmxTaken\)\n  \}\);/.test(cw));
ok("D7 the chooser says what the cast is and what is left", /Innate spell-like — cast at <strong>\$\{innatePP\} PP<\/strong> \(\$\{innateAt\.itemName \? innateLevelWord : "your level"\}\)\. The spell itself is \$\{Math\.max\(0, Math\.trunc\(Number\(spellData\.ppCost\) \|\| 0\)\)\} PP of that, leaving <strong>\$\{innateBudget\} PP<\/strong> of <strong>free<\/strong> warping\./.test(cw));
ok("D8 the card says what it was cast at", /`<strong>Innate spell<\/strong> — cast at \$\{innatePP\} PP \(\$\{innateLevelWord\}\), none of your own spent\$\{tradition \? `, \$\{tradition\}` : ""\}\.`/.test(cw) && !/warping free up to/.test(cw));
ok("D9 with no room the chooser does not open (as before, on its budget)", /const warpChooserOpen = !isCantrip && !isItemCast && !stored && \(!isInnate \|\| innateBudget > 0\) && !threaded;/.test(cw));
ok("D10 the gate that refuses a spell above the level is untouched", /allowance: innatePPAllowanceOf\(spell\)/.test(cw));

/* ---- E. Shape Of The Animal's prompt ----------------------------------- */
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "v3721-8-"));
fs.cpSync(path.join(SYSTEM_ROOT, "packs", "spells"), tmp, { recursive: true });
const db = new ClassicLevel(tmp, { valueEncoding: "json" });
let sota = null; const priced = [];
for await (const [key, value] of db.iterator()) {
  if (!key.startsWith("!items!") || value?.type !== "spell") continue;
  if (value.name === "Shape Of The Animal") sota = value;
  if (/cost the same \d+ AP/.test(String(value.system?.modePrompt ?? ""))) priced.push(value.name);
}
await db.close();
fs.rmSync(tmp, { recursive: true, force: true });
const NEW = "Shape Of The Animal offers two base forms. Both forms cost the same; the form chooses the numbers. Speed is SET by the form rather than adjusted, so it is stated on the card for you to apply.";
ok("E1 the prompt names no price", sota?.system?.modePrompt === NEW, sota?.system?.modePrompt);
ok("E2 no spell's form prompt names one", priced.length === 0, priced.join());
ok("E3 the forms themselves are untouched: two, at 2 AP", Array.isArray(sota?.system?.apOptions) && sota.system.apOptions.length === 2 && sota.system.apOptions.every((o) => o.ap === 2) && sota.system.ppCost === 4);
ok("E4 its temporary HP still reads the cast's PP", JSON.stringify(sota?.system?.apOptions ?? "").includes("@pp"));
const { PACK_REPAIRS } = await load("module", "data", "pack-repairs.mjs");
const repair = PACK_REPAIRS.find((r) => r.id === "shape-of-the-animal-prompt");
ok("E5 owned copies are repaired, old value matched", repair?.pack === "spells" && repair.name === "Shape Of The Animal" && repair.field === "modePrompt" && repair.since === "3.721.8" && repair.to === NEW && repair.from === NEW.replace("Both forms cost the same;", "Both cost the same 2 AP;"));
const author = await load("tools", "author-shape-animal-prompt.mjs");
ok("E6 the authoring tool swaps the same sentence", repair?.from.replace(author.OLD_SENTENCE, author.NEW_SENTENCE) === repair?.to && repair.from.includes(author.OLD_SENTENCE));
const mig = read("module", "migration.mjs");
ok("E7 the owned-copy pass is re-gated so each world reads its copies again", /export const TRG_SCHEMA_VERSION = "3\.721\.(?:8|35|39|51|52|85|95)";/.test(mig) /* 3.721.39 (R-0097) and 3.721.51 (R-0112) raised it again */ && /runIf\("3\.721\.(?:8|35)", "stale owned copies of repaired pack items"/.test(mig));

/* ---- Z ------------------------------------------------------------------ */
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.8 or later, in both files", atLeast(system.version, "3.721.8") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-8: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-8: OK — ${checks} checks.\n`);
