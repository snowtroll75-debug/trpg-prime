# TRG Prime 3.721.16 and 3.721.17: live testing report

5 December 2026. Test world, with Echoes of Steel 0.10.0 (then 0.10.1). 3.721.16 installed over 3.721.15 (runtime and document files; the installed copy checked to be exactly 3.721.15 first; harness not copied), then 3.721.17 over it. Run as GM and, for a move, as the player PC Tester. Own scene and test characters (a level-13 Knight, an Ally, a Foe, a Large Horse), all deleted afterwards; ZZ SW Sweep active again, clock back to 122 s, chat back to 3,240 messages; nothing laid on a ZZ SW creature. Full table: Echoes of Steel's `docs/ECHOES_OF_STEEL_LIVE_TEST_0.10.0.md`.

| Opening | Result |
|---|---|
| D51 `mountedActionPoints` (Ride Like the Wind) | **Failed on 3.721.16**: the turn start announced the pool of 4, but each actor's preparation clamped its AP to its maximum of 3. **Pass on 3.721.17** (R-0070): pool 4 on both sheets; the rider refused a fourth point naming the rule; the mount spent it; then refused |
| D52 `armourAmendment` (Hardened by Experience) | Pass: "the armour's damage for reducing the critical is 25% lower (8 → 6)" |
| D53 `shieldBonus` (Bulwark Stance) | Pass: shield DB 2 → 3; Shield Block DR 3 → 6 (base 1 → 2 before BDB scales it) |
| D54 `forbiddenActions` (Ironwall Stance) | Pass: Stride from the action, a GM move on the creature's turn, and the player's dragging move all refused, no AP spent |
| D55 `criticalResistanceAgainst` | Pass: CR 3 from three declarations; the same margin a Serious critical on an ally without it and a Minor on the knight |
| D56 `when.attackModes` (Evasive Layering) | Pass: +1 DB against a ranged Strike. `anyAttacker` (spells) not run live |
| D57 `oneAttack` `against: "melee"` (Ironwall) | Pass: the first melee attack (a miss) used the guard up |
| D58 `targetUuids`, `awayOnly` (Knight's Challenge) | Pass: offered on the marked foe moving away, beside the ordinary attack of opportunity; not on its moving toward |
| D59 `shieldBlockFor` (Shielded Interpose) | Pass: laid on the interposer, ended at the start of its turn. A Shield Block for the ally was not rolled live |
| D60 `rangedAbility` (Strongbow) | Pass: a longbow took Strength; a light crossbow (Bow group, excluded) kept Dexterity |
| D61 a check reaction's `redirect` (Legendary Defender) | Pass: the same roll resolved against the defender (DC 27 rather than 25), the original target untouched, reaction spent; `critical` in the after context drove the offer |

No error from the system in the console. Observed: a mount outside the combat tracker spends nothing from the shared pool (the core treats it as out of combat); a GM placing a creature in Ironwall Stance on its own turn is refused, as its own move.
