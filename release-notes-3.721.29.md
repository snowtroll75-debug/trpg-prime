# TRG Prime 3.721.29 — 8 December 2026

Two things seen in the live test of Echoes of Steel's firearms from a player's screen, and approved by Graham the same day ("fix the decisions please, go with your recommendation on each"). Contains 3.721.28.

## A module's forced save is rolled by the creature's owner (R-0083)

When a sourcebook's automation makes another creature save, it asks the core's companion helper `rollCheck` to roll it. That helper rolled on whichever client called it. So when a **player** used such an ability on one of the GM's creatures, the creature's save was rolled with the player's dice and posted as the player, and the GM was not asked whether the creature would cast a reaction spell or spend conviction.

Now a save for a creature the user does not own goes to the GM's client through the relay spells already use (`rollSaveFor`). The GM's client rolls it as the creature, the creature's reactions and conviction are asked there, and the outcome comes back to the player's card.

Nothing changes on the GM's client, for a creature the user owns, or for any skill check.

This corrects, without any change to the modules themselves, Echoes of Steel's Drill Sergeant's Roar, Echoing Howl, Wild Lunge, Steel Advance, Weight Behind the Blow, Boastful Declaration, Perfect Hunter and Staggering, and any other sourcebook's automation that forces a save through `rollCheck`.

**For module authors:** a relayed save answers with `{ outcome: { total, margin, degree } }` rather than the whole check. Read only those and both answers serve. With no GM connected the save is rolled on the user's client, with a warning.

## "Saving save" (R-0084)

Fateful Temptation, Lucky Break, the divine reroll spells and the item rerolls named a save by its check's subject, and wrote "Saving save" where the check had none (a Dying check, for one). They now write "saving throw". Unity's question is worded the same way.

## Looked into, and not changed: `game.combat` empty for an instant

During the player test a reload called straight after an Action Point change answered "Reloading a magazine spends Action Points, which only apply during combat". The cause is Foundry's own: while the combat tracker redraws, `game.combat` falls back to the **active** combat, and the test's encounter had been created by script without being made active. An encounter made with the tracker's button is active, and with an active encounter the gap does not occur (checked live, 8 December 2026). It was the test's doing. The one real case left is a GM viewing an encounter other than the active one, in the same breath as a sheet update; nothing in the core was changed for it.

## Testing

`verify-fixes-3721-29` (15 checks) and `mutate-fixes-3721-29` (27 mutations, all caught). All 447 verify files pass. The 99 mutation files that name a changed file or carry the version pass, `mutate-checks-read-source` among them.

Two existing pins were re-seated, each with a note, because they pinned the helper's old two lines: `verify-feat-gates` F4, and `verify-live-fixes-3-627-1` C11 with its mutation. What each asks is unchanged: the helper still rolls with the sheet's modifiers.

**Not run in Foundry.** The relay itself (`rollSaveFor`) was seen working from a player's screen on 8 December 2026, called by Echoes of Steel 0.15.2 directly. The helper calling it, the eight older automations through it, and the new wording have not been seen on screen. The `game.combat` finding was checked live with one cloned creature, on 3.721.28.
