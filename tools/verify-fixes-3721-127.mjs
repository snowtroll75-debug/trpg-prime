#!/usr/bin/env node
/**
 * verify-fixes-3721-127 — R-0205: a sourcebook background's portrait reaches a character who has it. Graham, 29 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const { sourcebookIconFor } = await import("../module/sourcebook-icons.mjs");
const entry = { img: "modules/trg-pillars-of-faith/assets/backgrounds/funeral-cantor.png" };
const take = (img, type = "background", e = entry) => sourcebookIconFor({ type, img }, e);
ok("A1 the plain book gives way to the portrait", take("icons/svg/book.svg") === entry.img);
ok("A2 so does a picture the same book lent it", take("modules/trg-pillars-of-faith/assets/characters/backgrounds/entertainer.png") === entry.img);
ok("A3 a chosen picture, or the portrait itself, is left alone", ["worlds/mine/me.webp", "systems/trg-prime/assets/backgrounds/cook.png", "icons/svg/mystery-man.svg", entry.img].every((img) => take(img) === ""));
ok("A4 with no portrait to take, nothing changes", take("icons/svg/book.svg", "background", { img: "icons/svg/book.svg" }) === "" && take("icons/svg/book.svg", "background", null) === "");
ok("A5 a race still gives up the grey figure, and not the book", take("icons/svg/mystery-man.svg", "race") === entry.img && take("icons/svg/book.svg", "race") === "");
const art = fs.readdirSync(path.join(SYSTEM_ROOT, "assets", "backgrounds"));
ok("A6 the core's 42 pictures are there, the new ones", art.length === 42 && art.every((f) => { const b = fs.readFileSync(path.join(SYSTEM_ROOT, "assets", "backgrounds", f)); return b.length > 50000 && b.readUInt32BE(16) === 256 && b.readUInt32BE(20) === 256; }));

{
  const v = (s) => String(s).split(".").reduce((n, x) => n * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.127 or later, in both places", v(sys.version) >= v("3.721.127") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0205/.test(read("Reports", "release-notes-3.721.127.md")) && /## R-0205/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.127/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-127: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-127: ${checks} checks — all green.`);
