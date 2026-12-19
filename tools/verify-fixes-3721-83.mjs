#!/usr/bin/env node
/**
 * verify-fixes-3721-83 — hover a picker row for its description (R-0145).
 * Graham, 19 December 2026: "hovering over a feat name (in the selection menu)
 * to bring up just the description".
 *
 *   A  the helper: loads once, shows beside the row, goes on leave
 *   B  the rows: every pickFromPack row and every preparation row carries a UUID
 *   C  the style
 *   Z  records
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const pw = read("module", "picker-workflow.mjs");
const mw = read("module", "magic", "memorisation-workflow.mjs");

/* A */
{
  const h = pw.slice(pw.indexOf("async function hoverDescriptionHtml"), pw.indexOf("export async function pickFromPack("));
  ok("A1 loaded once and kept", /if \(hoverDescriptions\.has\(uuid\)\) return hoverDescriptions\.get\(uuid\);/.test(h) && /hoverDescriptions\.set\(uuid, html\);/.test(h) && /const doc = await fromUuid\(uuid\)/.test(h));
  ok("A2 the description enriched, the name over it, a note when there is none", /const text = String\(\(raw && typeof raw === "object" \? raw\.value : raw\) \?\? ""\)\.trim\(\);/.test(h) && /TextEditor\.implementation\.enrichHTML\(text, \{ relativeTo: doc, secrets: false \}\)/.test(h) && /<h4>\$\{name\}<\/h4>\$\{enriched \|\| "<p><em>No description\.<\/em><\/p>"\}/.test(h) && /foundry\.utils\.escapeHTML\(String\(doc\?\.name \?\? ""\)\)/.test(h));
  ok("A3 shown beside the row on hover, gone on leave", /row\.addEventListener\("pointerenter"[\s\S]{0,160}if \(!row\.matches\(":hover"\)\) return;\s*game\.tooltip\.activate\(row, \{ html, cssClass: "trg-hover-tooltip", direction: "RIGHT" \}\);/.test(h) && /row\.addEventListener\("pointerleave", \(\) => \{\s*if \(game\.tooltip\.element === row\) game\.tooltip\.deactivate\(\);/.test(h));
}

/* B */
{
  ok("B1 every pickFromPack row carries its UUID", /<label class="trg-picker-row" data-name="[^"]*" data-price="[^"]*" data-uuid="\$\{escapeAttribute\(entry\.uuid \?\? `Compendium\.\$\{entry\._pack\}\.Item\.\$\{entry\._id\}`\)\}"/.test(pw));
  ok("B2 …and the picker turns it on", /if \(!search\) return;\s*attachHoverDescriptions\(root\);/.test(pw));
  ok("B3 the preparation rows carry theirs (book spell or compendium) and turn it on", /\$\{entry\.uuid \? ` data-uuid="\$\{entry\.uuid\}"` : ""\}/.test(mw) && /id: s\.id,\s*uuid: s\.uuid,/.test(mw) && /uuid: entry\.uuid \?\? `Compendium\.\$\{pack\.collection\}\.Item\.\$\{entry\._id\}`,/.test(mw) && /\.then\(\(\{ attachHoverDescriptions \}\) => attachHoverDescriptions\(root\)\)/.test(mw));
  const callers = ["feats-workflow.mjs", "magic/spellbook-workflow.mjs", "magic/learn-spell-workflow.mjs", "magic/repertoire-workflow.mjs"].filter((f) => /pickFromPack\(/.test(read("module", ...f.split("/"))));
  ok("B4 the feat and spell lists go through pickFromPack", callers.length === 4, callers.join(", "));
}

/* C */
{
  const css = read("styles", "trg-prime.css");
  ok("C1 the tooltip is bounded and scrolls", /#tooltip\.trg-hover-tooltip \{[^}]*max-width: 420px;[^}]*max-height: 60vh;[^}]*overflow-y: auto;/.test(css));
}

/* Z */
{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.83 or later, in both places", v(sys.version) >= v("3.721.83") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.83/.test(read("CHANGELOG.md")) && /R-0145/.test(read("Reports/release-notes-3.721.83.md")) && /## R-0145/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-83: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-83: ${checks} checks — all green.`);
