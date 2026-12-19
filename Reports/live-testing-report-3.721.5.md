# Live testing report: TRG Prime 3.721.5

30 November 2026. Test world, with Echoes of Steel 0.3.0. Installed with Graham's approval ("Yes you may install").

## Install

- The six changed files on the PC were compared with 3.721.4 (`72e5f4f`) first: identical.
- The world was shut down, the files written and the world relaunched. `game.system.version` reads 3.721.5.
- The system folder is shared by every world on this PC.

## Passed

| Opening | Seen through Echoes of Steel |
|---|---|
| `registerBasicActions`, no check | Change Grip, Defensive Stance and Offensive Stance on the Basic Actions grid (36 actions); each posts its card, charges its cost and tells the module |
| `registerBasicActions`, Attack check | Dirty Trick rolled against the target's Reflex DC, with its ladder, the multiple attack penalty and its outcome rows |
| A listener sets the cost | Change Grip: Free the first time in a round, then "1 AP" on the card and 1 AP charged |
| The Stance trait on a module's basic action | The one-round wait refuses a second stance before any cost |
| 3.721.4's grip change, in an encounter | A Strike after changing to two hands dealt 1d10 + 6 at Strength 4 |
| As a player | Dirty Trick and the grid work for a player who owns the actor |

## Not tested

- `timeOption` on the result hook: Echoes of Steel's Tactics reads it, and Tactics was not rolled on 3.721.5.
- Ready with a module's basic action; a module's basic action on a card the GM resolves later.

## Clean-up

Test characters, tokens, the encounter and chat cards deleted (chat log 2914); the world clock set back to 96 seconds.
