#!/usr/bin/env node
/**
 * verify-fixes-3721-44 — Graham's Foundry to-do of 12 December 2026 (R-0105).
 *
 *   1. "Attack & Defence Table – modifiers applied from various options such
 *      as Full Defence from Core and Defensive Stance from Echoes of Steel do
 *      not show their modifier here (just add to the total)."
 *   2. "Actions Table – … I need an option on here to hide certain actions."
 *   3. "Defensive Stance and Offensive Stance from Echoes of Steel have no way
 *      of being turned off." 4. "Can other Stances be ended in any way?"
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
const eq = (label, actual, expected) => ok(label, JSON.stringify(actual) === JSON.stringify(expected), `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const load = (...p) => import(pathToFileURL(path.join(SYSTEM_ROOT, ...p)).href);
const strip = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/[^\n]*/g, "$1 ");

const V = await load("module", "sheets", "combat-matrix-view.mjs");
const G = await load("module", "effect-grouping.mjs");
const H = await load("module", "sheets", "hidden-actions.mjs");
const sheet = strip(read("module", "sheets", "actor-sheet.mjs"));
const hbs = read("templates", "actor", "actor-sheet.hbs");

/* M — the Attack & Defence table names what the effects add */
const fullDefence = { label: "Full Defence", value: 4, type: "dodge", source: "effect", applied: true };
const defStance = { label: "Defensive Stance", value: 1, type: "circumstance", source: "effect", applied: true };
const typed = { label: "Circumstance", value: 2, type: "circumstance", source: "sheet", applied: true };
const row = V.matrixEffectsRow({ entries: [typed, fullDefence, defStance] });
ok("M1 an effect's bonus shows on the row", row.any === true);
eq("M2 Full Defence's dodge goes under Other, with its type named", [row.columns.other?.text, row.columns.other?.tooltip], ["+4", "Full Defence: +4 dodge"]);
eq("M3 Defensive Stance's circumstance goes under Circ.", [row.columns.circumstance?.text, row.columns.circumstance?.tooltip], ["+1", "Defensive Stance: +1"]);
ok("M4 the sheet's own typed value is not repeated (it is in the input)", row.columns.circumstance?.tooltip.indexOf("Circumstance:") === -1);
const unstacked = V.matrixEffectsRow({ entries: [{ ...defStance, applied: false }] });
eq("M5 a bonus the stacking rules set aside is shown as not counted", [unstacked.columns.circumstance?.text, unstacked.columns.circumstance?.applied, /not counted/.test(unstacked.columns.circumstance?.tooltip ?? "")], ["0", false, true]);
const mixed = V.matrixEffectsRow({ entries: [{ ...defStance, value: 2, label: "Bless" }, { ...defStance, applied: false }] });
eq("M5b in a column with one counted and one set aside, only the counted one is summed", [mixed.columns.circumstance?.text, mixed.columns.circumstance?.applied], ["+2", true]);
eq("M6 nothing from effects, nothing shown", V.matrixEffectsRow({ entries: [typed] }).any, false);
eq("M7 the columns are the table's, in its order", Object.keys(row.columns), ["class", "item", "status", "circumstance", "other"]);
const twoOther = V.matrixEffectsRow({ entries: [fullDefence, { label: "Haste", value: 1, type: "untyped", source: "effect", applied: true }] });
eq("M8 two bonuses in one column are summed, each named", [twoOther.columns.other.text, twoOther.columns.other.tooltip], ["+5", "Full Defence: +4 dodge<br>Haste: +1 untyped"]);
const offensive = { kind: "modifier", value: 1, type: "circumstance", label: "Offensive Stance", auto: true, when: { checkTypes: ["attack"] } };
eq("M9 Offensive Stance (a roll-only bonus) is named under the table", V.rollOnlyNotes([offensive]), ["Offensive Stance +1 circumstance"]);
eq("M10 a bonus that depends on the target is not a standing one", V.rollOnlyNotes([{ ...offensive, when: { checkTypes: ["attack"], targetTraits: ["undead"] } }]), []);
eq("M11 nor one with an exception", V.rollOnlyNotes([{ ...offensive, not: { conditions: ["prone"] } }]), []);
eq("M12 nor one that is only offered", V.rollOnlyNotes([{ ...offensive, auto: false }]), []);
eq("M13 nor one on another kind of check", V.rollOnlyNotes([{ ...offensive, when: { checkTypes: ["save"] } }]), []);
ok("M14 the sheet reads both rows' breakdowns", /matrixEffectsRow\(system\.combat\?\.attack\?\.breakdown\)/.test(sheet) && /matrixEffectsRow\(system\.combat\?\.defence\?\.breakdown\)/.test(sheet));
ok("M15 the sheet gathers the attack-roll bonuses", /rollOnlyNotes\(collectConditionals\(/.test(sheet));
ok("M16 the template draws an effects line under each row", /combatMatrix\.attack\.any/.test(hbs) && /combatMatrix\.defence\.any/.test(hbs) && /matrix-effects/.test(hbs));
ok("M17 and the roll-only line", /combatMatrix\.attackRollOnly/.test(hbs));
ok("M18 the tooltip is escaped, not raw HTML", /data-tooltip="\{\{cell\.tooltip\}\}"/.test(hbs) && !/\{\{\{cell\.tooltip\}\}\}/.test(hbs));

/* S — a stance can be left */
const stanceFx = { flags: { "trg-prime": { featStance: true, featSource: "abc" } } };
eq("S1 a stance is Temporary, not Permanent", G.effectGroup(stanceFx, null), "temporary");
eq("S2 and its bin carries no 'may not come back' warning", G.effectDeletion(stanceFx, null, "Defensive Stance"), { deletable: true, warn: false, reason: null });
eq("S3 a feat's own permanent grant is still Permanent", G.effectGroup({ flags: { "trg-prime": { featSource: "abc" } } }, null), "permanent");
ok("S4 the Actions tab lists the stances that are up", /context\.activeStances = activeStanceEffects\(/.test(sheet) && /activeStances\.length/.test(hbs));
ok("S5 each with a Leave button", /data-action="leaveStance"/.test(hbs) && /leaveStance: TRGActorSheet\.leaveStance/.test(sheet));
ok("S6 Leave deletes the stance's effect", /static async leaveStance[\s\S]{0,400}effect\.delete\(\)/.test(sheet));
ok("S7 the stance's card says where Leave is", /Leave<\/em> on the Actions tab/.test(read("module", "feats-workflow.mjs")));

/* H — hiding actions */
eq("H1 hiding a shown action", H.toggledHiddenActions(["a"], "b"), ["a", "b"]);
eq("H2 showing a hidden one", H.toggledHiddenActions(["a", "b"], "a"), ["b"]);
eq("H3 the flag is read clean", H.hiddenActionKeys({ flags: { "trg-prime": { hiddenActions: ["x", "x", " ", "y"] } } }), ["x", "y"]);
eq("H4 no flag, nothing hidden", H.hiddenActionKeys({}), []);
ok("H5 the sheet leaves hidden actions out unless choosing", /context\.basicActions = choosing \? allBasic : allBasic\.filter\(\(a\) => !a\.hidden\)/.test(sheet));
ok("H6 the Choose actions button and the toggle are wired", /chooseActions: TRGActorSheet\.chooseActions/.test(sheet) && /toggleActionHidden: TRGActorSheet\.toggleActionHidden/.test(sheet) && /data-action="chooseActions"/.test(hbs) && /data-action="toggleActionHidden"/.test(hbs));
ok("H7 the toggle writes the character's own flag", /setFlag\("trg-prime", HIDDEN_ACTIONS_FLAG, toggledHiddenActions\(/.test(sheet));

/* D — Double Slice refuses before it spends (the Basic Actions audit) */
{
  const aw = strip(read("module", "combat", "action-workflow.mjs"));
  const at = aw.indexOf('if (action.key === "doubleSlice") {');
  const body = aw.slice(at, at + 1600);
  const req = body.indexOf("doubleSliceRequirement(");
  const spend = body.indexOf("ensureActionPoints(");
  const commit = body.indexOf("commitActionCost(");
  ok("D1 the two weapons are checked before the AP is asked for", at > 0 && req > 0 && spend > 0 && req < spend);
  ok("D2 and before anything is committed", req > 0 && commit > 0 && req < commit);
  ok("D3 a refusal returns before the spend", /if \(!allowed\) \{\s*ui\.notifications\.warn\([^)]*\);\s*return null;\s*\}/.test(body.slice(0, spend)));
}

/* R — the records */
ok("R1 the repair log names it", /## R-0105 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R2 the release notes name the three changes", /Attack & Defence/.test(read("release-notes-3.721.44.md")) && /Leave/.test(read("release-notes-3.721.44.md")) && /Choose actions/.test(read("release-notes-3.721.44.md")));

if (failures.length) {
  process.stdout.write(`verify-fixes-3721-44: ${failures.length} of ${checks} FAILED\n${failures.map((f) => `  ✗ ${f}`).join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-44: OK — ${checks} checks.\n`);
