#!/usr/bin/env node
/** verify-fixes-3721-135 — R-0213: the character sheet as a PDF. */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { SYSTEM_ROOT } from "./lib/sources.mjs";
import { SKILLS } from "../module/config.mjs";
import { attributeBoxes, characterSheetPages, defenceBoxes, saveBoxes, skillBoxes, wrapText } from "../module/character-pdf.mjs";
import { glyphsOf, jpegSize, textWidth, writePdf } from "../module/pdf-writer.mjs";
let checks = 0; const failures = [];
const eq = (label, a, b) => { checks += 1; if (JSON.stringify(a) !== JSON.stringify(b)) failures.push(`${label} — got ${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`); };
const ok = (label, x) => eq(label, Boolean(x), true);
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");
const art = (f) => new Uint8Array(fs.readFileSync(path.join(SYSTEM_ROOT, "assets", "character-sheet", f)));
const picture = (f) => { const bytes = art(f); return { bytes, ...jpegSize(bytes) }; };
const metrics = JSON.parse(new TextDecoder().decode(art("crimson.json")));
const fonts = { regular: { ...metrics.regular, file: art("crimson-regular.ttf") }, bold: { ...metrics.bold, file: art("crimson-bold.ttf") } };
const pictures = { first: picture("page-1.jpg"), second: picture("page-2.jpg"), further: picture("page-more.jpg") };
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));
const zero = { base: 0, race: 0, mod: 0, total: 0 };
const figures = (more = {}) => ({
  identity: { player: "Pat", name: "Thr\u00f6ngar", xp: "1", race: "Orc", classLevel: "Berserker 6", deity: "Kha\u1e0dr\u016bn" },
  attributes: { strength: { base: 4, race: 2, mod: 0, total: 6 } }, saves: { fortitude: zero, reflex: zero, will: zero },
  hp: { value: 71, max: 104 }, deathState: 7, speed: 45, otherSpeeds: "", initiative: 4, conviction: null, conditions: ["Injured 2"],
  defence: defenceBoxes({ base: 10, ability: 2, total: 19, breakdown: { byType: { dodge: 1 } } }, { bdb: 6 }), dr: 8, resistances: [], bonuses: { bab: 6, bdb: 6, bsb: 0 },
  skills: Object.values(SKILLS).map((s) => ({ label: s.label, ranks: 1, bonus: 0, stat: 0, cls: 0, misc: 0, total: 1 })),
  feats: ["Iron Hide"], attacks: [{ name: "Greataxe", bonus: "+13", damage: "2d12+9 S", fumble: "5", other: "" }], languages: ["Common"],
  specialties: {}, specialists: [], gear: [["Rope", "10"]], wealth: { pp: 0, gp: 1, sp: 2, cp: 3, other: "" },
  load: { carried: 1, allowance: 2, penalty: "0", acp: "0", invested: "0 / 5", adders: "0" }, magic: {}, spells: [["Light", "0"]], ...more
});
const texts = (page) => page.draw.filter((d) => d.kind === "text").map((d) => d.text);
const adds = ({ total, ...boxes }) => Object.values(boxes).reduce((a, b) => a + b, 0) === total;

