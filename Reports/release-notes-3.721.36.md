# TRG Prime 3.721.36 — one Rest & Daily Preparation button

10 December 2026. Contains 3.721.35. Built on branch `feat/rest-daily-prep`.

## R-0093 — Natural Healing and PP Recovery merged into the Daily Preparation button

**Asked by Graham:** merge Natural Healing and PP Recovery into the Daily Preparation button. Ask how long the character rested, offer Daily Preparation after a full rest, and prompt Healing Trance and Power Recovery where they apply.

**The sun button on the character and NPC sheet** is now **Rest & Daily Preparation**:

1. **Already rested?** If the character has a full rest on record that no Daily Preparation has used (for example, the GM rested the party with the Rest macro), it offers **Daily Preparation only**, **Rest again** or **Cancel**.
2. **The rest.** It asks:
   - **hours**, defaulting to the character's full night: 8, or 4 for a tranced Elf;
   - **what they were doing**: Sleeping, Resting or Active;
   - safe environment, sustaining a spell, ate, drank.
   - **Healing Trance** is offered to a character trained in Meditation who is below full HP. **Power Recovery** is offered to one trained in Meditation who has a PP pool. Neither is offered when Active.
   - The rest is exactly the GM's Rest macro's, for this one character: Natural Healing, PP recovery, the Meditation checks, Fatigue, Doomed, Soul Drain, food and water. It posts one summary card.
3. **Daily Preparation.** After a full rest (the character's full night, not Active), it asks **"Perform Daily Preparation now?"**. A preparation marks that rest as used.

**Removed:** the Natural Healing button (Combat tab) and the PP Recovery button (Magic tab), with the dialogs behind them. The rest covers everything they did and more: the Dying rule, safe environment, sustained spells, locked PP and rest rates.

**Not changed:** the GM's Rest macro, the Party sheet's Rest, Daily Preparation itself, and every recovery rate.

## Found in the live test, and fixed

- A new rest kept the previous night's "used" mark, so "Daily Preparation only" never appeared after the GM's Rest macro. Fixed.
- An 8-hour Active stretch was offered for "Daily Preparation only". The rest now records what it was, and Active is not offered.

**Not changed (for Graham):** the Daily Preparation gate itself still counts Active hours as rest, as it has since 3.582.0.

## Testing

- verify-fixes-3721-36: 39 checks. mutate-fixes-3721-36: 28 mutations.
- **Live, in the Test world, 10 December 2026:**
  - a short rest with both Meditation attempts;
  - a full rest followed by Daily Preparation;
  - "Daily Preparation only" after the GM's Rest macro;
  - an untrained character's dialog and an Active stretch.
- See the repair log entry R-0093 for the battery.
