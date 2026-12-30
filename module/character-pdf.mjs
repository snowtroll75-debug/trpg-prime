/**
 * THE CHARACTER SHEET AS A PDF (3.721.135, R-0213).
 *
 * Graham, 30 December 2026: "a macro ... to export an actor sheet to a pdf
 * character sheet ... in the same format as that of the sample character sheet
 * in the Core Rulebook"; "Printed page not editable".
 *
 * The rulebook's two pages are the pictures in assets/character-sheet, and the
 * boxes below are measured on them in pixels. This file turns a character's
 * figures into what is written where. It knows no Foundry and does no reading of
 * its own: character-pdf-workflow.mjs hands it the figures.
 *
 * WHAT DOES NOT FIT GOES ON A FURTHER PAGE, never off the edge and never lost.
 */
import { textWidth } from "./pdf-writer.mjs";

const PAPER = Object.freeze({ width: 595.28, height: 841.89 });
const MORE = "Continued on a further page";

const whole = (v) => Math.round((Number(v) || 0) * 100) / 100;
const signed = (v) => (whole(v) > 0 ? `+${whole(v)}` : String(whole(v)).replace("-", "−"));

/* ---- the figures ---------------------------------------------------------- */

/**
 * A total in the sheet's boxes. Whatever has no box of its own is in the last,
 * so the boxes always add up to the total beside them.
 */
export function attributeBoxes(attribute) {
  const base = whole(attribute?.base);
  const race = whole(attribute?.breakdown?.byType?.race);
  return { base, race, mod: whole(whole(attribute?.total) - base - race), total: whole(attribute?.total) };
}

export function saveBoxes(save) {
  const base = whole(save?.classTable);
  const race = whole(save?.breakdown?.byType?.race);
  return { base, race, mod: whole(whole(save?.total) - base - race), total: whole(save?.total) };
}

export function defenceBoxes(defence, { bdb = 0, shield = 0 } = {}) {
  const by = defence?.breakdown?.byType ?? {};
  // The class slot is the Base Defence Bonus; another class bonus may have beaten it.
  const boxes = {
    base: whole(defence?.base) + whole(bdb), stat: whole(defence?.ability), dodge: whole(by.dodge),
    circ: whole(by.circumstance), item: whole(by.item), shield: whole(shield), status: whole(by.status)
  };
  const total = whole(defence?.total);
  return { ...boxes, misc: whole(total - Object.values(boxes).reduce((a, b) => a + b, 0)), total };
}

export function skillBoxes(skill, stat = 0) {
  const by = skill?.breakdown?.byType ?? {};
  const ranks = whole(skill?.ranks);
  const cls = whole(by.class);
  const bonus = whole(["race", "item", "status", "circumstance"].reduce((sum, key) => sum + whole(by[key]), 0));
  const total = whole(skill?.total);
  return { ranks, bonus, stat: whole(stat), cls, misc: whole(total - ranks - bonus - whole(stat) - cls), total };
}

/* ---- writing in boxes ----------------------------------------------------- */

