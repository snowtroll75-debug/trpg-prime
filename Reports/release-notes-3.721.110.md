# TRG Prime 3.721.110 — a class spell added by hand (R-0183), and armour by the caster's tradition (R-0184)

28 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95.

- A class's own casting rules (Echoes of Steel's Battle Casting and Arcane Momentum) now cover a spell put on the sheet with Add from Compendium or by dragging, when it is of the class's tradition and one of its schools. Until now only a spell taken with the Repertoire card's Pick, or a specialist spell of the class, counted.
- An innate spell, one given by a race, feat, background, item or another class, and one of another tradition or school still do not.
- A spell the Gamesmaster adds by hand for another reason counts too, if it fits: nothing on it says otherwise.

**This raises some Casting DCs.** Casting in armour went by the spell's printed traditions, and a spell of two or more took no penalty from anybody: 298 of the 345 arcane spells in the core.

- It now goes by the caster's own tradition, as the book words it: arcane, any armour; ethereal, heavy armour; verdant, metal armour; divinity, none. The DC rises by the armour's DR × 2, as before.
- A spell in a feat's slot follows the slot's tradition, and an archetype's cantrip the archetype's.
- A spell of one tradition is as it was. Where the caster has none of a spell's several traditions, the easiest of them is charged.
- Transcend Armour, Battle Casting, a Transcendent rune and High Magic's own armour rule are unchanged.

## Live

The fault was reproduced in the world "Test" on 3.721.109, 28 December 2026, as PC Tester, on an 8th-level Warmage with its Arcane Armament in hand: Shield, picked, offered "DC +2, Battle Casting"; Mage Armour, added by hand, "DC +5"; in Full Chainmail a picked arcane spell had no armour penalty and one added by hand had +8.

On 3.721.110, the same day and world, as PC Tester, on a 7th-level Warmage with its Arcane Armament in hand:

- Mage Armour, added by hand, offers "DC +2, Battle Casting" and is cast at it; it gives Arcane Momentum.
- Shield (picked) and Mage Armour (by hand) agree: no penalty in no armour or Full Chainmail, +12 in Full Platemail.
- Without Battle Casting, Alarm (all four traditions): arcane caster in Hide +4; ethereal in Full Platemail +12, and in Full Chainmail +8, since that suit has a helm; verdant in Hide 0, in Full Chainmail +8; divinity in Full Platemail 0. An arcane caster's Alarm in a divinity feat slot, in Full Platemail: 0.

## Checks

- `verify:names` and `verify:callers` pass, and so do the 244 verify files that read the casting code or the changelog. The others were not run again.
- `verify-fixes-3721-110` (20 checks) passes; `mutate-fixes-3721-110`: all 10 mutations caught. `verify-fixes-3721-10` no longer takes "3.721.109" for "3.721.10" in the API reference; all its 59 mutations are caught.
