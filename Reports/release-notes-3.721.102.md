# TRG Prime 3.721.102 — no critical injury from damage a creature is immune to (R-0173)

27 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95.

## R-0173

Graham: "an immunity to damage means you take no damage or critical from that type." The Strike asked that of the damage type and of traits. It did not ask it of the immunities that depend on the source: mundane attacks, a weapon group (new in 3.721.101) and all damage. A spell attack asked nothing.

- `injuryImmunity` (`module/defences.mjs`) is the one question. The Strike asks it with whether the blow is magical, whether it has Ghost Touch and its weapon groups; a bomb asks it as a mundane source; `rollCriticalInjury` asks it itself for every other route (critical immunity, damage type, all damage).
- A critical on such a creature still adds its bonus damage dice, as before; the injury is not rolled and the card says why.
- Whether a Strike is magical is worked out in one function, `strikeSourceFacts`, read by the damage and by the injury.
- The Gamesmaster's modifier console is not refused.

## Checks

PENDING
