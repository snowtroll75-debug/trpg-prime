#!/usr/bin/env node
/**
 * verify-fixes-3721-1 — the first batch on a newly placed unlinked token is
 * made one row first (R-0054).
 *
 * Found live on 28 November 2026 (Foundry 14.367): two or more items or
 * effects created, or two or more of the base actor's items deleted, in one
 * call on an unlinked token holding no change of its own are not sent back
 * by the server after a reload. The ally-aura pass met it by itself and
 * doubled aura effects. Graham chose the one guard in the core.
 *
 *   A  what "holds no change of its own" means
 *   B  which parents and batches are guarded
 *   C  the rows as they are sent, driven against a stand-in for the server
 *   D  the two document classes route through the guard
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";
import * as G from "../module/documents/fresh-token-batch.mjs";

let checks = 0;
const failures = [];
function ok(label, condition, detail = "") {
  checks += 1;
  if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
}
function equal(label, actual, expected) { ok(label, JSON.stringify(actual) === JSON.stringify(expected), `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`); }
const read = (...p) => fs.readFileSync(path.join(SYSTEM_ROOT, ...p), "utf8");

/* A — a blank delta --------------------------------------------------- */
// The shape the client holds for a newly placed unlinked token (seen live).
const BLANK = { _id: "tok1", name: null, type: null, img: null, system: {}, items: [], effects: [], ownership: null, flags: {} };
equal("A1 a newly placed token's delta is blank; so is none at all", [G.deltaIsBlank(BLANK), G.deltaIsBlank(null), G.deltaIsBlank(undefined), G.deltaIsBlank({})], [true, true, true, true]);
equal("A2 any one change of its own is not blank: an item, an effect, a name, a system value, a flag, an image, ownership", [
  { ...BLANK, items: [{ _id: "i" }] }, { ...BLANK, effects: [{ _id: "e" }] }, { ...BLANK, name: "Own name" },
  { ...BLANK, system: { resources: { hp: { value: 3 } } } }, { ...BLANK, flags: { "trg-prime": { x: 1 } } }, { ...BLANK, img: "a.webp" }, { ...BLANK, ownership: { default: 0 } }
].map((d) => G.deltaIsBlank(d)), [false, false, false, false, false, false, false]);
equal("A3 the token's own id is not a change, and a value of 0 or false is", [G.deltaIsBlank({ _id: "tok1" }), G.deltaIsBlank({ ...BLANK, sort: 0 }), G.deltaIsBlank({ ...BLANK, locked: false })], [true, false, false]);
equal("A4 a deleted base item (a tombstone row) is a change", G.deltaIsBlank({ ...BLANK, items: [{ _id: "i", _tombstone: true }] }), false);
equal("A5 something that is not a delta at all is not blank", [G.deltaIsBlank("x"), G.deltaIsBlank([]), G.deltaIsBlank(7)], [false, false, false]);

/* B — which parents, which batches ------------------------------------ */
const tokenActor = (delta) => ({ documentName: "Actor", isToken: true, token: { delta: { _source: delta } } });
equal("B1 an unlinked token's actor with a blank delta is fresh", G.parentIsFreshToken(tokenActor({ ...BLANK })), true);
equal("B2 …with a change of its own it is not", G.parentIsFreshToken(tokenActor({ ...BLANK, name: "Own" })), false);
equal("B3 a world actor, an item, nothing at all, and a token actor with no token are not", [
  G.parentIsFreshToken({ documentName: "Actor", isToken: false, token: null }), G.parentIsFreshToken({ documentName: "Item", isToken: true, token: { delta: { _source: BLANK } } }),
  G.parentIsFreshToken(null), G.parentIsFreshToken({ documentName: "Actor", isToken: true, token: null })], [false, false, false, false]);
equal("B4 only a real true marks a token's actor", G.parentIsFreshToken({ documentName: "Actor", isToken: "yes", token: { delta: { _source: BLANK } } }), false);
equal("B5 a token whose delta cannot be read is treated as fresh (nothing of its own is known)", G.parentIsFreshToken({ documentName: "Actor", isToken: true, token: {} }), true);
equal("B6 rows sent alone: none for one row or none; all but the last for a fresh token; none otherwise", [G.rowsToSendAlone(0, true), G.rowsToSendAlone(1, true), G.rowsToSendAlone(2, true), G.rowsToSendAlone(5, true), G.rowsToSendAlone(5, false), G.rowsToSendAlone("3", true), G.rowsToSendAlone(undefined, true)], [0, 0, 1, 4, 0, 2, 0]);

