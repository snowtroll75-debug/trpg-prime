# TRG Prime 3.721.9: five openings for Echoes of Steel's Bravo

4 December 2026. Branch `fix/echoes-block4-seams`, on top of 3.721.8 (`fix/innate-cast-at-level`). R-0062.

- **Install over 3.721.8.** No migration, no pack change.
- **Nothing changes at the table with the core alone.** Each opening does nothing until a module uses it. Echoes of Steel 0.6.0 uses all five.
- **Companion modules:** none needs an update.
- **Run live in the Test world, as GM and player** (`live-testing-report-3.721.9.md`).

## New for sourcebooks

Asked for by Graham on 4 December 2026 ("Yes to all"), for Echoes of Steel's Block 4.

### 1. One check read a step higher

- **Why:** Mocking Feint, "The results of your check are considered to be one step higher". The system could raise a degree permanently for a feat (`registerDegreeUpgrades`) but not for one use.
- **How:** `resolveAction(actor, action, { degreeShift: "stepUp", degreeShiftBy: "Mocking Feint" })`. Every degree but Heroic moves up one; the dice and the total are left as rolled; the card says who moved it. The action then applies the higher row itself.

### 2. A Strike's result raised a step

- **Why:** Deadly Reversal, "A normal hit is treated as Minor critical, a Minor critical as a Serious and a Serious as a Deadly. A deadly crit gains a +10 modifier."
- **How:** `rollWeaponAttack(actor, weapon, { criticalRaise: { steps: 1, deadlyInjuryModifier: 10, label } })`. Applied once the hit is final, so the card, the injury roll and the damage dice agree. A miss stays a miss. Immunity to critical injuries is kept.
- **Not the same as** `criticalBoost.severityUp`, which is unchanged and steps only the damage dice of a critical already scored.

### 3. A bonus added once the result is seen

- **Why:** Dramatic Flare, "you may add an additional Top Ended D6 to the result after seeing the result".
- **How:** a check reaction's `after` answer may carry `modifiers`. They are added to the check as rolled and the outcome rebuilt, as Conviction's die is. Works for an attack, a save or a skill check; the first such answer ends the asking.

### 4. Flat-footed to one attacker

- **Why:** Showstopper, "The target is flat-footed against your attacks". The system knew flat-footed "to you" only from the attacker's own conditions, or as an option on a single Strike.
- **How:** an effect on the attacker carrying `flags.trg-prime.flatFootedTargets = { targetUuids, label }`. Every Strike of theirs at a named creature treats it as flat-footed: the bonus is paid, and anything that asks whether the target is flat-footed (precision dice) is told yes.

### 5. An attack of opportunity on a creature that moves adjacent

- **Why:** En Garde, "if a creature moves into a square adjacent to you during this time, you may make an attack of opportunity against them".
- **How:** an effect carrying `flags.trg-prime.opportunityOnApproach = true`. When an enemy's move brings it from outside 5 feet into a square adjacent to the bearer, the bearer is offered an ordinary attack of opportunity (their reaction, their eligibility, the usual card).
- **Limits:** only on a move that provokes, so a Step draws none. A reactor already offered for the same move leaving their reach is not offered twice.

## Not built

- **Perfect Parry and Blade Diversion needed nothing new.** A check reaction's `miss` answer (3.685.0) already makes a hit a miss before damage and critical.
- **Strategic Mind's Aid with Diplomacy** needed nothing either: Graham ruled it is made against the DC the aided ally faces, set by the GM. Echoes of Steel builds it.

## Testing

- `verify-fixes-3721-9`: 54 checks. `mutate-fixes-3721-9`: 65 mutations, all caught.
- 425 per-rule verify files pass, five after their pinned text for `resolveAction`'s parameters and the attack workflow was brought up to date.
- Mutation files run, all caught: `mutate-fixes-3721-8` (27), `mutate-fixes-3669-1` (18), `mutate-block5-core` (58), `mutate-block6-core` (49), `mutate-double-slice-3668-2` (20), `mutate-ea-block3b-core` (103), `mutate-ea-block7-core` (82).
- **Not run:** `verify-checks-read-source`, `verify-checks-can-fail`, the other mutation files, the companion modules' suites.
- **Live:** passed as GM and player. See the report.

## Delivery

Local branch only. Not pushed, not merged to `main`, not published.
