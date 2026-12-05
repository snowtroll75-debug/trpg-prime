# TRG Prime 3.721.18 and 3.721.19: live testing report

5 December 2026. Test world (Echoes of Steel 0.10.1 active). 3.721.18 installed over 3.721.17 (installed copy checked first), then 3.721.19 over it. Own scene "ZZ GM Test", a level-13 Fighter "ZZ GM Mover" owned by PC Tester and a "ZZ GM Other", in combat on the Mover's turn; all deleted afterwards. ZZ SW Sweep active again, clock 122 s, chat 3,240 messages, paused; nothing on a ZZ SW creature. Moves were made through Foundry's own `move` with `method: "dragging"` from the user's client (the path a mouse drag takes; a synthetic mouse drag does not reach Foundry in this pane).

| Case | User | Result |
|---|---|---|
| T0 a drag no rule refuses, on the creature's turn | GM | Pass (3.721.18 and 3.721.19): no question; Stride charged as before |
| T1 Immobilised | GM | Pass: asked "ZZ GM Mover is Immobilised and cannot move."; Cancel left it; Move anyway placed it, AP unchanged, no chat, no reaction |
| T2 too little AP | GM | Pass: asked "would need 1 more AP … but has 0"; Move anyway placed it at 0 AP |
| T3 Ironwall Stance (the case that started it) | GM | Pass: asked "Ironwall Stance forbids it"; Move anyway placed it, AP unchanged |
| T4 page 198's space rule | GM | Pass: asked "you cannot end your turn in a space another creature occupies"; Cancel left it |
| T5 stasis, 3.721.18 | GM | **Failed**: warned instead of asking (the drag's method was not where it was read), and the refused move was charged 1 AP (stasis refused after the Stride was charged) → R-0072 |
| T5 stasis, 3.721.19 | GM | Pass: asked "is in stasis and cannot be moved"; Cancel cost nothing (AP and the Stride record unchanged); Move anyway placed it, AP unchanged |
| Stasis, Immobilised | Player (PC Tester) | Pass: refused with the usual warning, no question, AP and the Stride record unchanged |

No error from the system in the console.
