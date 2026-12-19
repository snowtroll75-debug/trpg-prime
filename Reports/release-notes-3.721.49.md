# TRG Prime 3.721.49 — the Nightblade's and the Dilettante's seams

13 December 2026. Branch `fix/eclectic-shadow-seams` from `main` (3.721.48). R-0110. No migration, no pack change. Nothing changes at a table without a class or item that declares one of these.

Asked for by Dreams & Shadows Block 4 (the Nightblade and the Dilettante). Graham's rulings Q1–Q8, 13 December 2026: "Your recommendation on all".

## Eclectic Magic (D3)

New optional fields beside `traditions: "any"` in a class's `flags.trg-prime.classMagic`:

- **`noHighMagic`:** no spell with the Highmagic trait.
- **`perTradition: 4`:** at most four non-cantrip picks from one tradition. A spell printing two traditions fits under either, and counts toward both.
- **`distinctFirstPicks`:** the 1st-level picks each come from a different tradition.
- **`distinctCantrips`:** the known cantrips each come from a different tradition.
- **`traditionPerSpell`:** the class has no home tradition (D&S audit A2). Where a rule asks for "your tradition" (Q1):
  - for one spell (tradition-only Warping options, a tradition's component waiver), the spell's own tradition counts;
  - for the caster (an item's Spellcraft path), every tradition of its non-cantrip class picks counts.

Picks, swaps and the cantrip picker all apply these, and the picker's title states them. A swap leaves the outgoing spell out of the count.

"X Caster" prerequisites are not read by the core today, so they stay open, and nothing here changes that. A module's own prerequisite reading should follow the same rule.

## Jack of All Trades (D4)

- **`classSkills: "All"`** (or "All skills"): every skill is a class skill.
- **`flags.trg-prime.classSkillBonusAdjust = { value: -1, min: 0, exempt: [skill keys], label }`** on a feat or a live ability. It reduces the class's own class-skill bonus on each skill not exempted, never below `min`; another source of the same class skill keeps its full bonus. Specialist skills' Class Bonus takes it too (Q3). It shows in the sheet's totals and on every roll (Q2).
- **`untrainedActions: "*"`:** every Trained-only skill action is open. Skill-rank prerequisites are a different gate and are untouched.

## Declared precision dice (E4)

`flags.trg-prime.precisionDice = { label, base, perRanks: { skill, from, every, max }, melee, ranged: "first" | "any" | false, oncePerRound }`. Shadow Attack: 1d6, plus 1d6 at Stealth 4, 8, 12, 16 and 20 ranks.

- The target test is Sneak Attack's own: flanked by any two of the attacker's allies, or Flat-Footed for any reason (Q5).
- The dice join the damage roll's precision dice, so a creature immune to precision takes none and one that resists it takes half.
- They stack with Sneak Attack and Stealthy Strike (Q4), and are named on the card.
- Once a round, burnt only on a hit that rolls damage; out of combat, every hit.
- The manual damage dialog does not offer them.

## A Mind component (D6)

`flags.trg-prime.mindComponent = { label, traditions }` (Silent Caster: `["ethereal"]`).

The audit said the core never gates a verbal component; it does, in two places, both before the Casting Conditions prompt:
- a critical injury's "cannot use verbal components" (page 212);
- speaking while holding your breath underwater (page 202).

With a declared Mind component, neither stops nor costs a spell of that tradition, while the caster can take Concentrate and Mental actions (not Fixated, not raging). The Casting Conditions option itself (Graham's Q7) is the module's.

## Found in the live test (13 December 2026)

- **The class-skill tooltip** said "Class skill from Dilettante — +2." under a +1 total. It now reads the adjusted bonus: "Class skill from Dilettante +1 (Jack of All Trades -1)." (`classSkillTooltip(sources, classBonus, classAdjusted)`; `actor.mjs` passes the adjustment).

## Verification

- Full core battery: 465 of 465 (`verify-fixes-3721-49`: 52 checks; `mutate-fixes-3721-49`: 47 of 47 caught).
- Re-anchored, same behaviour: `verify-block4-core` E6, `verify-ff30-block34` F1/F1d, `verify-metamagic-targets` W14 (the new per-spell tradition). The Warmage's A10 pin (`verify-fixes-3721-10`) and Strike-order B3 (`verify-fixes-3721-31`) and `verify-damage-riders` C2 hold unchanged, by placing the new lines around them.
- Eldritch Arts 63/63, Inner Tempest 24/24, Pillars of Faith 12/12; Echoes of Steel's 11 runnable suites pass (9 need its book text, not available here).
- Dreams & Shadows 0.5.0's suites on this core: all green.
