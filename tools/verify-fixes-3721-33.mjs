#!/usr/bin/env node
/**
 * verify-fixes-3721-33 — what Echoes of Steel's Block 13 asked of the core (R-0089),
 * approved by Graham on 9 December 2026 ("Approve them"):
 *   C1 an attempt says what a held change does (Quick Sheath prices the Interact that sheathes)
 *   C2 a push a check made may be negated by the creature pushed (Brace Against)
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

const fm = await load("module", "combat", "forced-movement-workflow.mjs");
const api = await load("module", "module-api.mjs");

/* C2 — the pushed creature's answer, pure */
const target = { name: "T" };
const source = { name: "S" };
const seen = [];
const brace = { key: "brace", react: async (ctx) => { seen.push(ctx); return ctx.total < 15 ? { negate: true, label: "Brace Against", line: "Weightlifting 16 beats 12." } : null; } };
const never = { key: "never", react: async () => null };
const thrower = { key: "thrower", react: async () => { throw new Error("boom"); } };
const quiet = console.error; console.error = () => {};
const negated = await fm.forcedMoveNegated({ source, target, total: 12, feet: 10, actionKey: "shoveAttack" }, [never, thrower, brace]);
console.error = quiet;
ok("C2.1 a reaction that beats the total negates the push, and says who and why", negated?.label === "Brace Against" && negated?.line === "Weightlifting 16 beats 12.", JSON.stringify(negated));
ok("C2.2 the reaction is given the two creatures, the total, the feet and the action", seen[0]?.source === source && seen[0]?.target === target && seen[0]?.total === 12 && seen[0]?.feet === 10 && seen[0]?.actionKey === "shoveAttack");
ok("C2.3 an answer that does not negate lets the push go on", (await fm.forcedMoveNegated({ source, target, total: 20, feet: 5 }, [brace])) === null);
seen.length = 0;
ok("C2.4 a push no check made is never asked", (await fm.forcedMoveNegated({ source, target, total: null, feet: 5 }, [brace])) === null
  && (await fm.forcedMoveNegated({ source, target, feet: 5 }, [brace])) === null && seen.length === 0);
ok("C2.5 nobody to push, nobody asked", (await fm.forcedMoveNegated({ source, target: null, total: 3, feet: 5 }, [brace])) === null);
let second = false;
const later = { key: "later", react: async () => { second = true; return { negate: true }; } };
await fm.forcedMoveNegated({ source, target, total: 1, feet: 5 }, [brace, later]);
ok("C2.6 the first negating answer ends the asking", second === false);
ok("C2.7 a negation with no label is named by its key", (await fm.forcedMoveNegated({ source, target, total: 1, feet: 5 }, [later]))?.label === "later");

ok("C2.8 the register: a key and a function, kept and listed", api.registerForcedMoveReaction("zz-test", async () => null) === true
  && api.registeredForcedMoveReactions().some((r) => r.key === "zz-test") && api.registerForcedMoveReaction("", null) === false);

const fmw = read("module", "combat", "forced-movement-workflow.mjs");
const aw = read("module", "combat", "action-workflow.mjs");
const bat = read("module", "combat", "basic-action-at-total-workflow.mjs");
const apiw = read("module", "module-api-workflow.mjs");
ok("C2.9 the Shove card's push button asks, for a push that carries its check's total",
  /if \(raw\?\.checkTotal !== null && raw\?\.checkTotal !== undefined && targetToken\?\.actor\) \{/.test(fmw)
  && /const negated = await forcedMoveNegated\(\{ source: sourceToken\?\.actor \?\? null, target: targetToken\.actor, total: raw\.checkTotal, feet, actionKey: raw\.actionKey \?\? "" \}\);/.test(fmw)
  && /applied: true, appliedFeet: 0, requestedFeet: feet, negatedBy: negated\.label/.test(fmw)
  && fmw.indexOf("const negated = await forcedMoveNegated({ source: sourceToken") < fmw.indexOf("if (plan.ok && plan.moved) {"));
ok("C2.10 the card stores the check's total and its action", /checkTotal: Number\.isFinite\(Number\(checkTotal\)\) && checkTotal !== null \? Number\(checkTotal\) : null,\n\s*actionKey: action\.key,/.test(aw));
ok("C2.11 a Shove at another check's total asks too, before the token moves",
  /forceMoveAway\(actor, target, pushFeet, \{ checkTotal: res\.total, actionKey: data\.key \}\)/.test(bat)
  && /if \(checkTotal !== null && checkTotal !== undefined && !direct\) \{\n\s*const negated = await forcedMoveNegated/.test(fmw)
  && fmw.indexOf("const negated = await forcedMoveNegated({ source: sourceActor") < fmw.indexOf("const ids = resolvePushTokens(sourceActor, targetActor);"));
ok("C2.12 the API offers it", /registerForcedMoveReaction: \(key, react, moduleId\) => registerForcedMoveReaction\(key, react, moduleId\)/.test(apiw));

/* C1 — the attempt says what a held change does */
ok("C1.1 the attempt carries the held change's item and direction, and nothing when there is none",
  /heldChange: heldChange\?\.item && !heldChange\.contained \? \{ item: heldChange\.item, equip: Boolean\(heldChange\.equip\), \.\.\.\(heldChange\.regrip \? \{ regrip: true \} : \{\}\) \} : null \};/.test(aw)
  && aw.indexOf("heldChange: heldChange?.item && !heldChange.contained ?") < aw.indexOf('Hooks?.call?.("trgPrimeActionAttempt", attempt)'));
ok("C1.2 a handler's cost is still charged as before", /if \(attempt\.apCost !== null && attempt\.apCost !== undefined && String\(attempt\.apCost\)\.trim\(\) !== ""\) \{\n\s*action = \{ \.\.\.action, apCost: String\(attempt\.apCost\)\.trim\(\) \};/.test(aw));

/* The record */
const ref = read("TRG_CORE_API_REFERENCE.md");
const changed = ref.slice(ref.indexOf("## Changed in 3.721.33"));
ok("R1 the API reference says both", /## Changed in 3\.721\.33/.test(ref) && /registerForcedMoveReaction/.test(changed) && /heldChange/.test(changed));
ok("R2 the repair log carries the entry", /## R-0089 /.test(read("TRG_PRIME_REPAIR_LOG.md")));
ok("R3 the release notes and the changelog say so", /R-0089/.test(read("Reports/release-notes-3.721.33.md")) && /## 3\.721\.33 — 9 December 2026/.test(read("CHANGELOG.md")));

const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.33 or later, in both files", atLeast(system.version, "3.721.33") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stdout.write(`verify-fixes-3721-33: ${failures.length} of ${checks} FAILED\n${failures.map((f) => `  ✗ ${f}`).join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-33: OK — ${checks} checks.\n`);
