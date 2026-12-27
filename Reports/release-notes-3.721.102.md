# TRG Prime 3.721.102 — no critical injury from damage a creature is immune to (R-0173)

27 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95.

## R-0173

Graham: "an immunity to damage means you take no damage or critical from that type." The Strike asked that of the damage type and of traits. It did not ask it of the immunities that depend on the source: mundane attacks, a weapon group (new in 3.721.101) and all damage. A spell attack asked nothing.

- `injuryImmunity` (`module/defences.mjs`) is the one question. The Strike asks it with whether the blow is magical, whether it has Ghost Touch and its weapon groups; a bomb asks it as a mundane source; `rollCriticalInjury` asks it itself for every other route (critical immunity, damage type, all damage).
- A critical on such a creature still adds its bonus damage dice, as before; the injury is not rolled and the card says why.
- Whether a Strike is magical is worked out in one function, `strikeSourceFacts`, read by the damage and by the injury.
- The Gamesmaster's modifier console is not refused.

## Live

Foundry v14 build 367, world "Test", 27 December 2026, as Testing Dude, the five changed files over the installed 3.721.101. One attacker, one creature whose Immunities line was changed between blows:

- "mundane", Short Sword, Attack Value 8: a Minor critical, "immune to non-magical attacks", no injury, 0 taken. Before the change the same blow left Bleeding 4.
- "mundane", a Potency II sword: the injury and the damage both land.
- "mundane", Liquid Ice, a Minor critical: 0 after defences, no injury. Before the change it killed the creature.
- "sword", Short Sword: no injury, 0 taken.
- "critical", Fire Bolt, a Minor critical: the damage lands, "no critical injury is rolled". "fire", a Fire Bolt without the Fire trait: no damage and no injury.
- NOT tested live: a held blow, Ghost Touch against an incorporeal creature, a volley, a fall or peril, the modifier console, a second client.

## Checks

- `verify:names`, `verify:callers` and `verify:self` pass.
- `verify-fixes-3721-102` (17 checks) passes; `mutate-fixes-3721-102`: all 14 mutations caught.
- All 517 per-rule verify files pass, `verify-checks-read-source` included.
- Mutation files: the 215 that name a changed file or carry the version all pass. `mutate-fixes-3685-3b` and `mutate-checks-read-source` were left out for their length.
