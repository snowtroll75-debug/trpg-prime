# TRG Prime 3.721.16: eleven openings for Echoes of Steel's archetype feats

4 December 2026. Branch `fix/echoes-block7b-seams`, on top of 3.721.15 (`fix/echoes-block7-d50`). R-0069.

- **Install over 3.721.15.** No migration, no pack change.
- **Nothing changes at the table with the core alone.** Every opening is read only from a declaration or an answer a module gives; no core item declares one. Echoes of Steel 0.10.0 uses all eleven.
- **Companion modules:** none needs an update.

## New for sourcebooks

Asked for by Graham on 4 December 2026, for Echoes of Steel's Block 7b (the feats of the Aegis, Armour Master, Cavalier, Vanguard and Archer archetypes): "Go ahead" (D51 to D58), "Core change" (D59), "Yes to both" (D60, D61).

### D51 A declared mounted AP pool (Ride Like the Wind)

- **Why:** "You and your mount may use 4 AP during the round but either one of you may use no more than 3 AP." Page 200's pool is the lower of the two.
- **How:** `flags.trg-prime.mountedActionPoints = { pool, perCreature, label }` on the rider or the mount. At the start of the pair's turn the shared pool is `pool`; the AP gate refuses a spend past a half's `perCreature` share, naming the label; each half's spending is kept (`mountedApSpent`), and a refund gives it back. Mounting mid-turn still shares what the two have left.
- **Limits:** a dragged move spends from the pool without its share being asked first (the drag is charged after the move is accepted).

### D52 The armour's amendment, lowered (Hardened by Experience)

- **How:** `flags.trg-prime.armourAmendment = { reduction: 0.25, label }`: the worn armour's damage for reducing a critical is lowered by the fraction (the damage kept rounded down), and the card says so. The mage-armour and bracers pool is untouched.

### D53 A declared rise of the shield's DB and DR (Bulwark Stance)

- **Why:** "Your Shield DB increases by +1. Your Shield DR increases by +1" (Graham: "CR should be DR").
- **How:** `flags.trg-prime.shieldBonus = { db, dr, label }`. `db` joins each shield's own DB bonus where Shield Focus and Shield Ally do, so it is lost with the shield's bonus (Flat-Footed, a Shield Bash, a Shield Block). `dr` joins the base DR of a shield that has one, for a Shield Block, before BDB scales it.

### D54 Actions a declaration forbids (Ironwall Stance, Valor Stance)

- **How:** `flags.trg-prime.forbiddenActions = { actions: ["stride", "tumble"], label }`: the named action keys are refused before anything is spent ("Ironwall Stance forbids it"), and a dragged move with nothing armed (a Stride) or with a forbidden movement armed is refused.

### D55 Critical Resistance against one kind of attack (Iron Crossguard)

- **Why:** "while using Full Defence with a two-handed melee weapon, you gain CR 1 against melee attacks." CR is read where a Strike's outcome is decided, before any critical reaction is asked.
- **How:** `flags.trg-prime.criticalResistanceAgainst = { value, attackModes: ["melee"], label }` on the defender: added there against Strikes of the named mode ("melee" or "ranged"; any when none is named). One per label.

### D56 Defence rows by melee or ranged (Evasive Layering)

- **How:** a `defenceDC` row may name `when.attackModes: ["ranged"]` or `["melee"]`; the Strike tells `defenceDCBonus` its mode. Such a row is scoped by it. `when.anyAttacker: true` lets a row be scoped by its attack kind alone ("+1 item DB against spell attacks").

### D57 A one-attack effect for a melee Strike (Ironwall Stance)

- **How:** `flags.trg-prime.oneAttack = { against: "melee" }`: spent by a melee weapon Strike only. The Strike's event carries `melee`, and the GM relay passes it. Ironwall's "+2 base DR against the first melee attack made against you each round" is such an effect, laid again each round by the module.

### D58 One named creature, moving away (Knight's Challenge)

