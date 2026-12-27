# TRG Prime 3.721.103 — a Partial against an affliction, and how long an affliction lasts (R-0174, R-0175)

27 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95.

## R-0174

Graham: "The default rule is that a partial is treated as a failure unless it has a specific entry." The stage save's table lists Critical, Success, Failure and Fumble. A Partial was read as no change; it now raises the stage by 1. The exposure save, one-save poisons, perils and skill actions already followed the rule and are unchanged.

## R-0175

The duration is the longest an affliction can last, counted from its first stage. It was counted from the exposure, so incubation used it up; where it incubates for longer than it lasts (Arsenic: 10 minutes and 5 minutes) it ended before Stage 1.

- With no incubation the duration starts at the exposure, as before.
- An affliction already incubating is counted from its first stage. One already at a stage keeps the end it was given.
- As with a stage's interval, the count starts when the game clock is moved to or past the end of the incubation.

## Live

Foundry v14 build 367, world "Test", 27 December 2026, as Testing Dude, the two changed files over the installed 3.721.102. A disease with Arsenic's times (incubation 10 minutes, duration 5 minutes), the core's sweep given the time directly, the world's clock not moved:

- Exposed: no end recorded. Five minutes later it is still incubating. The same with an end recorded the old way.
- At ten minutes Stage 1 begins, Sickened 1 is laid and the end is set 5 minutes on.
- The stage save, a Partial (12 against DC 15): Stage 1 to Stage 2, Sickened 2, the end unchanged. When it comes, the disease is gone.
- With no incubation: Stage 1 at once, and the end set from there.
- NOT tested live: the game clock moved at the table, a second client.

## Checks

- `verify:names`, `verify:callers` and `verify:self` pass.
- `verify-fixes-3721-103` (11 checks) passes; `mutate-fixes-3721-103`: all 6 mutations caught.
- All 518 per-rule verify files pass, `verify-checks-read-source` included.
- Mutation files: the 107 that name afflictions or carry the version all pass. The others were not run again; `mutate-fixes-3685-3b` and `mutate-checks-read-source` were left out for their length.
