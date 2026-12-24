# TRG Prime 3.721.97 — Charge asks who you are charging (R-0160)

24 December 2026. No migration, no compendium changes.

- **Charge chooses its target from a list.** Asked for by Graham, 24 December 2026: "It asks you to select a target first. I would like it to produce a drop down like strikes, hunt prey and death mark from which you select your target." Pressing Charge with no single target opens the core's target list; the creature picked is the one charged. Exactly one creature already targeted is taken without asking.
- **One creature only.** Several chosen, or the charger's own token, is refused with a notice. Closing the list cancels: nothing is armed and no AP is spent.
- **Not changed:** the armed move, its two-Stride limit and ten-foot minimum, "ends closer than it started", the Strike offered on arrival and its +4, Sudden Charge's cost, a Charge made with Lunge.

## Checks

- `verify:names`, `verify:callers` and `verify:self` pass.
- `verify-fixes-3721-97` (22 checks) passes; `mutate-fixes-3721-97`: all 11 mutations caught.
- 511 of the 512 verify files pass on this version; `verify-checks-read-source` (the long one) NOT YET RUN.
- Mutation files other than the new one: not re-run on this version.
- Live: Foundry v14 build 367, world "The Dimming Begins" at Graham's instruction, as Testing Dude (GM), the two changed files installed over 3.721.96; an encounter of one unlinked NPC (Tress), pressed from its sheet. No target: the list opens, titled "Charge — Choose Your Target", every token on the scene a row. Cancel: nothing armed, no card. Own token chosen: "Charge: you cannot charge yourself." Two chosen: "Charge: you charge a single creature. Choose one." Two targeted beforehand: the list opens with both ticked; one unticked and confirmed arms the Charge on the other ("Charging Merrick, currently 25 ft away", up to 50 ft, 3 AP). One creature targeted: armed with no list. Not tested live: the move itself and the Strike on arrival (their code is unchanged; a move beside player characters could have raised an Attack of Opportunity prompt for a connected player). Afterwards the encounter and the two test cards were deleted and the NPC's flags put back; its token data compared equal to before.
