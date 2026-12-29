#!/usr/bin/env node
/**
 * verify-fixes-3721-113 — R-0190: the Casting Conditions prompt says the
 * Casting DC, after every modifier, and it follows the ticks. Graham, 29
 * December 2026: "on the final box before it is cast I would like the DC of
 * the cast to be displayed (after all modifiers)."
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };
const { assembledCastingDC, promptCastingDC, castingDCHtml } = await import("../module/magic/casting-dc.mjs");
const { DIFFICULTY_BY_KEY } = await import("../module/dice/resolution.mjs");
const { castOptionDCParts } = await import("../module/magic/cast-options.mjs");
const veryEasy = DIFFICULTY_BY_KEY.veryEasy;

const plain = assembledCastingDC({ totalPP: 6, casterLevel: 9 });
eq("A1 a 6 PP spell: DC 19, and nothing else named", promptCastingDC(plain, { totalPP: 6 }), { dc: 19, base: 19, baseLabel: "6 PP", parts: [] });
const all = assembledCastingDC({ totalPP: 6, casterLevel: 9, armourPenalty: 3, defensive: true, eloquence: true });
eq("A2 every part of the sum is in it", promptCastingDC(all, { totalPP: 6 }).dc, all.dc);
eq("A3 a Specialist Spell's Very Easy step, which the check adds as it is read", promptCastingDC(plain, { totalPP: 6, difficulty: veryEasy }), { dc: 14, base: 19, baseLabel: "6 PP", parts: [{ label: "Specialist Spell, Very Easy", value: -5 }] });
eq("A4 a penalised cantrip's base is its own", promptCastingDC(assembledCastingDC({ isCantrip: true, armourPenalty: 2 }), { isCantrip: true }), { dc: 12, base: 10, baseLabel: "cantrip", parts: [{ label: "Prohibited armour", value: 2 }] });
eq("A5 the assembly's own parts are not added to", (() => { const r = assembledCastingDC({ totalPP: 2, casterLevel: 5 }); promptCastingDC(r, { difficulty: veryEasy }); return r.parts; })(), []);

eq("B1 the line", castingDCHtml(promptCastingDC(assembledCastingDC({ totalPP: 6, casterLevel: 9, defensive: true, eloquence: true }), { totalPP: 6 })), '<strong>Casting DC 23</strong><span class="trg-cast-dc-parts">19 for 6 PP, Defensive Casting +5, Eloquence −1</span>');
ok("B2 a module's label is escaped", castingDCHtml({ dc: 1, parts: [{ label: "<img>", value: 1 }] }).includes("&lt;img&gt;"));

const offers = [{ key: "a", label: "Trickery (+2 to the casting DC)", required: false, castingDC: 2 }, { key: "b", label: "Circle: DC −1", required: true, castingDC: -1 }, { key: "c", label: "True name", required: false }];
eq("C1 a ticked option's amount and a required one's; not an unticked one's, nor one that says none", [castOptionDCParts(offers, {}), castOptionDCParts(offers, { "castOption-a": true, "castOption-c": true })], [[{ label: "Circle", value: -1 }], [{ label: "Trickery", value: 2 }, { label: "Circle", value: -1 }]]);

const cw = read("module", "magic", "cast-workflow.mjs");
const at = (s) => cw.indexOf(s);
ok("D1 one sum: the prompt and the roll ask the same function", cw.split("assembledCastingDC({").length === 2 && cw.split("castingDCAt({").length === 3 && at("const castingDCAt = ") < at("const promptDC = ") && at("const promptDC = ") < at(": await promptCastingConditions(spell,") && at(": await promptCastingConditions(spell,") < at("const castingDCResult = castingDCAt({"));
ok("D2 the Specialist step is the one the roll is given", cw.includes("const specialistStep = isSpecialist ? DIFFICULTY_BY_KEY[SPECIALIST_DIFFICULTY] : null;") && cw.includes("isCantrip, totalPP, difficulty: specialistStep })") && cw.includes("difficulty: isSpecialist ? SPECIALIST_DIFFICULTY : undefined"));
ok("D3 a ritual's check is already rolled: no DC is said", cw.includes("const promptDC = ritual ? null : (form = {}) => {"));
ok("D4 always-defensive casters are read as the roll reads them", cw.includes("defensive: Boolean(form.defensive) || Boolean(declaredDefensive),"));
ok("D5 it follows the ticks", /fields\.addEventListener\("change", \(\) => \{ shown\.innerHTML = castingDCHtml\(dcFor\(new FDE\(fields\)\.object\)\); \}\);/.test(cw));
ok("D6 it is the last line of the prompt", /\$\{optionField\}\s*\$\{dcFor \? `<div class="trg-cast-dc" data-cast-dc>/.test(cw));

ok("E1 the cards say the DC the roll is read against, and the engine is still handed the DC before its own step", cw.includes("const readDC = promptCastingDC(castingDCResult, { difficulty: specialistStep }).dc;") && cw.split("Casting DC ${readDC}").length === 3 && !cw.includes("Casting DC ${dc}") && cw.split("      dc,\n      difficulty: isSpecialist ? SPECIALIST_DIFFICULTY : undefined,").length === 3);
ok("E2 so does the extra-time card", read("module", "magic", "pending-cast-workflow.mjs").includes("<em>Casting DC ${readDC}. Damage") && cw.includes("      dc,\n      readDC\n    });"));

ok("Z the notes and the log", /R-0190/.test(read("Reports", "release-notes-3.721.113.md")) && /## R-0190/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.113/.test(read("CHANGELOG.md")));

if (failures.length) { console.log(`verify-fixes-3721-113: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-113: ${checks} checks — all green.`);
