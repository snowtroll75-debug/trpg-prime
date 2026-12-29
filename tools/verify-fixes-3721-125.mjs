#!/usr/bin/env node
/**
 * verify-fixes-3721-125 — R-0203: a sourcebook race's portrait reaches a character who has the race. Graham, 29 December 2026.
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
const entry = { img: "modules/trg-pillars-of-faith/assets/races/eshari.png" };
const take = (img, type = "race") => sourcebookIconFor({ type, img }, entry);
ok("A1 the grey figure gives way to the portrait", take("icons/svg/mystery-man.svg") === entry.img);
ok("A2 so does a picture the same book lent it", take("modules/trg-pillars-of-faith/assets/characters/races/human.png") === entry.img);
ok("A3 a chosen picture, another module's, the core's, or the portrait itself is left alone", ["worlds/mine/me.webp", "modules/trg-pillars-of-faith-extra/a.png", "systems/trg-prime/assets/races/elf.png", entry.img].every((img) => take(img) === ""));
ok("A4 a core race, or one with no entry, is left alone", sourcebookIconFor({ type: "race", img: "icons/svg/mystery-man.svg" }, { img: "systems/trg-prime/assets/races/elf.png" }) === "" && sourcebookIconFor({ type: "race", img: "icons/svg/mystery-man.svg" }, null) === "");
ok("A5 a heritage is not a race, and a feat keeps its own rule", take("icons/svg/mystery-man.svg", "heritage") === "" && take("icons/svg/mystery-man.svg", "feat") === "" && take("icons/svg/book.svg", "feat") === entry.img);

{
  const v = (s) => String(s).split(".").reduce((n, x) => n * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.125 or later, in both places", v(sys.version) >= v("3.721.125") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0203/.test(read("Reports", "release-notes-3.721.125.md")) && /## R-0203/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.125/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-125: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-125: ${checks} checks — all green.`);
