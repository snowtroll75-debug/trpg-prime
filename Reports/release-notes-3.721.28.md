# TRG Prime 3.721.28 — 7 December 2026

Openings for firearms (R-0082; Echoes of Steel Block 10b), approved by Graham on 7 December 2026. Contains 3.721.27. Nothing a core weapon does is changed: the Repeater, every bow, crossbow and sling behave as they did.

## A magazine with a Load of its own

A firearm prints both a Load and a Capacity: "the Load rating reflects the time required to replenish all available chambers or the full magazine". A weapon with the traits `Magazine N` and `Load M` now fires from its magazine and refills it for M AP. Until now the two traits fought: the Load asked for a round to be chambered before every shot, and the magazine took a flat full round to refill. A weapon enhancement's `reloadReduction` comes off that Load on a full reload, as it does off a Load weapon's. The Repeater, `Magazine 10` with no Load, still takes the full round.

**Half a reload** ("GMs may allow partial reloads, for instance, spending half the Load value to restore half the ammunition") is offered when a reload begins, on a weapon whose `flags.trg-prime.partialReload` is true: half the cost rounded up, for half the capacity rounded down and never less than one round. It is not offered where it would fill the magazine anyway or cost no less.

## A weapon that may not be fired or reloaded

`registerWeaponRefusal(key, refuse)`: `refuse({ actor, weapon, use })`, with `use` "strike" or "reload", returns a reason or null. Asked before anything is spent. The first reason stops the Strike or the reload and is shown. For "A jammed firearm cannot be fired or reloaded".

## What a reload put in the weapon

`registerReloadStep(key, step)`: `step({ actor, weapon, rounds, capacity, held })` is awaited as a reload completes and may answer `{ rounds, lines }` — fewer rounds than there was room for, and lines for the card. A completed reload also fires the hook `trgPrimeWeaponReloaded` with `{ actor, weapon, rounds, capacity }`.

## The stack a weapon was loaded from

A weapon whose `flags.trg-prime.loadedAmmunition` holds the id of an ammunition stack its wielder carries fires from that stack and asks nothing. The stack need not be one that fits the weapon: what was put in is what it fires. If the stack is gone or empty the weapon cannot fire. A bow, which declares none, is asked as before.

An ammunition stack whose `flags.trg-prime.noRecovery` is true is not counted towards the rounds offered back at the end of a combat.

Every shot that spends a round fires the hook `trgPrimeAmmunitionSpent` with `{ actor, weapon, ammunition, remaining }`.

`rollWeaponAttack(actor, weapon, { presetAmmunition })` makes a Strike with a round already spent: the ammunition item is used for what it does to the attack, and nothing is checked, chosen or spent again. For one discharge met by several creatures (Spread).

`rollWeaponAttack(actor, weapon, { halfDamage: true })` makes a Strike that deals half damage if it hits (Ricochet), rounded up.

## A weapon's own fumble table

`registerFumbleTable(key, { label, applies, rows, rollTwice })`. A confirmed fumble with a weapon the table applies to is rolled on it in place of the core's. Rows cover 1 to 100; each `effect` is read as a core row's is unless the row is `manual: true`, which is printed and left to the module. `rollTwice({ actor, weapon })` rolls twice and keeps the higher. A row may carry `reads`, the wording the core already reads for the same rule, where the book words it differently: the printed effect is shown, `reads` is what is acted on. A row may say how many range increments an attack redirected at an ally reaches (`allyRangeIncrements`; without it, the six a missile reaches). `trgPrimeWeaponFumble` hands the row over as before. Chaos's fumble roll reads the same table.

## What a module may say of a weapon

`registerWeaponEnhancement` answers may carry three more properties:

- `fumbleDc`: added to the weapon's Fumble DC. A raise is added to the printed DC; a cut stops at 4, as Weapon Mastery's and Balanced's do.
- `engagedDisadvantage: true`: the Strike is made at disadvantage while the wielder is engaged, beside the core's −4 for firing engaged. Advantage from the target's state cancels it.
- `rendingVersusNonRigid: 2`: multiplies the combined Armour Rending against the target's worn armour when that armour is not rigid. The natural-armour pool keeps the plain value. Worn armour is judged by the pieces that cover the torso, or by every piece when none does.

Files: `combat/reload.mjs`, `combat/reload-workflow.mjs`, `combat/weapon-openings.mjs` (new), `combat/ammunition.mjs`, `combat/ammunition-workflow.mjs`, `combat/attack-workflow.mjs`, `combat/hit-location.mjs`, `weapon-enhancements.mjs`, `module-api.mjs`, `module-api-workflow.mjs`.

## Not changed

- A magazine is still reloaded only in combat, where Action Points exist. Outside combat the rounds are set on the weapon's sheet.
- A weapon with `Magazine` and `Load` in a world made before this release now fires from its magazine. The core ships none.

## Testing

`verify-fixes-3721-28` (65 checks) and `mutate-fixes-3721-28` (102 mutations, all caught). All 446 verify files pass. The 198 mutation files that name a changed file pass, and `mutate-checks-read-source` beside them. After the follow-up of 8 December (below): all 446 verify files again, and the 131 mutation files that name `attack-workflow.mjs`; and `mutate-checks-read-source`, all passing.

Four existing pins were kept by shaping the change round them: `verify-block5-core` D5 (the fumble table's call), `verify-fixes-3721-12` C5 (the Strike's enhancement line), `verify-ff30-block7` B1 (the ammunition call), `verify-block39-conditions` E7 (the Strike's advantage line). Two were re-seated, each with a note: `verify-ea11-seams` A1 (the enhancement summary has six more keys) and `verify-chapter8-221-230` N3 with its mutation (the ally's range passes through `allyRangeFeet`). `verify-rules-have-callers` found `roundsAfterSteps` exported and called only beside itself; it is declared a keep, with its reason.

**Run in Foundry as GM on 8 December 2026** (Test world, with Echoes of Steel 0.15.0 and then 0.15.1; Graham: "Yes, please install and test"). Seen on screen: a magazine's reload for its Load, with progress carried over a turn; the half-reload question; a refused Strike and a refused reload, each with the module's reason; a loaded stack fired from with nothing asked, wrong rounds included; the module's fumble table named on a real fumble, its rows applied, a row rolled twice and the higher kept, and the Fumble DC cut by a propellant; disadvantage when fired engaged beside the −4; Ballistic doubling Armour Rending against leather; a Strike with its round already spent (Scatter Shot, Ricochet, Fan the Hammer); the hook's charge of propellant spent with each shot. The module's record is `ECHOES_OF_STEEL_LIVE_TEST_0.15.0.md`.

**Two defects seen there, corrected in a follow-up commit on the same branch (8 December 2026):** the attack card of a shot already paid for read "— null left" and now reads "— the same shot."; and such a shot raised the Attack of Opportunity card again, so one Scatter Shot beside an enemy provoked once for each creature in its cone. A shot already paid for now provokes nothing again. `verify-fixes-3721-28` W3b; `verify-fixes-3721-22` T2c re-seated with a note (`!shotPaid` now leads the line it pins). Both corrections were then seen on screen on one Scatter Shot.

**Not run in Foundry:** a Strike for half damage that hits (the Ricochet run missed); Ballistic against rigid armour; a Fumble DC raised by an enhancement; rounds not offered back after a fight; anything from a player's screen.
