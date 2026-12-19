#!/usr/bin/env node
/**
 * verify-fixes-3721-88 — the chat keeps hidden creatures hidden (R-0150).
 * Graham, 19 December 2026: "I need the chat log to not show any information
 * to players involving actors that are hidden to them."
 *
 *   A  the rule, run: who is whispered, which names are hidden, how they are replaced
 *   B  the hooks: whisper at creation, redaction on players' screens only, redraw on reveal
 *   Z  records
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";
import { whisperToGM, namesToHide, redactNames, UNSEEN_NAME } from "../module/chat-secrecy.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const wf = read("module", "chat-secrecy-workflow.mjs");

/* A */
{
  ok("A1 a hidden speaker's public message is whispered; a private one, a visible speaker or a player's message is not",
    whisperToGM({ speakerHidden: true }) && !whisperToGM({ speakerHidden: true, whisper: ["gm"] })
    && !whisperToGM({ speakerHidden: false }) && !whisperToGM({ speakerHidden: true, authorIsGM: false }));
  const names = namesToHide(["Goblin Boss", "Goblin", "Ankheg", "X"], ["Goblin", "Valmorious"]);
  ok("A2 hidden names not shared by a visible creature, longest first", JSON.stringify(names) === '["Goblin Boss","Ankheg"]', JSON.stringify(names));
  const out = redactNames("Fireball caught 2: Goblin Boss, Ankheg. Ankhegs nearby. Goblin fled.", names);
  ok("A3 whole names replaced; a longer word and a visible creature's name left", out === `Fireball caught 2: ${UNSEEN_NAME}, ${UNSEEN_NAME}. Ankhegs nearby. Goblin fled.`, out);
  ok("A4 nothing to change says so", redactNames("Nothing here", names) === null && redactNames("Ankheg", []) === null);
  ok("A5 case and punctuation", redactNames("ankheg's bite", ["Ankheg"]) === `${UNSEEN_NAME}'s bite`);
}

/* B */
{
  ok("B1 hidden = the GM's toggle or a hidden combatant", /if \(doc\.hidden\) return true;\s*return \(combatantIds \?\? hiddenCombatantTokenIds\(doc\.parent\?\.id\)\)\.has\(doc\.id\);/.test(wf) && /if \(c\.hidden && c\.tokenId/.test(wf));
  ok("B2 a speaker by actor alone: hidden only when all its tokens on the scene are", /return docs\.every\(\(d\) => hiddenFromPlayers\(d, combatantIds\)\);/.test(wf));
  ok("B3 whispered to the GMs as it is created", /Hooks\.on\("preCreateChatMessage", \(message\) => \{[\s\S]{0,260}whisperToGM\(\{ speakerHidden: speakerHidden\(message\.speaker \?\? \{\}\), whisper: message\.whisper, authorIsGM: Boolean\(game\.user\?\.isGM\) \}\)[\s\S]{0,200}message\.updateSource\(\{ whisper: gms \}\);/.test(wf));
  ok("B4 redacted on players' screens only", /Hooks\.on\("renderChatMessageHTML", \(message, html\) => \{\s*if \(game\.user\?\.isGM\) return;/.test(wf));
  ok("B5 text, attributes and pictures", /createTreeWalker/.test(wf) && /const REDACTED_ATTRIBUTES = \["title", "alt", "aria-label", "data-tooltip"\];/.test(wf) && /img\.remove\(\);/.test(wf));
  ok("B6 a reveal redraws the recent chat", /Hooks\.on\("updateToken", \(doc, change\) => \{ if \("hidden" in \(change \?\? \{\}\)\) queueRedraw\(\); \}\);/.test(wf) && /ui\.chat\?\.updateMessage\?\.\(message, false\)/.test(wf));
  ok("B7 registered", /registerChatSecrecyHooks\(\);/.test(read("scripts", "trg-prime.mjs")));
}

/* Z */
{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.88 or later, in both places", v(sys.version) >= v("3.721.88") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes (in Reports/) and repair log", /## 3\.721\.88/.test(read("CHANGELOG.md")) && /R-0150/.test(read("Reports", "release-notes-3.721.88.md")) && /## R-0150/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-88: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-88: ${checks} checks — all green.`);
