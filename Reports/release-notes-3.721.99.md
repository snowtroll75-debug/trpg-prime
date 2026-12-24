# TRG Prime 3.721.99 — proficiency feats you already have the benefit of (R-0168)

24 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95. Released at Graham's instruction, 24 December 2026 ("Please release").

## R-0168

Graham, 24 December 2026: "If a class gains proficiency with Light, Medium or Heavy armour, the respective Armour feats are still showing as options in the feats selection."

- **Found:** nothing compared the feat picker with the character's proficiencies. The prerequisite gate also read only feats the character owns, so a class with light armour could take Armour Proficiency, Medium only by first taking the Light feat.
- **Changed:** `heldProficiencyFeats` (`module/proficiency-rules.mjs`) lists the armour and shield proficiency feats whose whole grant the character's proficiency profile already holds, from the class, an archetype, a feat or anything else. The feat picker hides them (`withFeatGates`), and the prerequisite gate counts them as held (`actorPrerequisiteStats`).
- **Shields were not in the request** and are included: the three Shield Proficiency feats had the same fault. "Shield Proficiency, Light" counts as held only with bucklers and light shields both.
- **Only a whole category counts.** A Druid's four named medium armours are not Medium armour, so the Medium feat is still offered to a Druid.
- **Not changed:** the feats themselves, what any class is proficient with, a feat the character already owns (hidden as before, by the owned rule), prerequisites written as prose ("Heavy Shield Proficiency", "Armour Proficiency" with no category) which are still not read.
- **Live:** Foundry v14 build 367, world "Test", as Testing Dude (GM), the two changed files over 3.721.98. Four test characters with one class each, the general-feat gates run over the six proficiency feats of the pack (1,653 feats read). Fighter: none of the six offered. Shaman (Pillars of Faith; light armour, all shields but tower): Light armour and Light and Heavy shields not offered; Medium and Heavy armour and Tower shield offered, and Armour Proficiency, Medium open to it. Druid: Light armour not offered; Medium and Heavy offered. Wizard: all six offered; Medium and Heavy closed by their prerequisites as before. Not tested live: the picker window itself (the gates were called directly), an archetype that grants armour, a character holding the feat and the class proficiency both.

## Checks

- `verify:names`, `verify:callers` and `verify:self` pass.
- `verify-fixes-3721-99` (21 checks) passes; `mutate-fixes-3721-99`: all 10 mutations caught.
- All 514 per-rule verify files pass on this version, `verify-checks-read-source` included.
- Mutation files: 115 of 509 run on this version, all pass: every one that carries the version anchor and every one that reads `proficiency-rules.mjs` or `picker-filters.mjs` (the two longest not run). One older anchor (`mutate-feat-gates`) was moved by the first draft; the new line was placed below it and none is moved now.
- After the live session the new line in the picker was moved two lines down for that reason, and two helper functions stopped being exported; no change of behaviour intended, NOT re-run live.
