# TRG Prime 3.721.24 — 6 December 2026

Three openings for Echoes of Steel's Grimoire spells (Block 9), approved by Graham on 6 December 2026 ("Approve all"; R-0077). Contains 3.721.23. With the core alone nothing at the table changes.

| # | Opening | Declared as |
|---|---|---|
| G2 | A warp that makes a spell's difficult terrain the harder kind | A warp's `mods.terrainMultiplier` (3 for formidable terrain). It never eases the row's own multiplier |
| G3 | An ally who protects the attacked creature without stepping in, offered before the attack is rolled as Nimble Dodge and Stone Shield are | `registerDefenceOffer(name, { forAlly: true, protects: true, reachFeet, rangedOnly })`. The taker does not become the target; its `use(actor, item, attack)` is given `attack.protectedUuid` |
| G4 | A condition relief limited to once a minute for a creature | A `conditionRelief` row's `oncePerMinute: "<key>"` |

Graham on G3: "follow the same process that is used for nimble dodge and stone shield. If the caster has the spell and is in range, the option to cast the spell is offered before the attack is completely resolved." So the DB is raised before the roll and nothing is recalculated afterwards.

## What else G3 changed

- **Each ally's offer is held to its own reach.** The allies asked were those within the largest reach of any registered offer; with a 60-foot offer registered beside Guardian's Intercession's 5 feet, an ally 40 feet away would have been asked to step in. Now each offer is tested against the distance of the ally it is put to.
- **The offer is told whether the attack is ranged** (`event.ranged`), and `rangedOnly` offers are put only against ranged attacks.
- **The first ally who answers ends the asking**, as before; only one who steps in becomes the target.

## Approved, and not needed

- **G1, cover from a wall:** Graham chose the tick box.
- **G5, a cast refused by the target's armour:** the module's refusal reads the caster's own targets.

Files: `combat/defence-offer.mjs`, `combat/defence-offer-workflow.mjs`, `combat/attack-workflow.mjs`, `magic/condition-relief.mjs`, `magic/spell-effects.mjs`, `magic/difficult-terrain.mjs`.

## Testing

- `verify-fixes-3721-24` 21 checks; `mutate-fixes-3721-24` 33 mutations, all caught.
- All 442 verify files pass at the final code commit. Six pins were re-seated with a note beside each, because G3 and G4 changed the lines they name: `verify-automation-pass` D6, `verify-block5-core` E3 and E5, `verify-stone-shield` G6, `verify-session-fixes-1022` D10 and D13.
- The 265 mutation files that name a changed file were run in worktrees: all caught. Four anchors were moved to the changed lines (`mutate-block5-core`, `mutate-difficult-terrain` N2, `mutate-stone-shield`, `mutate-session-fixes-1022`), and one new line was reworded so `mutate-fixes-3719-0`'s anchor stays single.
- **A defect in the first build, found before release:** the terrain row read `terrainMultiplier` and the warp aggregation dropped it, so the warp did nothing. Echoes of Steel's own harness found it (verify-block9 2.16). Repaired in `magic/spell-warp.mjs`, with check G2c and two mutations.
- **Run live on 6 December 2026** in the Test world with Echoes of Steel 0.13.0, as GM and (the offer) as a player: G2, Riven Ground's +4 PP warp laid "Riven Ground (formidable terrain)" with movement ×3; G3, Interposing Veil was offered to an ally-caster before a short bow and a dart Strike were rolled, not for a melee or a spell attack, raised the ally's DB for that one attack (12 to 15 with a warp; 14 from the player's screen for an ally the player does not own), and at 40 feet was reached by the 45-foot warp; G4, Steadfast Heart reduced Frightened 3 to 2, refused a second reduction within the minute, and reduced 2 to 1 after 60 seconds. No defect in the core.
