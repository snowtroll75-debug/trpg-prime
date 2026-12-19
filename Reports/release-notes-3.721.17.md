# TRG Prime 3.721.17 — 5 December 2026

A repair to 3.721.16, found in its live test with Echoes of Steel 0.10.0 (R-0070). Contains 3.721.16.

## The declared mounted pool above a creature's AP maximum (D51)

Ride Like the Wind declares a shared pool of 4 AP for a rider and mount, neither spending more than 3. Live, with a rider and a mount of 3 AP each, the turn start announced the pool of 4, but each actor's preparation clamped its AP back to its maximum of 3: both sheets read 3, and the rider's three points emptied the pool.

`syncSharedAP` now records on each half, with the value and only when a declared pool is applied at the turn start, how far the pool stands above that half's maximum (`flags.trg-prime.mountedApAllowance = { combatId, round, value }`). The actor's clamp allows it for that combat and round, beside Time Stop's `apOverflow` and the turn's granted AP.

Files: `module/combat/mounted-ap.mjs`, `module/combat/mounted-workflow.mjs`, `module/documents/actor.mjs`.

## Testing

- `tools/verify-fixes-3721-17.mjs`: 9 checks, including the clamp itself (a 4 over a maximum of 3 stands with the allowance and is clamped to 3 without it).
- `tools/mutate-fixes-3721-17.mjs`: 13 mutations, every one caught.
- The battery passes (433).
- Live, 5 December 2026, with Echoes of Steel 0.10.1: the pool of 4 on both sheets; the rider refused a fourth point naming Ride Like the Wind; the mount spent it; then refused. See `live-testing-report-3.721.16.md`.

Nothing changes without a declared pool. No migration.
