#!/usr/bin/env node
/**
 * verify-fixes-3721-133 — R-0211: every container is offered, with why not. Graham, 30 December 2026.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";
import * as C from "../module/containers.mjs";


let user = { isGM: false }; let asked = []; let warned = []; let answer = null;
globalThis.game = { get user() { return user; }, combat: null };
globalThis.ui = { notifications: { warn: (m) => warned.push(m), info() {} } };
globalThis.foundry = { applications: { api: { DialogV2: { wait: async (o) => { asked.push(o); return answer; } } } }, utils: { escapeHTML: (x) => x, getProperty: (o, k) => k.split(".").reduce((x, p) => x?.[p], o) } };
const { toggleInside } = await import("../module/containers-workflow.mjs");
let checks = 0;
const failures = [];
const ok = (label, c, d = "") => { checks += 1; if (!c) failures.push(`${label}${d ? ` — ${d}` : ""}`); };
const eq = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const read = (...p) => { try { return fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8"); } catch { return ""; } };

let n = 0;
const it = (name, type, system = {}, inside = "", flags = {}) => {
  n += 1;
  return { id: `i${n}`, name, type, system: { quantity: 1, weight: 0, equipped: false, ...system }, flags: { "trg-prime": { ...flags, ...(inside ? { inside: inside.id } : {}) } }, toObject() { const { toObject, ...rest } = this; return JSON.parse(JSON.stringify({ ...rest, _id: this.id })); } };
};
const gear = (name, weight = 0, inside = "", system = {}) => it(name, "gear", { weight, ...system }, inside);
const can = (item, box, all) => { const r = C.roomFor(item, box, all); return [r.can, r.fits, r.hard]; };

const sack = (invested = true) => it("Never-Ending Stash Sack I", "gear", { weight: 15, invested }, "", { container: { capacityLbs: 50 } });
const who = (items) => { const l = [...items]; l.get = (id) => l.find((i) => i.id === id); const a = { name: "Val", isOwner: true, items: l };
  for (const i of l) i.update = async (d) => { i.wrote = d; for (const [k, v] of Object.entries(d)) { const p = k.split("."); let o = i; for (const x of p.slice(0, -1)) o = o[x] ??= {}; o[p.at(-1)] = v; } }; return a; };
const press = async (items, item, gm = false, pick = null) => { user = { isGM: gm }; asked = []; warned = []; answer = pick?.id ?? null; const done = await toggleInside(who(items), item);
  const rows = [...String(asked[0]?.content ?? "").matchAll(/value="([^"]+)" (checked)? ?(disabled)?>\s*<span>([^<]*)<\/span><span class="hint">([^<]*)/g)].map((m) => `${m[4]}|${m[2] ? "on" : ""}|${m[3] ? "off" : ""}|${m[5]}`); return { done, rows, warned: [...warned] }; };

/* A — a full Stash Sack, and a Backpack */
{
  const s = sack(); const pack = gear("Backpack"); const rope = gear("Rope", 5); const all = [s, pack, gear("Crate", 65, s), rope];
  const r = await press(all, rope);
  eq("A1 a player is shown both, the sack greyed with why", [r.done, r.rows], [false, ["Backpack|on||0 of 50 lb", "Never-Ending Stash Sack I||off|65 of 50 lb, no room"]]);
  eq("A2 a GM may still choose it", (await press(all, rope, true)).rows, ["Backpack|on||0 of 50 lb", "Never-Ending Stash Sack I|||65 of 50 lb, no room"]);
  eq("A3 what weighs nothing goes in a full one", C.roomFor(gear("Letter", 0), s, all).can, true);
}
/* B — not invested */
{
  const s = sack(false); const pack = gear("Backpack"); const rope = gear("Rope", 5);
  eq("B1 it is shown, and not to be chosen, by a GM either", (await press([s, pack, rope], rope, true)).rows, ["Backpack|on||0 of 50 lb", "Never-Ending Stash Sack I||off|0 of 50 lb, not invested"]);
  eq("B2 alone, the message says why", await press([s, rope], rope), { done: false, rows: [], warned: ["Never-Ending Stash Sack I is not invested."] });
}
/* C — with room */
{
  const s = sack(); const pack = gear("Backpack"); const rope = gear("Rope", 5);
  const r = await press([pack, s, rope], rope, false, s);
  eq("C1 both are offered, and the one chosen is used", [r.done, r.rows.length, C.placement([pack, s, rope]).get(rope)?.name], [true, 2, "Never-Ending Stash Sack I"]);
  const torch = gear("Torch", 1);
  eq("C2 the only container takes it without asking", [(await press([pack, torch], torch)).done, asked.length], [true, 0]);
  const lamp = gear("Lamp", 1, "", { itemSize: "M" });
  eq("C3 a Quiver, a sheath and a coin pouch are not offered for a lamp", (await press([pack, gear("Quiver"), gear("Wrist Sheath"), gear("Pouch, Coin"), lamp], lamp)).rows.length + asked.length, 0);
}
{
  const v = (s) => String(s).split(".").reduce((m, x) => m * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.133 or later", v(sys.version) >= v("3.721.133") && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0211/.test(read("Reports", "release-notes-3.721.133.md")) && /## R-0211/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.133/.test(read("CHANGELOG.md")));
}

if (failures.length) { console.log(`verify-fixes-3721-133: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-133: ${checks} checks — all green.`);
