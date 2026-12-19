# TRG Prime 3.721.2: doubled aura effects are removed

28 November 2026. Branch `fix/ally-aura-doubles`, on top of 3.721.1. This is the first published release since 3.720.1, so it also carries 3.721.0 and 3.721.1.

- **Install over 3.720.1 or any 3.721 release.** No migration.
- **Inner Tempest:** 1.1.3 is published with this release and needs 3.721.0 or later.
- **Other companion modules:** none needs an update.

## What is in this release

| Release | Change | Notes |
|---|---|---|
| 3.721.0 | Trained fists can deal their Versatile type by default (Inner Tempest's Powerful Fists deal Bludgeoning by default); the Unarmed Strike's damage button asks the same question as the Strike. | `release-notes-3.721.0.md` |
| 3.721.1 | The first batch of items or effects on a newly placed unlinked token is sent one row first, so overlapping ally auras no longer double after a reload. | `release-notes-3.721.1.md` |
| 3.721.2 | Aura effects already doubled are removed. | below |

## New in 3.721.2: the clean-up pass

- **Asked for:** by Graham on 28 November 2026: "Run the clean up pass and then release please".
- **The problem it clears:** in a world played before 3.721.1, a creature placed inside two or more ally auras could be given its aura effects again after each reload (`unlinked-token-batch-create-finding.md`). Such a token holds the same aura effect two or more times.
- **What it does:** each time the ally-aura pass runs, it removes every copy of an aura effect after the first, token by token.
- **When it runs:** as the GM opens a scene, and after a token moves, arrives or leaves, or an aura source changes. Only the acting GM's client writes. Each scene is cleaned when it is next opened.
- **What it leaves alone:** every effect that is not an ally-aura effect, including two effects that merely share a name; an aura's effect on an ally and its mirror on an enemy, which are different effects.
- **Nothing to do by hand.** A pass that finds no doubles writes nothing.

## One case that takes two visits

A token that was given its auras before 3.721.1 and has not changed since still has those copies waiting on the server, where the GM's client cannot see them. They come back at the token's next change, and are removed the next time the pass runs after that: when a token moves, or when the scene is next opened.

## Testing

- `verify-fixes-3721-2`: 15 checks. `mutate-fixes-3721-2`: 19 mutations, all caught.
- All 418 per-rule verify files passed, with `verify-no-undefined-names` and `verify-rules-have-callers`.
- The four other mutate files that touch the ally-aura code passed (`mutate-block5-core` 58, `mutate-ff30-block10` 32, `mutate-ff30-block14` 6, `mutate-ff30-block4` 28), with `mutate-fixes-3721-1` (33), `mutate-fixes-3721-0` (25) and `mutate-release-links` (5).
- Inner Tempest 1.1.3 against this release: every verify file green except `verify-block5` (needs the sourcebook text; not run).
- **Not run:** `verify-checks-read-source`, `verify-checks-can-fail`, the other mutate files, and the Pillars of Faith and Eldritch Arts suites (neither touches the ally-aura pass).
- **In the Test world, before building the release** (the changed pass loaded in the browser only, on 3.721.1; every test actor and token deleted afterwards):
  - An Archangel, a Virtue and a Guardian placed together. The Guardian's two aura effects were copied once (four held) and the Virtue's twice (six held), as a world from before 3.721.1 would hold them. Two unrelated effects of the same name were added to the Guardian.
  - After one pass: each of the three held exactly two aura effects, and the server agreed. The Guardian's two unrelated effects were untouched.
  - A second pass changed nothing.
- **Live verification of the installed release: owed.** Not tested: a token whose copies are still waiting on the server (the two-visit case above), which I could not set up from the installed 3.721.1.
