#!/usr/bin/env node
/**
 * verify-fixes-3721-106 — R-0179: a player's ability that gives immunity after
 * its save stopped there. Graham, 28 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";
import { RELAY_ACTIONS, SPELL_RELAY_FLAGS, performRelay } from "../module/combat/target-relay.mjs";

let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };

const peril = read("module", "peril-workflow.mjs"); const strikes = read("module", "combat", "declared-after-strikes-workflow.mjs");
ok("A1 the immunity after a save goes through the GM when the target is not ours", /await setTargetFlag\(actor, "areaImmunities", \{ \.\.\.windows/.test(peril) && !/actor\.setFlag\(SYSTEM_ID, "areaImmunities"/.test(peril));
ok("A2 and a strike rider's", /await setTargetFlag\(targetActor, IMMUNE_FLAG, /.test(strikes) && !/targetActor\.setFlag\(SYSTEM_ID, IMMUNE_FLAG/.test(strikes));
ok("A3 and a drain's tally", /await setTargetFlag\(targetActor, "drainedBy", /.test(strikes) && !/targetActor\.setFlag\(SYSTEM_ID, "drainedBy"/.test(strikes));

// The relay itself, as the GM's client runs it.
for (const [i, key] of ["areaImmunities", "afterStrikeImmunity", "drainedBy"].entries()) {
  ok(`B${i + 1} ${key} is a record the GM may write`, SPELL_RELAY_FLAGS.includes(key));
  const calls = []; const target = { uuid: "Actor.t", id: "t" };
  const reply = await performRelay({ action: RELAY_ACTIONS.SPELL_FLAG, uuid: "Actor.t", userId: "p", payload: { key, value: { howl: 600 } } },
    { fetch: async () => target, resolve: async () => target, fromUuid: async () => target, setSpellFlag: async (...a) => { calls.push(a); } }).catch((e) => ({ ok: false, reason: e.message }));
  ok(`B${i + 1}b and is written on the target`, reply?.ok === true && calls[0]?.[0] === target && calls[0]?.[1] === key && calls[0]?.[2]?.howl === 600, JSON.stringify(reply));
}
{
  const { setTargetFlag } = await import("../module/combat/relayed-writes.mjs");
  const direct = []; await setTargetFlag({ isOwner: true, setFlag: async (...a) => { direct.push(a); } }, "areaImmunities", { x: 1 });
  ok("C1 our own creature is still written directly", direct[0]?.[1] === "areaImmunities");
}

{
  const sys = JSON.parse(read("system.json"));
  const v = (x) => String(x).split(".").map(Number).reduce((t, y) => t * 10000 + y, 0);
  ok("Z1 3.721.106 or later, in both places", v(sys.version) >= v("3.721.106") && sys.download.includes(`/v${sys.version}/`) && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 changelog, notes and repair log", /## 3\.721\.106/.test(read("CHANGELOG.md")) && /R-0179/.test(read("Reports", "release-notes-3.721.106.md")) && /## R-0179/.test(read("TRG_PRIME_REPAIR_LOG.md")));
}
if (failures.length) { console.log(`verify-fixes-3721-106: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-106: ${checks} checks — all green.`);
