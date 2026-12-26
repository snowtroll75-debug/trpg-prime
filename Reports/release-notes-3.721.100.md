# TRG Prime 3.721.100 — standing up provokes, and a failed Kip Up always stands (R-0169)

26 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95. Released at Graham's instruction, 26 December 2026 ("Yes please").

## R-0169

Graham, 26 December 2026: "Kip Up is not quite correct. If the attempt is a failure, the player still stands but expends 1 AP doing (normal stand action forced on the character). On a Fumble, you expend 1 AP and do nothing. Also, the Stand action should provoke reactions."

- **Corrected:** 3.721.98 (R-0167) left a character Prone on a failed Kip Up when it had no AP to pay for the Stand. A Failure now always stands; 1 AP is spent when there is one.
- **New:** standing up from Prone in an encounter provokes (`standingProvokes`, trigger "stand"): the Stand action, and the Stand a failed Kip Up forces. Offered before Prone comes off, so the offer names a creature that is getting up. A Kip Up Success does not provoke ("without triggering a reaction"); nor does a Fumble, which does not stand.
- **Not changed:** a Stand by a character who is not Prone offers nothing. A critical Attack of Opportunity against a Stand does not undo the Stand (only a manipulate action is disrupted, Chapter 4). Reactions that deny a mover's movement provokes (Decoy Line, Unseen Angle) do not read a Stand as movement.
- **To know:** the offer is a card answered when the reactor's player clicks; Prone has come off by then, so the Strike is rolled against a standing target.
- **Live:** Foundry v14 build 367, world "Test", core 3.721.99 with the changed files over it, an encounter of three test creatures in its second round. STAND AND KIP UP, as Testing Dude (GM), a Prone character beside an enemy holding its reaction: the Stand action spent 1 AP, removed Prone and posted "provokes — standing up in your reach" offering the enemy its Attack of Opportunity; the Stand action by a character not Prone posted no offer; Kip Up Success: no AP, Prone removed, no offer; Kip Up Failure with 3 AP: 2 AP after, Prone removed, the offer posted, "The Stand action is forced on you: 1 AP spent"; Kip Up Failure with 0 AP: Prone removed, the offer posted, "no AP left to spend"; Kip Up Fumble with 3 AP: 2 AP after, Prone stays, no offer. Not tested live: the offered Attack of Opportunity taken (the offer is the existing card), Stand from the sheet button (the action was called directly).

## The two-client session

TWO CLIENTS on 26 December 2026, Testing Dude (GM) in one tab and PC Tester (a player owning the two test characters) in another, for the reactions of 3.721.98 that had been tested on one client only. Cutting Words: the GM's NPC struck the player's caster; the question "Reaction — ZZ100 Bard … Take a reaction before the attack is rolled? Cutting Words" appeared on the PLAYER's client only; taken there, the spell's Warp and Casting Conditions questions and its cards came from the player's client (authored PC Tester), 1 PP and the reaction were spent, and the GM's Strike waited and then rolled. From the answer to the end of the cast took about 11 seconds with the dialogs clicked straight through; the attacker's wait is 30 seconds in all. Unyielding Tenacity, in the encounter: the GM dealt 30 to the player's character at 30 HP; the question appeared on the player's client; Yes: 1 HP, not Dying, Injured 1, the reaction 1 to 0, the feat 1 use to 0, resolved 3.3 seconds after the damage. With no reaction left: not asked, "has no reaction left this round", Dying. Not now: Dying, the use and the reaction kept. Charge (3.721.97), as GM on the NPC's turn: nothing targeted, the list opened, the caster 30 ft away chosen, "up to 60 ft, costing 3 AP"; the token moved 25 ft to stand beside it: 3 AP spent, the Strike rolled with "Charge Circumstance +4", the charge flags cleared. All test creatures, their tokens, the encounter and 36 cards were deleted afterwards; the world was at 34 actors and 3,354 messages before and after.

## Checks

- `verify:names`, `verify:callers` and `verify:self` pass.
- `verify-fixes-3721-100` (18 checks) passes; `mutate-fixes-3721-100`: all 12 mutations caught. `verify-fixes-3721-98` and its mutation file were brought to the ruling (E3; 36 mutations) and pass.
- All 515 per-rule verify files pass on this version, `verify-checks-read-source` included.
- Mutation files: 177 of 510 run on this version, all pass: every one that carries the version anchor and every one that reads `action-workflow.mjs`, `basic-action-conditions.mjs` or `opportunity.mjs` (the two longest not run). No older mutation anchor in the three changed files moved.
- The Stand action's own provoke (the no-check path) was added after the first live run showed the Stand action did not go through the rolled path; it was installed and run live before the results above were recorded.
