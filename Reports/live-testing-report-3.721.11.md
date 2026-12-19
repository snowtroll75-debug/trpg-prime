# TRG Prime 3.721.11 — live testing report (4 December 2026)

Run in the Test world (Foundry 14), with Echoes of Steel 0.7.1, then 0.7.2, as GM (localhost) and as the player PC Tester (127.0.0.1). Dice forced through `CONFIG.Dice.randomUniform`. Test actors and a scene of their own ("ZZ EoS …"), deleted afterwards; the ZZ SW creatures and their scene were not touched, and ZZ SW Sweep is the active scene again.

**Installed:** the 3.721.11 runtime and document files over 3.721.9 (3.721.10 was never installed; this contains it), with the world shut down. Foundry reported 3.721.11. The harness (`tools/`) was not copied to the PC.

## 3.721.10 (D26 to D28)

| Opening | Result |
|---|---|
| D26 repertoire of named schools | The Warmage's Pick Spell dialog is titled "any PP 2 arcane spell of the Alteration, Invocation or Warding school"; every one of the 27 core spells it listed carries one of the three traits. **Pass** |
| D27 class casting | In Chain (medium) a Warmage spell's card shows no armour penalty; in Full Platemail "Prohibited armour +12". With the Armament in hand, the casting prompt offers "Defensive Casting — avoid reactions (DC +2, Battle Casting)" and the card shows "Battle Casting, defensive +2". **Pass** |
| D28 strike secondary offer | After a weapon Strike's HP damage, Arcane Impact asked (up to 3 PP at class bonus 4); 2 PP gave "Arcane Impact (2d6 force) — 12 force damage" on the Strike's own card. In an encounter, a second Strike in the same turn asked nothing. **Pass** |

## 3.721.11 (D29 to D31)

| Opening | Result |
|---|---|
| D29 damage reduction | Arcane Brace offered to the player when the foe's weapon attack hit, cast on the player's client (reaction spent, 2 warps for 8). Blow of 6 after DR: reduced 6 → 0. Blow of 8 against Brace 4: 8 → 4, the 4 taken from 15 temporary HP (15 → 11), HP unchanged: the reduction comes before temporary HP. A blow stopped by DR (0 taken) left the reduction unspent. **Pass** |
| D30 frozen row | Bastion Pulse: the cast's emanation record carries `frozen: true`; an ally moved 40 feet away kept the DB bonus and temporary HP. A foe inside the area received nothing ("allies only"). **Pass** |
| D31 warp counts | Arcane Footwork's and Arcane Brace's warps are number boxes with no maximum; Battle Calls' +4 PP and Bastion Pulse's DB warp have max 2; Sundering Pulse's stays a checkbox. Footwork with two purchases armed a 20-foot move. **Pass** |

## Seen, not changed

- The Strike's damage card still reads "takes 8" when Arcane Brace then takes 4 of it; the Brace's own card says what it took. The HP and temporary HP are right.
- Rending Shockwave, first cast: the card said a dying foe was "pushed 10 ft" and its token did not move. A second cast on a foe left conscious moved it 10 feet as the card said. Not chased further.
