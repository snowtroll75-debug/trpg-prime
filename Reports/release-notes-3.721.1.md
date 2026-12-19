# TRG Prime 3.721.1: the first batch on a newly placed unlinked token

28 November 2026. Branch `fix/unlinked-token-batch-create`, on top of 3.721.0.

- **Install over 3.721.0.** No migration.
- **Companion modules:** none needs an update. Their own batch calls are covered by this release.

## Fixed: doubled aura effects on newly placed creatures

- **Found:** in live testing on 28 November 2026 (`unlinked-token-batch-create-finding.md`), and confirmed in play.
- **What happened:** an Archangel, a Virtue and a Guardian placed together each received their two ally-aura effects. After a reload each token came back without them and was given them again. After the next change to a token (1 point of damage), it held each aura twice. Every further reload added another hidden pair.
- **Why:** Foundry 14.367 does not send back, after a reload, two or more items or effects created in one call on an unlinked token that holds no change of its own. They are stored, and return at the token's next change. Deleting two or more of the creature's own items in one call behaves the same way: after a reload they are back.
- **Now:** such a batch is sent one row first, then the rest together. Graham chose this over fixing the aura pass alone.

## What the guard covers

- **When it acts:** the parent is an unlinked token's actor, its token holds no change of its own (no item, effect, name, value or flag), and the call creates or deletes two or more items or effects.
- **When it does nothing:** a world actor, a linked token, a token that already holds any change, a single row, an update of any size, a compendium. Those calls are passed through untouched.
- **Where it sits:** in the system's Item and ActiveEffect classes, so it covers the core's own batch calls and the companion modules' without changing any of them:
  - the ally-aura pass;
  - ward zones;
  - a spell's granted items, the spellbook, charged weapon forms and a companion's items;
  - a form's granted abilities;
  - several items dropped on a token's sheet at once.
- **Cost:** one extra request, once, on a token's first batch.
- **Hooks:** a module listening for created items or effects sees the same documents in the same order, from two calls instead of one.

## Not covered

- **A batch made on Foundry's base class by name** (`Item.createDocuments([...], {parent})` on the global `Item`). It never reaches the system's class and still fails; seen live. Nothing in the core, Inner Tempest, Pillars of Faith or Eldritch Arts calls it that way. Fiends & Fables, the Codex and Vhalendar were not searched.
- **Tokens already doubled.** A token in a live world that holds an aura twice keeps both. Deleting the token and placing it again clears it. A clean-up pass has not been written.
- **Hidden rows on existing tokens.** A token that took a batch before this release, and has not changed since, still has those rows waiting; they appear at its next change.

## Testing

- `verify-fixes-3721-1`: 32 checks. `mutate-fixes-3721-1`: 33 mutations, all caught.
- All 417 per-rule verify files passed, with `verify-no-undefined-names` and `verify-rules-have-callers` (three helpers declared as kept for the harness, with reasons).
- The 16 other mutate files that touch `documents/item.mjs` or `documents/active-effect.mjs` passed (688 mutations).
- **Companion modules against this release:** Inner Tempest 1.1.3, every verify file green except `verify-block5` (needs the sourcebook text; not run). Pillars of Faith 0.12.6: 9,655 checks across 11 files; the only failures are the module's own version line in nine of them (its harness still expects 0.12.5), which this release does not touch. Eldritch Arts: not run, its harness is not in its GitHub repository.
- **Not run:** `verify-checks-read-source`, `verify-checks-can-fail`, and the mutate files that do not touch the two document classes.
- **In the Test world, before building the release** (the guard's own source loaded in the browser only, on 3.721.0; every test actor and token deleted afterwards):
  - Newly placed unlinked token, two items in one call: sent as one and one; the server held both.
  - Three items: one, then two; the server held all three.
  - Two effects: the server held both.
  - Two of the creature's own items deleted: sent as one and one; the server held both removals.
  - A token that already had a name of its own, a world actor, and a single row: one call each, as before.
  - The three angels again: each token's two aura effects were on the server at once. After a reload each had exactly two; after 1 point of damage to the Guardian, still two.
- **Live verification: passed,** 28 November 2026 (`live-testing-report-3.721.1.md`): the reproduction cases and the three angels on the installed release, through reloads, with Change Shape and a critical hit on a newly placed unlinked creature. No defect.
