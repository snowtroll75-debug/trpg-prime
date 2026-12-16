/**
 * SHEET COLOUR, the Foundry side (3.721.62, R-0123). The rules are in
 * sheet-colour.mjs.
 *
 *   registerSheetColourSetting  the world setting (GM): on or off
 *   applySheetTint              draws a character's colour on its sheet
 *   sheetColourAllowed          whether this user may choose it
 *   openSheetColourPicker       the colour-wheel window
 */
import {
  SHEET_COLOUR_FLAG, SHEET_COLOUR_SETTING, STRENGTH, hsvToRgb, rgbToHex, hexToRgb, rgbToHsv,
  wheelPointToHs, hsToWheelPoint, sheetColourOf, sheetTintStyle
} from "./sheet-colour.mjs";

const SYSTEM_ID = "trg-prime";
const TINT_PROPS = ["--trg-sheet-tint", "--trg-sheet-tint-strong", "--trg-sheet-tint-soft", "--trg-sheet-accent"];
const WHEEL = 180;

export function registerSheetColourSetting() {
  game.settings.register(SYSTEM_ID, SHEET_COLOUR_SETTING, {
    name: "Character Sheet Colours",
    hint: "Lets each character's owner tint its sheet with a colour of their choosing (the palette button in the sheet's header), so characters are easy to tell apart. Everyone sees the same colour. Turn off to hide the button and show every sheet in plain parchment; the colours chosen are kept for when it is turned back on.",
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
    onChange: () => {
      for (const app of foundry.applications.instances.values()) {
        if (app.document instanceof Actor && app.rendered && app.element?.classList?.contains("actor")) app.render();
      }
    }
  });
}

const sheetColoursEnabled = () => {
  try { return Boolean(game.settings.get(SYSTEM_ID, SHEET_COLOUR_SETTING)); } catch { return false; }
};

/** The owner of the character, or the GM, while the setting is on. */
export const sheetColourAllowed = (actor) => sheetColoursEnabled() && Boolean(actor?.isOwner);

/** Draw (or clear) the character's tint on its sheet's element. */
export function applySheetTint(element, actor, override = undefined) {
  if (!element?.style) return;
  const style = sheetTintStyle(override === undefined ? actor?.getFlag?.(SYSTEM_ID, SHEET_COLOUR_FLAG) : override, sheetColoursEnabled());
  element.classList.toggle("trg-sheet-tinted", Boolean(style));
  for (const p of TINT_PROPS) element.style.removeProperty(p);
  if (style) for (const [p, v] of Object.entries(style)) element.style.setProperty(p, v);
}

