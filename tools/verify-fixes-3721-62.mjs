#!/usr/bin/env node
/**
 * verify-fixes-3721-62 — character sheet colours (R-0123). Graham, 16
 * December 2026: change the background colour of character sheets with an
 * in-built colour wheel, as an option turned on and off in settings.
 *
 *   A  the colour rules (sheet-colour.mjs), driven
 *   B  the setting, the header button and the tint (workflow, sheet, CSS)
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

const C = await mod("sheet-colour.mjs");

/* A — the rules */
eq("A1 hex is read in either length and case, and nonsense is no colour", [C.sheetColourOf({ colour: "#ABC" })?.colour, C.sheetColourOf({ colour: "#7A2230" })?.colour, C.hexToRgb("red"), C.hexToRgb("#12345"), C.sheetColourOf({ colour: null })], ["#aabbcc", "#7a2230", null, null, null]);
eq("A2 hex and RGB round-trip", C.rgbToHex(C.hexToRgb("#7a2230")), "#7a2230");
eq("A3 RGB is clamped into range", C.rgbToHex({ r: 300, g: -4, b: 127.6 }), "#ff0080");
eq("A4 the primaries on the wheel", [C.hsvToRgb({ h: 0, s: 1, v: 1 }), C.hsvToRgb({ h: 120, s: 1, v: 1 }), C.hsvToRgb({ h: 240, s: 1, v: 1 }), C.hsvToRgb({ h: 0, s: 0, v: 0.5 })], [{ r: 255, g: 0, b: 0 }, { r: 0, g: 255, b: 0 }, { r: 0, g: 0, b: 255 }, { r: 128, g: 128, b: 128 }]);
ok("A5 HSV and RGB round-trip across the wheel", [0, 37, 90, 155, 200, 271, 333].every((h) => { const rgb = C.hsvToRgb({ h, s: 0.7, v: 0.8 }); const back = C.hsvToRgb(C.rgbToHsv(rgb)); return Math.abs(back.r - rgb.r) <= 1 && Math.abs(back.g - rgb.g) <= 1 && Math.abs(back.b - rgb.b) <= 1; }));
{
  const right = C.wheelPointToHs(1, 0), top = C.wheelPointToHs(0, -1), outside = C.wheelPointToHs(3, 0), centre = C.wheelPointToHs(0, 0);
  ok("A6 the wheel: hue by angle (0° right, 90° top), saturation by distance, clamped at the rim", Math.round(right.h) === 0 && right.s === 1 && Math.round(top.h) === 90 && outside.s === 1 && centre.s === 0);
  ok("A7 a hue and saturation land back on the same point", [[0, 1], [90, 0.5], [210, 0.8]].every(([h, s]) => { const p = C.hsToWheelPoint(h, s); const q = C.wheelPointToHs(p.x, p.y); return Math.abs(q.h - h) < 0.01 && Math.abs(q.s - s) < 1e-9; }));
}
eq("A8 a stored choice made safe: strength clamped, a missing one the default, a bad colour none", [C.sheetColourOf({ colour: "#ABCDEF", strength: 2 }), C.sheetColourOf({ colour: "#abcdef" }), C.sheetColourOf({ colour: "blue", strength: 0.3 }), C.sheetColourOf(undefined)], [{ colour: "#abcdef", strength: 0.8 }, { colour: "#abcdef", strength: 0.35 }, null, null]);
eq("A9 the tint: drawn only with the setting on and a colour chosen", [C.sheetTintStyle({ colour: "#7a2230", strength: 0.4 }, true), C.sheetTintStyle({ colour: "#7a2230", strength: 0.4 }, false), C.sheetTintStyle(null, true)], [{ "--trg-sheet-tint": "rgb(122 34 48 / 0.4)", "--trg-sheet-tint-strong": "rgb(122 34 48 / 0.64)", "--trg-sheet-tint-soft": "rgb(122 34 48 / 0.16)", "--trg-sheet-accent": "rgb(122 34 48)" }, null, null]);
ok("A9b the banner's wash is never opaque, even at full strength", /\/ 0\.85\)$/.test(C.sheetTintStyle({ colour: "#7a2230", strength: 0.8 }, true)["--trg-sheet-tint-strong"]));
ok("A10 the strength range never hides the parchment", C.STRENGTH.min > 0 && C.STRENGTH.max <= 0.8 && C.STRENGTH.initial >= C.STRENGTH.min && C.STRENGTH.initial <= C.STRENGTH.max);

