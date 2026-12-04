# TRG Prime 3.721.11: three more openings for Echoes of Steel's Warmage spells

4 December 2026. Branch `fix/echoes-block5-seams-2`, on top of 3.721.10 (`fix/echoes-block5-seams`). R-0064.

- **Install over 3.721.9 or 3.721.10.** No migration, no pack change. 3.721.10 was built and delivered but never installed; this release contains it.
- **Installed in the Test world and run live, as GM and player.**
- **Nothing changes at the table with the core alone.** No core spell carries any of the three declarations. Echoes of Steel 0.7.1 uses them.
- **Companion modules:** none needs an update.

## New for sourcebooks

Asked for by Graham on 4 December 2026 ("Yes please" to each), for Echoes of Steel's Warmage spells.

### 1. One blow's HP damage reduced, after its defences and before temporary HP

- **Why:** Arcane Brace, "Reduce the HP damage from the triggering attack by 4, after all normal damage mitigation but before applying temporary HP. This does not prevent any critical injury or other effect of the attack." A damage reaction grants resistance or immunity, which meet the blow with its defences; Sacrificing Shield moves damage below temporary HP onto another creature.
- **How:** an applied effect carrying `flags.trg-prime.damageReduction = { amount, label }`. The next blow to reach the creature has `amount` taken off where every damage route meets, after DR, resistances, weaknesses and immunities and before Delayed Respite, temporary HP and Sacrificing Shield. The effect is deleted by that blow, and the card says what it took. A spell lays it with a `declare` row; a bonus warp (`bonusValue`) grows it.
- **Limits:** not spent in stasis or by a redirected wound. A critical injury and the attack's conditions are untouched.

### 2. A spell that fixes its emanation's members at the cast

- **Why:** Bastion Pulse, "A creature must be within the area when the spell is cast, but may subsequently leave it without losing the benefits." Only the `freezeMembership` warp (Bless, Bane) did that.
- **How:** a live emanation row carrying `freezeMembership: true`. The list drawn up at the cast stands wherever its members walk, and the card says so.

### 3. A warp that says how many times it may be bought

- **Why:** the chooser counts a warp's purchases from its mods. A warp whose effect a module reads (Arcane Footwork's "+5 feet") has none, so it was a checkbox; Bastion Pulse's "+1 (max +3)" from its printed +1 was counted as three purchases.
- **How:** `maxTimes` on the warp option: a whole number of at least 1, or `"unlimited"`. It is read before the chooser's own reckoning. Each purchase costs its PP.

## Not changed

- **The chooser's count for a bonus warp whose maximum includes the spell's own bonus** (Bless, Aid, Divine Favour and 19 other core spells). Graham: "Leave it".

## Testing

- `verify-fixes-3721-11`: 22 checks. `mutate-fixes-3721-11`: 29 mutations, all caught.
- The per-rule battery: 426 verify files pass after the pinned text below; none fails.
- Mutation files run on the changed code, all caught: 64 files, among them `mutate-emanation` (52), `mutate-sacrificing-shield`, `mutate-delayed-respite`, `mutate-warp-repeats`, `mutate-warp-area`, `mutate-block35b` (26), `mutate-ea-block6d-core` (154) and `mutate-chapter7-critical-201-210` (120). `verify-mutation-anchors` passes.
- Pinned text brought up to date: `verify-block35b` (A8, the stasis is read once), `verify-emanation` (F8) and `mutate-emanation` (the freeze's two mutations), `mutate-fixes-3721-10` (its version anchors). The version pin moved to 3.721.11.
- **Run live in the Test world as GM and player** with Echoes of Steel 0.7.2: see `live-testing-report-3.721.11.md`. All six openings of 3.721.10 and 3.721.11 passed.
