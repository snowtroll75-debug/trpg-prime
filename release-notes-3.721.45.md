# TRG Prime 3.721.45 — Choose actions, visible; firearm actions hidden by default

12 December 2026. Branch `fix/actions-heading-and-firearm-defaults` from `main` 90a5a11f (3.721.44). R-0106. No migration, no pack change.

Graham, on 3.721.44's Actions tab: "The Choose Actions button is hardly visible and pushed too far to the right of the sheet, can you please fix this. Also, any basic action that involves firearms should be hidden by default and only show if the character selects it to."

## The Choose actions button

- **Cause:** a card heading styles its bare buttons as the 28 px round icon button, so "Choose actions" was squeezed into a circle at the heading's edge, its text wrapped and clipped.
- **Fix:** it sits in a button group, as the other headings' text buttons (Add Race, Add Weapon…) do, so it reads as a normal labelled button.
- The hint under the heading ("4 hidden on this sheet.", and the instructions while choosing) is indented to line up with the heading's text; it sat flush against the card's edge.

## Firearm actions hidden by default

- A module can register a basic action with **`hiddenByDefault: true`**. It is off every character's Actions tab until that character shows it: **Choose actions**, click the faded action, **Done**.
- The choice is saved per character in `flags["trg-prime"].shownActions`, kept apart from the actions a character hid (`hiddenActions`), so the default is never mistaken for a player's choice.
- While choosing, the hint says "Firearm actions start hidden: click one to show it."
- Hiding is display only: the action still works wherever else it is offered.
- **Echoes of Steel 0.21.2** marks its four firearm actions: Clear Jam, Cycle the Action, Scatter Shot and Firearm Repaired. Change Damage Type (Adaptive) is for Adaptive weapons, not firearms, and stays shown.

## Files

- `templates/actor/actor-sheet.hbs`: the button group; the hint.
- `module/sheets/hidden-actions.mjs`: `shownActionKeys`, `isActionHidden`, `toggleFlagFor`.
- `module/sheets/actor-sheet.mjs`: the sheet reads both lists; the toggle writes the right one.
- `TRG_CORE_API_REFERENCE.md`: `hiddenByDefault`.
- `tools/verify-fixes-3721-45.mjs`, `tools/mutate-fixes-3721-45.mjs` (new); `verify-fixes-3721-44` H7 re-pinned.
