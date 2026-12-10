#!/usr/bin/env node
/**
 * verify-fixes-3721-34 — Healing Channel's Medicine half, asked at the check (R-0090).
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

/* The record */
ok("R1 the repair log carries the entry", /## R-0090 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the release notes and the changelog say so", /R-0090/.test(read("release-notes-3.721.34.md")) && /## 3\.721\.34 — 10 December 2026/.test(read("CHANGELOG.md")));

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
