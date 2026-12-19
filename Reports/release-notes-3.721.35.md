# TRG Prime 3.721.35 — a caster-level step that replaces a spell's duration (Guidance, Tame)

10 December 2026. Contains 3.721.34. Built on branch `fix/cl-duration`.

## R-0092 — Guidance's CL 4 duration, and Tame's CL 5

**Reported.** Graham: "The spell Guidance: The CL 4 option does not seem to work (1 minute duration to use the bonus)."

**Was.** Guidance prints "until the start of your next turn", with "CL 4: increase duration to 1 minute". The CL step was held as text only, and the system could lengthen a duration by caster level but not replace one. So the +1 always ended at the start of the caster's next turn. A sweep of every spell found one more like it: **Tame** ("1 minute"; CL 5: "The duration becomes 10 minutes").

**Now.**
- **Guidance** cast at caster level 4 or higher lasts **1 minute**. The held +1 waits up to a minute instead of ending at your next turn. Below CL 4 it still ends at the start of your next turn.
- **Tame** cast at caster level 5 or higher lasts **10 minutes**.
- The cast card's caster-level line says "duration 1 minute" (or "10 minutes").
- A warp that sets a duration still takes precedence, as before.

**Characters who already have the spell** get the fix the next time the world loads after updating. The owned-copy repair changes the caster-level step only where it is still exactly as printed; a house-ruled copy is left alone.

**Not changed:** the printed durations; Guidance's +1, how it is spent, and its 1-hour immunity; Tame's attitude step and its 1-day immunity.

**Also recorded:** Graham confirmed R-0090's and R-0091's five readings as built in 3.721.34. R-0088's stale "Not merged" line is corrected.

## Testing

- verify-fixes-3721-35: 24 checks. mutate-fixes-3721-35: 17 mutations, all caught.
- **Live, in the Test world, 10 December 2026:**
  - The world migrated to 3.721.35 and repaired the two owned copies (ZZ SW Cleric's Guidance, ZZ SW Druid's Tame).
  - Guidance cast at CL 8 lasted 1 minute; at CL 1, until the start of the caster's next turn.
- See the repair log entry R-0092 for the battery.
