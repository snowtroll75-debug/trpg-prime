# TRG Prime 3.721.15 (with 3.721.14): live testing report

4 December 2026. Test world, with Echoes of Steel 0.9.1 (then 0.9.2). Installed over 3.721.13 (runtime and document files; harness not copied). Run as GM and as the player PC Tester. Own scene and level-12 test characters, all deleted afterwards; ZZ SW Sweep active again, clock back to 122 s, chat back to 3,240; nothing laid on a ZZ SW creature. Details in Echoes of Steel's `docs/ECHOES_OF_STEEL_LIVE_TEST_0.9.1.md`.

| Opening | Result |
|---|---|
| D40 `convictionPerRound` (Tactical Fortune) | Pass: two points in one round, the third refused; one for a character without it; Commanding Presence counted against it |
| D41 `opportunityOnMovement` (Hold the Line, Hampering Strike) | Pass: offered on the mover's turn when it began a move in reach; "none" withheld the damage and the injury; "critical" dealt a critical's damage; the module halved the movement off `opportunityRule` |
| D42 `injuryRollBonus` (Critical Rager) | Pass from the live items (+5 raging, BAB +12). A raging Berserker's critical was not run |
| D43 critical reaction `bleedBonus` (Arterial Wound) | Pass: a serious critical's bleed raised by 2 |
| D44 critical reaction `reroll` (Furious Resilience) | Not run live (harness only) |
| D45 `rageRules`, `isRaging`, `endRage` | Pass from the live items (Revoke −1, fatigue 60 s). A rage was not invoked live |
| D47 `environmentalResistance`, `exhaustionDC` | Pass from the live items. Environmental damage was not dealt live |
| D48 `thrownRangePenalty` (Distance Thrower) | Pass: −2 for one increment beyond the first |
| D49 `thrownDamageAbility` (Finesse Thrower) | Pass: Dexterity 4 to a thrown dagger's damage over Strength 1 |
| D50 `thrownAsMelee` (Flying Blade) | Pass: a melee-only +1 reached a thrown Strike, and the card named the rule |

No error from the system in the console. Observed: on a move that already provokes, a Hold the Line reactor is offered both the ordinary attack of opportunity and Hold the Line, on two cards (one reaction either way); asked of Graham.
