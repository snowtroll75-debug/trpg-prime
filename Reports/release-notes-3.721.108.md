# TRG Prime 3.721.108 — a heritage's choice gets its Use button (R-0181)

28 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95.

- Numari (Legal Lore, Theology or Warfare) and Undgar (Theology or Warfare) now have the Use button that asks for their specialist skill, and Taurin the one for its Verdant cantrip. The button was drawn by the item's name, and these three names were not on the list.
- The sheet now reads the choice off the item, so any sourcebook's race, heritage or background that declares one has the button. The core's own choosers are unchanged.
- A choice can carry the names its book allows, and is then a pick list instead of a text box. Echoes of Steel 0.22.3 gives Numari and Undgar theirs; with an older Echoes of Steel they ask in a text box.
- Characters already made need nothing: open the sheet and press Use beside the heritage under Foundations.

## Live

Foundry v14 build 367, world "Test", 28 December 2026, with Echoes of Steel 0.22.3. On 3.721.107 a Numari had no Use button. On 3.721.108 the same character had it, with the list. As PC Tester: Theology picked, then changed to Warfare (one skill, not two), and gone with the heritage; Undgar's two options; Taurin's cantrip, innate with Focus; and no button on Akindri, which has nothing to choose.

## Checks

- `verify:names`, `verify:callers` and `verify:self` pass.
- `verify-fixes-3721-108` (14 checks) passes; `mutate-fixes-3721-108`: all 8 mutations caught.
- The other per-rule verify files passed with the button in place, `verify-checks-read-source` apart, which was not run; so did the mutation files that name `feats-workflow.mjs`. After the pick list was added, the verify files that touch the choosers were run again and pass; the rest were not.
