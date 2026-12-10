/**
 * THE SKILLS TAB IN TWO COLUMNS (3.721.40, R-0100).
 *
 * Graham, 10 December 2026: the skills table showed "a lot of information
 * that is rarely needed to be looked at during play. I would like the skills
 * table to display only the following headings all of the time: Skill, Ranks,
 * Class, Total. The other information for each skill should be available to
 * edit if a button next to the skill name is pressed. … I would like this to
 * be two evenly split columns."
 *
 * Ruled the same day: the details open under the row; the columns fill down
 * then across, so the first half of the alphabet is on the left; the
 * Specialist Skills table is left as it is.
 *
 * Pure, so the harness runs it.
 */

/**
 * Split rows, already in order, into two columns that read down then
 * across. An odd count puts the extra row on the left.
 *
 * @param {object[]} rows
 * @returns {[object[], object[]]}
 */
export function skillColumns(rows = []) {
  const list = Array.from(rows ?? []);
  const half = Math.ceil(list.length / 2);
  return [list.slice(0, half), list.slice(half)];
}

/**
 * Mark which rows have their details open. The sheet keeps the open keys
 * between renders, so editing a bonus (which re-renders the sheet) does not
 * close the panel being edited.
 */
export function withOpenDetails(rows = [], openKeys = new Set()) {
  const open = openKeys instanceof Set ? openKeys : new Set(openKeys ?? []);
  return Array.from(rows ?? []).map((row) => ({ ...row, detailsOpen: open.has(row?.key) }));
}
