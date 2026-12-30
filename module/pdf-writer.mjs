/**
 * A SMALL PDF WRITER (3.721.135, R-0213): pages with one JPEG behind them, and
 * text, lines and boxes on top. For the character sheet export.
 *
 * NO LIBRARY, because this is all the sheet needs and the usual ones weigh over
 * a megabyte. The fonts are embedded, so the page reads the same everywhere and
 * its text can be searched and copied.
 *
 * Measured from the TOP LEFT, in whatever unit a page's `scale` says, since the
 * layouts are read off the pictures. Nothing here knows Foundry.
 */

const hex = (n, width = 4) => Math.round(n).toString(16).padStart(width, "0").toUpperCase();
const num = (n) => String(Math.round(n * 1000) / 1000);

/** The characters of a text this font has; an accent it lacks is dropped, anything else is "?". */
export function glyphsOf(font, text) {
  const out = [];
  for (const ch of String(text ?? "").normalize("NFC")) {
    const plain = font.glyphs[ch] ? ch : /\s/.test(ch) ? " " : [...ch.normalize("NFD")][0];
    const known = font.glyphs[plain] ? plain : "?";
    out.push({ ch: known, id: font.glyphs[known][0], width: font.glyphs[known][1] });
  }
  return out;
}

/** How wide a text is at a size. */
export const textWidth = (font, text, size) => glyphsOf(font, text).reduce((sum, g) => sum + g.width, 0) * size / 1000;

async function deflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** The width and height a JPEG says it has. */
export function jpegSize(bytes) {
  for (let i = 2; i < bytes.length;) {
    if (bytes[i] !== 0xff) { i += 1; continue; }
    const marker = bytes[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: (bytes[i + 5] << 8) | bytes[i + 6], width: (bytes[i + 7] << 8) | bytes[i + 8] };
    }
    i += marker === 0xff ? 1 : 2 + ((bytes[i + 2] << 8) | bytes[i + 3]);
  }
  throw new Error("not a JPEG");
}

/** One page's drawing, as PDF operators. */
function contentOf(page, fonts, imageName) {
  const { height, scale = 1, left = 0, top = 0 } = page;
  const X = (x) => num(left + x * scale);
  const Y = (y) => num(height - top - y * scale);
  const ops = [];
  if (page.image) ops.push(`q ${num(page.image.width * scale)} 0 0 ${num(page.image.height * scale)} ${X(0)} ${Y(page.image.height)} cm /${imageName} Do Q`);
  for (const d of page.draw) {
    const colour = (d.colour ?? [0.13, 0.09, 0.06]).map(num).join(" ");
    if (d.kind === "text") {
      const glyphs = glyphsOf(fonts[d.font], d.text);
      if (!glyphs.length) continue;
      ops.push(`BT ${colour} rg /${d.font} ${num(d.size * scale)} Tf ${X(d.x)} ${Y(d.y)} Td <${glyphs.map((g) => hex(g.id)).join("")}> Tj ET`);
    } else if (d.kind === "line") {
      ops.push(`q ${colour} RG ${num((d.width ?? 1) * scale)} w ${X(d.x0)} ${Y(d.y0)} m ${X(d.x1)} ${Y(d.y1)} l S Q`);
    } else if (d.kind === "box") {
      ops.push(`q ${colour} rg ${X(d.x0)} ${Y(d.y1)} ${num((d.x1 - d.x0) * scale)} ${num((d.y1 - d.y0) * scale)} re f Q`);
    }
  }
  return ops.join("\n");
}

function toUnicode(font) {
  const rows = Object.entries(font.glyphs).map(([ch, [id]]) => `<${hex(id)}> <${[...Array(ch.length)].map((_, i) => hex(ch.charCodeAt(i))).join("")}>`);
  const blocks = [];
  for (let i = 0; i < rows.length; i += 100) blocks.push(`${rows.slice(i, i + 100).length} beginbfchar\n${rows.slice(i, i + 100).join("\n")}\nendbfchar`);
  return `/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /U def /CMapType 2 def\n1 begincodespacerange <0000> <FFFF> endcodespacerange\n${blocks.join("\n")}\nendcmap end end`;
}

