#!/usr/bin/env node
/**
 * mutate-fixes-3721-1 — can verify-fixes-3721-1 fail? NEW at 3.721.1.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { guardFiles } from "./lib/mutation-safety.mjs";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const M = (...p) => path.join(SYSTEM_ROOT, ...p);
const FB = M("module", "documents", "fresh-token-batch.mjs");
const IT = M("module", "documents", "item.mjs");
const AE = M("module", "documents", "active-effect.mjs");
const SJ = M("system.json");
const PJ = M("package.json");
const CHECK = M("tools", "verify-fixes-3721-1.mjs");

const MUTATIONS = [
  { file: FB, name: "no delta at all is not blank", from: "if (deltaSource === null || deltaSource === undefined) return true;", to: "if (deltaSource === null || deltaSource === undefined) return false;", breaks: "A1/B5" },
  { file: FB, name: "every delta is blank", from: "key === \"_id\" || isEmpty(value));", to: "true);", breaks: "A2" },
  { file: FB, name: "the token's id counts as a change", from: "key === \"_id\" || isEmpty(value));", to: "isEmpty(value));", breaks: "A1/A3" },
  { file: FB, name: "a 0 or a false is no change", from: "const isEmpty = (v) => v === null || v === undefined\n", to: "const isEmpty = (v) => !v\n", breaks: "A3" },
  { file: FB, name: "an item row is no change", from: "  || (Array.isArray(v) && v.length === 0)\n", to: "  || Array.isArray(v)\n", breaks: "A2/A4" },
  { file: FB, name: "a system value is no change", from: "  || (isPlainObject(v) && Object.keys(v).length === 0);", to: "  || isPlainObject(v);", breaks: "A2" },
  { file: FB, name: "anything that is not a delta is blank", from: "if (!isPlainObject(deltaSource)) return false;", to: "if (!isPlainObject(deltaSource)) return true;", breaks: "A5" },
  { file: FB, name: "a world actor is guarded", from: "parent.documentName !== \"Actor\" || parent.isToken !== true) return null;", to: "parent.documentName !== \"Actor\") return null;", breaks: "B3/C8" },
  { file: FB, name: "anything truthy marks a token's actor", from: "parent.isToken !== true) return null;", to: "!parent.isToken) return null;", breaks: "B4" },
  { file: FB, name: "an item is taken for an actor", from: "!parent || parent.documentName !== \"Actor\" || ", to: "!parent || ", breaks: "B3" },
  { file: FB, name: "a token with changes is still fresh", from: "  return deltaIsBlank(token.delta?._source);", to: "  return true;", breaks: "B2/C7" },
  { file: FB, name: "no token is ever fresh", from: "  return deltaIsBlank(token.delta?._source);", to: "  return false;", breaks: "B1/C1" },
  { file: FB, name: "a batch of two goes together", from: "return fresh && n >= 2 ? n - 1 : 0;", to: "return fresh && n > 2 ? n - 1 : 0;", breaks: "B6/C1" },
  { file: FB, name: "a single row is split", from: "return fresh && n >= 2 ? n - 1 : 0;", to: "return fresh && n >= 1 ? Math.max(1, n - 1) : 0;", breaks: "B6" },
  { file: FB, name: "every parent is split", from: "return fresh && n >= 2 ? n - 1 : 0;", to: "return n >= 2 ? n - 1 : 0;", breaks: "B6/C8" },
  { file: FB, name: "every row goes alone, whatever the token now holds", from: "while (next < rows.length - 1 && parentIsFreshToken(parent)) {", to: "while (next < rows.length - 1) {", breaks: "C3" },
  { file: FB, name: "only the first row is ever sent alone", from: "while (next < rows.length - 1 && parentIsFreshToken(parent)) {", to: "if (next < rows.length - 1 && parentIsFreshToken(parent)) {", breaks: "C5" },
  { file: FB, name: "the rest is never sent", from: "  done.push(...(await send(rows.slice(next), { ...operation })) ?? []);\n  return done;", to: "  return done;", breaks: "C1/C2" },
  { file: FB, name: "the first row is sent again with the rest", from: "send(rows.slice(next), { ...operation })", to: "send(rows.slice(Math.max(0, next - 1)), { ...operation })", breaks: "C1/C3" },
  { file: FB, name: "what the first row made is dropped", from: "    done.push(...(await send([rows[next]], { ...operation })) ?? []);", to: "    await send([rows[next]], { ...operation });", breaks: "C2/C4" },
  { file: FB, name: "the split calls share the caller's operation object", from: "    done.push(...(await send([rows[next]], { ...operation })) ?? []);", to: "    done.push(...(await send([rows[next]], operation)) ?? []);", breaks: "C11" },
  { file: FB, name: "the split calls lose the caller's options", from: "    done.push(...(await send([rows[next]], { ...operation })) ?? []);", to: "    done.push(...(await send([rows[next]], { parent })) ?? []);", breaks: "C4/C11" },
  { file: FB, name: "a delete-all is split by its ids", from: "if (!Array.isArray(rows) || operation?.deleteAll === true\n      || ", to: "if (!Array.isArray(rows)\n      || ", breaks: "C10" },
  { file: FB, name: "a call returning nothing throws", from: "  done.push(...(await send(rows.slice(next), { ...operation })) ?? []);", to: "  done.push(...(await send(rows.slice(next), { ...operation })));", breaks: "C12" },
  { file: FB, name: "an untouched batch is given a copy of the operation", from: "return send(rows, operation);", to: "return send(rows, { ...operation });", breaks: "C7" },
  { file: IT, name: "an item batch create skips the guard", from: "    return sendFirstAlone((rows, op) => super.createDocuments(rows, op), data, operation);", to: "    return super.createDocuments(data, operation);", breaks: "D TRGItem" },
  { file: IT, name: "an item batch delete skips the guard", from: "    return sendFirstAlone((rows, op) => super.deleteDocuments(rows, op), ids, operation);", to: "    return super.deleteDocuments(ids, operation);", breaks: "D TRGItem" },
  { file: IT, name: "the item class forgets the import", from: "import { sendFirstAlone } from \"./fresh-token-batch.mjs\";\n", to: "", breaks: "D TRGItem" },
  { file: AE, name: "an effect batch create skips the guard", from: "    return sendFirstAlone((rows, op) => super.createDocuments(rows, op), data, operation);", to: "    return super.createDocuments(data, operation);", breaks: "D TRGActiveEffect" },
  { file: AE, name: "an effect batch delete skips the guard", from: "    return sendFirstAlone((rows, op) => super.deleteDocuments(rows, op), ids, operation);", to: "    return super.deleteDocuments(ids, operation);", breaks: "D TRGActiveEffect" },
  { file: AE, name: "the effect class forgets the import", from: "import { sendFirstAlone } from \"./fresh-token-batch.mjs\";\n", to: "", breaks: "D TRGActiveEffect" },
  { file: SJ, name: "the version is not raised", from: "\"version\": \"3.721.101\"", to: "\"version\": \"3.721.0\"", breaks: "Z" },
  { file: PJ, name: "package.json is left behind", from: "\"version\": \"3.721.101\"", to: "\"version\": \"3.721.0\"", breaks: "Z" }
];

function run() {
  try {
    execFileSync(process.execPath, [CHECK], { stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

const guard = guardFiles([FB, IT, AE, SJ, PJ, CHECK]);
const results = [];
try {
  if (!run()) {
    process.stderr.write("mutate-fixes-3721-1: verify already fails on an unmodified tree.\n");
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
    ? `\nmutate-fixes-3721-1: FAILED — ${bad.length} of ${results.length} not caught.\n`
    : `\nmutate-fixes-3721-1: OK — all ${results.length} mutations caught, tree restored.\n`
);
process.exit(bad.length ? 1 : 0);
