#!/usr/bin/env node
/**
 * verify-fixes-3721-34 — Healing Channel's Medicine half, asked at the check (R-0090),
 * and Full Defence's one Move, part of it at 0 AP (R-0091).
 *
 * Found at Graham's table, 9 December 2026: "Healing channel is not applying
 * the bonus to the medicine check correctly and not deducting the PP." The
 * only way in was the feat's Use button, which queued the bonus UNTICKED and
 * offered it on every roll; Treat Wounds itself never asked.
 *
 *   H  the rule, pure: which checks, how many PP, the row
 *   W  the check asks, adds the row, and pays at commitment
 *   B  the Use button's row arrives ticked, on the two checks only
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
function ok(label, condition, detail = "") {
  checks += 1;
  if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
}
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");
const load = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);
const strip = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/[^\n]*/g, "$1 ");

const hc = await load("module", "magic", "healing-channel.mjs");

/* H — the rule */
ok("H1 Treat Wounds and Treat Injury, and nothing else", JSON.stringify(hc.HEALING_CHANNEL_ACTIONS) === JSON.stringify(["treatWounds", "treatInjury"]));
ok("H2 offered on a Medicine Treat Wounds or Treat Injury with the feat",
  hc.healingChannelOffered("treatWounds", "medicine", true) && hc.healingChannelOffered("treatInjury", "Medicine", true));
ok("H3 not without the feat", !hc.healingChannelOffered("treatWounds", "medicine", false));
ok("H4 not First Aid, Treat Disease or Treat Toxin",
  !hc.healingChannelOffered("firstAid", "medicine", true) && !hc.healingChannelOffered("treatDisease", "medicine", true) && !hc.healingChannelOffered("treatToxin", "medicine", true));
ok("H5 not a Treat Wounds rolled with Survival (Natural Medicine)", !hc.healingChannelOffered("treatWounds", "survival", true));
ok("H6 half the caster level, rounded up", hc.healingChannelMaxSpend(7, 50) === 4 && hc.healingChannelMaxSpend(8, 50) === 4 && hc.healingChannelMaxSpend(1, 50) === 1);
ok("H7 never more than 5", hc.healingChannelMaxSpend(20, 80) === 5 && hc.healingChannelMaxSpend(11, 80) === 5);
ok("H8 never more than the pool holds", hc.healingChannelMaxSpend(10, 2) === 2 && hc.healingChannelMaxSpend(10, 0) === 0);
ok("H9 no caster level, nothing", hc.healingChannelMaxSpend(0, 40) === 0 && hc.healingChannelMaxSpend(undefined, 40) === 0);
const row = hc.healingChannelRow(3);
ok("H10 +1 class per PP", row?.value === 3 && row?.type === "class" && row?.label === "Healing Channel (3 PP)", JSON.stringify(row));
ok("H11 nothing spent, no row", hc.healingChannelRow(0) === null);
ok("H12 a queued Healing Channel row is seen", hc.healingChannelQueued([{ label: "Healing Channel (2 PP)" }]) && !hc.healingChannelQueued([{ label: "Monster Lore (Wis)" }]) && !hc.healingChannelQueued(undefined));
ok("H13 the Cure half is untouched", hc.healingChannelFormula("1d8 + 8", true) === "1d10 + 10" && hc.healingChannelApplies("Cure", true));

