# TRG Prime 3.721.77 — a Spell Adder pays where the pool cannot (R-0139)

18 December 2026. No migration, no compendium changes.

Found in the live test of 3.721.76: a caster with 0 PP and a Spell Adder use left was refused "costs 1 PP; only 0 remain" before the free cast was offered. Graham: "Yes you should fix that."

- **A short pool no longer refuses a cast a Spell Adder can pay for.** The cast goes on to the Spell Adder question, as any cast does. Take the free cast and it costs nothing; decline it and the cast is refused there, with the same message as before.
- **Nothing is spent until the question is answered**, so a cast cancelled before it (a target cap, an overcast declined) costs nothing.
- **Unchanged:** the PP-per-cast cap; a surcharge the pool cannot meet on its own (a Spell Adder pays the spell's PP, not a surcharge); a ritual variant; Spell Storing, which spends from the pool; cantrips, innate and item casts, which take no Spell Adder.
