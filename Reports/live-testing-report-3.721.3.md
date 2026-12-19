# Live testing report: TRG Prime 3.721.3

28 November 2026. Tested in Graham's "Test" world at localhost:30000 after he installed the release: Testing Dude (GM) in Chrome and PC Tester (player) in the built-in browser, both connected. Nothing was created; the test ally's ownership was changed for the player checks and set back to Owner afterwards.

**Result:** passed. No defect was found, and no console error was raised on either client.

## Installation

- TRG Prime 3.721.3 is active on both clients.

## As GM: actors opened straight from a compendium

| Actor | Tabs that opened | Editable fields | Show/hide buttons live |
|---|---|---|---|
| Archangel (Fiends & Fables) | 11 of 11 | 0 | Attributes, Proficiencies, permanent effects |
| Chariot, Light (core vehicles) | 11 of 11 | 0 | Attributes, permanent effects |
| The Unfinished Farewell (Pillars of Faith haunts) | 11 of 11 | 0 | Attributes, permanent effects |

- On each, the Attributes button opened and closed the breakdown.
- Every other button on each sheet stayed disabled (262, 83 and 105 buttons).

## As PC Tester

| The player's permission on the actor | Result |
|---|---|
| Observer (ZZ SW Ally) | All 10 player tabs opened. No field was editable. Only the tabs and two show/hide buttons were live. |
| Limited (the same actor) | The sheet opened on Description. No other tab opened and nothing was live, as before the fix (Graham, 28 November 2026: "Leave limited as is"). |
| Owner (ZZ SW Cleric) | All 10 tabs opened, the sheet was fully editable, and the Proficiencies dialog opened. |

## As GM: a world actor

- ZZ SW Wizard: all 11 tabs opened, no control was disabled, and the sheet was fully editable.

## Not tested

- A player opening an actor from a compendium.
- A token's sheet for an unlinked token held at Observer.
- The Party sheet, whose own pass was not changed.
- 3.721.2's clean-up of doubled aura effects, which this build also carries.
