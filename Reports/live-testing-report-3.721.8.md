# TRG Prime 3.721.8 — live testing report

4 December 2026. Test world, as GM. The system folder held 3.721.8 as Graham installed it on 3 December; four of its files were compared with this build and matched. Echoes of Steel 0.5.1.

## R-0061: an innate spell is cast at a PP equal to the level

A 6th-level Beastwalker made for the test (and deleted after), using Animal Shift, which casts Shape Of The Animal (4 PP) as an innate spell.

| What | Result |
|---|---|
| The form prompt reads "Both forms cost the same; the form chooses the numbers." | Pass |
| The warp chooser reads "cast at 6 PP (your level). The spell itself is 4 PP of that, leaving 2 PP of free warping" | Pass |
| 3 PP of warps chosen: refused ("1 more than the 2 PP left of a cast at 6 PP"), and the ability's use not spent | Pass |
| 1 PP of warps chosen: cast; the card reads "Innate spell — cast at 6 PP (level 6), none of your own spent" and "Free: 1 of 2 PP innate warping" | Pass |
| "temporary HP equal to the PP cost": 6 temporary HP (it was 0 before this release) | Pass |

## Not exercised

- As a player.
- An item's cast, a creature's innate spell, Spell Turning against an innate cast, metamagic paid from the caster's own pool.
- A spell printed above the level, cast by an allowance.

## World

The test actor was deleted and the world clock set back to 96 s. Nothing was laid on a ZZ SW creature.
