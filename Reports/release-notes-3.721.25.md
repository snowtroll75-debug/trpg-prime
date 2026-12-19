# TRG Prime 3.721.25 — 6 December 2026

One opening for a module, approved by Graham on 6 December 2026 (R-0078). Contains 3.721.24. With the core alone nothing at the table changes.

## A cast refused for the targets chosen

The live test of Echoes of Steel 0.13.0 found that a module's cast refusal is asked before the cast's own target picker. Armour Lock ("1 creature wearing medium or heavy armour") could check the targets marked when the cast began, but not a target changed in the picker. Asked whether the check should be made again once the targets are settled, Graham: "Yes please".

`registerCastTargetRefusal(key, refuse, moduleId)`: `refuse(ctx)` is awaited once the target set is final and before the warp chooser, the casting check and the PP, with `{ actor, spell, spellData, targets, innate, itemCast, ritual }`. `targets` is the Actors targeted. A reason stops the casting and is shown to the player; nothing is spent.

It is not asked of an area spell (its targets are whatever the template catches), of a spell being stored, or of a drunk potion. `registerCastRefusal` is unchanged and is still asked first.

Files: `module-api.mjs`, `module-api-workflow.mjs`, `magic/cast-hooks.mjs` (`castTargetRefusalFrom`), `magic/cast-workflow.mjs`.

## Testing

- `verify-fixes-3721-25` 18 checks; `mutate-fixes-3721-25` 24 mutations, all caught.
- All 443 verify files pass, none re-seated.
- The 214 mutation files that name a changed file were run in worktrees, among them `mutate-checks-read-source` and `mutate-fixes-3685-3b`: all caught.
- **Run live on 6 December 2026** in the Test world with Echoes of Steel 0.13.2, as GM: Armour Lock begun at an armoured creature and changed to an unarmoured one in the cast's own target picker was refused after the picker ("Armour Lock: B9 Bare is not wearing medium or heavy armour."), with no warp dialog and no PP spent; begun at the unarmoured creature it was refused before the picker, as before; begun and kept at the armoured one it was cast (Slowed 2 on a fumbled save).
