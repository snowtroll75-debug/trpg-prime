/**
 * SHEET COLOUR (3.721.62, R-0123). Graham, 16 December 2026: "the ability to
 * change the background colour of character sheets with an in-built
 * colourwheel just to give different characters a bit of individuality …
 * an option that could be turned on and off in settings."
 *
 * Pure rules: no Foundry, so the checks can drive them. The world setting,
 * the header button and the colour-wheel window are in
 * sheet-colour-workflow.mjs; the tint is drawn by styles/trg-prime.css from
 * two custom properties the sheet sets on itself.
 *
 * A character keeps its choice on the actor, `flags.trg-prime.sheetColour`:
 *   { colour: "#rrggbb", strength: 0.05–0.8 }
 * so every player and the GM see the same colour. The tint lies over the
 * parchment, never replaces it, so the text stays on paper.
 */
export const SHEET_COLOUR_FLAG = "sheetColour";
export const SHEET_COLOUR_SETTING = "sheetColours";
export const STRENGTH = Object.freeze({ min: 0.05, max: 0.8, initial: 0.35 });

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, fallback = 0) => (Number.isFinite(Number(v)) ? Number(v) : fallback);

/** "#abc" or "#aabbcc" (any case) as "#aabbcc"; anything else as "". */
function normaliseHex(raw) {
  const s = String(raw ?? "").trim().toLowerCase();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(s);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
  return /^#[0-9a-f]{6}$/.test(s) ? s : "";
}

export function hexToRgb(hex) {
  const h = normaliseHex(hex);
  if (!h) return null;
  return { r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16) };
}

export function rgbToHex({ r, g, b }) {
  const part = (v) => clamp(Math.round(num(v)), 0, 255).toString(16).padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`;
}

/** Hue in degrees [0, 360), saturation and value in [0, 1]. */
export function hsvToRgb({ h, s, v }) {
  const hue = ((num(h) % 360) + 360) % 360;
  const sat = clamp(num(s), 0, 1);
  const val = clamp(num(v), 0, 1);
  const c = val * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = val - c;
  const [r1, g1, b1] = hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x];
  return { r: Math.round((r1 + m) * 255), g: Math.round((g1 + m) * 255), b: Math.round((b1 + m) * 255) };
}

export function rgbToHsv({ r, g, b }) {
  const [R, G, B] = [r, g, b].map((v) => clamp(num(v), 0, 255) / 255);
  const max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min;
  let h = 0;
  if (d) {
    if (max === R) h = 60 * (((G - B) / d) % 6);
    else if (max === G) h = 60 * ((B - R) / d + 2);
    else h = 60 * ((R - G) / d + 4);
  }
  return { h: (h + 360) % 360, s: max ? d / max : 0, v: max };
}

/**
 * The point on the wheel (centre 0,0, radius 1) as hue and saturation:
 * angle is hue (0° at the right, going round anticlockwise as the eye reads
 * a colour wheel), distance is saturation. Outside the wheel clamps to its rim.
 */
export function wheelPointToHs(x, y) {
  const s = Math.min(1, Math.hypot(num(x), num(y)));
  const h = ((Math.atan2(-num(y), num(x)) * 180) / Math.PI + 360) % 360;
  return { h, s };
}
export function hsToWheelPoint(h, s) {
  const a = (num(h) * Math.PI) / 180;
  const r = clamp(num(s), 0, 1);
  return { x: Math.cos(a) * r, y: -Math.sin(a) * r };
}

/** A stored choice made safe to use, or null for "no colour". */
export function sheetColourOf(raw) {
  const colour = normaliseHex(raw?.colour);
  if (!colour) return null;
  return { colour, strength: clamp(num(raw?.strength, STRENGTH.initial), STRENGTH.min, STRENGTH.max) };
}

/**
 * The custom properties the sheet sets on itself, or null when nothing should
 * be drawn: the setting is off, or the character has no colour.
 */
export function sheetTintStyle(raw, enabled) {
  if (!enabled) return null;
  const c = sheetColourOf(raw);
  if (!c) return null;
  const { r, g, b } = hexToRgb(c.colour);
  const round = (x) => Math.round(x * 100) / 100;
  const a = round(c.strength);
  return {
    // Over the parchment between the cards.
    "--trg-sheet-tint": `rgb(${r} ${g} ${b} / ${a})`,
    // Over the dark banner and the tab bar, which carry the colour most: stronger, but never opaque.
    "--trg-sheet-tint-strong": `rgb(${r} ${g} ${b} / ${round(Math.min(0.85, c.strength * 1.6))})`,
    // Over the cards, which hold the text: a light wash.
    "--trg-sheet-tint-soft": `rgb(${r} ${g} ${b} / ${round(c.strength * 0.4)})`,
    "--trg-sheet-accent": `rgb(${r} ${g} ${b})`
  };
}
