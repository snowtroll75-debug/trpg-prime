# TRG Prime 3.721.44 — the sheet's to-do of 12 December 2026

12 December 2026. Branch `fix/sheet-todo-2026-12-12` from `main` 6e2aeb2d (3.721.43). R-0105. No migration. No pack change. Template and style changes on the character sheet.

Graham's list: "Attack & Defence Table …", "Actions Table …", "Defensive Stance and Offensive Stance from Echoes of Steel have no way of being turned off", "Can other Stances be ended in any way?", "Basic Actions from the core rulebook – do they all work?"

## 1. The Attack & Defence table names what the effects add

- Under the Attack Bonus and Defence Bonus rows, a line **from effects** shows every effect's bonus in the column of its type: Class, Item, Status, Circ. Any other type (dodge, untyped, racial, magic…) is shown under Other.
- Hover a figure to see each source and its type. Full Defence shows "+4 dodge" under Other; Echoes of Steel's Defensive Stance shows "+1" under Circ.
- A bonus the stacking rules set aside (two circumstance bonuses, say) is shown struck through as "not counted".
- The Total figures now carry their full breakdown as a tooltip.
- Bonuses that are added only when an attack is rolled, and so are in no total, are named under the table: "Also added when you roll an attack: Offensive Stance +1 circumstance".
- The inputs are unchanged; the line reads the same breakdown the totals are summed from.

## 2. Choose which Basic Actions a sheet shows

- **Choose actions** on the Basic Actions heading turns each action into a show/hide toggle. **Done** returns to the usual buttons.
- The choice is saved on the character (`flags["trg-prime"].hiddenActions`), so each character keeps its own list. The heading says how many are hidden.
- A hidden action still works wherever else it is offered (a card, a reaction prompt, a module's own button).

## 3 and 4. Leaving a stance

- **The cause:** a stance's effect also records the feat or ability it came from, and that alone filed it among the collapsed **Permanent** effects, with a "may not come back" warning on its bin.
- **Now:** a stance is listed among the **Temporary** effects and can be deleted there without the warning.
- **Current Stance**, at the top of the Actions tab, lists each stance that is up with a **Leave** button. Leaving costs no AP and posts a line to chat.
- This covers every stance: the core's feat stances, Shadow Stance, and the module stances (Inner Tempest's stances and Combat Forms, Echoes of Steel's Defensive, Offensive and archetype stances, Eldritch Arts' Shadow Stance), since they are all entered the same way.
- Full Defence and Fight Defensively are not stances; they still end at the start of your next turn.

## 5. The Basic Actions audit

All 32 core Basic Actions were run live in the Test world, in combat, as the GM, on ZZ SW Crusader (Short Sword, Heavy Steel Shield) against ZZ SW Foe Near, with the d20 fixed.

| Action | Result | Notes |
|---|---|---|
| Aid Defensive, Aid Offensive | Works | Attack check, ally chosen, the bonus applied to the ally against that target |
| Aim | Works | Aim stacks and Flat-Footed applied. Its "wielding a missile weapon" requirement is not checked |
| Attack of Opportunity | Works | Strike made, reaction spent |
| Avert Gaze | Works | Effect applied |
| Charge | Works | Arms the move; the Strike is offered on arrival |
| Coup de Grace | **Gap** | Does not check that the target is helpless. Asks whether it is immune to criticals and whether it survived, and rolls the Fortitude save, but rolls and applies no damage |
| Crawl | Works | Arms the move. "You are prone" is not checked |
| Delay | Works | Leaves and returns to the initiative order |
| Disarm Attack | Works (check) | The outcome is described; the item is not unequipped automatically |
| Double Slice | **Fixed** | Spent its 3 AP before checking for two weapons. Now refuses first |
| Drop Prone, Stand | Work | Prone applied and removed |
| Escape | Works | Asks how; the GM sets the DC. Runs with nothing to escape from |
| Fight Defensively | Works | Effect applied; the attack is made with the weapon's button |
| Flowing Movement | Works | Check rolled; the GM sets the DC |
| Full Defence | Works | +4 dodge applied |
| Grapple Attack | Works | Grabbed applied. "A free hand" is not checked |
| Interact | Works | Provokes where it should |
| Prepare | Works | Reaction chosen and prepared |
| Ready | Works | Action and trigger recorded, 2 AP |
| Release | Works | Drops (unequips) the chosen item |
| Reposition, Step, Stride | Work | Arm or confirm the move; a Stride click and its drag are charged once |
| Shield Block | Works | DR applied to the damage entered, reaction spent |
| Shield Bash | **Gap** | The check and the damage roll work, but the damage is shown on the card and not applied to the target |
| Shove Attack | Works (check) | The push on a success is moved by hand |
| Strike | Works | Full weapon pipeline |
| Improvised Attack | Works | Refuses with a notice when nothing improvisable is held |
| Take Cover | Works | Cover level chosen, effect applied |
| Trip Attack | Works | Prone applied. A Critical's "Tiny Unarmed attack" damage is not rolled |

The gaps marked above, and the unchecked "Requirements" lines, change how a rule is automated, so they are listed for Graham's decision rather than changed here.

## Files

- `module/sheets/combat-matrix-view.mjs` (new): the effects line and the roll-only line, pure.
- `module/sheets/hidden-actions.mjs` (new): the hidden-actions flag, pure.
- `module/sheets/actor-sheet.mjs`: the table's context, Current Stance, Leave, Choose actions.
- `templates/actor/actor-sheet.hbs`, `styles/trg-prime.css`.
- `module/effect-grouping.mjs`: a stance is temporary, and deletable without the warning.
- `module/feats-workflow.mjs`: the stance card points to Leave.
- `module/combat/action-workflow.mjs`: Double Slice checks its two weapons before spending.
- `tools/verify-fixes-3721-44.mjs`, `tools/mutate-fixes-3721-44.mjs` (new).
