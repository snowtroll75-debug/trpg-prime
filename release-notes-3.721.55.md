# TRG Prime 3.721.55 — Caster Level on the sheet; Specialist Skill names

15 December 2026. R-0116. From Graham's to-do list. **No migration; no compendium changes.**

- **Caster Level from a Knight feat is shown on the Magic tab.** Arcane Knight, Divine Knight, Noble Warrior and Primal Defender give a caster level of half your level, rounded up. The system already used it for every spell, but the Magic tab showed the hand-set box, reading 0. It now shows the caster level, read-only as a class's is, and its tooltip names the feat. A character with neither a casting class nor a Knight feat still has the hand-set box.
- **Custom Specialist Skills can be named.** "Something else — name it yourself" now has a box for the name. On the Skills tab, each Specialist Skill's name is its own field beside the dice button: clicking the name edits it, and clicking the dice rolls the skill. Before, the name sat inside the roll button, so clicking it rolled instead.

Tests: `verify-fixes-3721-55`, `mutate-fixes-3721-55`.
