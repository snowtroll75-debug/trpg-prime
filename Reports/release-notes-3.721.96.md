# TRG Prime 3.721.96 — the In Sunlight condition is removed once; harness debt cleared (R-0158, R-0159)

23 December 2026. No migration, no compendium changes. Released at Graham's instruction, 23 December 2026 ("Yes please release all").

- **The In Sunlight condition is removed once.** When a creature loses its Sunlight ability, the core removes its In Sunlight condition. A template coming off (Fiends & Fables' Vampire) deletes its items together; each deletion ran the removal, and each read the condition before the first had deleted it. Seventeen of them then logged "In Sunlight remove failed ... does not exist". One removal now runs at a time for an actor, as adding the condition has since 3.721.81.
- **Who sees a difference:** a Gamesmaster with the console open. The creature ended up correct before and does now.
- **Harness (no effect in play):** sixteen mutation files named source text that later releases had changed; they are re-anchored to the same defects. Three checks the re-anchoring showed to be weak are tightened. `verify-checks-read-source` declares four absence-only pairs. Detail in the repair log, R-0158.

## Checks

- `verify:names`, `verify:callers` and `verify:self` pass.
- All 511 per-rule verify files pass on this version, `verify-checks-read-source` included (11 minutes).
- Mutation files: 107 of 506 run on this version, all pass: every one that carries the version or schema anchor and the three that read the Sunlight workflow. The other 399 passed on 3.721.95 or on the branch this release was built from (R-0158), and a static count of every mutation anchor against the one changed source file, `module/sunlight-workflow.mjs`, shows only the two re-anchored here moved.
- Live, before release, with the changed file installed for the check (Foundry v14 build 367, world "Test"): Vampire applied to and removed from a copy of a player character with no console warning, where there were seventeen; the condition and the Sunlight Weakness ability both gone.
- The schema version stays at 3.721.95: the tools that mutate the schema stamp keep that anchor.
