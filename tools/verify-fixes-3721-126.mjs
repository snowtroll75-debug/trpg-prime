#!/usr/bin/env node
/**
 * verify-fixes-3721-126 — R-0204: every class has its portrait, on characters too. Graham, 29 December 2026.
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
const book = { img: "modules/trg-pillars-of-faith/assets/class-portraits/healer.png" };
const core = { img: "systems/trg-prime/assets/class-portraits/wizard.png" };
const take = (img, entry, type = "class") => sourcebookIconFor({ type, img }, entry);
ok("A1 the plain book gives way, for a sourcebook's class and the core's", take("icons/svg/book.svg", book) === book.img && take("icons/svg/book.svg", core) === core.img);
ok("A2 so does the picture it had before", take("modules/trg-pillars-of-faith/assets/characters/classes/cleric.png", book) === book.img && take("systems/trg-prime/assets/classes/wizard.webp", core) === core.img);
ok("A3 a chosen picture, or the portrait itself, is left alone", [["worlds/mine/me.webp", book], ["systems/trg-prime/assets/classes/cleric.webp", book], [book.img, book], [core.img, core]].every(([img, e]) => take(img, e) === ""));
ok("A4 a class with no portrait, or no entry, is left alone", take("icons/svg/book.svg", { img: "icons/svg/statue.svg" }) === "" && take("icons/svg/book.svg", null) === "");
ok("A5 a core race, feat or ability is still not this rule's", ["race", "feat", "ability"].every((type) => take("icons/svg/book.svg", core, type) === "" && take("icons/svg/mystery-man.svg", core, type) === ""));
const fixes = JSON.parse(read("tools", "data-fixes.json")).fixes.filter((f) => f.id.startsWith("class-portrait-"));
ok("A6 the eight core classes are declared, and each picture is shipped", fixes.length === 8 && fixes.every((f) => f.pack === "classes" && f.path === "img" && f.to === `systems/trg-prime/assets/class-portraits/${f.name.toLowerCase()}.png` && fs.existsSync(path.join(new URL("..", import.meta.url).pathname, f.to.replace("systems/trg-prime/", "")))));
ok("A7 the core's packs are looked at for classes, feats and lost pictures alone", read("module", "sourcebook-icons.mjs").includes('(parts[1].startsWith(`${SYSTEM_ID}.`) && !["class", "feat"].includes(item.type) && !lost(item))'));

{
  const v = (s) => String(s).split(".").reduce((n, x) => n * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.126 or later, in both places", v(sys.version) >= v("3.721.126") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0204/.test(read("Reports", "release-notes-3.721.126.md")) && /## R-0204/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.126/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-126: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-126: ${checks} checks — all green.`);