/** A PDF string that can hold any character. */
const textString = (text) => `<FEFF${[...Array(String(text).length)].map((_, i) => hex(String(text).charCodeAt(i))).join("")}>`;

/**
 * @param {object} options
 * @param {string} options.title
 * @param {Object<string, object>} options.fonts by name: the metrics of crimson.json, with `file` the TrueType bytes
 * @param {Array<{width: number, height: number, scale?: number, left?: number, top?: number,
 *   image?: {bytes: Uint8Array, width: number, height: number}, draw: object[]}>} options.pages
 * @returns {Promise<Uint8Array>}
 */
export async function writePdf({ title = "", fonts, pages }) {
  const encoder = new TextEncoder();
  const objects = [];
  const add = (dict, stream = null) => { objects.push({ dict, stream }); return objects.length; };
  const catalog = add(null);
  const tree = add(null);
  const info = add(`<< /Title ${textString(title)} /Producer (TRG Prime) >>`);

  const fontRefs = [];
  for (const [name, font] of Object.entries(fonts)) {
    const packed = await deflate(font.file);
    const file = add(`<< /Length ${packed.length} /Length1 ${font.file.length} /Filter /FlateDecode >>`, packed);
    const descriptor = add(`<< /Type /FontDescriptor /FontName /${font.name} /Flags 6 /FontBBox [${font.bbox.join(" ")}] /ItalicAngle 0 /Ascent ${font.ascent} /Descent ${font.descent} /CapHeight ${font.cap} /StemV 80 /FontFile2 ${file} 0 R >>`);
    const widths = Object.values(font.glyphs).map(([id, width]) => `${id} [${width}]`).join(" ");
    const cid = add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${font.name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${descriptor} 0 R /W [${widths}] /CIDToGIDMap /Identity >>`);
    const map = await deflate(encoder.encode(toUnicode(font)));
    const unicode = add(`<< /Length ${map.length} /Filter /FlateDecode >>`, map);
    fontRefs.push(`/${name} ${add(`<< /Type /Font /Subtype /Type0 /BaseFont /${font.name} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${unicode} 0 R >>`)} 0 R`);
  }

  // A picture used on several pages is kept once.
  const images = new Map();
  const kids = [];
  for (const page of pages) {
    if (page.image && !images.has(page.image.bytes)) {
      images.set(page.image.bytes, add(`<< /Type /XObject /Subtype /Image /Width ${page.image.width} /Height ${page.image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.image.bytes.length} >>`, page.image.bytes));
    }
    const drawn = await deflate(encoder.encode(contentOf(page, fonts, "Art")));
    const content = add(`<< /Length ${drawn.length} /Filter /FlateDecode >>`, drawn);
    const art = page.image ? `/XObject << /Art ${images.get(page.image.bytes)} 0 R >>` : "";
    kids.push(add(`<< /Type /Page /Parent ${tree} 0 R /MediaBox [0 0 ${num(page.width)} ${num(page.height)}] /Resources << /Font << ${fontRefs.join(" ")} >> ${art} >> /Contents ${content} 0 R >>`));
  }
  objects[catalog - 1].dict = `<< /Type /Catalog /Pages ${tree} 0 R >>`;
  objects[tree - 1].dict = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`;

  const parts = [];
  let length = 0;
  const put = (piece) => { const bytes = typeof piece === "string" ? encoder.encode(piece) : piece; parts.push(bytes); length += bytes.length; };
  put("%PDF-1.7\n");
  put(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  const offsets = objects.map(({ dict, stream }, i) => {
    const at = length;
    put(`${i + 1} 0 obj\n${dict}\n`);
    if (stream) { put("stream\n"); put(stream); put("\nendstream\n"); }
    put("endobj\n");
    return at;
  });
  const start = length;
  put(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`);
  put(`trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${start}\n%%EOF\n`);

  const out = new Uint8Array(length);
  let at = 0;
  for (const bytes of parts) { out.set(bytes, at); at += bytes.length; }
  return out;
}
