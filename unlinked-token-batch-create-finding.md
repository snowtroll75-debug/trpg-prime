# Finding: a batch of items or effects on a fresh unlinked token is not sent back after a reload

28 November 2026. Found while live-testing Inner Tempest 1.1.3 and traced in Graham's "Test" world (Foundry 14.367, TRG Prime 3.721.0), as Testing Dude (GM). Every test actor and token was deleted afterwards.

## Summary

- It has nothing to do with Powerful Fists or the start-up correction. It reproduces with plain gear items and with nothing of Inner Tempest involved.
- **Trigger:** two or more items, or two or more effects, created in one call on an unlinked token that has no changes of its own yet.
- **Effect:** the client that made them shows them, but the server then reports the token as having no changes of its own at all. After a reload the token shows none of them.
- **Nothing is lost.** The next change of any kind to that token's actor brings them all back.
- **Where it comes from:** no TRG Prime or module code wrote to the token during the call, so I believe this is Foundry's own handling. I could not read Foundry's server code to confirm it.
- **Confirmed in play:** overlapping ally auras on newly placed unlinked creatures end up doubled after a reload. See "Confirmed in play".

## What I ran

Each case used a new NPC and a new unlinked token. "Server" is a fresh read of the scene from the server straight after the call.

| Case | What was created | Server afterwards |
|---|---|---|
| One item | 1 gear item | the item |
| Two items, two calls | 1 gear item, then 1 more | both items |
| Two items, one call | 2 gear items | no changes at all for the token |
| Three items, one call | 3 gear items | no changes at all |
| Two effects, one call | 2 effects | no changes at all |
| Token already changed (one item first) | then 2 gear items in one call | all three items |
| Token already changed (own name first) | then 2 gear items in one call | both items |
| Linked actor | 2 gear items in one call | both items |

Recovery, on the "two items, one call" token:
- Server before: no changes at all.
- After renaming the token's actor: both items are back, with the name.
- After adding one more item: all three.

While the token was in that state, these hooks did not fire: `preUpdateToken`, `updateToken`, `updateScene`, or any ActorDelta create, update or delete. Only `createItem` fired, once per item.

## Why it looked unexplained in the 1.1.3 test

My test put an old Powerful Fists and an old Brawler on a fresh unlinked token in one call. After each reload the token read as empty. Later I renamed the token's actor for another check, and on the next reload all the copies were there, and had been corrected by the start-up pass.

## Confirmed in play (28 November 2026, later the same day)

The exposure is real. The system reaches it by itself, with no script of mine in the action.

**The precondition, stated more exactly.** A newly placed unlinked token has no stored changes on the server at all. A single item or effect created on it brings them into being; a batch of two or more does not.

**The case that fails: overlapping ally auras.** Three Fiends & Fables creatures were imported from the compendium unchanged and placed next to each other as unlinked tokens, as a GM would: an Archangel, a Virtue and a Guardian. Each stands in the other two's ally auras.
1. **On placing them,** the core's ally-aura pass gave each token its two aura effects in one call. The GM's client showed them. The server reported no stored changes for any of the three.
2. **After a reload,** the three tokens came back with no aura effects, and the pass created the two again on each. The server still reported nothing.
3. **After 1 point of damage to the Guardian,** the server returned four aura effects on it: Archangel Aura twice and Inspiring Aura twice.
4. **After another reload,** the Guardian showed all four. The pass did not remove the extra pair.
- Each reload before the next change to a token adds one more hidden pair.
- I did not check whether the doubled effects change any number. Inspiring Aura is a +1 status bonus to attack, and status bonuses do not stack, so I expect not for these three; an untyped aura bonus would stack.

**A case that looks the same and is safe: Change Shape.** A Huanling (unlinked, newly placed) used Huanling Shifting to take Tiger form. The form's two granted abilities were created in one call, as the first change to the token, but the form then writes its effect and its Strikes straight after. The server held everything, and after a reload the form, both abilities, the Large size and the hit points were all there.

**So the rule is:** a batch is only a problem when it is the first change to a newly placed unlinked token and nothing else is written to that token before the next reload.

**Where else the code batches.** Read from the source, not run:
- Core: ward zones (a token inside two ward regions at once), a spell's granted items, the spellbook, charged weapon forms, a companion's items, and undoing a modifier transaction. Conditions, critical injuries and ordinary spell effects are created one at a time and are not affected.
- Inner Tempest: Dragon Companion items and two archetype grants. Pillars of Faith: a class grant and item lights.
- Fiends & Fables, the Codex and Vhalendar were not read.

## Decision

Graham chose the one guard in the core ("Your recommendation please", 28 November 2026). Built as TRG Prime 3.721.1 (R-0054): see `release-notes-3.721.1.md`.

Two more things were learned while building it:
- **Batch deletes fail the same way.** Two of the creature's own items deleted in one call on a newly placed unlinked token are back after a reload. The guard covers deletes too. Batch updates were tested and are safe.
- **A batch made on Foundry's base class by name** (`Item.createDocuments` on the global `Item`) does not reach the system's class and is not covered. Nothing in the core or the three modules read calls it that way.

Still open: reporting it to Foundry, and repairing tokens that already hold doubled aura effects.
