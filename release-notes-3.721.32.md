# TRG Prime 3.721.32 — a specific item's printed spells

8 December 2026. One opening for Echoes of Steel Block 11b (its twelve specific items), built on a branch and **waiting for Graham's approval**: it is not in any installed build. Contains 3.721.31.

## R-0088 — a specific item is read for every Spell Effect it prints, and a specific shield is read at all

The Spell Effect rune goes on a weapon or on armour, and an item takes it once. So an item's rune line was read for one spell: the first "Spell Effect (...)" in it, whatever else followed, and a shield's was not read.

A specific item is printed whole (Graham's R3 of block 36: its figures are final), and Echoes of Steel prints two that this could not carry. The Luminous Aegis, an armour, casts Light (constant) and Sunburst (1/day). The Cyclone Shield, a shield, casts Air Walk and Misty Step (3/day), Shape of the Elemental (1/day) and Gust (at will).

**Now:** an item marked as a specific item (`flags.trg-prime.specificItem`) is read for every "Spell Effect (...)" its rune line carries, each with its own spell and frequency, and such a shield is read too. Each spell is granted as the core's rune-granted spells always were: while the item is worn or held, at its own uses a day, at the item's printed activation where it has one.

**Not changed:** any item that is not a specific item. The rune still cannot be inscribed on a shield, an item that is customised still takes it once, and an ordinary item whose rune line names it twice is still read for the first. The core's own seven specific items print at most one spell each and read as they did.

**Not done:** a specific shield with printed spells and no potency rune (the Cyclone Shield prints none) is still told by its sheet that a rune is inscribed with no potency rune. That is a report, not a refusal, and it is left as it is.

## Testing

- verify-fixes-3721-32: 19 checks, all pass. mutate-fixes-3721-32: 22 mutations, all caught.
- The nine verify and mutation files that read the changed module pass, as do 3.721.31's own.
- Echoes of Steel 0.17.0's harness (verify-block11b 68 checks, mutate-block11b 216 mutations, and Blocks 1 to 11a) passes on this version.
- **Not installed and not run in Foundry.** It waits for Graham's approval.
