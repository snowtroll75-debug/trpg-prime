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

TESTING_PLACEHOLDER
