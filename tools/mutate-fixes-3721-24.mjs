#!/usr/bin/env node
/**
 * mutate-fixes-3721-24 — can verify-fixes-3721-24 fail? NEW at 3.721.24: three openings for Echoes of Steel's Grimoire spells (R-0077).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const DT = M("module", "magic", "difficult-terrain.mjs");
const DO = M("module", "combat", "defence-offer.mjs");
const WF = M("module", "combat", "defence-offer-workflow.mjs");
const AW = M("module", "combat", "attack-workflow.mjs");
const CR = M("module", "magic", "condition-relief.mjs");
const FX = M("module", "magic", "spell-effects.mjs");
const SW = M("module", "magic", "spell-warp.mjs");
const REF = M("TRG_CORE_API_REFERENCE.md");
const LOG = M("TRG_PRIME_REPAIR_LOG.md");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-24.mjs");

const MUTATIONS = [
  { file: SW, name: "the warp's aggregation drops the multiplier", from: "    if (m.terrainMultiplier) mods.terrainMultiplier = Math.max(int0(mods.terrainMultiplier), Number(m.terrainMultiplier) || 0);\n", to: "", breaks: "G2c" },
  { file: SW, name: "the multiplier is multiplied by the purchases", from: "    if (m.terrainMultiplier) mods.terrainMultiplier = Math.max(int0(mods.terrainMultiplier), Number(m.terrainMultiplier) || 0);\n", to: "    if (m.terrainMultiplier) mods.terrainMultiplier += Number(m.terrainMultiplier) * times;\n", breaks: "G2c" },
  { file: DT, name: "the warp is not read", from: "  const multiplier = Math.max(2, int(raw.multiplier ?? DIFFICULT_MULTIPLIER), int(warpMods?.terrainMultiplier ?? 0));", to: "  const multiplier = Math.max(2, int(raw.multiplier ?? DIFFICULT_MULTIPLIER));", breaks: "G2a" },
  { file: DT, name: "the warp eases a formidable row", from: "  const multiplier = Math.max(2, int(raw.multiplier ?? DIFFICULT_MULTIPLIER), int(warpMods?.terrainMultiplier ?? 0));", to: "  const multiplier = Math.max(2, int(warpMods?.terrainMultiplier ?? raw.multiplier ?? DIFFICULT_MULTIPLIER));", breaks: "G2b" },
  { file: DO, name: "every ally offer protects", from: "    protects: spec.forAlly === true && spec.protects === true,", to: "    protects: spec.forAlly === true,", breaks: "G3a" },
  { file: DO, name: "a creature's own offer may protect", from: "    protects: spec.forAlly === true && spec.protects === true,", to: "    protects: spec.protects === true,", breaks: "G3a" },
  { file: DO, name: "rangedOnly is dropped", from: "    rangedOnly: spec.rangedOnly === true,", to: "    rangedOnly: false,", breaks: "G3a" },
  { file: DO, name: "the reach is not tested", from: "  return Number(d) <= Number(spec.reachFeet ?? 5);", to: "  return true;", breaks: "G3b" },
  { file: DO, name: "the reach is exclusive", from: "  return Number(d) <= Number(spec.reachFeet ?? 5);", to: "  return Number(d) < Number(spec.reachFeet ?? 5);", breaks: "G3b" },
  { file: DO, name: "a ranged-only offer answers melee", from: "  if (spec?.rangedOnly && event?.ranged !== true) return false;\n", to: "", breaks: "G3c" },
  { file: DO, name: "an unknown distance refuses", from: "  if (d === null || d === undefined || !Number.isFinite(Number(d))) return true;", to: "  if (d === null || d === undefined || !Number.isFinite(Number(d))) return false;", breaks: "G3c" },
  { file: DO, name: "a creature's own offer is tested for reach", from: "  if (!spec?.forAlly) return true;\n", to: "", breaks: "G3c" },
  { file: DO, name: "a protecting ally becomes the target", from: "  return (takenKeys ?? []).some((k) => byKey.has(k) && !byKey.get(k).protects);", to: "  return (takenKeys ?? []).some((k) => byKey.has(k));", breaks: "G3d" },
  { file: DO, name: "nobody steps in", from: "  return (takenKeys ?? []).some((k) => byKey.has(k) && !byKey.get(k).protects);", to: "  return false;", breaks: "G3d" },
  { file: WF, name: "offers are not filtered by reach", from: "&& defenceOfferReaches(s, event));", to: "&& true);", breaks: "G3e" },
  { file: WF, name: "the ally's distance is not passed", from: "protectedUuid: defender.uuid, allyDistance: c.distance", to: "protectedUuid: defender.uuid", breaks: "G3f" },
  { file: WF, name: "the event forgets ranged", from: "attackerUuid: attacker?.uuid ?? \"\", ranged: attack.ranged === true,", to: "attackerUuid: attacker?.uuid ?? \"\", ranged: false,", breaks: "G3f" },
  { file: WF, name: "any answer changes the target", from: "    if (taken.length) return takenStepsIn(taken, specs) ? c.token : null;", to: "    if (taken.length) return c.token;", breaks: "G3g" },
  { file: WF, name: "the asking goes on after a protecting answer", from: "    if (taken.length) return takenStepsIn(taken, specs) ? c.token : null;", to: "    if (taken.length && takenStepsIn(taken, specs)) return c.token;", breaks: "G3g" },
  { file: WF, name: "the question always says step in", from: "  const protecting = Boolean(protectedName) && offered.every((o) => byKey.get(norm(o.key))?.protects);", to: "  const protecting = false;", breaks: "G3h" },
  { file: AW, name: "the Strike does not say it is ranged to its allies", from: "{ kind: \"weapon\", what: weapon.name, ranged: isRanged });\n    if (interceptor?.actor) {", to: "{ kind: \"weapon\", what: weapon.name });\n    if (interceptor?.actor) {", breaks: "G3i" },
  { file: AW, name: "nor to its target", from: "    await offerDefences(actor, targetActor, { kind: \"weapon\", what: weapon.name, ranged: isRanged });", to: "    await offerDefences(actor, targetActor, { kind: \"weapon\", what: weapon.name });", breaks: "G3i" },
  { file: CR, name: "the minute never ends", from: "  return Number.isFinite(at) && Number.isFinite(t) && t >= at && t - at < RELIEF_MINUTE_SECONDS;", to: "  return Number.isFinite(at) && Number.isFinite(t) && t >= at;", breaks: "G4a" },
  { file: CR, name: "the minute is 61 seconds", from: "const RELIEF_MINUTE_SECONDS = 60;", to: "const RELIEF_MINUTE_SECONDS = 61;", breaks: "G4a" },
  { file: CR, name: "a future mark holds", from: "  return Number.isFinite(at) && Number.isFinite(t) && t >= at && t - at < RELIEF_MINUTE_SECONDS;", to: "  return Number.isFinite(at) && Number.isFinite(t) && t - at < RELIEF_MINUTE_SECONDS;", breaks: "G4b" },
  { file: CR, name: "the mark is the daily one", from: "  return { ...(record ?? {}), [`minute:${key}`]: Number(now) || 0 };", to: "  return { ...(record ?? {}), [key]: true };", breaks: "G4c" },
  { file: CR, name: "the row drops the key", from: "    oncePerMinute: text(raw.oncePerMinute) || null,", to: "    oncePerMinute: null,", breaks: "G4d" },
  { file: FX, name: "the cast does not ask", from: "          if (relievedWithinMinute(reliefRecord, reliefSpec.oncePerMinute, Number(game.time?.worldTime ?? 0))) {", to: "          if (false) {", breaks: "G4e" },
  { file: FX, name: "the cast does not mark", from: "            await setTargetFlag(target, RELIEF_FLAG, stamped);", to: "            await setTargetFlag(target, RELIEF_FLAG, reliefRecord);", breaks: "G4e" },
  { file: LOG, name: "the repair is not logged", from: "## R-0077", to: "## R-00xx", breaks: "R1" },
  { file: REF, name: "the API reference omits the protecting offer", from: "{ forAlly: true, protects: true, reachFeet, rangedOnly })`.**", to: "{ forAlly: true })`.**", breaks: "R2" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.125\"", to: "\"version\": \"3.721.23\"", breaks: "Z" },
  { file: PJ, name: "package.json disagrees", from: "\"version\": \"3.721.125\"", to: "\"version\": \"3.721.23\"", breaks: "Z" }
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
    process.stderr.write("mutate-fixes-3721-24: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-24: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-24: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
