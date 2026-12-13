/**
 * A MIND COMPONENT IN PLACE OF A VERBAL ONE (3.721.49, D6; Dreams & Shadows'
 * Nightblade).
 *
 *   Silent Caster: "When casting an Ethereal spell, you may replace its verbal
 *   component with a Mind component." "A Mind component is a purely mental
 *   act. You cannot use a Mind component while you are unable to perform
 *   actions with the Concentrate or Mental traits."
 *
 * The core asks about a verbal component in two places, both before the
 * Casting Conditions prompt: a critical injury's "cannot use verbal
 * components" (casting-restriction-workflow.mjs) and speaking while holding
 * your breath underwater (page 202). With a Mind component neither applies.
 * Graham's Q7 (13 December 2026) keeps the choice on the Casting Conditions
 * prompt; where a verbal component would refuse the cast or empty the
 * caster's lungs, it is taken, as no one would choose otherwise.
 *
 * Declared on the granting item:
 *
 *   flags.trg-prime.mindComponent = { label: "Silent Caster", traditions: ["ethereal"] }
 *
 * Pure: no Foundry.
 */

const FLAG = "trg-prime";
const words = (v) => String(v ?? "").split(/[,;/]/).map((t) => t.trim().toLowerCase()).filter(Boolean);

/** Every Mind-component declaration among these carriers. */
export function declaredMindComponents(carriers = []) {
  const out = [];
  for (const c of carriers ?? []) {
    if (!c || c.disabled) continue;
    if (c.type === "ability" && c.system?.active === false) continue;
    const raw = c.flags?.[FLAG]?.mindComponent;
    if (!raw || typeof raw !== "object") continue;
    const traditions = (Array.isArray(raw.traditions) ? raw.traditions : words(raw.traditions)).map((t) => String(t).trim().toLowerCase()).filter(Boolean);
    out.push({ label: String(raw.label ?? c.name ?? "Mind component"), traditions });
  }
  return out;
}

/**
 * The declaration that lets this spell's verbal component be a Mind one, or
 * null: a spell with a verbal component, not cast innately, of a declared
 * tradition (none declared: any), by a caster who may take Concentrate and
 * Mental actions.
 */
export function mindComponentFor(declared = [], { spellTradition = "", hasVerbal = false, innate = false, barred = false } = {}) {
  if (!hasVerbal || innate || barred) return null;
  const printed = words(spellTradition);
  return (declared ?? []).find((d) => !d.traditions.length || printed.some((t) => d.traditions.includes(t))) ?? null;
}
