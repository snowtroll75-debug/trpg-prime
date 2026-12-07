/**
 * A WEAPON IN MORE THAN ONE GROUP (3.721.27, R-0080). Pure; no Foundry.
 *
 * Echoes of Steel's Iron Fang prints its group as "Polearm/Spear", and
 * Graham ruled on 7 December 2026 that it belongs to both. Until now every
 * rule that asked "is this weapon of group X" compared the weapon's one
 * `system.group` string for equality, so a weapon printed with two groups
 * belonged to neither: no group proficiency, no Weapon Focus, no Weapon
 * Exemplar, no feat keyed to a group.
 *
 * A weapon's `system.group` may name several groups, separated by "/". It
 * is in each of them. Every place that asks the question asks it here.
 * A weapon with one group, which is every core weapon, reads exactly as it
 * did.
 */

/**
 * The groups a weapon belongs to, lower-case, in the order printed.
 * @param {string|null|undefined} group a weapon's `system.group`
 * @returns {string[]}
 */
export function weaponGroupsOf(group) {
  const seen = [];
  for (const part of String(group ?? "").split("/")) {
    const g = part.trim().toLowerCase();
    if (g && !seen.includes(g)) seen.push(g);
  }
  return seen;
}

/** Is a weapon of this group string in the group named? */
export function inWeaponGroup(group, wanted) {
  const want = String(wanted ?? "").trim().toLowerCase();
  return Boolean(want) && weaponGroupsOf(group).includes(want);
}

/** Is it in any of the groups named? */
export function inAnyWeaponGroup(group, wanted = []) {
  const own = weaponGroupsOf(group);
  return Array.from(wanted ?? []).some((w) => own.includes(String(w ?? "").trim().toLowerCase()));
}
