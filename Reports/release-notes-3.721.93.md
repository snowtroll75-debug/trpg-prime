# TRG Prime 3.721.93 — a level rule a module can supply (CP-1 and CP-2, R-0155)

23 December 2026. No migration, no compendium changes. Released at Graham's instruction, 23 December 2026 ("Yes, please merge").

Graham, 23 December 2026, on the TRG Prime Codex module's proposals CP-1 and CP-2: "1. Yes"; "2. Yes, class bonus keeps increasing in the same increments".

- **Nothing changes unless a module asks.** With no level rule registered, a character still levels every 10,000 XP, stops at 20th level, and reads its class table's last row beyond it.
- **A module can set the XP a level costs a character.** TRG Prime Codex 3.16, Chapter 11: a character whose build is worth more or less than the benchmark needs more or less XP for each level. The level is always read from the XP the character already has.
- **A module can set the campaign's highest level.** Chapter 26: XP past the limit is kept, and grants no level until the limit is raised.
- **A module can supply a class table's rows past the 20th.** The answer is laid over the 20th-level row.
- **Class Bonus continues past +6** in a campaign whose limit is above 20: +7 at 25th level, +8 at 30th, +1 every five levels after, for every creature.
- Feat picks, ability increases, the Conviction Pool, invested items, Hit Points and Skill Points already continued by formula and are untouched.

For module authors: `game.trgPrime.modules.registerLevelRule(key, { xpPerLevel(actor), maxLevel(), extendProgression({ classItem, level, row, rows }) })`. See TRG_CORE_API_REFERENCE.md.
