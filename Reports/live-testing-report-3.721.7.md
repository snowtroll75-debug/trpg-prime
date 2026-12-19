# Live testing report — TRG Prime 3.721.7 and Fiends & Fables Prime 0.50.1

1 December 2026, Test world, as Gamemaster. Installed on Graham's "Yes". Dice forced where a result was needed.

## Install

| Step | Result |
|---|---|
| Installed files checked first | System 3.721.5 and Fiends & Fables 0.49.7, byte for byte the versions these builds were made from |
| World shut down; nine system files and the spells pack written; five module files written | World relaunched on 3.721.7 and 0.50.0. 692 spells in the pack |
| World migration prompt (schema 3.718.3 to 3.721.7) | Accepted. Card: Animate Dead's options brought up to date on Valmorius, Valmorius 2, ZZ SW Wizard and the test caster. It also repaired three stale fields on the Marilith actor (True Seeing, Spiritual Weapon) and left its house-ruled Dimension Door alone |

## TRG Prime 3.721.7

A 20th-level throwaway caster (a copy of ZZ SW Cleric) and three Fiends & Fables creatures placed as hidden tokens.

| Tested | Result |
|---|---|
| Conjure Animal, warped +3 | Count box capped at 19 (caster level). Card: "Conjured creature: up to Effective Level 4 (printed 1, warped +3)." |
| Control prompt, no token selected | "brings a creature of up to Effective Level 4 … this counts 4 … No token selected — the casting's limit (4) will be recorded without a creature … Select the creature's token first to record its own Effective Level." Recorded as "Conjure Animal (up to EL 4)", 4 |
| Cave Bear selected (level 6, EL 4), through a real cast | "ZT Cave Bear (Effective Level 4, level 6) will be recorded"; no warning; counts 4 |
| Ape selected (level 3, EL 2) | "this creature counts 2, which would make it 10"; recorded at 2 |
| Ape Lord selected (level 8, EL 7), answered No | Warning in the prompt: "is Effective Level 7: 3 more than this casting may conjure. What may be conjured is set by Effective Level, not level." Nothing recorded, no notification |
| Ape Lord, answered Yes | Recorded at 7, with the notification "ZT Ape Lord is Effective Level 7: 3 more than Conjure Animal may conjure (Effective Level 4)." |
| Animate Dead, warped +3 (the repaired owned copy) | Count box with no cap. Card: "Animated undead: up to Effective Level 3 (printed 0, warped +3)." Prompt: "Animate Dead brings a creature of up to Effective Level 3 … this counts 3" |

The Ape and Ape Lord prompts were raised by calling the same function the cast calls, not by two more casts.

## Fiends & Fables Prime 0.50.0, then 0.50.1

| Tested | Result |
|---|---|
| Creatures compendium opened | Type, Level (two boxes), Effective Level (two boxes), Sort by, Clear. 294 rows, each with its badge ("Aboleth Lv 8 · EL 9") |
| Type Animal, EL up to 1 | 17 shown, among them Boar, Wolf and Riding Horse (level 2, EL 1) |
| Type Animal, level up to 1 | 10 shown: a different list |
| Type Animal, EL 4 to 4, sorted by level, highest first | 8 shown: Cave Bear, Monstrous Spider, Tiger (level 6), then five of level 5 |
| Clear | Boxes empty, name order, "294 creatures available" |
| Sort by EL, highest first | Soul Shade (EL 39), Dracoral (38), Guardian Dragon, Sovereign and Somnichan (36), Archangel (34) |
| Sort by EL and by level, lowest first | EL 0 and level 1 creatures first, by name |
| Foundry's own search ("wolf") with the filter present | Wolf and Werewolf, badges intact |

**Found and fixed (0.50.1):** the compendium banner covered the filter's last line, the count. Foundry draws the banner 36 pixels up. It now starts below the filter; seen live after the fix.

## Not tested

- As a player. A player who casts a conjure spell gets the control prompt on their own screen, and can only select a token they control; that was not exercised.
- The filter in a world where the pack has folders, or with a creature added to the pack while it is open.
- Dragging a creature out of a sorted list.
- Create Undead and Control Undead (unchanged code path; same card line as the conjure spells).
- The campaign world. It shares these folders: on its next launch it will show the same migration prompt.

## Cleanup

The caster, the three creatures and their tokens deleted; nine chat cards deleted. The migration's own card is left in the log (2915 messages, was 2914). World clock 96 seconds. ZZ SW creatures' effects unchanged (10); the Marilith token is still on the scene (11 tokens).