/* W — the check */
const aw = strip(read("module", "combat", "action-workflow.mjs"));
const askAt = aw.indexOf("let healingChannelSpend = 0;");
const rollAt = aw.indexOf("const rollConfig = {");
const payAt = aw.indexOf('await applyPowerPointCost(actor, healingChannelSpend, "Healing Channel");');
const apAt = aw.indexOf("if (!(await ensureActionPoints(actor, effectiveApCost, action.name, { traits: action.traits }))) return null;");
const situationalAt = aw.indexOf("situational = await promptCheckConfiguration({");
const extraAt = aw.indexOf("const traded = await promptTreatWoundsExtraDC(action.name);");
ok("W1 asked before the roll is built", askAt > 0 && askAt < rollAt);
ok("W2 asked after every prompt that can call the action back", askAt > situationalAt && askAt > extraAt && situationalAt > 0 && extraAt > 0);
ok("W3 asked only where the rule offers it, with the rolled skill and the feat",
  /healingChannelOffered\(action\.key,\s*readInvokedSkillKey\(invokedSkillKey \?\? ""\)\.key \|\| action\.skills\?\.\[0\] \|\| "",\s*actorFeatNames\.some\(\(n\) => String\(n\)\.trim\(\)\.toLowerCase\(\) === "healing channel"\)\)/.test(aw));
