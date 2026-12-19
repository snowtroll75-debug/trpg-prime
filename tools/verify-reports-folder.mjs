#!/usr/bin/env node
/**
 * verify-reports-folder — reports live in Reports/, not the system's root.
 *
 * Graham, 19 December 2026: "My trg-prime system file is filling up with
 * live-testing reports and release notes. I would like you to move all of
 * these to an adjacent folder called Reports and moving forward place all
 * such files in that folder." Asked, he chose the folder inside trg-prime and
 * all the reports; CHANGELOG.md, TRG_PRIME_REPAIR_LOG.md and
 * TRG_CORE_API_REFERENCE.md stay at the root.
 *
 * Fails if any report-shaped file is at the root, so a new one is put in
 * Reports/ from the start.
 */
import fs from "node:fs";
import path from "node:path";
import { SYSTEM_ROOT } from "./lib/sources.mjs";

const KEEP_AT_ROOT = new Set(["CHANGELOG.md", "TRG_PRIME_REPAIR_LOG.md", "TRG_CORE_API_REFERENCE.md", "README.md", "LICENSE.md"]);
const REPORT = /^(release-notes-|live-testing-report|handover-|party-sheet-v2-|.*-finding\.md$|.*-report\.md$|TRG_(CORE|PRIME)_)/i;

const failures = [];
const atRoot = fs.readdirSync(SYSTEM_ROOT).filter((f) => f.toLowerCase().endsWith(".md") && !KEEP_AT_ROOT.has(f));
const strays = atRoot.filter((f) => REPORT.test(f));
if (strays.length) failures.push(`report files at the root, not in Reports/: ${strays.join(", ")}`);
const others = atRoot.filter((f) => !REPORT.test(f));
if (others.length) failures.push(`markdown at the root that is neither kept there nor a report: ${others.join(", ")} — put it in Reports/ or add it to KEEP_AT_ROOT with a reason`);
const reports = path.join(SYSTEM_ROOT, "Reports");
const inReports = fs.existsSync(reports) ? fs.readdirSync(reports).filter((f) => f.endsWith(".md")) : [];
if (!inReports.some((f) => f.startsWith("release-notes-"))) failures.push("Reports/ holds no release notes");
const sys = JSON.parse(fs.readFileSync(path.join(SYSTEM_ROOT, "system.json"), "utf8"));
if (!fs.existsSync(path.join(reports, `release-notes-${sys.version}.md`))) failures.push(`Reports/release-notes-${sys.version}.md is missing for this version`);

if (failures.length) { console.log(`verify-reports-folder: FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-reports-folder: OK — ${inReports.length} reports in Reports/, the root holds only ${[...KEEP_AT_ROOT].filter((f) => fs.existsSync(path.join(SYSTEM_ROOT, f))).join(", ")}.`);
