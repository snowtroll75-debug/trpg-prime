# TRG Prime 3.721.3: a sheet you cannot edit can still be read

28 November 2026. Branch `fix/readonly-sheet-tabs`, on top of 3.721.2.

- **Install over 3.721.1 or 3.721.2.** No migration: the world is not asked to migrate.
- **Companion modules:** none needs an update.
- **Also in this build if you are on 3.721.1:** 3.721.2's clean-up of doubled aura effects (`release-notes-3.721.2.md`).

## Fixed: the tabs of a read-only actor sheet did nothing

- **Found:** during the companion-module spell sweep (27–28 November 2026). Graham asked for the fix on 28 November.
- **What you saw:** an actor opened straight from a compendium showed its Summary tab, and clicking any other tab did nothing.
- **Who else it caught:** a player who holds only Observer on an actor. Their copy of the sheet was stuck on Summary in the same way.
- **Why:** Foundry disables every control on a sheet its user may not edit. The tab buttons are controls, so they were disabled with the rest.
- **Now:** on a read-only actor sheet these stay live:
  - every tab the user is shown (the GM tab is still the GM's only);
  - the Attributes breakdown button;
  - the Proficiencies button;
  - the permanent effects button.
- **What stays off:** every field, and every button that changes the actor or rolls for it. The four that stay live only change what is on screen.
- **Limited permission is unchanged.** A player with only Limited on an actor still sees the Description tab and no other.
- **Sheets you can edit** are untouched.

## Testing

- `verify-fixes-3721-3`: 18 checks. `mutate-fixes-3721-3`: 16 mutations, all caught.
- All 419 per-rule verify files passed, including `verify-no-undefined-names` and `verify-rules-have-callers`. The 52 mutate files that touch the actor sheet, or belong to 3.721.0 to 3.721.2 or the release links, passed.
- **Not run:** `verify-checks-read-source`, `verify-checks-can-fail`, the other mutate files (which touch neither changed file), and the companion modules' own suites (none reads the actor sheet's tab code).
- **In the Test world, before building the release** (the same logic loaded in the browser only, on the installed 3.721.1):
  - **A compendium vehicle, as GM:** all 11 tabs opened; no field was editable.
  - **An actor held at Observer, as PC Tester:** before, every tab click stayed on Summary; after, all 10 player tabs opened, with no editable field.
  - **The same actor held at Limited:** the sheet opened on Description and the tabs stayed off, as before.
  - **A world actor the GM owns:** no control disabled, tabs working, as before.
- **Live verification of the installed release: owed.**

## For developers

- `templates/actor/actor-sheet.hbs`: the four controls carry `data-player-ok`, the Party sheet's mark.
- `module/sheets/actor-sheet.mjs`: `_toggleDisabled` remembers which marked controls the template disabled, runs Foundry's pass, then, on a read-only sheet whose user has Observer or better, enables the rest of the marked controls.
- Version re-pins across `tools/`.
