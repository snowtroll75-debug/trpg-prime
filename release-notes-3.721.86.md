# TRG Prime 3.721.86 — awareness-based target selection (R-0148)

19 December 2026. No migration, no compendium changes.

Graham's brief, 19 December 2026: when a character attacks, casts or uses an ability that needs a target, the target list holds only creatures the character is aware of, or that are on the combat tracker. Either is enough. **Targeting by hand (T) is unchanged** (Graham: "Targeting manually (using shift T) should be unaffected").

## Who can be chosen
| The acting character… | The creature is on the combat tracker | In the list |
|---|---|---|
| is aware of it | yes | yes |
| is aware of it | no | yes |
| is not aware of it | yes | yes |
| is not aware of it | no | **no** |

- **The character itself** is always in its own list (self-healing still works).
- **Aware** means the creature is not **Undetected** or **Unnoticed**. Hidden, Concealed and Invisible creatures are still known (you know where they are, even if you can't see them), and their flat checks and penalties are unchanged.
- **An Undetected creature** is known to:
  - creatures on its own side (both Friendly or both Hostile), so the party still knows where the Rogue who Sneaked is;
  - anyone the GM has marked as having **detected** it (see below).
- **On the combat tracker** means a combatant of an encounter that isn't tied to another scene: the creature's own token, or for a linked character any combatant of that actor. A combatant hidden in the tracker counts only for the GM, so a player's list never names it.
- **A token the GM has hidden** is never offered to a player.

## Detected by…
TRG Prime's detection states are conditions on the creature, not a record of who found it. When an Undetected creature has been found by someone (a Seek, a sense, a failed Sneak), the GM opens its token HUD and clicks the eye button, **Detected by…**, then ticks each creature that has found it. Those creatures may target it. The list clears itself when the creature stops being Undetected, so the next time it hides the search starts again.

## Hostile NPCs start hidden
Graham, 19 December 2026: "all NPC actors that are added to the scene begin hidden by default." A token of an NPC placed on a scene with a **Hostile** disposition starts:
- **hidden from players** (the GM's hide toggle), and
- **Undetected**, so once revealed the characters still aren't aware of it until it joins combat or the GM marks it as detected.

Neutral and Friendly NPCs and player characters are placed as before. A Codex creature that splits or calls allies mid-fight places its new tokens visible. The world setting **Hostile NPCs start hidden** (Game Settings, on by default) turns this off.

## Where it applies
- **The target list** for attacks and spells (and alchemical items and feats that ask for a target) offers only the creatures above. A creature that stops qualifying while the list is open is left out when you confirm.
- **Targeting by hand is unchanged.** A token targeted with T is never refused or removed, and if the list opens with it already ticked, it stays in the list, ticked.
- **Areas are unchanged:** a template catches every creature in it, seen or not.
- **The GM is not exempt** in the list: a GM acting as an NPC sees that NPC's awareness.