const preAt = aw.indexOf("const healingChannelPrebought = healingChannelQueued(pendingModifiers(actor));");
ok("W4 not asked again when the button already queued it, read BEFORE the dialog spends the row", /&& !healingChannelPrebought\) \{/.test(aw) && preAt > 0 && preAt < situationalAt);
ok("W5 not asked on a resumed roll or with the dialogs skipped", /if \(!presetDice && !skipDialog\(event\)\s*&& healingChannelOffered/.test(aw));
ok("W6 the most is worked out from caster level and pool", /healingChannelMaxSpend\(actor\.system\?\.magic\?\.casterLevelValue, actor\.system\?\.resources\?\.pp\?\.value\)/.test(aw));
ok("W7 Cancel calls the action back", /const asked = await promptHealingChannelSpend\(action\.name, most\);\s*if \(asked === null\) return null;/.test(aw));
ok("W8 the row goes into the roll", /\.\.\.\(healingChannelModifier \? \[healingChannelModifier\] : \[\]\)/.test(aw)
  && aw.indexOf("...(healingChannelModifier ? [healingChannelModifier] : [])") > rollAt);
ok("W9 the PP is paid at commitment, after the AP gate", payAt > apAt && apAt > rollAt && /if \(healingChannelSpend > 0\) \{\s*await applyPowerPointCost/.test(aw));
ok("W10 the spend is said on a card", /await postCard\(actor, "Healing Channel", \[\s*line\(`<strong>\$\{healingChannelSpend\} PP<\/strong> spent/.test(aw));
ok("W11 the prompt offers none to the most, and clamps", /Array\.from\(\{ length: most \+ 1 \}/.test(aw) && /return Math\.max\(0, Math\.min\(most, n\)\);/.test(aw));

/* B — the button */
const fw = strip(read("module", "feats-workflow.mjs"));
const hcUse = fw.slice(fw.indexOf('"healing channel": {'), fw.indexOf('"lorist": {'));
ok("B1 the button's row arrives ticked", /oneShot: true,\s*auto: true, actions: \[\.\.\.HEALING_CHANNEL_ACTIONS\]/.test(hcUse));
ok("B2 the button still spends the PP", /await actor\.update\(\{ "system\.resources\.pp\.value": pp - spend \}\);/.test(hcUse));
const { pendingFitsCheck } = await load("module", "combat", "dedicated-rows.mjs");
const queued = { actions: [...hc.HEALING_CHANNEL_ACTIONS] };
ok("B3 so the row is offered on Treat Wounds and Treat Injury, and not on a Strike or a save",
  pendingFitsCheck(queued, "treatWounds") && pendingFitsCheck(queued, "treatInjury") && !pendingFitsCheck(queued, "") && !pendingFitsCheck(queued, "firstAid"));

/* F — Full Defence's one Move is part of it, at 0 AP (R-0091) */
const rx = await load("module", "combat", "reactions.mjs");
const FD = { fullDefence: true, movesUsed: 0 };
ok("F1 a Movement action in Full Defence, its one Move unspent, is free",
  rx.fullDefenceMoveIsFree({ traits: "Movement", apCost: "1" }, FD) && rx.fullDefenceMoveIsFree({ traits: "Movement", apCost: "2" }, FD));
ok("F2 not once the one Move is spent", !rx.fullDefenceMoveIsFree({ traits: "Movement", apCost: "1" }, { fullDefence: true, movesUsed: 1 }));
ok("F3 not outside Full Defence", !rx.fullDefenceMoveIsFree({ traits: "Movement", apCost: "1" }, { fullDefence: false, movesUsed: 0 }));
ok("F4 not Charge (an Attack), a Reaction, a Free action or an action without Movement",
  !rx.fullDefenceMoveIsFree({ traits: "Attack, Flourish, Movement, Open", apCost: "3" }, FD)
  && !rx.fullDefenceMoveIsFree({ traits: "Movement", apCost: "Reaction" }, FD)
  && !rx.fullDefenceMoveIsFree({ traits: "Movement", apCost: "Free" }, FD)
  && !rx.fullDefenceMoveIsFree({ traits: "Manipulate", apCost: "1" }, FD));
ok("F5 free exactly where the gate lets the Move through", [
  { traits: "Movement", apCost: "1" }, { traits: "Attack, Movement", apCost: "3" }, { traits: "Movement", apCost: "Free" }, { traits: "", apCost: "1" }
].every((a) => rx.fullDefenceMoveIsFree(a, FD) === (rx.fullDefenceBlockReason(a, FD) === null && !rx.isFreeAction(a) && /movement/i.test(a.traits))));
ok("F6 the cost becomes 0 for a number of AP, a Jump's traded cost too; a time cost is left alone; nothing changes when not free",
  rx.fullDefenceMoveCost("1", true) === "0" && rx.fullDefenceMoveCost("2 (or 1 with a +2 difficulty increase)", true) === "0"
  && rx.fullDefenceMoveCost("Varies", true) === "Varies" && rx.fullDefenceMoveCost("2", false) === "2");
ok("F7 a drag as that Move goes up to Speed and no further",
  rx.fullDefenceDragRefusal({ moveCost: 25, speed: 25 }) === null && rx.fullDefenceDragRefusal({ moveCost: 5, speed: 25 }) === null
  && /single Stride: up to 25 ft/.test(rx.fullDefenceDragRefusal({ moveCost: 30, speed: 25 }) ?? ""));
ok("F8 the gate itself is unchanged: one Move, then refused", rx.fullDefenceBlockReason({ traits: "Movement", apCost: "1" }, { fullDefence: true, movesUsed: 1 }) !== null
  && rx.fullDefenceBlockReason({ traits: "Movement", apCost: "1" }, FD) === null);

const gen = aw.slice(aw.indexOf("const fullDefenceFree = actorFullDefenceMoveIsFree(actor, action);"), aw.indexOf("const lines = headerLines(action, fullDefenceFree ? plainApCost : undefined);"));
ok("F9 the button path pays the Move's cost through Full Defence",
  /const plainApCost = fullDefenceMoveCost\(action\.apCost, fullDefenceFree\);/.test(gen)
  && /ensureActionPoints\(actor, plainApCost, action\.name/.test(gen) && /commitActionCost\(actor, action, readied, plainApCost, action\.name/.test(gen));
ok("F10 the Stride button in Full Defence spends nothing and leaves the Move to the drag",
  /if \(fullDefenceFree && action\.key === "stride"\) \{\s*return postCard\(/.test(gen)
  && gen.indexOf('action.key === "stride"') < gen.indexOf("ensureActionPoints(actor, plainApCost"));
ok("F11 the card says so", /if \(fullDefenceFree\) lines\.push\(line\(`<strong>Full Defence:<\/strong> the single Movement action it allows, part of it, at 0 AP\.`\)\);/.test(aw));
const fdAt = aw.indexOf("effectiveApCost = fullDefenceMoveCost(effectiveApCost, fullDefenceFreeMove);");
const tradedAt = aw.indexOf("effectiveApCost = tradedApCost(effectiveApCost, tradedDifficulty.chosen);");
const mainPayAt = aw.indexOf("if (!(await ensureActionPoints(actor, effectiveApCost, action.name, { traits: action.traits }))) return null;");
ok("F12 a Movement action with a check costs 0 too, after every other change to its cost and before it is paid",
  fdAt > tradedAt && tradedAt > 0 && fdAt < mainPayAt && /const fullDefenceFreeMove = actorFullDefenceMoveIsFree\(actor, action\);/.test(aw));
ok("F13 a Natural Leaper's automatic jump is free and counted",
  /const leapCost = fullDefenceMoveCost\(leapApCost\(action\.apCost\), actorFullDefenceMoveIsFree\(actor, action\)\);/.test(aw)
  && /await commitActionCost\(actor, action, readied, leapCost, action\.name, \{ traits: action\.traits \}\);\n\s*await noteFullDefenceMove\(actor, action\);/.test(aw));
const mw = strip(read("module", "combat", "movement-workflow.mjs"));
ok("F14 an armed Step, Crawl or Reposition costs 0 as that Move — on its card and on the drag alike",
  /const entry = BASIC_ACTIONS\.find\(\(a\) => a\.key === actionKey\);\s*if \(entry && actorFullDefenceMoveIsFree\(actor, entry\)\) return 0;/.test(mw)
  && /check\.apCost = armedApCost\(actor, state\.armed, check\.apCost\);/.test(mw) && /apCost: armedApCost\(actor, armed, config\.apCost\),/.test(mw));
const dragAt = mw.indexOf("if (fullDefenceMove) {\n    const refusedDrag");
const strideAt = mw.indexOf("const stridePool = poolFor(tally, movementPoolKey(null, speedKey));");
const armedAt = mw.indexOf("  if (state.armed) {");
ok("F15 a plain drag as that Move: up to Speed, 0 AP, counted, before the Stride is charged and after the armed moves",
  dragAt > armedAt && dragAt < strideAt
  && /const refusedDrag = fullDefenceDragRefusal\(\{ moveCost: cost, speed \}\);\s*if \(refusedDrag\) \{\s*ui\.notifications\.warn\([^\n]*\n\s*return false;/.test(mw)
  && /ui\.notifications\.info\(`Stride: \$\{cost\} ft for 0 AP — the single Movement action Full Defence allows\.`\);\s*leaveCover\(\);\s*flew\(\);\s*spendFullDefenceMove\(\);/.test(mw)
  && !/spendActionPoints/.test(mw.slice(dragAt, strideAt)));
ok("F16 a Movement action's own leg (Tumble's Stride) is neither refused nor counted again",
  /const legDrag = actor\.getFlag\?\.\(SYSTEM_ID, ARMED_FLAG\) === COMPOUND_LEG_KEY;\s*const inFullDefence = isInFullDefence\(actor\) && !legDrag;/.test(mw)
  && /const spendFullDefenceMove = \(\) => \{\s*if \(!inFullDefence\) return;/.test(mw));
ok("F17 the drag is that Move only once the gate has let it through", /fullDefenceMovementBlock\(\{ fullDefence: true, movesUsed \}\);\s*if \(refused\) \{\s*ui\.notifications\.warn\([^\n]*\n\s*return false;\s*\}\s*fullDefenceMove = true;/.test(mw));

/* The record */
ok("R1 the repair log carries the entries", /## R-0090 /.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## R-0091 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the release notes and the changelog say so", /R-0090/.test(read("Reports/release-notes-3.721.34.md")) && /R-0091/.test(read("Reports/release-notes-3.721.34.md")) && /## 3\.721\.34 — 10 December 2026/.test(read("CHANGELOG.md")));

const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.34 or later, in both files", atLeast(system.version, "3.721.34") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stdout.write(`verify-fixes-3721-34: ${failures.length} of ${checks} FAILED\n${failures.map((f) => `  ✗ ${f}`).join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-34: OK — ${checks} checks.\n`);
