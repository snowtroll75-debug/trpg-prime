# TRG Prime 3.721.46 — the Dreamscape seams

12 December 2026. Branch `fix/dreamscape-seams` from `main` 789c36b0 (3.721.45). R-0107. No migration, no pack change.

The core changes Dreams & Shadows Block 2a (Chapter 7, Dreamscapes) needs, as Graham ruled on 12 December 2026. Nothing changes at a table without Dreams & Shadows.

## Damage, healing and death for a module's token

- **`registerDamageRoute(key, { claims, damage, heal, death })`.** A creature in a Dreamscape has a dream form: a linked token of the same character, with Dream HP of its own. A blow to it must not touch the body, so the core asks a module's route:
  - **damage:** after a declared reduction (Arcane Brace) and **before temporary HP**, so the dream form's Dream Temporary HP absorb first and the body's are untouched. A claimed blow skips temporary HP, Sacrificing Shield, damage shares, Dying and Massive Damage;
  - **healing:** in `healActor` (spells, the GM relay) and Medicine's healing;
  - **a Death or Fatal critical:** before the target is zeroed and its save rolled ("If an effect would kill the dream form outright, it is instead reduced to 0 Dream HP and suffers Dream Defeat").
- **The token hit** is worked out on the client applying the blow: the targeted token, otherwise the creature's token on the scene being viewed. It crosses the GM relay as plain data, because the GM may be viewing another scene.

## Item use refused

- **`registerItemUseRefusal(key, refuse)`:** asked before a consumable is used, an item is activated (charged and wondrous items) or goods are used, before anything is spent. Dreams & Shadows uses it for "a dream form cannot use consumables, charged items or limited-use activations".

## Actions where they can be taken

- **`shownWhen(actor)`** on a registered basic or skill action: off the Actions tab and the skill chooser while it answers false. Test the Dream, Shape the Dream and the rest appear only in a Dreamscape.

## No rest benefit

- An effect with **`flags["trg-prime"].restDenied`** makes the creature's next rest recover nothing; the rest card says why, the table's clock still moves, and the effect is spent. Dream Defeat and Nightmare Backlash lay it.

## Verification

- `verify-fixes-3721-46` and `mutate-fixes-3721-46`; the full battery; the module regression.
