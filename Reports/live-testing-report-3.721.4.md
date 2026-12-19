# Live testing report: TRG Prime 3.721.4

30 November 2026. Test world, as Gamemaster, built-in browser. Installed with Graham's approval ("Yes please install it there").

## Install

- The seven changed files on the PC were compared with 3.721.3 (`f4bfcda`) first: identical.
- The world was shut down, the seven files and the new `module/combat/grip-change.mjs` were written, and the world relaunched.
- `game.system.version` reads 3.721.4. Echoes of Steel 0.1.2 was active.
- **The system folder is shared by every world on this PC**, so the campaign world will load 3.721.4 too when it is next opened.

## Passed

A throwaway character, "ZZ EoS Grip Test", with a Bastard Sword, a Dagger and a Tower Shield.

| Step | Result |
|---|---|
| Release with the sword held one-handed | Dialog titled "Release — Drop an Item or Change Grip", row "Bastard Sword: one-handed → two-handed", buttons Drop It, Change Grip, Release Hold Only, Cancel |
| Change Grip | `system.twoHandedGrip` true; still equipped; card: "Bastard Sword is now held two-handed (die one size larger, ×1.5 Strength to melee damage)." |
| Release again, Change Grip | Row read "two-handed → one-handed"; grip false; card: "now held one-handed" |
| Tower Shield equipped, then Change Grip | Grip unchanged; card: "The grip is not changed: Bastard Sword needs 2 hands, but you only have 1 free" |
| Release Hold Only | Grip unchanged; the action's card only |
| Drop It | Sword unequipped; card: "Bastard Sword is dropped (unequipped)." |
| A grip rule registered for the test (`registerGripChangeRule`) | Dialog titled "Release — Drop an Item"; no grip rows, no Change Grip button; "To change a weapon's grip, use Change Grip (test)." |
| Helper `changeWeaponGrip` on the sword | Changed, both ways |
| Helper `changeWeaponGrip` on the Dagger | Refused: "Dagger is not a held Hand & a Half weapon." |
| Helper `gripChangeCandidates` | Bastard Sword only |

## Not tested

- **A damage roll after the change.** The attack reads the same stored grip that was shown on 3.721.3 to give 1d10+6 against 1d8+4, but no attack was rolled in this pass.
- **As a player.** GM only.
- **In an encounter**, where Release goes through the action-point and reaction handling.

## Clean-up

The test character and its six chat cards were deleted (chat log back to 2914). The test registration lived in the browser tab only, which was closed. The Test world was left running.