/** A pen for one page: `fonts` to measure with, `draw` what has been written. */
function pen(fonts) {
  const draw = [];
  const width = (text, size, font = "regular") => textWidth(fonts[font], text, size);
  /** The text cut to a width, with an ellipsis if it had to be. */
  const cut = (text, max, size, font) => {
    let out = String(text);
    if (width(out, size, font) <= max) return out;
    while (out && width(`${out.trimEnd()}…`, size, font) > max) out = out.slice(0, -1);
    return `${out.trimEnd()}…`;
  };
  const write = (text, x, y, size, { font = "regular", colour } = {}) => draw.push({ kind: "text", text: String(text), x, y, size, font, colour });
  return {
    draw, width, cut, write,
    /** One line in a box, made smaller until it fits, cut only as a last resort. */
    fit(text, [x0, y0, x1, y1], { size = 17, min = 9, align = "center", font = "regular", colour, pad = 4 } = {}) {
      const said = String(text ?? "").trim();
      if (!said) return;
      const room = x1 - x0 - pad * 2;
      let at = Math.min(size, (y1 - y0) * 0.86);
      while (at > min && width(said, at, font) > room) at -= 0.25;
      const shown = cut(said, room, at, font);
      const wide = width(shown, at, font);
      const x = align === "left" ? x0 + pad : align === "right" ? x1 - pad - wide : (x0 + x1 - wide) / 2;
      write(shown, x, (y0 + y1) / 2 + at * 0.31, at, { font, colour });
    },
    /**
     * A list down the columns of a box. Smaller if it must be; what still does
     * not fit is handed back.
     */
    list(lines, [x0, y0, x1, y1], { size = 14, min = 11.5, columns = 1, gap = 10, pad = 7 } = {}) {
      const wide = (x1 - x0 - pad * 2 - gap * (columns - 1)) / columns;
      const wrap = (at) => lines.flatMap((line) => wrapText(line, wide, (t) => width(t, at)));
      const rows = (at) => Math.floor((y1 - y0 - pad) / (at * 1.12));
      let at = size;
      while (at > min && wrap(at).length > rows(at) * columns) at -= 0.25;
      const each = rows(at);
      const fits = wrap(at).length <= each * columns;
      const capacity = fits ? Infinity : each * columns - 1;
      const shown = [];
      let used = 0;
      let count = 0;
      for (const line of lines) {
        const wrapped = wrapText(line, wide, (t) => width(t, at));
        if (used + wrapped.length > capacity) break;
        shown.push(...wrapped); used += wrapped.length; count += 1;
      }
      if (!fits) shown.push(MORE);
      shown.forEach((text, i) => {
        const column = Math.floor(i / each);
        write(text, x0 + pad + column * (wide + gap), y0 + pad * 0.4 + (i % each + 0.85) * at * 1.12, at, { colour: text === MORE ? [0.45, 0.08, 0.06] : undefined });
      });
      return lines.slice(count);
    }
  };
}

/** Break a line at its spaces to a width, continuation lines set in a little. */
export function wrapText(text, max, measure) {
  const out = [];
  let line = "";
  for (let word of String(text ?? "").split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (measure(next) <= max) { line = next; continue; }
    if (line.trim()) out.push(line);
    // A single word wider than the box is broken where it must be.
    while (measure(`  ${word}`) > max && word.length > 1) {
      let n = word.length - 1;
      while (n > 1 && measure(`  ${word.slice(0, n)}`) > max) n -= 1;
      out.push(`  ${word.slice(0, n)}`); word = word.slice(n);
    }
    line = `${out.length ? "  " : ""}${word}`;
  }
  if (line.trim()) out.push(line);
  return out;
}

/* ---- page one ------------------------------------------------------------- */

const ROW1 = [104, 132], ROW2 = [163, 192], ROW3 = [225, 256];
const IDENTITY = Object.freeze({
  player: [56, ROW1, 326], name: [342, ROW1, 648], xp: [663, ROW1, 843],
  race: [56, ROW2, 214], heritage: [230, ROW2, 375], size: [390, ROW2, 485], height: [500, ROW2, 590], weight: [602, ROW2, 680], hairEyes: [695, ROW2, 848],
  background: [231, ROW3, 384], ethics: [413, ROW3, 537], deity: [570, ROW3, 690], age: [705, ROW3, 776], gender: [798, ROW3, 874]
});
const ATTRIBUTE_ROWS = Object.freeze([["strength", 298, 329], ["constitution", 340, 371], ["dexterity", 381, 412], ["intelligence", 423, 454], ["wisdom", 465, 496], ["charisma", 507, 538]]);
const ATTRIBUTE_COLUMNS = Object.freeze([["base", 141, 197], ["race", 209, 264], ["mod", 276, 332], ["total", 344, 402]]);
const SAVE_ROWS = Object.freeze([["fortitude", 813, 843], ["reflex", 852, 882], ["will", 891, 921]]);
const SAVE_COLUMNS = Object.freeze([["base", 152, 202], ["race", 212, 263], ["mod", 273, 325], ["total", 335, 394]]);
const DEFENCE = Object.freeze([["base", 57, 120], ["stat", 132, 191], ["dodge", 203, 262], ["circ", 273, 331], ["item", 344, 403], ["shield", 416, 474], ["status", 487, 556], ["misc", 569, 638]]);
const SKILL_TOP = 507, SKILL_STEP = 25, SKILL_ROWS = 26;
const SKILL_COLUMNS = Object.freeze([["ranks", 790, 839], ["bonus", 839, 893], ["stat", 893, 934], ["cls", 934, 982], ["misc", 982, 1025], ["total", 1025, 1077]]);
const ATTACK_ROWS = Object.freeze([[1246, 1268], [1269, 1291], [1291, 1313]]);
const ATTACK_COLUMNS = Object.freeze([["name", 49, 163], ["bonus", 163, 229], ["damage", 229, 343], ["fumble", 343, 419], ["other", 419, 628]]);