/** Paint the wheel: hue round, saturation outwards, at the chosen brightness. */
function paintWheel(canvas, v) {
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(WHEEL, WHEEL);
  const r = WHEEL / 2;
  for (let y = 0; y < WHEEL; y++) {
    for (let x = 0; x < WHEEL; x++) {
      const dx = (x + 0.5 - r) / r, dy = (y + 0.5 - r) / r;
      const i = (y * WHEEL + x) * 4;
      const d = Math.hypot(dx, dy);
      if (d > 1) { img.data[i + 3] = 0; continue; }
      const { h, s } = wheelPointToHs(dx, dy);
      const c = hsvToRgb({ h, s, v });
      img.data[i] = c.r; img.data[i + 1] = c.g; img.data[i + 2] = c.b;
      img.data[i + 3] = d > 0.985 ? Math.round(255 * (1 - (d - 0.985) / 0.015)) : 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * The colour-wheel window. Changes show on the sheet as they are made;
 * Save keeps them on the character, Clear removes the colour, and closing
 * without saving puts the sheet back as it was.
 */
export async function openSheetColourPicker(actor, sheetElement) {
  if (!sheetColourAllowed(actor)) return ui.notifications?.warn("Sheet colours are turned off, or this is not your character.");
  const stored = sheetColourOf(actor.getFlag(SYSTEM_ID, SHEET_COLOUR_FLAG));
  const start = stored ?? { colour: "#7a2230", strength: STRENGTH.initial };
  let hsv = rgbToHsv(hexToRgb(start.colour));
  let strength = start.strength;
  const pct = (x) => Math.round(x * 100);
  const content = `
    <div class="trg-sheet-colour-picker" style="display:flex;gap:14px;align-items:flex-start">
      <div class="trg-wheel-box" style="position:relative;width:${WHEEL}px;height:${WHEEL}px;flex:none">
        <div class="trg-wheel-marker" style="position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border:2px solid #fff;border-radius:50%;box-shadow:0 0 2px 1px rgb(0 0 0 / 70%);pointer-events:none"></div>
      </div>
      <div style="flex:1;display:flex;flex-direction:column;gap:8px;min-width:150px">
        <label>Brightness <input type="range" name="value" min="0" max="100" step="1" value="${pct(hsv.v)}" style="width:100%"></label>
        <label>Strength of tint <input type="range" name="strength" min="${pct(STRENGTH.min)}" max="${pct(STRENGTH.max)}" step="1" value="${pct(strength)}" style="width:100%"></label>
        <label>Colour <input type="text" name="hex" value="${start.colour}" maxlength="7" style="width:6em;font-family:monospace"></label>
        <div class="trg-colour-swatch" style="height:28px;border-radius:4px;border:1px solid rgb(0 0 0 / 40%)"></div>
        <p class="hint" style="margin:0;font-size:0.85em">The sheet shows the colour as you choose it. Save keeps it on ${foundry.utils.escapeHTML?.(actor.name) ?? actor.name} for everyone.</p>
      </div>
    </div>`;

  const preview = () => {
    const colour = rgbToHex(hsvToRgb(hsv));
    applySheetTint(sheetElement, actor, { colour, strength });
    return colour;
  };

  const result = await foundry.applications.api.DialogV2.wait({
    window: { title: `Sheet Colour — ${actor.name}`, icon: "fa-solid fa-palette" },
    position: { width: 420 },
    content,
    rejectClose: false,
    buttons: [
      { action: "save", label: "Save", icon: "fa-solid fa-check", default: true, callback: () => ({ action: "save", colour: rgbToHex(hsvToRgb(hsv)), strength }) },
      { action: "clear", label: "Clear", icon: "fa-solid fa-eraser", callback: () => ({ action: "clear" }) },
      { action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark", callback: () => ({ action: "cancel" }) }
    ],
    render: (event, dialog) => {
      const root = dialog.element ?? event?.target?.element;
      // MADE HERE, NOT IN THE CONTENT (found live, 16 December): the dialog's content is cleaned
      // of canvas elements, so a wheel written into it never appears.
      const canvas = document.createElement("canvas");
      canvas.width = WHEEL;
      canvas.height = WHEEL;
      canvas.style.cssText = "cursor:crosshair;border-radius:50%;display:block";
      root.querySelector(".trg-wheel-box").prepend(canvas);
      const marker = root.querySelector(".trg-wheel-marker");
      const value = root.querySelector("input[name=value]");
      const str = root.querySelector("input[name=strength]");
      const hex = root.querySelector("input[name=hex]");
      const swatch = root.querySelector(".trg-colour-swatch");
      const sync = ({ fromHex = false } = {}) => {
        const colour = preview();
        const p = hsToWheelPoint(hsv.h, hsv.s);
        marker.style.left = `${(p.x + 1) * WHEEL / 2}px`;
        marker.style.top = `${(p.y + 1) * WHEEL / 2}px`;
        swatch.style.background = colour;
        if (!fromHex) hex.value = colour;
      };
      paintWheel(canvas, hsv.v);
      sync();
      const pick = (ev) => {
        const box = canvas.getBoundingClientRect();
        const x = ((ev.clientX - box.left) / box.width) * 2 - 1;
        const y = ((ev.clientY - box.top) / box.height) * 2 - 1;
        const { h, s } = wheelPointToHs(x, y);
        hsv = { ...hsv, h, s };
        sync();
      };
      canvas.addEventListener("pointerdown", (ev) => {
        canvas.setPointerCapture(ev.pointerId);
        pick(ev);
        const move = (e) => pick(e);
        canvas.addEventListener("pointermove", move);
        canvas.addEventListener("pointerup", () => canvas.removeEventListener("pointermove", move), { once: true });
      });
      value.addEventListener("input", () => { hsv = { ...hsv, v: Number(value.value) / 100 }; paintWheel(canvas, hsv.v); sync(); });
      str.addEventListener("input", () => { strength = Number(str.value) / 100; sync(); });
      hex.addEventListener("change", () => {
        const rgb = hexToRgb(hex.value);
        if (!rgb) { hex.value = rgbToHex(hsvToRgb(hsv)); return; }
        hsv = rgbToHsv(rgb);
        value.value = String(pct(hsv.v));
        paintWheel(canvas, hsv.v);
        sync({ fromHex: true });
      });
    }
  });

  if (result?.action === "save") {
    await actor.setFlag(SYSTEM_ID, SHEET_COLOUR_FLAG, { colour: result.colour, strength: Math.round(result.strength * 100) / 100 });
  } else if (result?.action === "clear") {
    await actor.unsetFlag(SYSTEM_ID, SHEET_COLOUR_FLAG);
  }
  // Whatever happened, the sheet shows what is now stored (a cancel puts it back).
  applySheetTint(sheetElement, actor);
}
