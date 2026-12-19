# Live testing report: TRG Prime 3.721.1

28 November 2026. Tested in Graham's "Test" world (Foundry 14.367) at localhost:30000, in Chrome as Testing Dude (GM), after Graham installed the release. Inner Tempest 1.1.3 was active. No players were connected. Every actor, token and chat card made for the test was deleted afterwards; the world is back to its 15 actors and the scene to its 10 tokens.

**Result:** passed. No defect was found.

## Installation

- TRG Prime 3.721.1 is active, and the Item and ActiveEffect classes both carry the guard.

## The reproduction cases

Each used a newly placed unlinked token of a plain NPC with three items. "Server" is a fresh read of the scene straight after the call. The world was then reloaded and each token read again.

| Case | Requests sent | Server straight after | After a reload |
|---|---|---|---|
| Before anything is done to the token | none | no stored changes | — |
| Two items in one call | one, then one | both | both |
| Three items in one call | one, then two | all three | all three |
| Two effects in one call | one, then one | both | both |
| Two of the creature's own items deleted | one, then one | both removals | both still gone |
| Two items on a token that already had its own name | one | both | both |
| Two items on the world actor | one | — | — |
| One item | one | the item | the item |

Each call returned the same documents, in the same order, that one call would have.

## The three angels

An Archangel, a Virtue and a Guardian, imported from Fiends & Fables unchanged and placed together as unlinked tokens.

- **On placing them:** each token showed its two ally-aura effects, and the server held the same two.
- **After a reload:** each had exactly two.
- **After 1 point of damage to the Guardian:** still two.
- **After a second reload:** each still had exactly two.

On 3.721.0 the same steps left the Guardian with four.

## Ordinary play

- **Change Shape** (a newly placed unlinked Huanling, Tiger form): the form's effect, Large size and both granted abilities were there after a reload. Returning to its own form removed both granted abilities, restored Slam and Medium size, and that held through a further reload.
- **A critical hit on a newly placed unlinked creature** (a Disciple's Unarmed Strike): the Strike asked "Bludgeoning (normal)" ticked and "Subdual (Versatile)", so 3.721.0's change is intact. The target took 14 Bludgeoning, went from 30 to 16 HP and became Stunned; after a reload it was still at 16 HP and Stunned.

## Not tested

- A player's client making a batch on an unlinked token it owns.
- Ward zones, a spell's granted items, the spellbook, charged weapon forms and a companion's items on a newly placed unlinked token.
- Several items dropped at once on a token's sheet by hand.
- The companion modules' own batch calls in play.
- A full session's play.
