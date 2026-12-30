#!/usr/bin/env node
/** verify-fixes-3721-134 — R-0212: the Armour Check Penalty of worn armour alone, as worn. */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";
const any = () => new Proxy(class {}, { get: (t, k) => (k in t ? t[k] : k === "prototype" ? t.prototype : any()) });
globalThis.Actor ??= class {}; globalThis.Item ??= class {}; globalThis.foundry ??= any(); globalThis.Hooks ??= { on() {}, once() {} };
globalThis.game ??= { settings: { get: () => null }, user: null }; globalThis.CONFIG ??= {}; globalThis.CONST ??= any();
const { prepareArmourCheckPenalty } = await import("../module/documents/actor.mjs");
let checks = 0; const failures = [];
const eq = (label, a, b) => { checks += 1; if (JSON.stringify(a) !== JSON.stringify(b)) failures.push(`${label} — got ${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`); };
const ok = (label, x) => eq(label, Boolean(x), true);
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");
const worn = (type, system) => ({ id: Math.random().toString(36), type, name: "Piece", flags: {}, effects: [], system: { equipped: true, category: "Light", quality: "standard", superiorTraits: "", material: "", hp: { value: 9, max: 9 }, ...system } });
const acp = (...items) => {
  const system = { identity: { level: 6 }, combat: { acp: {} }, skills: {}, progression: {} };
  prepareArmourCheckPenalty(system, { system, items, appliedEffects: [], effects: [], addBonus() {}, getFlag() {}, flags: {} });
  return [system.combat.acp.total, system.combat.acp.armour];
};
const plain = acp(worn("armour", { penalty: -1 }));
ok("A1 Full Leather as printed hinders", plain[0] > 0 && plain[1] === plain[0]);
eq("A2 Lightweight, it does not", acp(worn("armour", { penalty: -1, quality: "expert", superiorTraits: "lightweight" })), [0, 0]);
{ const [total, armour] = acp(worn("shield", { penalty: -2 })); ok("A3 a shield's penalty is in the total and not the armour's", total > 0 && armour === 0); }
{ const [total, armour] = acp(worn("shield", { penalty: -2 }), worn("armour", { penalty: -1 })); ok("A4 both worn: the armour's own", armour === plain[1] && total > armour); }
eq("A5 no armour", acp(), [0, 0]);
ok("A6 Heavy adds one to armour that has none", acp(worn("armour", { penalty: 0, quality: "expert", superiorTraits: "heavy" }))[1] > 0);
{
  const v = (s) => String(s).split(".").reduce((m, x) => m * 1000 + Number(x), 0);
  const sys = JSON.parse(read("system.json"));
  ok("Z1 3.721.134 or later", v(sys.version) >= v("3.721.134") && JSON.parse(read("package.json")).version === sys.version);
  ok("Z2 the notes and the log", /R-0212/.test(read("Reports", "release-notes-3.721.134.md")) && /## R-0212/.test(read("TRG_PRIME_REPAIR_LOG.md")) && /## 3\.721\.134/.test(read("CHANGELOG.md")));
}
if (failures.length) { console.log(`verify-fixes-3721-134: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-fixes-3721-134: ${checks} checks — all green.`);
