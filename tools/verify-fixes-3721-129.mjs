#!/usr/bin/env node
/**
 * verify-fixes-3721-129 — R-0207: every heritage has its portrait, on characters too. Graham, 29 December 2026.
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
const book = { img: "modules/trg-pillars-of-faith/assets/heritages/velari.png" };
const bookFeat = { img: "modules/trg-pillars-of-faith/assets/heritages/vesperyn.png" };
const core = { img: "systems/trg-prime/assets/heritages/half-elf.png" };
const take = (type, img, e) => sourcebookIconFor({ type, img }, e);
ok("A1 a book's heritage takes its portrait over the grey figure, or a picture out of the same book", take("heritage", "icons/svg/mystery-man.svg", book) === book.img && take("heritage", "modules/trg-pillars-of-faith/assets/characters/heritages/tirvni.png", book) === book.img);
ok("A2 a Heritage feat takes its own over the racial medallion, the core's and a book's", take("feat", "systems/trg-prime/assets/feats/racial.png", core) === core.img && take("feat", "modules/trg-pillars-of-faith/assets/feats/racial.png", bookFeat) === bookFeat.img);
ok("A3 a chosen picture, another book's, or the portrait itself is left alone", [["heritage", "worlds/mine/me.webp", book], ["heritage", "modules/trg-inner-tempest/assets/heritages/ren.png", book], ["heritage", book.img, book], ["feat", "worlds/mine/me.webp", bookFeat], ["feat", core.img, core]].every(([t, img, e]) => take(t, img, e) === ""));
const fixes = JSON.parse(read("tools", "data-fixes.json")).fixes.filter((f) => f.id.startsWith("heritage-portrait-"));
const size = (f) => fs.statSync(path.join(SYSTEM_ROOT, "assets", "heritages", f)).size;
ok("A4 the core's five Heritage feats are declared, each with a picture of its own", fixes.length === 5 && fixes.every((f) => f.pack === "feats" && f.path === "img" && size(f.to.split("/").at(-1)) > 50000));
const files = fs.readdirSync(path.join(SYSTEM_ROOT, "assets", "heritages"));
ok("A5 the 45 heritages' files hold the new pictures", files.length === 50 && files.every((f) => size(f) > 50000), String(files.length));

{
  const v = (s) => String(s).split(".").reduce((n, x) => n * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.129 or later, in both places", v(sys.version) >= v("3.721.129") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0207/.test(read("Reports", "release-notes-3.721.129.md")) && /## R-0207/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.129/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-129: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-129: ${checks} checks — all green.`);
