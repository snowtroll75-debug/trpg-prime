# TRG Prime 3.721.61: the Death or Fatal save decides, not the row's words

16 December 2026. R-0122. **No migration; no compendium changes.**

Six critical injury rows end "Target dies instantly": Bludgeoning 99, Piercing 96 and 99, Acid 99, Electricity 96 and Mental 99. Each is a Death or Fatal row, so the target rolls its save, and a failure kills by the ordinary rule. The effect parser also read those words as a **Dead** condition, which was applied afterwards with the row's other conditions, whatever the save said. So:

- a creature that **made** its Death or Fatal save was still marked Dead;
- a dream form that took the death through Dreams & Shadows' route (**Dream Defeat**: "reduced to 0 Dream HP instead", the body untouched) still left the waking actor marked Dead.

This was found live testing Dreams & Shadows 0.13.0: a Fumbled Nightmare Rebuke rolled Mental 99, the dream form suffered Dream Defeat as written, and the actor was left Dead at 12 HP.

On a Death or Fatal row, the save (or the route that answers for it) now alone decides the death, and the parsed Dead condition is no longer applied. The row's other conditions are unchanged, and so is everything about a failed save.
