# TRG Prime 3.721.4: Release changes a weapon's grip

30 November 2026. Branch `fix/release-change-grip`, on top of 3.721.3.

- **Install over 3.721.3.** No migration: the world is not asked to migrate.
- **Companion modules:** none needs an update. Echoes of Steel 0.2.0 and later will use the new register below.

## Fixed: "Change Grip" on Release changed nothing

- **Asked by Graham, 30 November 2026:** "check the change grip from core. This should enable a weapon to be changed from one-handed to two handed (for a weapon with the hand and a half trait). Is this actually working."
- **It was not.** Release's dialog had a button, "Release Hold / Change Grip Only". It posted a card and left the weapon as it was.
- **What it cost:** the only way to change a Hand & a Half weapon's grip was to unequip it and equip it again. In a fight that is two Interacts (2 AP, each provoking) for something the rule makes free.
- **Why:** the grip moved onto the weapon some time ago (it is asked once, when the weapon is equipped). Release was never taught to write it.
- **Now:** Release lists each Hand & a Half weapon you hold, with the grip it would move to, for example "Bastard Sword: one-handed → two-handed". Choose one and press **Change Grip**.
  - The weapon's grip is changed. Its damage die and Strength multiple follow on the next attack, as they do after equipping.
  - The card says which grip the weapon is now held in.
  - **Two hands must be free for it.** With a shield or torch in the other hand the change to two-handed is refused, and the card says why. Nothing is changed.
  - Release is still free and still does not provoke.
- **Unchanged:** dropping an item, and "Release Hold Only" (the old button, renamed, since it no longer claims to change grip).
- **The equip prompt** now says "To change grip later, use Release (a free action)" where it said to re-equip.

## New for sourcebooks: a module can take the change of grip over

- **Why:** Echoes of Steel prints its own Change Grip action (free once a round, 1 AP after). Graham ruled on 30 November 2026 that it "should replace core when installed".
- **`registerGripChangeRule(key, { label })`:** once a module registers one, Release stops offering the grip rows and names the module's action in their place.
- **Two helpers** for the module's action: `changeWeaponGrip(actor, item)` (the same write, with the same hand check) and `gripChangeCandidates(actor)`.
- **With no such module active** the core behaves as described above.

## Testing

- `verify-fixes-3721-4`: 39 checks. `mutate-fixes-3721-4`: 40 mutations, all caught.
- 421 of the 422 per-rule verify files passed. The one that did not, `verify-checks-read-source`, ran past its time limit and was not completed; earlier repairs record it as not run for the same reason.
- 23 mutate files passed: the 14 that touch the held-item code, the basic actions, the release links or 3.721.0 to 3.721.3, and 9 of the 147 that touch the action workflow. The other 138 were not run (the full set takes over an hour).
- **Not run:** `verify-checks-can-fail`, the mutate files that touch none of the changed files, and the companion modules' own suites.
- **Reproduced before the fix, in the Test world on 3.721.3:** a Bastard Sword at Strength 4 dealt 1d8+4 one-handed; Release's button left it one-handed; re-equipping two-handed gave 1d10+6.
- **Not yet tested live.** The fix has not been installed anywhere.

## Files

- New: `module/combat/grip-change.mjs`, `tools/verify-fixes-3721-4.mjs`, `tools/mutate-fixes-3721-4.mjs`.
- Changed: `module/combat/action-workflow.mjs`, `module/held-items-workflow.mjs`, `module/data/basic-actions.mjs`, `module/module-api.mjs`, `module/module-api-workflow.mjs`, `module/feats-workflow.mjs`, `system.json`, `package.json`, and the version strings in the older harness files.