/* B — the setting, the button and the tint */
{
  const W = read("module", "sheet-colour-workflow.mjs");
  const S = read("module", "sheets", "actor-sheet.mjs");
  const ST = read("module", "settings.mjs");
  const CSS = read("styles", "trg-prime.css");
  ok("B1 a world setting, shown in the settings, off until the GM turns it on", /game\.settings\.register\(SYSTEM_ID, SHEET_COLOUR_SETTING, \{[\s\S]*?scope: "world",\s*config: true,\s*type: Boolean,\s*default: false,/.test(W) && /registerSheetColourSetting\(\);/.test(ST));
  ok("B2 turning it on or off redraws the open actor sheets", /onChange: \(\) => \{\n\s+for \(const app of foundry\.applications\.instances\.values\(\)\) \{\n\s+if \(app\.document instanceof Actor && app\.rendered/.test(W));
  ok("B3 only the character's owner (or the GM), and only while the setting is on", /export const sheetColourAllowed = \(actor\) => sheetColoursEnabled\(\) && Boolean\(actor\?\.isOwner\);/.test(W));
  ok("B4 the header button is hidden from anyone else", /\.filter\(\(c\) => c\.action !== "openSheetColour" \|\| sheetColourAllowed\(this\.actor\)\);/.test(S) && /action: "openSheetColour"/.test(S) && /openSheetColour: TRGActorSheet\.openSheetColour,/.test(S));
  ok("B5 every render draws the tint (or clears it)", /_onRender\(context, options\) \{\n(?:\s*\/\/.*\n\s+nestContents\(.*\);\n(?:\s+wireAmounts\(.*\);\n)?)?(?:\s+markDraggable\(this\.element, this\.actor\);\n)?\s+super\._onRender\?\.\(context, options\);\n(?:\s*\/\/.*\n)*\s+applySheetTint\(this\.element, this\.actor\);/.test(S));
  ok("B6 the tint class comes off with the setting off or no colour", /element\.classList\.toggle\("trg-sheet-tinted", Boolean\(style\)\);/.test(W) && /for \(const p of TINT_PROPS\) element\.style\.removeProperty\(p\);/.test(W));
  ok("B7 the choice is kept on the character for everyone; Clear removes it", /await actor\.setFlag\(SYSTEM_ID, SHEET_COLOUR_FLAG, \{ colour: result\.colour, strength:/.test(W) && /await actor\.unsetFlag\(SYSTEM_ID, SHEET_COLOUR_FLAG\);/.test(W));
  ok("B8 closing without saving puts the sheet back", /\/\/ Whatever happened, the sheet shows what is now stored \(a cancel puts it back\)\.\n\s+applySheetTint\(sheetElement, actor\);/.test(W));
  ok("B9b the wheel's canvas is made in code (the dialog's content is cleaned of canvas elements)", !/<canvas/.test(W) && /const canvas = document\.createElement\("canvas"\);[\s\S]{0,200}root\.querySelector\("\.trg-wheel-box"\)\.prepend\(canvas\);/.test(W));
  ok("B9 the wheel is painted from the same rule the click reads", /const \{ h, s \} = wheelPointToHs\(dx, dy\);/.test(W) && /const \{ h, s \} = wheelPointToHs\(x, y\);/.test(W));
  ok("B10b the banner, the tab bar and the cards carry the colour over their own backgrounds", /\.trg-prime\.sheet\.trg-sheet-tinted \.sheet-header \{\n\s+background:[\s\S]*?linear-gradient\(var\(--trg-sheet-tint-strong\), var\(--trg-sheet-tint-strong\)\),\n\s+linear-gradient\(90deg, var\(--trg-burgundy-dark\)/.test(CSS) && /\.trg-prime\.sheet\.trg-sheet-tinted \.sheet-tabs \{\n\s+background:\n\s+linear-gradient\(var\(--trg-sheet-tint-strong\)/.test(CSS) && /\.trg-prime\.sheet\.trg-sheet-tinted \.ornate-card \{\n\s+background:[\s\S]*?linear-gradient\(var\(--trg-sheet-tint-soft\), var\(--trg-sheet-tint-soft\)\),\n\s+rgb\(248 238 215 \/ 62%\);/.test(CSS) && /const TINT_PROPS = \["--trg-sheet-tint", "--trg-sheet-tint-strong", "--trg-sheet-tint-soft", "--trg-sheet-accent"\];/.test(W));
  ok("B10 the CSS lays the tint over the parchment and marks the header", /\.trg-prime\.sheet\.trg-sheet-tinted \.window-content \{\n\s+background:\n\s+linear-gradient\(var\(--trg-sheet-tint\), var\(--trg-sheet-tint\)\),[\s\S]*?var\(--trg-parchment\);/.test(CSS) && /\.trg-prime\.sheet\.trg-sheet-tinted \.window-header \{\n\s+box-shadow: inset 0 -3px 0 var\(--trg-sheet-accent\);/.test(CSS));
}

/* Z — records */
ok("Z1 repair log", /## R-0123 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("Z2 notes", ["Character Sheet Colours", "colour wheel"].every((w) => read("Reports/release-notes-3.721.62.md").includes(w)));
ok("Z3 the version", (() => { const [a, b, c] = JSON.parse(read("system.json")).version.split(".").map(Number); return a > 3 || b > 721 || c >= 62; })());

if (failures.length) { console.log(`verify-fixes-3721-62: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-62: OK — ${checks} checks.`);
