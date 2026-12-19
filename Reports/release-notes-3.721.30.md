# TRG Prime 3.721.30 — 8 December 2026

Two openings for Echoes of Steel Block 11 (Chapter 8, Magic Items), approved by Graham on 8 December 2026. Contains 3.721.29. Nothing a core rune or a core shield does is changed.

## A rune may raise its own item's DR (R-0085)

A rune a sourcebook registers could add to the wearer's pooled figures, but not to the DR of the armour or shield it is inscribed on. That figure is the one that scales with BDB, follows the armour's coverage, and is what Shield Block stops.

A registered rune may now declare `itemDR`: a number, one per tier, or `{ amount, categories }` where a tier is limited to some categories of item ("inscribed onto medium or heavy armour"). The figure joins the item's printed DR in the two places the core works an item's DR out.

A shield that prints no DR gains one from such a rune, and may then Shield Block.

## A shield may be thrown (R-0086)

A registered rune may declare `thrownBash: { range, returns }`. When the equipped shield carries it, Shield Bash asks **melee or thrown** before anything is spent.

A thrown bash:
- uses the shield's own bash damage and Fumble DC;
- is met at range increments of the declared range (no penalty in the first, −4 for each beyond, refused beyond the sixth) in place of reach;
- provokes as a ranged attack made in an enemy's reach does;
- on a fumble, rolls on the thrown weapons' table;
- costs the shield's DB until the start of the next turn, as any Shield Bash does.

The card says the shield returns to hand at the end of the turn, and falls in the thrower's space if their hands are full. Nothing is moved on the sheet for that.

## Testing

`verify-fixes-3721-30` (21 checks) and `mutate-fixes-3721-30` (33 mutations, all caught). All 448 verify files pass. All 153 mutation files pass, `mutate-checks-read-source` among them.

The first cut of this version failed three of those verify files, and was corrected in a follow-up commit, not by loosening a pin:

- `verify-lunge-actions-3705` reads the reach gate's own line in `resolveAction`. The first cut added a term to that line. A thrown bash now sets `reachExempt` on the line before it, and the gate's line is as it was.
- `verify-rules-have-callers` found `shieldBashFumbleTable` exported with no caller outside its file. It is no longer exported.
- `verify-checks-can-fail` refuses to run while `verify-rules-have-callers` fails; it passes now.

Most of the mutation files ran against the first cut and the rest against the follow-up. The files that name what the follow-up changed (`mutate-lunge-actions-3705`, `mutate-fixes-3721-30`) were run again against it, with the three verify files above.

**Run in Foundry on 8 December 2026**, in the Test world with Echoes of Steel 0.16.0 and 0.16.1, approved by Graham. Seen: Stoneguard I raised Leather's DR from 1 to 2; Blocking II raised a Tower Shield's from 2 to 4; with Ricochet on the shield, Shield Bash asked melee or thrown, and thrown at 30 feet the roll carried "Range (30 ft, increment 20 ft) −4", the card said the shield returns, and the attack counted as ranged for attacks of opportunity. Not seen: a thrown bash's fumble on the thrown table; `itemDR` by armour category in play (Stoneguard II and III); a shield that prints no DR.
