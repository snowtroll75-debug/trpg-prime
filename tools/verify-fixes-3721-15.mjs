#!/usr/bin/env node
/**
 * verify-fixes-3721-15 — a thrown Strike that takes the bearer's melee
 * benefits (R-0068; Echoes of Steel's Flying Blade, seam D50).
 *
 * Graham, 4 December 2026: "Please do it". Flying Blade: "Requirements You
 * have at least 1 conviction … Any benefits that you gain for melee attacks
 * may also be applied when using thrown weapons."
 *   A  the declaration, and its Conviction requirement;
 *   B  conditionals scoped to melee reach a thrown Strike that declares it;
 *      an exclusion is read against the Strike's own mode;
 *   C  the Strike asks only when thrown, and passes it to the attack check,
 *      the damage roll, the declared rending and the hook.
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
const carrier = (flags, disabled = false, name = "") => ({ disabled, name, flags: { "trg-prime": flags } });

/* ---- A. the declaration --------------------------------------------------- */
const tm = await load("module", "combat", "thrown-as-melee.mjs");
const blade = carrier({ thrownAsMelee: { label: "Flying Blade", requiresConviction: true } });
ok("A1 declared: its label, with a Conviction point", tm.declaredThrownAsMelee([blade], { conviction: 1 }) === "Flying Blade" && tm.declaredThrownAsMelee([blade], { conviction: 3 }) === "Flying Blade");
ok("A2 not with no Conviction point, nor from a disabled carrier, nor undeclared", tm.declaredThrownAsMelee([blade], { conviction: 0 }) === "" && tm.declaredThrownAsMelee([blade]) === "" && tm.declaredThrownAsMelee([carrier({ thrownAsMelee: { label: "Flying Blade" } }, true)], { conviction: 2 }) === "" && tm.declaredThrownAsMelee([carrier({})], { conviction: 2 }) === "");
ok("A3 without the requirement, Conviction is not asked", tm.declaredThrownAsMelee([carrier({ thrownAsMelee: { label: "X" } })], { conviction: 0 }) === "X" && tm.declaredThrownAsMelee([carrier({ thrownAsMelee: true }, false, "Y")]) === "Y");
ok("A4 the modes: melee, only for a thrown Strike that declares it", JSON.stringify(tm.alsoAttackModesFor({ thrown: true, label: "Flying Blade" })) === "[\"melee\"]" && tm.alsoAttackModesFor({ thrown: false, label: "Flying Blade" }).length === 0 && tm.alsoAttackModesFor({ thrown: true, label: "" }).length === 0);

/* ---- B. the conditionals ---------------------------------------------------- */
const C = await load("module", "conditionals.mjs");
const row = (when) => C.normaliseConditional({ kind: "modifier", value: 1, type: "untyped", label: "x", scope: "x", auto: true, when }, { name: "x" }, 0, {});
const melee = row({ checkTypes: ["attack"], attackModes: ["melee"] });
const ranged = row({ checkTypes: ["attack"], attackModes: ["ranged"] });
const notMelee = row({ checkTypes: ["attack"], not: { attackModes: ["melee"] } });
const thrownCtx = { checkType: "attack", attackMode: "ranged", alsoAttackModes: ["melee"] };
ok("B1 a melee rule reaches a thrown Strike that declares it, and not one that does not", C.matchesCheck(melee, thrownCtx) === true && C.matchesCheck(melee, { checkType: "attack", attackMode: "ranged" }) === false && C.matchesCheck(melee, { checkType: "attack", attackMode: "melee" }) === true);
ok("B2 a ranged rule still reaches it", C.matchesCheck(ranged, thrownCtx) === true);
ok("B3 an exclusion of melee is read against the Strike's own mode", Boolean(notMelee) && C.matchesCheck(notMelee, thrownCtx) === true && C.matchesCheck(notMelee, { checkType: "attack", attackMode: "melee" }) === false);
ok("B4 the damage roll too", C.matchesCheck(row({ checkTypes: ["damage"], attackModes: ["melee"] }), { checkType: "damage", attackMode: "ranged", alsoAttackModes: ["melee"] }) === true);

/* ---- C. the Strike ---------------------------------------------------------- */
const atk = read("module", "combat", "attack-workflow.mjs");
const chk = read("module", "dice", "check.mjs");
ok("C1 asked only of a thrown Strike, with the attacker's Conviction", /let thrownAsMeleeLabel = "";\n  if \(thrownAttack\) \{/.test(atk) && /thrownAsMeleeLabel = declaredThrownAsMelee\(declarationCarriers\(actor\), \{ conviction: Number\(actor\.system\?\.resources\?\.conviction\?\.value \?\? 0\) \}\);/.test(atk) && /const alsoAttackModes = thrownAsMeleeLabel \? \["melee"\] : \[\];/.test(atk));
ok("C2 the attack check carries it, and its context passes it on", /attackMode: isRanged \? "ranged" : "melee",\n    \/\/ …AND, THROWN, MELEE TOO \(3\.721\.15, D50\)\.\n    alsoAttackModes,/.test(atk) && /this\.alsoAttackModes = Array\.isArray\(config\.alsoAttackModes\)/.test(chk) && /alsoAttackModes: check\.alsoAttackModes \?\? \[\],/.test(chk));
ok("C3 the damage roll and the declared rending carry it", (atk.match(/alsoAttackModes: attackCheckConfig\.alsoAttackModes \?\? \[\],/g) ?? []).length === 2);
ok("C4 the hook says so; the card names the rule", /meleeBenefits: !isRanged \|\| Boolean\(thrownAsMeleeLabel\), thrownAsMelee: thrownAsMeleeLabel,/.test(atk) && /if \(thrownAsMeleeLabel\) reactionDetailLines\.push\(`\$\{thrownAsMeleeLabel\}: your melee benefits apply to this thrown Strike\.`\);/.test(atk));
const cond = read("module", "conditionals.mjs");
ok("C5 conditionals read the extra modes for what a rule wants only", /if \(wantedAttackModes && !wantedAttackModes\.some\(\(t\) => wantedModesSeen\.includes\(t\)\)\) return false;/.test(cond) && /if \(excludes\(excluded\.attackModes, attackModes\)\) return false;/.test(cond));

/* ---- R. the record ------------------------------------------------------ */
const ref = read("TRG_CORE_API_REFERENCE.md");
ok("R1 the API reference says it", /## Added in 3\.721\.15/.test(ref) && ref.includes("thrownAsMelee") && ref.includes("meleeBenefits"));
const log = read("TRG_PRIME_REPAIR_LOG.md");
ok("R2 the repair log records R-0068", /## R-0068/.test(log) && /3\.721\.15/.test(log));

/* ---- Z ------------------------------------------------------------------- */
const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.15 or later, in both files", atLeast(system.version, "3.721.15") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-15: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-15: OK — ${checks} checks.\n`);