function firstPage(f, fonts, over) {
  const p = pen(fonts);
  for (const [key, [x0, [y0, y1], x1]] of Object.entries(IDENTITY)) p.fit(f.identity[key], [x0, y0, x1, y1], { size: 18, align: "left", pad: 7, font: key === "name" ? "bold" : "regular" });
  // A class and its archetypes: on two lines if one would be too small to read.
  const cls = f.identity.classLevel ?? "";
  if (p.width(cls, 14) <= 217 - 56 - 14) p.fit(cls, [56, ROW3[0], 217, ROW3[1]], { size: 18, align: "left", pad: 7 });
  else p.list([cls], [56, ROW3[0], 217, ROW3[1]], { size: 13, min: 8.5, pad: 5 });
  // The picture's own label here read "Diet". Twice, a hair apart, for the weight of its neighbours.
  for (const nudge of [0, 0.6]) p.fit("Deity", [570 + nudge, 200, 640 + nudge, 224], { size: 19.5, align: "left", pad: 6, font: "bold", colour: [0.08, 0.04, 0.02] });
  for (const [key, y0, y1] of ATTRIBUTE_ROWS) for (const [box, x0, x1] of ATTRIBUTE_COLUMNS) p.fit(signed(f.attributes[key]?.[box]), [x0, y0, x1, y1], { size: 20, font: box === "total" ? "bold" : "regular" });
  p.fit(f.hp.value, [492, 293, 576, 336], { size: 25 });
  p.fit(f.hp.max, [576, 293, 649, 336], { size: 25, font: "bold" });
  p.fit(f.deathState, [590, 351, 654, 395], { size: 25 });
  p.fit(f.speed, [776, 293, 841, 337], { size: 25, font: "bold" });
  p.fit(f.otherSpeeds, [856, 293, 1065, 337], { size: 19 });
  p.fit(signed(f.initiative), [776, 379, 841, 423], { size: 25, font: "bold" });
  p.fit(f.conviction?.base, [948, 381, 1007, 423], { size: 23 });
  p.fit(f.conviction?.max, [1015, 381, 1075, 423], { size: 23 });
  over("Conditions & Injuries", p.list(f.conditions, [417, 434, 651, 541], { size: 16, pad: 12 }));
  for (const [key, x0, x1] of DEFENCE) p.fit(key === "base" ? f.defence.base : signed(f.defence[key]), [x0, 627, x1, 657], { size: 19 });
  p.fit(f.defence.total, [57, 698, 161, 730], { size: 23, font: "bold" });
  p.fit(f.dr, [189, 698, 282, 730], { size: 23, font: "bold" });
  over("Resistances", p.list(f.resistances, [305, 689, 650, 730], { size: 16, min: 11, pad: 7 }));
  for (const [key, y0, y1] of SAVE_ROWS) for (const [box, x0, x1] of SAVE_COLUMNS) p.fit(signed(f.saves[key]?.[box]), [x0, y0, x1, y1], { size: 19, font: box === "total" ? "bold" : "regular" });
  for (const [key, y0, y1] of [["bab", 803, 835], ["bdb", 845, 876], ["bsb", 888, 921]]) p.fit(signed(f.bonuses[key]), [526, y0, 640, y1], { size: 21, font: "bold" });
  const skill = (row, y) => {
    p.fit(row.label, [671, y, 790, y + SKILL_STEP], { size: 15.5, align: "left", pad: 9, font: "bold" });
    for (const [box, x0, x1] of SKILL_COLUMNS) p.fit(box === "ranks" ? row.ranks : signed(row[box]), [x0, y, x1, y + SKILL_STEP], { size: 16, font: box === "total" ? "bold" : "regular" });
  };
  f.skills.slice(0, SKILL_ROWS).forEach((row, i) => skill(row, SKILL_TOP + i * SKILL_STEP));
  over("Skills", f.skills.slice(SKILL_ROWS).map((s) => `${s.label} ${signed(s.total)}`));
  over("Feats & Abilities", p.list(f.feats, [54, 988, 645, 1157], { size: 16, min: 12, columns: 3, pad: 12 }));
  f.attacks.slice(0, ATTACK_ROWS.length).forEach((row, i) => {
    for (const [box, x0, x1] of ATTACK_COLUMNS) p.fit(row[box], [x0, ATTACK_ROWS[i][0], x1, ATTACK_ROWS[i][1]], { size: 15.5, min: 8.5, align: ["name", "other"].includes(box) ? "left" : "center" });
  });
  over("Attacks", f.attacks.slice(ATTACK_ROWS.length).map(attackLine));
  over("Languages", p.list(f.languages, [651, 1218, 1077, 1318], { size: 17, columns: 3, pad: 14 }));
  return p.draw;
}

