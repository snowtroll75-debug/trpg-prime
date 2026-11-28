#!/usr/bin/env node
/**
 * verify-fixes-3721-2 — an ally-aura grant held more than once is held once
 * (R-0055).
 *
 * Before 3.721.1 a newly placed unlinked token's aura effects could be made
 * again after every reload (R-0054), so a world from before it can hold one
 * grant two or more times. Graham, 28 November 2026: "Run the clean up pass
 * and then release please". The pass is the ally-aura pass itself.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";
import * as A from "../module/ally-aura-effects.mjs";

let checks = 0;
const failures = [];
function ok(label, condition, detail = "") {
  checks += 1;
  if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
}
function equal(label, actual, expected) { ok(label, JSON.stringify(actual) === JSON.stringify(expected), `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`); }
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");
const row = (id, key) => ({ id, key });

equal("A1 each grant held once: nothing to remove", A.doubledAllyGrantIds([row("e1", "arch:aura"), row("e2", "virt:aura")]), []);
equal("A2 each grant held twice (the Guardian, as seen live): the second of each goes", A.doubledAllyGrantIds([row("e1", "arch:aura"), row("e2", "virt:aura"), row("e3", "arch:aura"), row("e4", "virt:aura")]), ["e3", "e4"]);
equal("A3 held three times: all but the first", A.doubledAllyGrantIds([row("e1", "k"), row("e2", "k"), row("e3", "k")]), ["e2", "e3"]);
equal("A4 the first in the order given is the one kept", A.doubledAllyGrantIds([row("z", "k"), row("a", "k")]), ["a"]);
equal("A5 an ally grant and its mirror against an enemy are different grants", A.doubledAllyGrantIds([row("e1", "m:cmd"), row("e2", "m:cmd:enemy")]), []);
equal("A6 a row with no key, or no id, is never named and never counted", A.doubledAllyGrantIds([row("e1", ""), row("e2", ""), row("", "k"), row("e3", "k"), { id: "e4" }, { key: "k" }, null, row("e5", "k")]), ["e5"]);
equal("A7 a key or id that is not text is not a grant", A.doubledAllyGrantIds([row("e1", 7), row("e2", 7), row(3, "k"), row("e3", "k")]), []);
equal("A8 nothing given, or not a list: nothing", [A.doubledAllyGrantIds(), A.doubledAllyGrantIds(null), A.doubledAllyGrantIds("x"), A.doubledAllyGrantIds([])], [[], [], [], []]);
{
  const held = [row("e1", "k"), row("e2", "k")];
  A.doubledAllyGrantIds(held);
  equal("A9 the list it is given is left as it was", held, [row("e1", "k"), row("e2", "k")]);
}

const wf = read("module", "ally-aura-effects-workflow.mjs");
ok("B1 the pass removes the doubles on each token, reading its effects again after its own writes",
  /    if \(delta\.add\.length\) await actor\.createEmbeddedDocuments\("ActiveEffect", delta\.add\.map\(\(g\) => allyGrantEffectData\(g\)\)\);\n(    \/\/[^\n]*\n)+    const doubled = doubledAllyGrantIds\(Array\.from\(actor\.effects \?\? \[\]\)\n      \.filter\(\(e\) => e\.getFlag\?\.\(SYSTEM_ID, ALLY_GRANT_FLAG\)\)\n      \.map\(\(e\) => \(\{ id: e\.id, key: String\(e\.getFlag\(SYSTEM_ID, ALLY_GRANT_FLAG\)\) \}\)\)\);\n    if \(doubled\.length\) await actor\.deleteEmbeddedDocuments\("ActiveEffect", doubled\);\n  \}\n\}/.test(wf));
ok("B2 only effects carrying the grant flag are offered to it", /\.filter\(\(e\) => e\.getFlag\?\.\(SYSTEM_ID, ALLY_GRANT_FLAG\)\)\n      \.map\(/.test(wf));
ok("B3 nothing is written when nothing is doubled", /if \(doubled\.length\) await actor\.deleteEmbeddedDocuments/.test(wf));
ok("B4 the pass still runs as the GM opens a scene, by the acting GM only", /Hooks\.on\("canvasReady", \(\) => \{/.test(wf) && /if \(!isActingGM\(\) \|\| !canvas\?\.ready\) return;/.test(wf));
ok("B5 the helper is imported", wf.includes("import { ALLY_GRANT_FLAG, allyGrantDelta, allyGrantEffectData, doubledAllyGrantIds, wantedAllyGrants } from \"./ally-aura-effects.mjs\";"));

const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.2 or later, in both files", atLeast(system.version, "3.721.2") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-2: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-2: OK — ${checks} checks.\n`);
