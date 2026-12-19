# TRG Prime 3.721.21 — 5 December 2026

Two openings from Echoes of Steel 0.11.0's live test, ruled by Graham on 5 December 2026 (R-0074). Contains 3.721.20. With the core alone nothing at the table changes: each is read only from what a module declares.

- **A check reaction asked when the GM sets the DC afterwards.** A check rolled with "Set by the GM" has no degree as it is rolled, so no module was asked about its result. `registerCheckReaction(key, { after, lateDC: true })`: the reaction's `after(ctx)` is also asked once the GM sets the DC on the card, with `ctx.late === true` and `ctx.check === null`.
  - Asked once per card, after the card is redrawn; a corrected DC does not ask again. A card rolled with a DC is not asked again when its DC is changed.
  - Only the answer's `line` is read (posted as a short card). A reroll, a bonus or a miss is not looked for: the roll is already on its card.
  - A reaction without `lateDC` is asked exactly as before.
- **A sustained spell that damage does not interrupt.** `helpers.castInnateOnce(actor, spellData, { uninterrupted: true })` marks the cast (`flags.trg-prime.sustainUninterrupted` on the spell as cast). Its entry among the active spells carries `uninterrupted: true`, and damage to its sustainer asks no Spell Concentration check for it. Everything else about sustaining it is unchanged.

Files: `module/module-api.mjs`, `reactions/reactions.mjs`, `reactions/reactions-workflow.mjs`, `dice/check-card-interactions.mjs`, `magic/active-spells.mjs`, `magic/cast-workflow.mjs`, `magic/sustain-workflow.mjs`, `module-api-workflow.mjs`.

## Not changed

- The `trgPrimeCheckResolved` hook still fires only as a check is rolled with its degree known. A module that listens to it is not told of a DC set afterwards.

## Testing

- `tools/verify-fixes-3721-21.mjs` (16), `tools/mutate-fixes-3721-21.mjs` (41, all caught).
- Every verify file on disk passes (439). The 202 mutation files that name a changed source file were run and all caught; the other 233 were not run again.
- Four pins moved to the changed lines, each with a note: `verify-drive-3622`, `verify-ea-block6d-core` (and its mutation), `verify-live-3612`, `verify-block7-core`.
- Live on 5 December 2026 (Test world, as GM and as the player, with Echoes of Steel 0.11.2): a player's check rolled with "Set by the GM" asked Silent Flow on the player's client once the GM set the DC, and a check rolled with its DC known asked as before; a Demagogue sustaining Inspiring Tale took damage with no Spell Concentration check, while an ordinary innate sustained cast on another character was asked. No defect found. Not run live: a reaction's `line` posted after a late DC (Silent Flow returns none); a spell sustained for another creature and marked uninterrupted.