const attackLine = (a) => `${a.name}: ${a.bonus} to hit, ${a.damage}${a.fumble ? `, fumble ${a.fumble}` : ""}${a.other ? `. ${a.other}` : ""}`;

/* ---- page two ------------------------------------------------------------- */

const GEAR_LINES = Object.freeze([519, 547, 574.5, 601.5, 628.5, 655.5, 682.5, 709, 735.5, 762, 788.5, 815.5, 843]);
const GEAR_COLUMNS = Object.freeze([[57, 274, 338], [338, 544, 611]]);
const SPELL_LINES = Object.freeze([1021, 1047, 1073, 1099, 1125, 1151, 1177, 1202, 1228, 1252, 1276, 1302, 1327, 1352, 1380]);
const SPELL_COLUMNS = Object.freeze([[64, 305, 371], [371, 615, 680], [680, 926, 989]]);
const COINS = Object.freeze([["pp", 647, 733], ["gp", 733, 820], ["sp", 820, 908], ["cp", 908, 998]]);
const LOAD = Object.freeze([["carried", 649, 674], ["allowance", 682, 707], ["penalty", 715, 740], ["acp", 748, 773], ["invested", 782, 808], ["adders", 817, 844]]);

/** Rows of a name and a figure, down one pair of columns and then the next. Hands back what is left. */
function table(p, rows, lines, columns, size) {
  const each = lines.length - 1;
  rows.slice(0, each * columns.length).forEach(([name, figure], i) => {
    const [x0, x1, x2] = columns[Math.floor(i / each)];
    const y = [lines[i % each], lines[i % each + 1]];
    p.fit(name, [x0, y[0], x1, y[1]], { size, align: "left", pad: 7, min: 9.5 });
    p.fit(figure, [x1, y[0], x2, y[1]], { size });
  });
  return rows.slice(each * columns.length);
}

function secondPage(f, fonts, over) {
  const p = pen(fonts);
  for (const [key, title, y0, y1] of [["artistry", "Artistry Specialties", 158, 213], ["crafting", "Crafting Specialties", 263, 318], ["perform", "Perform Specialties", 368, 425]]) {
    over(title, p.list(f.specialties[key] ?? [], [60, y0, 519, y1], { size: 17, columns: 2 }));
  }
  over("Specialist Skills", p.list(f.specialists, [558, 160, 996, 424], { size: 17, columns: f.specialists.length > 14 ? 2 : 1 }));
  over("Gear", table(p, f.gear, GEAR_LINES, GEAR_COLUMNS, 16.5).map(([name, weight]) => (weight ? `${name} (${weight} lb)` : name)));
  for (const [key, x0, x1] of COINS) p.fit(f.wealth[key], [x0, 520, x1, 556], { size: 19 });
  p.fit(f.wealth.other, [648, 587, 998, 631], { size: 18 });
  for (const [key, y0, y1] of LOAD) p.fit(f.load[key], [868, y0, 938, y1], { size: 17, pad: 3 });
  p.fit(f.magic.pp, [136, 938, 199, 976], { size: 21 });
  p.fit(f.magic.ppMax, [199, 938, 267, 976], { size: 21, font: "bold" });
  p.fit(f.magic.tradition, [477, 938, 694, 975], { size: 20 });
  p.fit(f.magic.casterLevel, [869, 938, 928, 975], { size: 20 });
  p.fit(f.magic.maxPP, [928, 938, 982, 975], { size: 20 });
  over("Spells", table(p, f.spells, SPELL_LINES, SPELL_COLUMNS, 16.5).map(([name, pp]) => `${name}${pp === "" ? "" : ` (${pp})`}`));
  return p.draw;
}

