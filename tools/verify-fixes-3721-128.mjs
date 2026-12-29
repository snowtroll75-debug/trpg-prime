#!/usr/bin/env node
/**
 * verify-fixes-3721-128 — R-0206: every archetype has its portrait, on characters too. Graham, 29 December 2026.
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
const book = { img: "modules/trg-echoes-of-steel/assets/archetypes/gunslinger.png" };
const core = { img: "systems/trg-prime/assets/archetypes/archer.png" };
const take = (img, e, type = "feat") => sourcebookIconFor({ type, img }, e);
ok("A1 the core's medallion gives way, for its own archetype and a book's", take("systems/trg-prime/assets/feats/archetype.png", core) === core.img && take("systems/trg-prime/assets/feats/archetype.png", book) === book.img);
ok("A2 so does the medallion in the book's hue", take("modules/trg-echoes-of-steel/assets/feats/archetype.png", book) === book.img);
ok("A3 a chosen picture, another book's, or the portrait itself is left alone", [["worlds/mine/me.webp", book], ["modules/trg-inner-tempest/assets/feats/archetype.png", book], ["modules/trg-echoes-of-steel/assets/feats/archetype.png", core], [book.img, book], [core.img, core]].every(([img, e]) => take(img, e) === ""));
ok("A4 a feat that begins no archetype is as it was", take("systems/trg-prime/assets/feats/class.png", { img: "systems/trg-prime/assets/feats/general.png" }) === "" && take("icons/svg/upgrade.svg", { img: "modules/trg-echoes-of-steel/assets/feats/class.png" }) === "modules/trg-echoes-of-steel/assets/feats/class.png" && take("modules/trg-echoes-of-steel/assets/feats/general.png", { img: "modules/trg-echoes-of-steel/assets/feats/class.png" }) === "");
const fixes = JSON.parse(read("tools", "data-fixes.json")).fixes.filter((f) => f.id.startsWith("archetype-portrait-"));
ok("A5 the 28 core archetypes are declared, each with a picture of its own", fixes.length === 28 && new Set(fixes.map((f) => f.to)).size === 28 && fixes.every((f) => f.pack === "feats" && f.path === "img" && fs.readFileSync(path.join(SYSTEM_ROOT, f.to.replace("systems/trg-prime/", ""))).length > 50000));

{
  const v = (s) => String(s).split(".").reduce((n, x) => n * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.128 or later, in both places", v(sys.version) >= v("3.721.128") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0206/.test(read("Reports", "release-notes-3.721.128.md")) && /## R-0206/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.128/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-128: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-128: ${checks} checks — all green.`);
