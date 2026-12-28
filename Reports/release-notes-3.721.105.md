# TRG Prime 3.721.105 — the Effects tab (R-0177, R-0178)

28 December 2026. Appearance only: one stylesheet. No migration, no compendium changes. The schema version stays at 3.721.95.

- **R-0177:** a heading's button is a 28 px round icon button; "+ Affliction" has a label and was cut off. A labelled button in a heading now takes its label's width. The icon buttons are unchanged.
- **R-0178:** the notes in card headings took the light gold meant for the dark sheet header, on cream. They are now the headings' dark red.

## Live

Foundry v14 build 367, world "Test", 28 December 2026: the button 97 px wide with its label whole, the icon buttons on Items, Magic Items and Effects still 28 px, both headings' notes dark red. The "Notes" line inside the Permanent list takes the same colour and was not seen.

## Checks

- `verify:names`, `verify:callers` and `verify:self` pass.
- `verify-fixes-3721-105` (6 checks) passes; `mutate-fixes-3721-105`: both mutations caught.
- All 520 per-rule verify files pass, `verify-checks-read-source` included.
- Mutation files: the 106 that carry the version or name the stylesheet all pass. The others were not run again.
