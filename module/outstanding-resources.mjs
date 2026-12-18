/**
 * THE PC HELPER: WHAT IS STILL TO SPEND (3.721.74; R-0136).
 *
 * Graham, 18 December 2026: "a PC helper to be added to the PC actor sheet.
 * This helper will be an icon that the character can click on and it will
 * show any outstanding resources that have not been spent after a level
 * increase or at character generation."
 *
 * Pure. It reads the budgets the sheet already works out (the same numbers
 * its banners show), never works one out again, so the helper cannot
 * disagree with the tab it points to. Each row says what is left, how many,
 * and which tab to open to spend it.
 */

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const left = (b) => Math.max(0, Math.floor(Number(b?.available ?? 0) - Number(b?.spent ?? 0)));

const FEAT_GROUPS = Object.freeze([
  ["racial", "Racial"], ["class", "Class"], ["general", "General"], ["archetype", "Archetype"], ["single", "Companion"]
]);

/**
 * @param {object} s what the sheet has already prepared
 * @param {{race?:boolean, background?:boolean, class?:boolean}} [s.missing] identity items not yet chosen
 * @param {{remaining:number}} [s.abilityPoints]
 * @param {{available:number, spent:number}} [s.skillBudget]
 * @param {object} [s.featPicks] featBudget's groups, each {spent, available}
 * @param {{remaining:number}} [s.languages]
 * @param {{remaining:number}} [s.repertoire]
 * @param {{remaining:number}} [s.knownCantrips]
 * @param {Array<{label:string, permanentRemaining?:number, freeRemaining?:number}>} [s.archetypeCasting]
 * @param {string|null} [s.aspectMissing] the sheet's missing-Divine-Aspect warning, or null
 * @param {boolean} [s.wizardSchoolMissing]
 * @param {boolean} [s.startingWealthUnclaimed]
 * @returns {Array<{key:string, label:string, count:number|null, detail:string, tab:string}>}
 */
export function outstandingResources(s = {}) {
  const rows = [];
  const add = (key, label, count, detail, tab) => rows.push({ key, label, count, detail, tab });

  // Character generation: the identity the rest hangs on.
  const missing = s.missing ?? {};
  for (const [k, word] of [["race", "Race"], ["background", "Background"], ["class", "Class"]]) {
    if (missing[k]) add(`identity-${k}`, `No ${word} chosen`, null, `Choose one on the Features tab.`, "features");
  }

  const ability = Math.max(0, Math.floor(Number(s.abilityPoints?.remaining ?? 0)));
  if (ability > 0) add("ability", "Ability points", ability, `${plural(ability, "ability point")} to place in your attributes.`, "summary");

  const skills = left(s.skillBudget);
  if (skills > 0) add("skills", "Skill points", skills, `${plural(skills, "skill point")} to spend on ranks (${Math.floor(Number(s.skillBudget.spent) || 0)} of ${Math.floor(Number(s.skillBudget.available) || 0)} spent).`, "skills");

  for (const [k, word] of FEAT_GROUPS) {
    const n = left(s.featPicks?.[k]);
    if (n > 0) add(`feats-${k}`, `${word} feats`, n, `${plural(n, `${word.toLowerCase()} feat`)} to pick (${Math.floor(Number(s.featPicks[k].spent) || 0)} of ${Math.floor(Number(s.featPicks[k].available) || 0)} taken).`, "features");
  }

  const langs = Math.max(0, Math.floor(Number(s.languages?.remaining ?? 0)));
  if (langs > 0) add("languages", "Languages", langs, `${plural(langs, "language")} to learn.`, "summary");

  const rep = Math.max(0, Math.floor(Number(s.repertoire?.remaining ?? 0)));
  if (rep > 0) add("repertoire", "Spells known", rep, `${plural(rep, "spell")} to add to your repertoire.`, "magic");

  const cantrips = Math.max(0, Math.floor(Number(s.knownCantrips?.remaining ?? 0)));
  if (cantrips > 0) add("cantrips", "Known cantrips", cantrips, `${plural(cantrips, "cantrip")} to learn.`, "magic");

  for (const a of Array.from(s.archetypeCasting ?? [])) {
    const label = String(a?.label ?? "Archetype");
    const perm = Math.max(0, Math.floor(Number(a?.permanentRemaining ?? 0)));
    if (perm > 0) add(`archetype-cantrips-${label}`, `${label} cantrips`, perm, `${plural(perm, "cantrip")} to learn through ${label}.`, "magic");
    const free = Math.max(0, Math.floor(Number(a?.freeRemaining ?? 0)));
    if (free > 0) add(`archetype-book-${label}`, `${label} spellbook`, free, `${plural(free, "free spell")} to write into your spellbook.`, "magic");
  }

  if (s.aspectMissing) add("divine-aspect", "Divine Aspect", null, String(s.aspectMissing), "features");
  if (s.wizardSchoolMissing) add("wizard-school", "Wizard School", null, "Your class needs a Wizard School. Add one on the Features tab.", "features");
  if (s.startingWealthUnclaimed) {
    add("starting-wealth", "Starting wealth", null, "Your starting wealth has not been claimed yet. Clear it if it is not needed.", "items");
    rows[rows.length - 1].clear = "startingWealth";
  }

  return rows;
}
