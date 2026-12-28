# TRG Prime 3.721.107 — a module can add a condition (R-0180)

28 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95.

- `game.trgPrime.modules.registerCondition(key, spec, moduleId)` adds a condition, and `unregisterCondition(key)` takes it back. `spec` is `{ label, icon, valued, traits, hud, immune(actor), lay(actor, options) }`; the contract is in `module/conditions/registry.mjs`.
- Whatever names it then lays it, as it lays a printed condition: a feat's or ability's save, a spell, an aura, a Strike rider, a peril's Effect and Routine, an affliction's stage. "Rattled 2 for 1 round" keeps its value and its clock.
- An Immunity may name it. It is offered on the token, in Add Effect and in the modifier tool.
- The printed conditions cannot be replaced or removed, and a new one may not share a name with one.
- In a table's text a registered condition is found by its name as written ("Rattled 2"), so ordinary words are not taken for it.

## Live

Test world, 28 December 2026, Codex 0.30.0, as Gamesmaster and as PC Tester: a designed condition laid by an ability's use, a Strike rider, an aura, a spell, a peril and an affliction's stage, with its value and its clock; refused by two immune creatures; and ended in combat by rounds, by a value falling and by its save. Not live: the last wording change, that save's card naming the condition.

## Checks

- `verify:names`, `verify:callers` and `verify:self` pass.
- `verify-fixes-3721-107` (31 checks) passes; `mutate-fixes-3721-107`: all 15 mutations caught.
- All 522 per-rule verify files pass, `verify-checks-read-source` included.
- The mutation files that touch the twelve changed files pass. The others were not run again.
