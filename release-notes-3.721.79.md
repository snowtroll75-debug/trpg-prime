# TRG Prime 3.721.79 — Sunlight Weakness is the In Sunlight condition (R-0141)

19 December 2026. No migration, no compendium changes. Pillars of Faith 0.13.6 updates its text to match.

Graham, 19 December 2026: Sunlight Weakness "produces a message in the chat log every round in a combat and is very busy. I would like you to create this as a condition that the player can check on or off manually."

- **In Sunlight** is a new condition, on the token's status icons and the sheet like any other.
- **Ticked on a creature with Sunlight Weakness or Sunlight Vulnerability**, it applies injured 2 and slowed 2. **Unticked**, it puts back what the creature had before; anything something else raised higher is left alone. On any other creature it is just a marker.
- **Unticking takes off exactly what the sun added.** Injured adds up, so a creature already injured 1 is injured 3 in the sun, and goes back to injured 1 when it is unticked (until now it kept injured 3: a bug since 3.627.0). Injured gained in the meantime stays.
- **No card at the start of each turn.** The one exception is Sunlight Vulnerability: while In Sunlight is ticked, its 2 Essence damage per level is dealt at the start of each turn with one short line in chat.
- **Fast Healing** that the sun suppresses (Pillars of Faith) is suppressed while the weakness applies.
- **The Sunlight settings in Scene and Token configuration are gone.** A scene marked Sunlit before keeps the mark, but nothing reads it.