/* ---- what did not fit ----------------------------------------------------- */

const FURTHER = Object.freeze({ x0: 62, x1: 1004, y0: 132, y1: 1380 });
const SIZE = 17, STEP = 20.5, BAND = 34;

function furtherPages(f, fonts, sections) {
  const pages = [];
  let p = null;
  let y = 0;
  const turn = () => {
    p = pen(fonts); pages.push(p.draw);
    p.fit(f.identity.name, [FURTHER.x0, FURTHER.y0 - 6, FURTHER.x1, FURTHER.y0 + 26], { size: 23, font: "bold" });
    y = FURTHER.y0 + 34;
  };
  const band = (title) => {
    p.draw.push({ kind: "box", x0: FURTHER.x0, x1: FURTHER.x1, y0: y, y1: y + BAND, colour: [0.72, 0.5, 0.2] });
    p.draw.push({ kind: "box", x0: FURTHER.x0 + 2, x1: FURTHER.x1 - 2, y0: y + 2, y1: y + BAND - 2, colour: [0.36, 0.05, 0.06] });
    p.fit(title.toUpperCase(), [FURTHER.x0, y, FURTHER.x1, y + BAND], { size: 21, colour: [0.96, 0.87, 0.69] });
    y += BAND + 6;
  };
  for (const { title, lines } of sections) {
    const columns = title === "Attacks" ? 1 : 3;
    const gap = 18;
    const wide = (FURTHER.x1 - FURTHER.x0 - gap * (columns - 1)) / columns;
    let rest = [...lines];
    let again = false;
    while (rest.length) {
      if (!p || y + BAND + 6 + STEP * 3 > FURTHER.y1) turn();
      band(again ? `${title}, continued` : title);
      const wrapped = rest.map((line) => wrapText(line, wide - 4, (t) => p.width(t, SIZE)));
      const room = Math.max(1, Math.floor((FURTHER.y1 - y) / STEP));
      const total = wrapped.reduce((n, w) => n + w.length, 0);
      // As short as the columns allow: the first depth at which they all go in.
      let depth = Math.min(room, Math.ceil(total / columns));
      const flow = (deep) => {
        const placed = []; let column = 0; let row = 0; let taken = 0;
        for (const w of wrapped) {
          if (row && row + w.length > deep) { column += 1; row = 0; }
          if (column >= columns) break;
          w.forEach((text, i) => placed.push({ text, column, row: row + i }));
          row += w.length; taken += 1;
        }
        return { placed, taken };
      };
      let out = flow(depth);
      while (out.taken < wrapped.length && depth < room) { depth += 1; out = flow(depth); }
      for (const { text, column, row } of out.placed) p.write(text, FURTHER.x0 + 2 + column * (wide + gap), y + (row + 0.8) * STEP, SIZE);
      y += (Math.max(...out.placed.map((q) => q.row)) + 1) * STEP + 14;
      rest = rest.slice(out.taken);
      again = true;
    }
  }
  return pages;
}

/**
 * The whole sheet, for `writePdf`.
 *
 * @param {object} figures see character-pdf-workflow.mjs, `figuresOf`
 * @param {object} fonts `regular` and `bold`, as crimson.json has them
 * @param {{first: object, second: object, further: object}} art the three pictures
 */
export function characterSheetPages(figures, fonts, art) {
  const sections = [];
  const over = (title, lines) => { if (lines?.length) sections.push({ title, lines }); };
  const page = (image, draw) => {
    // As large as the paper takes, in the middle of it.
    const scale = Math.min(PAPER.width / image.width, PAPER.height / image.height);
    return { ...PAPER, image, draw, scale, left: (PAPER.width - image.width * scale) / 2, top: (PAPER.height - image.height * scale) / 2 };
  };
  const pages = [page(art.first, firstPage(figures, fonts, over)), page(art.second, secondPage(figures, fonts, over))];
  return [...pages, ...furtherPages(figures, fonts, sections).map((draw) => page(art.further, draw))];
}