/* A — the boxes add up to the total */
{
  eq("A1 an attribute", attributeBoxes({ base: 3, total: 4, breakdown: { byType: { race: -1, item: 2 } } }), { base: 3, race: -1, mod: 2, total: 4 });
  eq("A2 a save", saveBoxes({ classTable: 5, total: 9, breakdown: { byType: { race: 1 } } }), { base: 5, race: 1, mod: 3, total: 9 });
  const d = defenceBoxes({ base: 10, ability: 3, total: 24, breakdown: { byType: { dodge: 1, circumstance: 1, item: 2, status: 1, class: 6, untyped: -2 } } }, { bdb: 6, shield: 2 });
  eq("A3 the Defence Bonus", d, { base: 16, stat: 3, dodge: 1, circ: 1, item: 2, shield: 2, status: 1, misc: -2, total: 24 });
  const s = skillBoxes({ ranks: 5, total: 12, breakdown: { byType: { class: 3, race: 1, item: 1, untyped: -1 } } }, 3);
  eq("A4 a skill", s, { ranks: 5, bonus: 2, stat: 3, cls: 3, misc: -1, total: 12 });
  ok("A5 and all of them sum", adds(d) && adds(s) && adds(skillBoxes({ ranks: 2, total: 40 }, 1)) && adds(defenceBoxes({ base: 10, total: 0 }, { bdb: 6 })));
}
/* B — the pages */
{
  const pages = characterSheetPages(figures(), fonts, pictures);
  eq("B1 two pages, A4, the picture inside the paper", [pages.length, pages.every((p) => p.width === 595.28 && p.height === 841.89 && p.left >= -0.01 && p.top >= -0.01)], [2, true]);
  const one = texts(pages[0]);
  ok("B2 every skill is on the first, spelt as the system spells it", Object.values(SKILLS).every((s) => one.includes(s.label)) && one.includes("Survival"));
  ok("B3 the figures are there", ["Thr\u00f6ngar", "Berserker 6", "71", "104", "8", "19", "16", "+13", "Deity", "Injured 2"].every((t) => one.includes(t)));
  ok("B4 a bigger list", texts(pages[1]).includes("Rope") && texts(pages[1]).includes("Light"));
  const full = characterSheetPages(figures({ feats: rep(200, (i) => `Feat number ${i}`), gear: rep(90, (i) => [`Thing ${i}`, "1"]), spells: rep(300, (i) => [`Spell ${i}`, "2"]), attacks: rep(5, (i) => ({ name: `Blade ${i}`, bonus: "+1", damage: "1d4", fumble: "5", other: "" })), languages: rep(60, (i) => `Tongue ${i}`), conditions: rep(30, (i) => `Woe ${i}`) }), fonts, pictures);
  const all = full.flatMap(texts).join("\n");
  const lost = [...rep(200, (i) => `Feat number ${i}`), ...rep(90, (i) => `Thing ${i}`), ...rep(300, (i) => `Spell ${i}`), ...rep(5, (i) => `Blade ${i}`), ...rep(60, (i) => `Tongue ${i}`), ...rep(30, (i) => `Woe ${i}`)].filter((t) => !new RegExp(`^${t}(?!\\d)`, "m").test(all));
  eq("B5 what does not fit is on further pages, and nothing is lost", [full.length > 2, lost], [true, []]);
  const out = full.flatMap((p) => p.draw.filter((d) => d.kind === "text" && (d.x < 40 || d.x + textWidth(fonts[d.font], d.text, d.size) > p.image.width - 35 || d.y > p.image.height - 60)).map((d) => d.text));
  eq("B6 and nothing runs off a page", out, []);
  const long = "Champion of the Extraordinarily Long and Winding Name of the North";
  ok("B7 a long name is made to fit", texts(characterSheetPages(figures({ identity: { name: long } }), fonts, pictures)[0]).some((t) => t.startsWith("Champion of the")));
  const two = characterSheetPages(figures({ identity: { name: "A", classLevel: "Archmage 8, Priest, Spell Weaver" } }), fonts, pictures)[0].draw.filter((d) => /Archmage|Weaver/.test(d.text ?? ""));
  eq("B9 a class with archetypes takes two lines, not a tiny one", [two.length, two.every((d) => d.size >= 11.5)], [2, true]);
  eq("B8 a word too long for its column is broken, not lost", wrapText("aaaaaaaaaa bb", 5, (t) => t.length).join("").replace(/\s/g, ""), "aaaaaaaaaabb");
}
/* C — the file */
{
  const bytes = await writePdf({ title: "T", fonts, pages: characterSheetPages(figures(), fonts, pictures) });
  const raw = Buffer.from(bytes).toString("latin1");
  ok("C1 a PDF, begun and ended", raw.startsWith("%PDF-1.7") && raw.endsWith("%%EOF\n"));
  const start = Number(/startxref\n(\d+)/.exec(raw)[1]);
  const table = raw.slice(start).split("\n").slice(3).filter((l) => / n $/.test(l)).map((l) => Number(l.slice(0, 10)));
  ok("C2 every object is where the table says", raw.startsWith("xref", start) && table.length > 10 && table.every((at, i) => raw.startsWith(`${i + 1} 0 obj`, at)));
  ok("C3 the fonts are in it, and nothing can be typed in", (raw.match(/\/FontFile2/g) ?? []).length === 2 && !/AcroForm|\/Widget/.test(raw));
  const longer = characterSheetPages(figures({ spells: rep(700, (i) => [`Spell ${i}`, "2"]) }), fonts, pictures);
  const many = Buffer.from(await writePdf({ title: "T", fonts, pages: longer })).toString("latin1");
  eq("C4 each picture once, however many pages have it", [longer.length > 3, (many.match(/\/Subtype \/Image/g) ?? []).length], [true, 3]);
  const hex = glyphsOf(fonts.bold, "Thr\u00f6ngar").map((g) => g.id.toString(16).padStart(4, "0").toUpperCase()).join("");
  const streams = [...raw.matchAll(/\/Length (\d+) \/Filter \/FlateDecode >>\nstream\n/g)].map((m) => { try { return zlib.inflateSync(Buffer.from(raw.slice(m.index + m[0].length, m.index + m[0].length + Number(m[1])), "latin1")).toString("latin1"); } catch { return ""; } });
  ok("C5 the name is written on the page", streams.some((t) => t.includes(`<${hex}> Tj`)));
  eq("C6 a letter the font lacks loses its accent, then is a question mark", glyphsOf(fonts.regular, "\u1e0d\u6f22").map((g) => g.ch), ["d", "?"]);
}
/* D — the macro and the way in */
{
  const pack = fs.readdirSync(path.join(SYSTEM_ROOT, "packs", "macros")).filter((f) => f.endsWith(".ldb")).map((f) => fs.readFileSync(path.join(SYSTEM_ROOT, "packs", "macros", f)).toString("latin1")).join("");
  ok("D1 the macro is in the compendium, and not only its journal", pack.includes("Export Character Sheet"));
  ok("D2 what it calls is there", /^ {4}exportCharacterSheet,$/m.test(read("scripts", "trg-prime.mjs")) && /export async function exportCharacterSheet\(/.test(read("module", "character-pdf-workflow.mjs")));
  const flow = read("module", "character-pdf-workflow.mjs");
  ok("D3 only an owner may", /!EXPORTED\.includes\(who\.type\) \|\| !who\.isOwner/.test(flow) && /EXPORTED\.includes\(actor\?\.type\) && actor\.isOwner/.test(flow));
  ok("D5 the spells are all that are owned, a book's among them", /spells: spellRows\(actor\.items\)/.test(flow));
  ok("D4 it writes nothing to the character", !/\.(update|setFlag|createEmbeddedDocuments|delete)\(/.test(flow));
  const v = (s) => String(s).split(".").reduce((m, x) => m * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.135 or later", v(sys.version) >= v("3.721.135") && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0213/.test(read("Reports", "release-notes-3.721.135.md")) && /## R-0213/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.135/.test(read("CHANGELOG.md")));
}
if (failures.length) { console.log(`verify-fixes-3721-135: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`.slice(0, 700)); process.exit(1); }
console.log(`verify-fixes-3721-135: ${checks} checks — all green.`);
