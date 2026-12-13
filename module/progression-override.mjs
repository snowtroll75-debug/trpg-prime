/**
 * A FEATURE THAT REPLACES ITS CLASS'S COLUMNS (3.721.50, D7; Dreams & Shadows'
 * Undying Mindweaver).
 *
 *   Undying Training: "Replace the Mindweaver BAB and BDB values in the
 *   Mindweaver Table with Secondary progression. Replace your BSB with
 *   Secondary progression and reduce the PP gained from each Mindweaver
 *   level from 4 to 3. These changes apply from 1st level onward. See
 *   Appendix for Undying revised class table."
 *
 * A subclass chosen at 1st level could not change the class's own table: the
 * progression is read off the class item's rows and nothing else. A feature
 * now declares the rows it replaces:
 *
 *   flags.trg-prime.progressionOverride = {
 *     class: "Mindweaver",          // only for this class ("" for any)
 *     label: "Undying",
 *     rows: [{ level: 1, bab: 0, bdb: 0, pp: 3, bsb: 0 }, …]
 *   }
 *
 * Every column a row names replaces the class's (BAB, BDB, the saves, Caster
 * Level, PP, BSB, bonus feats); a column it leaves out is the class's own.
 * Matched on the row's own level, as the class's rows are; past the last row,
 * the highest. Read on a feat or a live ability.
 *
 * Pure.
 */
import { PROGRESSION_COLUMNS, NULLABLE_COLUMNS } from "./class-progression.mjs";

const SYSTEM_ID = "trg-prime";

/** The first declared override for this class, or null. */
export function declaredProgressionOverride(items = [], className = "") {
  const want = String(className ?? "").trim().toLowerCase();
  for (const item of Array.from(items ?? [])) {
    if (!item || (item.type !== "feat" && item.type !== "ability")) continue;
    if (item.type === "ability" && item.system?.active === false) continue;
    const raw = item.flags?.[SYSTEM_ID]?.progressionOverride;
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.rows) || !raw.rows.length) continue;
    const forClass = String(raw.class ?? "").trim().toLowerCase();
    if (forClass && forClass !== want) continue;
    return { label: String(raw.label ?? item.name ?? "").trim() || "Progression", rows: raw.rows };
  }
  return null;
}

/** The override's row for a level: exact, else the highest at or below it. */
export function overrideRow(rows = [], level = 1) {
  const wanted = Math.floor(Number(level) || 0);
  if (wanted < 1) return null;
  const exact = rows.find((r) => Number(r?.level) === wanted);
  if (exact) return exact;
  const below = rows.filter((r) => Number(r?.level) <= wanted);
  return below.length ? below.reduce((a, b) => (Number(b.level) > Number(a.level) ? b : a)) : null;
}

/** The resolved progression with the override's columns in place. Returns a new object. */
export function applyProgressionOverride(resolved, override, level) {
  if (!resolved || !override) return resolved;
  const row = overrideRow(override.rows, level);
  if (!row) return resolved;
  const out = { ...resolved };
  const replaced = [];
  for (const column of PROGRESSION_COLUMNS) {
    if (!Object.hasOwn(row, column)) continue;
    const n = Number(row[column]);
    if (row[column] === null && NULLABLE_COLUMNS.includes(column)) { out[column] = null; replaced.push(column); continue; }
    if (!Number.isFinite(n)) continue;
    out[column] = Math.trunc(n);
    replaced.push(column);
  }
  if (replaced.length) out.overriddenBy = { label: override.label, columns: replaced };
  return out;
}
