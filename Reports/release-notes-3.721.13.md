# TRG Prime 3.721.13: two more openings for Echoes of Steel's racial feats

4 December 2026. Branch `fix/echoes-block6-seams-2`, on top of 3.721.12 (`fix/echoes-block6-seams`). R-0066. Contains 3.721.12, which was built and delivered but never installed.

- **Install over 3.721.11 or 3.721.12.** No migration, no pack change.
- **Installed in the Test world and run live, as GM and player** (`live-testing-report-3.721.13.md`).
- **Nothing changes at the table with the core alone.** No core item declares either opening. Echoes of Steel 0.8.1 uses them.
- **Companion modules:** none needs an update.

## New for sourcebooks

Asked for by Graham on 4 December 2026 ("Core changes"), for Echoes of Steel's D36 and D38.

### 1. An oversized grip (D36)

- **Why:** Titan's Grip, "You can wield weapons that a size bigger than usual by taking a -2-attack penalty. This means that you wield a large weapon 1-handed with a -2 penalty or a huge weapon 2-handed." The core's hands rule (one size larger: two hands; two larger: not at all) left no way in.
- **How:** `flags.trg-prime.oversizedGrip = { penalty, label }` on a carrier of the wielder. Read relative to the wielder's size:
  - two sizes larger: held in two hands, at the penalty;
  - one size larger: two hands with no penalty as before, or one hand at the penalty when the weapon carries `flags.trg-prime.oversizedOneHand: true` (the 2-Handed trait always keeps two).
  - The penalty is on the Strike and on a maneuver made with the weapon. Held in one hand, the weapon is not two-handed for the ×1.5 Strength.
- **Limits:** a weapon two sizes larger takes no ×1.5 (the book gives it for one size larger).

### 2. Reactions while Flat-Footed, once you have acted (D38)

- **Why:** Regal Defence, "you may still use reactions if you are flat-footed as long as you have already acted in the combat."
- **How:** `flags.trg-prime.flatFootedReactions = { label }` on a carrier waives the Flat-Footed block, and nothing else, once the creature's first turn of the running combat has started. The combat now stamps each combatant `flags.trg-prime.actedInCombat` at the start of its first turn.
- **Limits:** a surprised creature skipped in the surprise round has not acted.

## Testing

- `verify-fixes-3721-13`: 19 checks. `mutate-fixes-3721-13`: 30 mutations, all caught.
- The per-rule battery: 429 verify files pass after the pinned text below; none fails.
- Mutation files on the changed code, all caught: `mutate-fixes-3721-13`, `mutate-fixes-3721-12`, `mutate-chapter6-gear-151-160`, `mutate-chapter6-gear-161-170`, `mutate-chapter8-221-230`, `mutate-riding-reflexes-batch`, `mutate-block36b`, `mutate-block7-core`, `mutate-chapter4`, `mutate-ea-block3b-core`, `mutate-ea-block7-core`. Every mutation anchor in the changed files still matches once.
- Pinned text brought up to date: `mutate-chapter6-gear-151-160` (the ×1.5 line), `mutate-chapter8-221-230` and `verify-riding-reflexes-batch` B14 (the Flat-Footed line), `uncalled-exports.json` (the seven new exports kept, with reasons). The version pin moved to 3.721.13.