/* C — as sent --------------------------------------------------------- */
// A stand-in for the server and the client's copy: a row "lands" by being
// added to the token's delta, unless the row is refused.
function world({ delta = { ...BLANK }, refuse = () => false } = {}) {
  const parent = tokenActor(delta);
  const calls = [];
  const send = async (rows, operation) => {
    calls.push({ rows: [...rows], parent: operation.parent === parent, keepId: operation.keepId, sameObject: operation === calls.op });
    const landed = rows.filter((r) => !refuse(r));
    if (landed.length) parent.token.delta._source = { ...parent.token.delta._source, items: [...(parent.token.delta._source.items ?? []), ...landed.map((r) => ({ _id: r }))] };
    return landed.map((r) => `made:${r}`);
  };
  return { parent, calls, send };
}
{
  const w = world();
  const made = await G.sendFirstAlone(w.send, ["a", "b"], { parent: w.parent });
  equal("C1 two rows on a fresh token: one, then one", w.calls.map((c) => c.rows), [["a"], ["b"]]);
  equal("C2 …and what one call would have returned, in order", made, ["made:a", "made:b"]);
}
{
  const w = world();
  const made = await G.sendFirstAlone(w.send, ["a", "b", "c", "d"], { parent: w.parent, keepId: true });
  equal("C3 four rows: the first alone, then the other three together", w.calls.map((c) => c.rows), [["a"], ["b", "c", "d"]]);
  equal("C4 …in order, with the caller's options on every call", [made, w.calls.map((c) => [c.parent, c.keepId])], [["made:a", "made:b", "made:c", "made:d"], [[true, true], [true, true]]]);
}
{
  const w = world({ refuse: (r) => r === "a" || r === "b" });
  const made = await G.sendFirstAlone(w.send, ["a", "b", "c", "d"], { parent: w.parent });
  equal("C5 a refused row leaves the token fresh, so the next goes alone too", w.calls.map((c) => c.rows), [["a"], ["b"], ["c"], ["d"]]);
  equal("C6 …and only what was made is returned", made, ["made:c", "made:d"]);
}
{
  const w = world({ delta: { ...BLANK, name: "Own name" } });
  const op = { parent: w.parent };
  w.calls.op = op;
  await G.sendFirstAlone(w.send, ["a", "b", "c"], op);
  equal("C7 a token with a change of its own: one call, untouched, the caller's own operation object", [w.calls.map((c) => c.rows), w.calls[0].sameObject], [[["a", "b", "c"]], true]);
}
{
  const calls = [];
  const send = async (rows) => { calls.push([...rows]); return rows; };
  await G.sendFirstAlone(send, ["a", "b"], { parent: { documentName: "Actor", isToken: false } });
  await G.sendFirstAlone(send, ["a", "b"], {});
  await G.sendFirstAlone(send, ["a", "b"], { parent: null, pack: "world.items" });
  equal("C8 a world actor, no parent, a compendium: one call each", calls, [["a", "b"], ["a", "b"], ["a", "b"]]);
}
{
  const w = world();
  await G.sendFirstAlone(w.send, ["a"], { parent: w.parent });
  equal("C9 one row on a fresh token is one call", w.calls.map((c) => c.rows), [["a"]]);
  const w2 = world();
  await G.sendFirstAlone(w2.send, [], { parent: w2.parent, deleteAll: true });
  const w3 = world();
  await G.sendFirstAlone(w3.send, ["a", "b"], { parent: w3.parent, deleteAll: true });
  equal("C10 a delete-all is one call, whatever ids come with it", [w2.calls.map((c) => c.rows), w3.calls.map((c) => c.rows)], [[[]], [["a", "b"]]]);
}
{
  const w = world();
  const op = { parent: w.parent, render: true };
  const seen = [];
  await G.sendFirstAlone(async (rows, operation) => { seen.push(operation); operation.touched = true; return w.send(rows, operation); }, ["a", "b", "c"], op);
  ok("C11 each split call is given its own copy of the operation (the platform writes on it)", seen.length === 2 && seen[0] !== seen[1] && seen[0] !== op && seen[1] !== op && op.touched === undefined && seen.every((o) => o.render === true));
}
{
  const send = async () => undefined;
  equal("C12 a call that returns nothing is an empty list, not an error", await G.sendFirstAlone(send, ["a", "b"], { parent: tokenActor({ ...BLANK }) }), []);
}

/* D — the classes ----------------------------------------------------- */
const guard = "sendFirstAlone((rows, op) => super.";
for (const [file, cls] of [["item.mjs", "TRGItem"], ["active-effect.mjs", "TRGActiveEffect"]]) {
  const src = read("module", "documents", file);
  ok(`D ${cls} imports the guard`, src.includes('import { sendFirstAlone } from "./fresh-token-batch.mjs";'));
  ok(`D ${cls}'s batch create goes through it, to its own parent class`, src.includes(`  static async createDocuments(data = [], operation = {}) {\n    return ${guard}createDocuments(rows, op), data, operation);\n  }`));
  ok(`D ${cls}'s batch delete goes through it`, src.includes(`  static async deleteDocuments(ids = [], operation = {}) {\n    return ${guard}deleteDocuments(rows, op), ids, operation);\n  }`));
  ok(`D ${cls} leaves updates alone (a batch update was seen to be safe)`, !/static async updateDocuments\(/.test(src));
}

const system = JSON.parse(read("system.json"));
const pkg = JSON.parse(read("package.json"));
const numeric = (v) => String(v).split(".").map(Number);
const atLeast = (v, min) => { const a = numeric(v), b = numeric(min); for (let i = 0; i < 3; i += 1) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };
ok("Z the version is 3.721.1 or later, in both files", atLeast(system.version, "3.721.1") && pkg.version === system.version, `${system.version} / ${pkg.version}`);

if (failures.length) {
  process.stderr.write(`verify-fixes-3721-1: FAILED ${failures.length} of ${checks}\n  ${failures.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`verify-fixes-3721-1: OK — ${checks} checks.\n`);
