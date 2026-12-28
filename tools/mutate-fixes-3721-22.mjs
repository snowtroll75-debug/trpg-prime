#!/usr/bin/env node
/**
 * mutate-fixes-3721-22 — can verify-fixes-3721-22 fail? NEW at 3.721.22: four openings for Echoes of Steel's archetype feats (R-0075).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const TW = M("module", "combat", "thrown-weapons.mjs");
const RG = M("module", "combat", "ranged.mjs");
const CR = M("module", "combat", "critical-raise.mjs");
const AW = M("module", "combat", "attack-workflow.mjs");
const RW = M("module", "reactions", "reactions-workflow.mjs");
const API = M("module", "module-api.mjs");
const CO = M("module", "conditionals.mjs");
const CK = M("module", "dice", "check.mjs");
const REF = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-22.mjs");

const MUTATIONS = [
  { file: TW, name: "the first-increment limit is ignored", from: "    if (raw.firstIncrementOnly === true && at > 1) continue;\n", to: "", breaks: "T1a" },
  { file: TW, name: "a disabled carrier still returns the weapon", from: "    if (!carrier || carrier.disabled) continue;\n    const raw = carrier.flags?.[\"trg-prime\"]?.thrownReturns;", to: "    if (!carrier) continue;\n    const raw = carrier.flags?.[\"trg-prime\"]?.thrownReturns;", breaks: "T1b" },
  { file: TW, name: "a bare true returns the weapon", from: "    if (!raw || typeof raw !== \"object\") continue;\n    if (raw.firstIncrementOnly", to: "    if (!raw) continue;\n    if (raw.firstIncrementOnly", breaks: "T1b" },
  { file: TW, name: "the first carrier decides alone", from: "    if (raw.firstIncrementOnly === true && at > 1) continue;", to: "    if (raw.firstIncrementOnly === true && at > 1) break;", breaks: "T1b" },
  { file: TW, name: "the returned weapon is spent", from: "  if (declaredReturn?.returns === true) {", to: "  if (declaredReturn?.returns === \"never\") {", breaks: "T1c" },
  { file: TW, name: "the rule that returned it is not named", from: "returnedBy: String(declaredReturn.label ?? \"\"),", to: "returnedBy: \"\",", breaks: "T1c" },
  { file: AW, name: "the return is read at the first increment always", from: "declaredThrownReturn(declarationCarriersOf(actor), { increment: thrownIncrement })", to: "declaredThrownReturn(declarationCarriersOf(actor), { increment: 1 })", breaks: "T1e" },
  { file: AW, name: "the return is read for a Strike that is no throw", from: "declaredReturn: thrownAttack ? declaredThrownReturn(", to: "declaredReturn: true ? declaredThrownReturn(", breaks: "T1e" },
  { file: RG, name: "thrown covers a missile", from: "kinds.includes(thrown ? \"thrown\" : \"missile\")) {\n      return { provokes: false,", to: "kinds.includes(\"thrown\")) {\n      return { provokes: false,", breaks: "T2a" },
  { file: RG, name: "ranged no longer covers both", from: "if (kinds.includes(\"ranged\") || kinds.includes(thrown ? \"thrown\" : \"missile\")) {\n      return { provokes: false,", to: "if (kinds.includes(thrown ? \"thrown\" : \"missile\")) {\n      return { provokes: false,", breaks: "T2a" },
  { file: RG, name: "a disabled carrier still silences the provoke", from: "    if (!carrier || carrier.disabled) continue;\n    const raw = carrier.flags?.[\"trg-prime\"]?.strikesProvokeNothing;", to: "    if (!carrier) continue;\n    const raw = carrier.flags?.[\"trg-prime\"]?.strikesProvokeNothing;", breaks: "T2b" },
  { file: RG, name: "no kinds means every kind", from: "    if (!kinds.length) continue;\n    if (kinds.includes(\"ranged\") || kinds.includes(thrown ? \"thrown\" : \"missile\")) {\n      return { provokes: false,", to: "    if (!kinds.length) return { provokes: false, label: \"\" };\n    if (kinds.includes(\"ranged\") || kinds.includes(thrown ? \"thrown\" : \"missile\")) {\n      return { provokes: false,", breaks: "T2b" },
  { file: RG, name: "the label is lost", from: "      return { provokes: false, label: String(raw.label ?? carrier.name ?? \"\").trim() || \"a special rule\" };", to: "      return { provokes: false, label: \"\" };", breaks: "T2a" },
  { file: AW, name: "the Strike does not ask", from: "&& rangedStrikeProvokes(declarationCarriersOf(actor), { thrown: Boolean(thrownAttack) }).provokes) {", to: "&& true) {", breaks: "T2c" },
  { file: CR, name: "a Deadly is raised past the ladder", from: "  const room = at < 1 ? 0 : (LADDER.length - 1) - at;", to: "  const room = at < 1 ? 0 : LADDER.length - at;", breaks: "T6a" },
  { file: CR, name: "a hit that is no critical is raised", from: "  const room = at < 1 ? 0 : (LADDER.length - 1) - at;", to: "  const room = (LADDER.length - 1) - Math.max(0, at);", breaks: "T6a" },
  { file: CR, name: "raises do not add", from: "    if (n > 0) { asked += n;", to: "    if (n > 0) { asked = n;", breaks: "T6a" },
  { file: CR, name: "a negative raise lowers", from: "    const n = Math.max(0, Math.trunc(Number(answer.raise) || 0));", to: "    const n = Math.trunc(Number(answer.raise) || 0);\n    asked += Math.min(0, n);", breaks: "T6a" },
  { file: CR, name: "a truthy value voids the damage", from: "    if (answer.voidDamage === true) voidDamage = true;", to: "    if (answer.voidDamage) voidDamage = true;", breaks: "T6b" },
  { file: CR, name: "a later answer un-voids", from: "    if (answer.voidDamage === true) voidDamage = true;", to: "    voidDamage = answer.voidDamage === true;", breaks: "T6b" },
  { file: CR, name: "lines are dropped", from: "    if (said) lines.push(said);", to: "", breaks: "T6b" },
  { file: API, name: "known alone is refused", from: "  if (!k || (!before && !after && !known))", to: "  if (!k || (!before && !after))", breaks: "T6d" },
  { file: API, name: "known is not stored", from: "Object.freeze({ before, after, known })", to: "Object.freeze({ before, after })", breaks: "T6d" },
  { file: RW, name: "a failing offer stops the rest", from: "      console.error(\"TRG Prime | a critical reaction (known) failed\", error);", to: "      throw error;", breaks: "T6e" },
  { file: AW, name: "asked of a hit that is no critical", from: "  if (outcome.resolved && outcome.hits && outcome.critical && targetActor && targetActor !== actor) {", to: "  if (outcome.resolved && outcome.hits && targetActor && targetActor !== actor) {", breaks: "T6f" },
  { file: AW, name: "the verdict never voids", from: "      damageVoided = verdict.voidDamage;", to: "      damageVoided = false;", breaks: "T6h" },
  { file: AW, name: "voided damage is still rolled", from: "  if (outcome.hits && strikeLands && !held && !damageWithheld && !damageVoided) {", to: "  if (outcome.hits && strikeLands && !held && !damageWithheld) {", breaks: "T6i" },
  { file: AW, name: "the hook is not told", from: "    damageVoided: Boolean(damageVoided),", to: "", breaks: "T6i" },
  { file: CO, name: "the axis is not kept", from: "  if (typeof when.reaction === \"boolean\") scope.reaction = when.reaction;", to: "", breaks: "T7a" },
  { file: CO, name: "a string is kept as the axis", from: "  if (typeof when.reaction === \"boolean\") scope.reaction = when.reaction;", to: "  if (when.reaction !== undefined) scope.reaction = Boolean(when.reaction);", breaks: "T7a" },
  { file: CO, name: "the axis is not tested", from: "  if (typeof entry.when?.reaction === \"boolean\" && entry.when.reaction !== Boolean(context.reaction)) return false;", to: "", breaks: "T7b" },
  { file: CO, name: "false matches a reaction too", from: "&& entry.when.reaction !== Boolean(context.reaction)) return false;", to: "&& entry.when.reaction && !context.reaction) return false;", breaks: "T7b" },
  { file: AW, name: "the attack does not say it is a reaction", from: "    reaction: Boolean(isReaction || asReaction),\n", to: "    reaction: false,\n", breaks: "T7c" },
  { file: CK, name: "the check drops the fact", from: "    this.reaction = config.reaction === true;\n", to: "", breaks: "T7d" },
  { file: CK, name: "the context is not told", from: "          reaction: check.reaction === true,\n", to: "", breaks: "T7d" },
  { file: LOG, name: "the repair is not logged", from: "## R-0075", to: "## R-00xx", breaks: "R1" },
  { file: REF, name: "the API reference omits the return", from: "**`flags.trg-prime.thrownReturns", to: "**`flags.trg-prime.thrownReturn_", breaks: "R2" },
  { file: REF, name: "the API reference omits the axis", from: "**A conditional's `when.reaction`**", to: "**A conditional's axis**", breaks: "R2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.109\"", to: "\"version\": \"3.721.21\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.109\"", to: "\"version\": \"3.721.21\"", breaks: "Z" }
];

function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([...new Set(MUTATIONS.map((m) => m.file)), CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-22: verify already fails on an unmodified tree.\n");
    guard.release();
    process.exit(2);
  }
  for (const m of MUTATIONS) {
    const original = fs.readFileSync(m.file, "utf8");
    const occurrences = original.split(m.from).length - 1;
    if (occurrences !== 1) {
      results.push({ name: m.name, state: occurrences === 0 ? "ANCHOR MISSING" : `ANCHOR x${occurrences}` });
      continue;
    }
    fs.writeFileSync(m.file, original.replace(m.from, m.to));
    const survived = run();
    fs.writeFileSync(m.file, original);
    results.push({ name: m.name, state: survived ? "SURVIVED" : "caught", breaks: m.breaks });
  }
} finally {
  guard.restore();
  guard.release();
}

const bad = results.filter((r) => r.state !== "caught");
for (const r of results) {
  process.stdout.write(`  ${r.state === "caught" ? "caught  " : r.state.padEnd(8)}  ${r.name}\n`);
  if (r.state === "SURVIVED") process.stdout.write(`            should have broken: ${r.breaks}\n`);
}
process.stdout.write(
  bad.length
    ? `\nmutate-fixes-3721-22: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-22: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
