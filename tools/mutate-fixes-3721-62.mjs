#!/usr/bin/env node
/** mutate-fixes-3721-62 — each break of R-0123 (character sheet colours) must fail verify-fixes-3721-62. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const R = M("module", "sheet-colour.mjs");
const W = M("module", "sheet-colour-workflow.mjs");
const S = M("module", "sheets", "actor-sheet.mjs");
const CSS = M("styles", "trg-prime.css");
const CHECK = M("tools", "verify-fixes-3721-62.mjs");

const MUTATIONS = [
  { file: R, name: "short hex not expanded", from: "if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;", to: "if (short) return \"\";", breaks: "A1" },
  { file: R, name: "the wheel's hue turned the wrong way", from: "const h = ((Math.atan2(-num(y), num(x)) * 180) / Math.PI + 360) % 360;", to: "const h = ((Math.atan2(num(y), num(x)) * 180) / Math.PI + 360) % 360;", breaks: "A6" },
  { file: R, name: "saturation past the rim", from: "const s = Math.min(1, Math.hypot(num(x), num(y)));", to: "const s = Math.hypot(num(x), num(y));", breaks: "A6" },
  { file: R, name: "strength not clamped", from: "strength: clamp(num(raw?.strength, STRENGTH.initial), STRENGTH.min, STRENGTH.max)", to: "strength: num(raw?.strength, STRENGTH.initial)", breaks: "A8" },
  { file: R, name: "the tint drawn with the setting off", from: "  if (!enabled) return null;\n", to: "", breaks: "A9" },
  { file: R, name: "green and blue swapped", from: "return { r: Math.round((r1 + m) * 255), g: Math.round((g1 + m) * 255), b: Math.round((b1 + m) * 255) };", to: "return { r: Math.round((r1 + m) * 255), g: Math.round((b1 + m) * 255), b: Math.round((g1 + m) * 255) };", breaks: "A4" },
  { file: W, name: "on for every world", from: "    type: Boolean,\n    default: false,\n    onChange", to: "    type: Boolean,\n    default: true,\n    onChange", breaks: "B1" },
  { file: W, name: "anyone may colour any sheet", from: "export const sheetColourAllowed = (actor) => sheetColoursEnabled() && Boolean(actor?.isOwner);", to: "export const sheetColourAllowed = (actor) => sheetColoursEnabled();", breaks: "B3" },
  { file: W, name: "a cancel leaves the preview", from: "  // Whatever happened, the sheet shows what is now stored (a cancel puts it back).\n  applySheetTint(sheetElement, actor);\n", to: "", breaks: "B8" },
  { file: W, name: "Clear keeps the colour", from: "    await actor.unsetFlag(SYSTEM_ID, SHEET_COLOUR_FLAG);\n", to: "", breaks: "B7" },
  { file: W, name: "the canvas written into the content", from: "      root.querySelector(\".trg-wheel-box\").prepend(canvas);\n", to: "", breaks: "B9b" },
  { file: S, name: "the button shown to everyone", from: "\n      .filter((c) => c.action !== \"openSheetColour\" || sheetColourAllowed(this.actor));", to: ";", breaks: "B4" },
  { file: S, name: "the tint never drawn", from: "    applySheetTint(this.element, this.actor);\n", to: "", breaks: "B5" },
  { file: R, name: "the banner's wash goes opaque", from: "Math.min(0.85, c.strength * 1.6)", to: "c.strength * 1.6", breaks: "A9b" },
  { file: W, name: "the strong and soft washes left behind when cleared", from: "const TINT_PROPS = [\"--trg-sheet-tint\", \"--trg-sheet-tint-strong\", \"--trg-sheet-tint-soft\", \"--trg-sheet-accent\"];", to: "const TINT_PROPS = [\"--trg-sheet-tint\", \"--trg-sheet-accent\"];", breaks: "B10b" },
  { file: CSS, name: "the cards untouched", from: "      linear-gradient(var(--trg-sheet-tint-soft), var(--trg-sheet-tint-soft)),\n", to: "", breaks: "B10b" },
  { file: CSS, name: "the tint replaces the parchment", from: "      linear-gradient(var(--trg-sheet-tint), var(--trg-sheet-tint)),\n", to: "      var(--trg-sheet-tint),\n", breaks: "B10" }
];

function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([...new Set(MUTATIONS.map((m) => m.file)), CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-62: verify already fails on an unmodified tree.\n");
    guard.release();
    process.exit(2);
  }
  for (const m of MUTATIONS) {
    const original = fs.readFileSync(m.file, "utf8");
    if (m.edit) {
      const changed = m.edit(original);
      if (changed === original) { results.push({ name: m.name, state: "ANCHOR MISSING" }); continue; }
      fs.writeFileSync(m.file, changed);
      const survivedEdit = run();
      fs.writeFileSync(m.file, original);
      results.push({ name: m.name, state: survivedEdit ? "SURVIVED" : "caught", breaks: m.breaks });
      continue;
    }
    const occurrences = original.split(m.from).length - 1;
    if (m.all && occurrences > 0) {
      fs.writeFileSync(m.file, original.split(m.from).join(m.to));
      const survivedAll = run();
      fs.writeFileSync(m.file, original);
      results.push({ name: m.name, state: survivedAll ? "SURVIVED" : "caught", breaks: m.breaks });
      continue;
    }
    if (occurrences !== 1) {
      results.push({ name: m.name, state: occurrences === 0 ? "ANCHOR MISSING" : `ANCHOR x${occurrences}` });
      continue;
    }
    fs.writeFileSync(m.file, original.replace(m.from, m.to));
    const survived = run();
    fs.writeFileSync(m.file, original);
    results.push({ name: m.name, state: survived ? "SURVIVED" : "caught", breaks: m.breaks });
  }
} finally {
  guard.restore();
  guard.release();
}

const bad = results.filter((r) => r.state !== "caught");
for (const r of results) {
  process.stdout.write(`  ${r.state === "caught" ? "caught  " : r.state.padEnd(8)}  ${r.name}\n`);
  if (r.state === "SURVIVED") process.stdout.write(`            should have broken: ${r.breaks}\n`);
}
process.stdout.write(
  bad.length
    ? `\nmutate-fixes-3721-62: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-62: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
