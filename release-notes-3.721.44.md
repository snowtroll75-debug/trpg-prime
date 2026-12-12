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
| Aim | Works; requirement now checked | Aim stacks and Flat-Footed applied |
| Attack of Opportunity | Works | Strike made, reaction spent |
| Avert Gaze | Works | Effect applied |
| Charge | Works | Arms the move; the Strike is offered on arrival |
| Coup de Grace | **Fixed** (ruling) | Did not check that the target was helpless, and rolled and applied no damage. Now the weapon's Strike at an unmodified 20; see below |
| Crawl | Works; requirement now checked | Arms the move |
| Delay | Works | Leaves and returns to the initiative order |
| Disarm Attack | Works (check); requirement now checked | The outcome is described; the item is not unequipped automatically |
| Double Slice | **Fixed** | Spent its 3 AP before checking for two weapons. Now refuses first |
| Drop Prone, Stand | Work | Prone applied and removed |
| Escape | Works; requirement now checked | Asks how; the GM sets the DC |
| Fight Defensively | Works | Effect applied; the attack is made with the weapon's button |
| Flowing Movement | Works | Check rolled; the GM sets the DC |
| Full Defence | Works | +4 dodge applied |
| Grapple Attack | Works; requirement now checked | Grabbed applied |
| Interact | Works | Provokes where it should |
| Prepare | Works | Reaction chosen and prepared |
| Ready | Works | Action and trigger recorded, 2 AP |
| Release | Works | Drops (unequips) the chosen item |
| Reposition, Step, Stride | Work | Arm or confirm the move; a Stride click and its drag are charged once |
| Shield Block | Works | DR applied to the damage entered, reaction spent |
| Shield Bash | **Fixed** (ruling) | The damage was shown on the card and not applied to the target. Now applied; see below |
| Shove Attack | Works (check) | The push on a success is moved by hand |
| Strike | Works | Full weapon pipeline |
| Improvised Attack | Works | Refuses with a notice when nothing improvisable is held |
| Take Cover | Works | Cover level chosen, effect applied |
| Trip Attack | **Fixed** (ruling) | Prone applied; a Critical's "Tiny Unarmed attack" damage was not rolled. Now rolled and applied |

## Graham's rulings on the audit (12 December 2026)

"Fix shield bash, coup de grace, trip damage. Please enforce requirement lines for aim, crawl, Grapple/Trip/Disarm & escape. Leave the push on shove as manual."

### Shield Bash applies its damage

- On a hit, the rolled damage is applied to the target through its DR (armour and natural, scaled by type), resistances, weaknesses and immunities, then its hit points, Massive Damage and Dying, as any blow's. For a player who does not own the target, the GM's client applies it.
- When the bash has a choice of type (Spikes, or a Versatile shield), the attacker picks it first.
- The card shows what was taken and the HP left. With no target, it shows the roll, as before.

### Coup de Grace is the weapon's Strike at an unmodified 20

- **The target must be helpless.** The rulebook never lists what helpless is. **Reading:** a creature that can neither act nor defend: **Unconscious, Paralyzed, Petrified or Dying**. Any other target is refused, with the reason, before the AP is spent.
- **The weapon** is chosen before the AP (asked only when more than one melee weapon is equipped). With none equipped, the action is refused.
- **The Strike** is the weapon's own, with its d20 preset to an unmodified 20: it hits, its critical is read at the AV that 20 gives against this target, its damage is rolled and applied through DR and defences, and its critical injury is rolled. Coup de Grace's 3 AP pays for it.
- **The save** follows the Strike's outcome. A creature immune to critical hits forces no save (the card says so), a creature the blow killed makes none, and any other makes the attacker's level-based Fortitude save or dies.
- The GM is no longer asked whether the target is immune or whether it survived.

### A Critical Trip deals damage

- "The target falls and lands prone, taking the result of the attack as a Tiny Unarmed attack." **Reading:** the core Unarmed Strike (1d4 subdual, at Medium) stepped to Tiny on the Creature Codex's size ladder, **1d2 subdual**, with no ability modifier, since the fall does the hurting. Rolled and applied through the target's DR and defences on a Critical or Heroic Trip.

### The Requirements lines are checked

Each is refused, with the reason, before any AP is spent:

| Action | Requirement | Reading |
|---|---|---|
| Aim | "You are wielding a missile weapon and can see a target." | An equipped missile weapon (bow, crossbow, sling, firearm); a thrown weapon is not one. "Can see a target" is left to the table. |
| Crawl | "You are prone and your Speed is at least 10 feet." | Both checked. |
| Grapple | "At least one free hand or have your target grappled or immobilised." | A free hand, or the targeted creature Grabbed or Immobilised, or a held weapon with the Grapple trait. |
| Trip, Disarm | "At least one hand free." | A free hand, or a held weapon with the action's own trait (Trip, Disarm), which is the hand making the attempt, as 3.705.0 reads it for reach. |
| Escape | Breaks Grabbed and Immobilised. | Refused when the character is neither. |

Shove's push stays manual.

Not changed: Disarm still describes the dropped item rather than unequipping it.

## Files

- `module/sheets/combat-matrix-view.mjs` (new): the effects line and the roll-only line, pure.
- `module/sheets/hidden-actions.mjs` (new): the hidden-actions flag, pure.
- `module/sheets/actor-sheet.mjs`: the table's context, Current Stance, Leave, Choose actions.
- `templates/actor/actor-sheet.hbs`, `styles/trg-prime.css`.
- `module/effect-grouping.mjs`: a stance is temporary, and deletable without the warning.
- `module/feats-workflow.mjs`: the stance card points to Leave.
- `module/combat/action-workflow.mjs`: Double Slice checks its two weapons before spending.
- `module/combat/action-requirements.mjs` (new): the Requirements lines, pure.
- `module/combat/action-damage.mjs` (new): an action's damage applied through the target's DR and defences.
- `module/combat/trip-fall.mjs` (new): a Critical Trip's Tiny Unarmed damage, pure.
- `module/combat/coup-de-grace.mjs`: helpless, the preset 20, what follows the Strike. The old hit-line helpers are removed.
- `module/combat/charge-workflow.mjs`: the weapon picker is exported, with a title.
- `tools/verify-fixes-3721-44.mjs`, `tools/mutate-fixes-3721-44.mjs` (new). `verify-live-findings-3705-2` re-pinned: Coup de Grace no longer prints a hit line of its own.
