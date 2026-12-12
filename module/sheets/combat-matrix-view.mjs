/**
 * WHAT THE EFFECTS ADD TO THE ATTACK & DEFENCE TABLE (3.721.44). Pure; no Foundry.
 *
 * Graham's to-do (12 December 2026): "modifiers applied from various options
 * such as Full Defence from Core and Defensive Stance from Echoes of Steel do
 * not show their modifier here (just add to the total)."
 *
 * The table's columns are the sheet's own typed slots (Class, Item, Status,
 * Circ., Other), which a player types into. An effect's bonus never lands in
 * those inputs: it joins the bonus pool, and `applyTarget` folds it into
 * `total` and records it in `breakdown.entries` with a source other than
 * "sheet". So the total moved and no cell said why.
 *
 * THE FIX READS THE BREAKDOWN, IT DOES NOT RECOMPUTE: every entry that did
 * not come from the sheet is placed under the column of its bonus type, and
 * a type with no column of its own (dodge, untyped, racial, magic, …) goes
 * under Other, with its type named on the chip. An entry the stacking rules
 * set aside is shown too, marked as not counted — "why is my +1 not in the
 * total?" is the same question from the other side.
 *
 * AND THE ROLL-ONLY BONUSES. Offensive Stance (Echoes of Steel) is a
 * conditional on attack checks, so it is in no total at all: it is added
 * when an attack is rolled. `rollOnlyNotes` names those, so the table does
 * not read as if the stance did nothing.
 */

/** The table's typed columns, by bonus type. Anything else is "other". */
const COLUMN_OF_TYPE = Object.freeze({
  class: "class",
  item: "item",
  status: "status",
  circumstance: "circumstance"
});

/** The columns the effects line fills, in the table's order. */
const MATRIX_EFFECT_COLUMNS = Object.freeze(["class", "item", "status", "circumstance", "other"]);

const signed = (n) => (n >= 0 ? `+${n}` : `${n}`);

/** The bonus type as a reader says it. */
function typeWord(type) {
  const t = String(type ?? "untyped");
  return t === "circumstance" ? "circumstance" : t;
}

/**
 * The effect-borne entries of one row's breakdown, by column.
 *
 * @param {object|null} breakdown `node.breakdown` from `applyTarget`
 * @returns {{any: boolean, columns: Record<string, {text: string, tooltip: string, applied: boolean}|null>}}
 */
export function matrixEffectsRow(breakdown) {
  const columns = Object.fromEntries(MATRIX_EFFECT_COLUMNS.map((c) => [c, null]));
  const grouped = Object.fromEntries(MATRIX_EFFECT_COLUMNS.map((c) => [c, []]));
  for (const entry of breakdown?.entries ?? []) {
    if (!entry || entry.source === "sheet") continue;
    const value = Number(entry.value ?? 0);
    if (!Number.isFinite(value) || value === 0) continue;
    const column = COLUMN_OF_TYPE[entry.type] ?? "other";
    grouped[column].push({ label: String(entry.label ?? "Effect"), value, type: entry.type, applied: entry.applied !== false });
  }
  let any = false;
  for (const column of MATRIX_EFFECT_COLUMNS) {
    const list = grouped[column];
    if (!list.length) continue;
    any = true;
    const counted = list.filter((e) => e.applied).reduce((s, e) => s + e.value, 0);
    const appliedAny = list.some((e) => e.applied);
    const lines = list.map((e) => {
      const kind = column === "other" ? ` ${typeWord(e.type)}` : "";
      return `${e.label}: ${signed(e.value)}${kind}${e.applied ? "" : " (does not stack: not counted)"}`;
    });
    columns[column] = {
      text: appliedAny ? signed(counted) : "0",
      tooltip: lines.join("<br>"),
      applied: appliedAny
    };
  }
  return { any, columns };
}

/**
 * The bonuses that are added only when a check is rolled, for the line under
 * the table: an automatic conditional on attack checks (or on every check)
 * with no other condition attached.
 *
 * @param {Array<object>} conditionals collected conditionals (any shape with
 *   `kind`, `value`, `type`, `label`, `auto`, `when`)
 * @param {"attack"} checkType
 * @returns {string[]} lines such as "Offensive Stance +1 circumstance"
 */
export function rollOnlyNotes(conditionals = [], checkType = "attack") {
  const out = [];
  for (const c of conditionals ?? []) {
    if (!c || c.kind !== "modifier" || c.auto !== true) continue;
    const value = Number(c.value ?? 0);
    if (!Number.isFinite(value) || value === 0) continue;
    const when = c.when ?? {};
    const types = Array.isArray(when.checkTypes) ? when.checkTypes : [];
    if (!types.includes(checkType)) continue;
    // Anything narrower than "every check of this type" is not a standing
    // bonus: it depends on the target, the weapon or the moment.
    const set = (v) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0)
      && !(typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0);
    const narrower = Object.entries(when).some(([k, v]) => k !== "checkTypes" && set(v))
      || Object.values(c.not ?? {}).some(set);
    if (narrower) continue;
    out.push(`${String(c.label ?? "Effect")} ${signed(value)} ${typeWord(c.type)}`);
  }
  return out;
}
