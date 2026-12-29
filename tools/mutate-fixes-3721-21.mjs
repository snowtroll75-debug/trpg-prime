#!/usr/bin/env node
/**
 * mutate-fixes-3721-21 — can verify-fixes-3721-21 fail? NEW at 3.721.21: a late DC asks a module; a sustain damage does not interrupt (R-0074).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const RX = M("module", "reactions", "reactions.mjs");
const RW = M("module", "reactions", "reactions-workflow.mjs");
const API = M("module", "module-api.mjs");
const CI = M("module", "dice", "check-card-interactions.mjs");
const AS = M("module", "magic", "active-spells.mjs");
const SW = M("module", "magic", "sustain-workflow.mjs");
const CW = M("module", "magic", "cast-workflow.mjs");
const APIF = M("module", "module-api-workflow.mjs");
const REF = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-21.mjs");

const MUTATIONS = [
  { file: RX, name: "an attack is asked late", from: "  if (![\"save\", \"skill\"].includes(type) || card?.flat) return null;", to: "  if (![\"save\", \"skill\", \"attack\"].includes(type) || card?.flat) return null;", breaks: "A2" },
  { file: RX, name: "a flat check is asked late", from: "  if (![\"save\", \"skill\"].includes(type) || card?.flat) return null;", to: "  if (![\"save\", \"skill\"].includes(type)) return null;", breaks: "A2" },
  { file: RX, name: "a Partial is asked late", from: "  if (!succeeded && !failed) return null;\n  return {\n    type, subject:", to: "  return {\n    type, subject:", breaks: "A2" },
  { file: RX, name: "the context is not marked late", from: "dc: outcome?.dc ?? null, late: true", to: "dc: outcome?.dc ?? null", breaks: "A1" },
  { file: RX, name: "the DC is left out", from: "dc: outcome?.dc ?? null, late: true", to: "dc: null, late: true", breaks: "A1" },
  { file: RX, name: "a failure is told as a success", from: "    type, subject: String(card?.subject ?? \"\"), label: String(card?.label ?? \"\"), degree, succeeded, failed,", to: "    type, subject: String(card?.subject ?? \"\"), label: String(card?.label ?? \"\"), degree, succeeded: true, failed: false,", breaks: "A1" },
  { file: RX, name: "the type is told as written", from: "  const type = String(card?.type ?? \"\").trim().toLowerCase();\n  if (![\"save\", \"skill\"]", to: "  const type = String(card?.type ?? \"\").trim();\n  if (![\"save\", \"skill\"]", breaks: "A1" },
  { file: API, name: "every after reaction is late", from: "lateDC: Boolean(after) && spec?.lateDC === true", to: "lateDC: Boolean(after)", breaks: "A3" },
  { file: API, name: "lateDC is never kept", from: "lateDC: Boolean(after) && spec?.lateDC === true", to: "lateDC: false", breaks: "A3" },
  { file: RW, name: "every after reaction is asked late", from: "  const specs = registeredCheckReactions().filter((s) => s.after && s.lateDC);", to: "  const specs = registeredCheckReactions().filter((s) => s.after);", breaks: "A4" },
  { file: RW, name: "asked with no creature", from: "  const base = actor ? lateReactionContext(card, outcome) : null;", to: "  const base = lateReactionContext(card, outcome);", breaks: "A4" },
  { file: RW, name: "asked when there is nothing to tell", from: "  if (!base || !specs.length) return { asked: 0, lines };\n  const ctx = { ...base, check: null", to: "  if (!specs.length) return { asked: 0, lines };\n  const ctx = { ...base, check: null", breaks: "A4" },
  { file: RW, name: "the late context is not passed on", from: "  const ctx = { ...base, check: null, actor,", to: "  const ctx = { check: null, actor,", breaks: "A4" },
  { file: RW, name: "a late answer's line is dropped", from: "      const out = await spec.after(ctx);\n      if (said(out)) lines.push(said(out));\n    } catch (error) {\n      console.error(`TRG Prime | check reaction \"${spec.key}\" (after, late DC)`", to: "      await spec.after(ctx);\n    } catch (error) {\n      console.error(`TRG Prime | check reaction \"${spec.key}\" (after, late DC)`", breaks: "A4" },
  { file: RW, name: "a late reaction that throws stops the rest", from: "    } catch (error) {\n      console.error(`TRG Prime | check reaction \"${spec.key}\" (after, late DC)`, error);\n    }", to: "    } catch (error) {\n      throw error;\n    }", breaks: "A5" },
  { file: RW, name: "the roll-time asking skips the late reactions", from: "export async function checkReactionsAfter(check, verdict = null) {\n  const specs = registeredCheckReactions().filter((s) => s.after);", to: "export async function checkReactionsAfter(check, verdict = null) {\n  const specs = registeredCheckReactions().filter((s) => s.after && !s.lateDC);", breaks: "A6" },
  { file: CI, name: "a card rolled with a DC is asked again", from: "  const askLate = rolledWithoutDC && !raw.lateReactionsAsked;", to: "  const askLate = !raw.lateReactionsAsked;", breaks: "A7" },
  { file: CI, name: "a corrected DC asks again", from: "  const askLate = rolledWithoutDC && !raw.lateReactionsAsked;", to: "  const askLate = rolledWithoutDC;", breaks: "A7" },
  { file: CI, name: "the asking is not remembered", from: "  raw.lateReactionsAsked = true;\n", to: "", breaks: "A7" },
  { file: CI, name: "the DC is read after it is set", from: "  const rolledWithoutDC = computeDC(raw) === null;\n  raw.baseDC = late.dc;", to: "  raw.baseDC = late.dc;\n  const rolledWithoutDC = computeDC(raw) === null;", breaks: "A7" },
  { file: CI, name: "asked before the card is redrawn", from: "  await recomputeAndUpdate(message, raw);\n  if (askLate) await askLateCheckReactions(raw);", to: "  if (askLate) await askLateCheckReactions(raw);\n  await recomputeAndUpdate(message, raw);", breaks: "A7" },
  { file: CI, name: "the Set DC never asks", from: "  if (askLate) await askLateCheckReactions(raw);\n", to: "", breaks: "A7" },
  { file: CI, name: "asked with no creature found", from: "  const actor = await cardActor(raw);\n  if (!actor) return;\n  const outcome = buildOutcome({ dieTotal: raw.dieTotal", to: "  const actor = await cardActor(raw);\n  const outcome = buildOutcome({ dieTotal: raw.dieTotal", breaks: "A8" },
  { file: CI, name: "the late outcome ignores the difficulty", from: "  const outcome = buildOutcome({ dieTotal: raw.dieTotal, modifiers: raw.modifiers, dc: computeDC(raw), chaos: raw.chaosArg, auto: raw.autoArg });\n  const { declaredAt }", to: "  const outcome = buildOutcome({ dieTotal: raw.dieTotal, modifiers: raw.modifiers, dc: raw.baseDC, chaos: raw.chaosArg, auto: raw.autoArg });\n  const { declaredAt }", breaks: "A8" },
  { file: CI, name: "the declared degree is not read late", from: "  const { lines } = await checkReactionsLate(raw, read, actor);", to: "  const { lines } = await checkReactionsLate(raw, outcome, actor);", breaks: "A8" },
  { file: AS, name: "an uninterrupted spell is still threatened", from: "  return Boolean(entry?.sustained) && entry?.uninterrupted !== true;", to: "  return Boolean(entry?.sustained);", breaks: "B1" },
  { file: AS, name: "any truthy mark exempts", from: "  return Boolean(entry?.sustained) && entry?.uninterrupted !== true;", to: "  return Boolean(entry?.sustained) && !entry?.uninterrupted;", breaks: "B1" },
  { file: AS, name: "an unsustained entry is threatened", from: "  return Boolean(entry?.sustained) && entry?.uninterrupted !== true;", to: "  return entry?.uninterrupted !== true;", breaks: "B1" },
  { file: AS, name: "the entry does not record it", from: "    uninterrupted: Boolean(uninterrupted),\n", to: "", breaks: "B2" },
  { file: AS, name: "every entry records it", from: "    uninterrupted: Boolean(uninterrupted),\n", to: "    uninterrupted: true,\n", breaks: "B2" },
  { file: SW, name: "the hurt creature's own list ignores it", from: "filter((entry) => interruptedByDamage(entry) && !sustainerOf(entry));", to: "filter((entry) => entry?.sustained && !sustainerOf(entry));", breaks: "B3" },
  { file: SW, name: "the list sustained for others ignores it", from: "filter((e) => interruptedByDamage(e) && sustainerOf(e)?.uuid === uuid);", to: "filter((e) => e?.sustained && sustainerOf(e)?.uuid === uuid);", breaks: "B3" },
  { file: CW, name: "the entry never takes it from the spell", from: "        uninterrupted: spell.flags?.[SYSTEM_ID]?.sustainUninterrupted === true || sustainOnlyAdds(spellData),\n", to: "", breaks: "B4" }, // re-anchored at 3.721.74
  { file: CW, name: "every cast is uninterrupted", from: "        uninterrupted: spell.flags?.[SYSTEM_ID]?.sustainUninterrupted === true || sustainOnlyAdds(spellData),\n", to: "        uninterrupted: true,\n", breaks: "B4" }, // re-anchored at 3.721.74
  { file: APIF, name: "every innate cast is marked", from: "        if (uninterrupted === true) foundry.utils.setProperty(data, `flags.${SYSTEM_ID}.sustainUninterrupted`, true);", to: "        foundry.utils.setProperty(data, `flags.${SYSTEM_ID}.sustainUninterrupted`, true);", breaks: "B5" },
  { file: APIF, name: "the option is not taken", from: "allowance = 0, uninterrupted = false } = {}) => {", to: "allowance = 0 } = {}) => {", breaks: "B5" },
  { file: LOG, name: "the repair is not logged", from: "## R-0074", to: "## R-00xx", breaks: "R1" },
  { file: REF, name: "the API reference omits the late DC", from: "ctx.late === true", to: "ctx.late", breaks: "R2" },
  { file: REF, name: "the API reference omits the flag", from: "`flags.trg-prime.sustainUninterrupted`; its", to: "a flag; its", breaks: "R2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.119\"", to: "\"version\": \"3.721.20\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.119\"", to: "\"version\": \"3.721.20\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-21: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-21: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-21: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