- **How:** D41's `opportunityOnMovement` may add `targetUuids: [uuid]` and `awayOnly: true`: offered only for a move by one of those creatures, and only one that ends farther from the bearer than it began, provoking or not. `movementEndsFarther`.

### D59 Shield Block for an ally (Shielded Interpose)

- **How:** an effect on the blocker declaring `flags.trg-prime.shieldBlockFor = { allyUuid, allyName, label }` makes the next Shield Block the ally's: the dialog asks for the damage the ally took, the card says the ally and the shield take what is left, no second reaction is spent (it is part of the reaction that laid the effect), and the effect is spent by the block.

### D60 A declared ability for a ranged weapon group (Strongbow)

- **How:** `flags.trg-prime.rangedAbility = { label, attack: ["strength"], groups: ["bow"], notTraits: ["mechanical"] }`: for a ranged Strike with a weapon of a named group and none of the excluded traits, the better of Dexterity and the declared abilities, on the attack roll. Strongbow's "longbows and shortbows (not crossbows)" is the Bow group without the Mechanical trait.

### D61 A hit moved onto another creature (Legendary Defender)

- **Why:** "An ally within range of your base movement feet takes a critical hit. You move adjacent to your ally, and the attack is then resolved against you instead of them."
- **How:** a check reaction's `{ miss: true }` answer to an attack may carry `redirect: tokenUuid`. The hit misses the creature struck; at the end of the Strike the same roll (its dice, at the same multiple attack penalty, already paid) is resolved against the named creature, whose own DB and Critical Resistance decide the hit and the severity. No reaction is asked of the moved roll. A check reaction's `after` context now carries `critical` (the severity, or null).
- **Limits:** the moved Strike carries the original's attack options; the reaction that moves it decides who and moves the token itself.

## Testing

- `verify-fixes-3721-16`: 36 checks. `mutate-fixes-3721-16`: 50 mutations, all caught.
- The per-rule battery: 432 verify files pass; none fails (run in a separate worktree).
- Pinned text: the version pin moved to 3.721.16 (91 tool files). Pins on changed lines re-anchored, each with a note: `verify-block2-core` A6, `verify-block9b-core` H21 (two), `verify-ea-block6d-core` D6b, `verify-opposed-aura` E1, `verify-stance-declarations` F2, `verify-chapter7-combat-191-200` M8 kept by leaving the turn start's call as it was. Where the original line could be kept, the change was restructured instead (the check reactions' call, the hit-made-a-miss line, the AP gate's `currentAP`, the refund's `max`, the armour amendment's first line, the relay's event shape).
- Mutation anchors: every anchor that matched at 3.721.15 still matches, after six were re-anchored (`mutate-agile-display`, `mutate-chapter6-gear-151-160`, `mutate-defence-disadvantage`, `mutate-opposed-aura`, `mutate-stance-declarations`, `mutate-block9b-core`, and `mutate-block2-core`'s Strike line). Run on the changed code, all caught: `mutate-fixes-3721-15` (19), `-14` (45), `mutate-block2-core` (37), `mutate-block9b-core` (46), `mutate-opposed-aura` (33), `mutate-stance-declarations` (31), `mutate-defence-disadvantage` (12), `mutate-chapter6-gear-151-160` (43), `mutate-agile-display` (93), `mutate-ea-block6d-core` (154), `mutate-ward` (13), `mutate-chapter7-combat-191-200` (112), `mutate-restricted-ap` (18), `mutate-ea-block3b-core` (103), `mutate-ea-block7-core` (82), `mutate-whole-body-armour` (12), `mutate-opportunity-doors` (10).
- `uncalled-exports.json` keeps `declaredMountedActionPoints`, with its reason; the new flag constants are not exported.
- Echoes of Steel 0.10.0's verify-block7b reads each declaration through this code (53 checks; mutate-block7b, 97 caught).
- **Not run in Foundry yet.**
