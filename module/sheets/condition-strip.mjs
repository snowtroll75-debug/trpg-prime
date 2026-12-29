/**
 * THE CONDITIONS UNDER THE BARS (3.721.120, R-0198). Pure; no Foundry.
 *
 * A condition was listed on the Effects tab and nowhere else on the sheet.
 * One chip each, from the effects in force: a condition held twice (a
 * Flat-Footed from Prone and another from Blinded) is one chip with the
 * highest value, naming both sources. A switched-off one is not shown.
 *
 * An effect names its condition by the system's flag (`conditionLabel`) or by
 * its statuses alone (`statusLabels`), as Prone does. One that names none is
 * no condition.
 *
 * @param {Array<object>} rows the effects in force, as the Effects tab's rows
 * @returns {Array<{label: string, img: string, valued: boolean, value: number|null, tooltip: string}>}
 */
export function conditionStrip(rows = []) {
  const chips = new Map();
  for (const row of rows) {
    if (!row || row.disabled) continue;
    const said = [row.origin, row.duration].map((v) => String(v ?? "").trim()).filter((v) => v && v !== "—" && v !== "None").join(", ");
    for (const name of row.conditionLabel ? [row.conditionLabel] : row.statusLabels ?? []) {
      const label = `${name}${row.damageType ? ` (${row.damageType})` : ""}`;
      const held = chips.get(label);
      if (!held) {
        chips.set(label, { label, img: row.img ?? "", valued: Boolean(row.valued), value: row.value ?? null, said: said ? [said] : [] });
        continue;
      }
      held.value = Math.max(Number(held.value ?? 0), Number(row.value ?? 0)) || held.value;
      if (said && !held.said.includes(said)) held.said.push(said);
    }
  }
  return [...chips.values()].sort((a, b) => a.label.localeCompare(b.label))
    .map(({ said, ...chip }) => ({ ...chip, tooltip: [chip.label, ...said, "Click for the Effects tab"].join("\n") }));
}
