# TRG Prime 3.721.37 — Daily Preparation refuses an Active stretch, with a GM override

10 December 2026. Contains 3.721.36. Built on branch `fix/prep-gate-active`.

## R-0094

**Asked by Graham:** tighten Daily Preparation so Active time doesn't count as rest, and give the GM an override.

- **An Active stretch is not a rest.** Daily Preparation is refused after a rest recorded as Active, however long: "The last rest was 8 hours Active — time spent active is not a rest." A short rest is refused as before. A rest recorded before 3.721.36 doesn't say what it was, so it still counts.
- **The GM override.**
  - When Daily Preparation is refused and a GM pressed the button, the GM is asked **"As GM, prepare anyway?"**.
  - Yes prepares, and the card says "GM override: prepared without a full rest", with the reason.
  - A player is refused, and told the GM can override from the character's sheet.
- **The GM's button.** On the sheet, the Rest & Daily Preparation dialog has a GM-only **"Daily Preparation only (GM)"** button. It skips the rest and goes straight to Daily Preparation, offering the override if the rest wasn't full.

## Testing

See the repair log entry R-0094.
