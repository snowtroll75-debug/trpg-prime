# TRG Prime 3.721.9 — live testing report

4 December 2026. Test world, as GM and as a player (PC Tester). Echoes of Steel 0.6.0 / 0.6.1 drove every seam. Installed over 3.721.8 on Graham's "Yes": the 16 changed runtime and document files; the 91 changed harness files under `tools/` were not copied (they do not run in Foundry). Foundry reported 3.721.9. No migration prompt, as expected.

| Seam | What was seen | Result |
|---|---|---|
| A. `degreeShift: "stepUp"` | Mocking Feint: "Mocking Feint: the Failure becomes a Partial." on the card | Pass |
| B. `criticalRaise` | Deadly Reversal: a normal hit read as "a Minor critical", its bonus die and its injury roll | Pass. The Deadly +10 was not reached |
| C. after-answer `modifiers` | Dramatic Flare: "+15 after the roll — 18 becomes 33, Fumble becomes Success", and the action applied the Success row; as a player, "Success becomes Critical" | Pass |
| D. `flatFootedTargets` | Showstopper: "treated as flat-footed (Showstopper) Circumstance +3" on the Bravo's Strike | Pass |
| E. `opportunityOnApproach` | En Garde: an attack of opportunity offered "moving into a square adjacent to you" and taken | Pass |
| (existing) check reaction `miss` | Perfect Parry as GM and as a player: "the hit is a miss", no damage, no injury | Pass |
| (existing) `askReactor` | Blade Diversion and Perfect Parry asked on the player's screen while the GM's attack waited | Pass |

## Not exercised

A Deadly raised (+10 on the injury roll); the approach offer on a Step (which should draw none); the degree shift on a save.

## World

The test scene and actors were deleted, ZZ SW Sweep reactivated, the clock set back to 96 s. Nothing was laid on a ZZ SW creature.
