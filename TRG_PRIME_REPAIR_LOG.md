## R-0158 — Sixteen mutation files re-anchored (3.721.96)

- **Asked by Graham**, 23 December 2026, of the mutation files that were failing before the day's work: "Yes please". Harness only: no module, template or pack change. Released with R-0159 on his word: "Yes please release all".
- **What was wrong:** a mutation names the exact source text it breaks. In 16 files, 19 of those texts no longer matched the source, because a later release had changed the line or added a second copy of it. A mutation that cannot be applied tests nothing, and its file reports failure.
- **Re-anchored to the source as it stands, each to the same defect as before:** `mutate-archetype-abilities`, `-block2-core`, `-block9c-core`, `-chapter7-critical-211-220`, `-ea-block6c-core`, `-effect-expiry`, `-ff30-codex`, `-fixes-3696-0`, `-fixes-3721-5`, `-fixes-3721-9` (two), `-fixes-3721-16`, `-fixes-3721-64` (two), `-module-feats`, `-sacrificing-shield` (two), `-target-permission`, `-wild-morph`. Each carries a dated note saying which release moved its text.
- **Three checks tightened, because the re-anchored mutation showed them to be weak:** `verify-fixes-3721-16` G2 refuses any weapon call that does not say whether it was melee (there are two calls since 3.721.53, and the check was satisfied by either); `verify-fixes-3721-9` F1 wants its API heading whole ("3.721.9" alone is also in 3.721.92 and 3.721.93); `verify-sacrificing-shield` L2 wants the guard on the ward's own block (damage routes carry an identical guard). `mutate-fixes-3721-16` gains one mutation for the second call.
- **3.721.95's own contribution:** its schema bump put right the version anchor in the mutation files that mutate the schema stamp.
- **Two files that had never been seen to finish do finish:** `verify-checks-read-source` takes 12 minutes in the container used and `mutate-fixes-3685-3b` 55; both had been stopped at 5. `verify-checks-read-source` was failing: four (check, file) pairs it called vacuous, in `verify-fixes-3721-79` and `verify-fixes-3721-86`. All four read a file only to assert that something is absent from it, which that instrument cannot measure, so they are declared in its list of exceptions with their reasons. It passes, and its own mutation file passes (48 minutes).
- **Checks:** every one of the 506 mutation files has now been run and passes: 472 untouched ones on 3.721.95 as released, 14 with that release, and the 16 re-anchored here after their change, with `mutate-fixes-3721-58` and `-65` (reported failing earlier; they pass), `mutate-fixes-3685-3b` and `mutate-checks-read-source`. All 511 verify files pass. Not live: nothing here runs in Foundry.

## R-0216 — Runes bought on their own (3.721.138)

- **Asked for by Graham**, 2 January 2027: "Runes for armour, shields and weapons should be able to be purchased separately, at the moment this is not possible."
- **How:** `rune-purchase.mjs` (rules) and `rune-purchase-workflow.mjs` (the window) put the rune on a Runestone, with `flags.trg-prime.storedRune` saying what kind of item it is for and what it added to the stone's price and level; those come off when it leaves.
- **Found on the way:** Transfer Runes checked neither the kind of item nor a rune already there. Both are put right.
- **Blocked at his word:** a rune coming off ammunition.

## R-0215 — The Custom Spellbook (3.721.137)

- **Asked for by Graham**, 2 January 2027: a book that spells of one tradition (or all, if High Magic) can be added to, never memorised from, and learned from with Learn a Spell.
- **How:** its spells are a list on the book, `flags.trg-prime.customSpellbook`, not items on its owner as the Spellbook's are, so memorising never sees them and they go with the book. `custom-spellbook.mjs` (rules), `custom-spellbook-workflow.mjs` (windows). `resolveAction` takes `learnFrom`.

## R-0214 — An Export to PDF button (3.721.136)

- **Asked for by Graham**, 30 December 2026, who could not find the macro: "Yes please".
- **How:** `exportPdf` on the actor sheet calls `exportCharacterSheet(actor)`; `context.canExportPdf` is a character its user owns.

## R-0213 — Export a character sheet to a PDF (3.721.135)

- **Asked for by Graham**, 30 December 2026, with the rulebook's two pages as pictures: "Printed page not editable".
- **How:** `pdf-writer.mjs` writes the file (no library; fonts embedded), `character-pdf.mjs` says what goes where, `character-pdf-workflow.mjs` reads the figures from the actor sheet's own `_prepareContext` on a sheet that is never drawn. `game.trgPrime.exportCharacterSheet(actor)`.
- **The pictures** are his, with the skills table redrawn to 26 even rows and the names left to the writer.

## R-0212 — Natural DR lost in Lightweight armour (3.721.134, Echoes of Steel 0.22.12)

- **Reported by Graham**, 30 December 2026: Throngar's Pain Resistance did not stack with expert Lightweight Full Leather.
- **Cause:** not stacking. The ability ends in armour with an Armour Check Penalty, and Echoes of Steel read the item's printed -1; the core lessens it to 0 as it prepares the actor and never writes that on the item.
- **Fix:** `system.combat.acp.armour`, by the same steps as the total and over armour only; the module reads it.

## R-0211 — The Backpack chosen unasked (3.721.133)

- **Reported by Graham**, 30 December 2026: "it seems to default to backpack and not offer stash sack".
- **Cause:** `toggleInside` dropped every container with no room (for a player) and `containersFor` every uninvested sack (for all), then used a lone survivor without a window. Valmorious's sack holds 65 of 50 lb.
- **Fix:** those stay on the list, disabled, with the reason; straight in only when there is one container in all. `left` is no longer negative for something weightless.

## R-0210 — Containers hold things, stage two (3.721.132)

- **Asked for by Graham**, 30 December 2026: the borderline containers as well as the plain ones, and a suggested weight for the Backpack and Saddlebags (50 and 80 lb).
- **How:** `containerSpec` gains `only`, `amount`, `sheath` and `quick`, sizes, and shields; `registerContainer` in the module API adds a sourcebook's by name, so owned copies need no change.
- **Sheathed:** `packedAway` leaves out what is only in a sheath, for Quick Draw and its like.

## R-0209 — Containers hold things, stage one (3.721.131)

- **Asked for by Graham**, 30 December 2026: make the items described as containers real ones. His answers: refuse what will not fit, with a GM's override; containers inside containers; limits of his own on those that print none.
- **How:** `containers.mjs` (rules) and `containers-workflow.mjs` (windows and writes). An item carries `flags.trg-prime.inside`, the id of its container. `system.stowed` stays as the mark of a Stash Sack's contents, and what was marked before is read as being in the invested sack with room.
- **Weight:** `stashLoad` replaces the pooled capacity: each invested sack frees up to its own.
- **Transfers:** `itemSteps` moves a container and its contents as one creation and one deletion.

## R-0208 — Broken pictures on creatures already in a world (3.721.130)

- **Offered after Fiends & Fables 0.50.9, and accepted by Graham**, 29 December 2026: "Yes please".
- **Cause:** the module named `icons/svg/claw.svg`, `icons/svg/golem.svg` and three old core files, none of which exist. A creature's attacks have no compendium source of their own, so the rule of R-0187 never looked at them.
- **Fix:** `sourcebook-icons.mjs`, `MISSING_PICTURES` and `missingPictureUpdates`: matched to the item on the creature's own compendium entry by id, else by kind and name. Unlinked tokens that hold their own copy are done too.

## R-0207 — Heritage portraits (3.721.129)

- **Asked for by Graham**, 29 December 2026, with 161 pictures: "now heritages please".
- **The core:** 45 new pictures in the old files at `assets/heritages/`; five more there for the feats with the Heritage trait, set on `packs/feats` by `tools/data-fixes.json` (`heritage-portrait-*`).
- **The books:** 100 heritages and ten such feats, at `assets/heritages/` in each. Pillars of Faith's had borrowed the core's pictures. The picture sent for Enigma is the archetype portrait it already has.
- **On characters:** `sourcebook-icons.mjs`, heritages as races, the feats as archetypes.

## R-0206 — Archetype portraits (3.721.128)

- **Asked for by Graham**, 29 December 2026, with 132 pictures: "archetypes next".
- **The core:** 28 at `assets/archetypes/`, set on `packs/feats` by `tools/data-fixes.json` (`archetype-portrait-*`).
- **The books:** 107, at `assets/archetypes/` in each. The core and Dreams & Shadows each have a Language Master and share its picture. "Shadow Initiate" is Dreams & Shadows' Shadow Ethereal, renamed by Graham in December; Eldritch Arts' Shadow Initiate is a racial feat and keeps its own. Pillars of Faith's Undead Hunter and Undead Liege had none supplied and show the Inquisitor's and the Grave Pact's.
- **On characters:** `sourcebook-icons.mjs`, over a placeholder or the book's own earlier picture.

## R-0205 — Background portraits (3.721.127)

- **Asked for by Graham**, 29 December 2026, with 98 pictures: "please move onto backgrounds".
- **The core:** the 42 files in `assets/backgrounds/` are replaced; only the 42 backgrounds use them, so no compendium changed.
- **The books:** 58, at `assets/backgrounds/` in each. Echoes of Steel and Inner Tempest each have a Nomad and share its picture. Eldritch Arts' Magical Artisan had none supplied and shows Inner Tempest's Enigmatic Artisan (Graham: "use a similar token").
- **On characters:** `sourcebook-icons.mjs` treats a sourcebook's background as its race.

## R-0204 — Class portraits (3.721.126)

- **Asked for by Graham**, 29 December 2026, with 33 pictures: "do the same with classes".
- **The core:** eight at `assets/class-portraits/`, set on `packs/classes` by `tools/data-fixes.json` (`class-portrait-*`). `assets/classes/` stays: the class abilities and the animal companions show it.
- **The books:** 25, at `assets/class-portraits/` in each.
- **On characters:** `sourcebook-icons.mjs`, now for classes too, the core's among them. It replaces the plain book, or an earlier picture of the same package.
- Inner Tempest's Dragon Companion and the Creature Classes had no picture supplied.

## R-0203 — Sourcebook race portraits on characters who have the race (3.721.125)

- **Asked for by Graham**, 29 December 2026, with 21 portraits: "assign the attached icon images to the respective races in the foundry modules".
- **The books** carry them at `assets/races/<name>.png`: Echoes of Steel 5, Dreams & Shadows 4, Inner Tempest 4, Eldritch Arts 4, Pillars of Faith 4.
- **The core:** `sourcebook-icons.mjs` (R-0187) does the same for a race already on a character: over the grey figure or a picture of the same book (Pillars of Faith had borrowed the core's), never over one somebody chose.

## R-0202 — Party names over the first skill (3.721.124)

- **Offered to Graham and accepted**, 29 December 2026: "Yes please fix".
- **The fault:** the name cells were `display: flex`, so the table did not size their column by them; nor did it count the portrait, as an image limited to 100% of its cell has no width of its own.
- **The change:** they are table cells again, on Skills, Inventory and Encounter. A name over 200 pixels is cut, with the whole name on hover.

## R-0201 — Party tables on Foundry's dark band (3.721.123)

- **Offered to Graham and accepted**, 29 December 2026.
- **The fault:** `foundry2.css` colours `table`, `thead` and alternate rows for its dark windows; the party sheet and Send to Party put dark text on them. 3.721.122 cleared the rows of Send to Party but not the table behind them.
- **The change:** one rule for the party sheet's tables and Send to Party's. Styles only.

## R-0200 — Goods could not be moved off a sheet (3.721.122)

- **Reported by Graham**, 29 December 2026: "I cannot move items from an NPC sheet to the party sheet at the moment. This makes distributing items after an encounter really difficult."
- **The fault:** ApplicationV2's drag handler starts a drag only from an element of the class `draggable`. No row of the actor sheet or the party sheet had it, so the party's drop handling (3.711.0) could never be reached. The deposit list on the party sheet offers members' goods only.
- **The change:** `item-moves.mjs` (rules: which rows, what may go, what a drop means) and `item-moves-workflow.mjs` (the move question, Send to Party, the row menu). Rows are marked before `super._onRender`, which binds the drags. Everything to or from a party goes through `requestTransfer`; between two actors, through the same undoable steps (`itemSteps`, `runSteps`).
- **Copying:** Foundry's answer to a drop between actors is a copy, which nobody had met as nothing could be dragged. It is now asked, and a player can only move.
- **`quiet`** on a transfer request leaves out its chat card, for a GM alone; the sender writes one card for them all.
- **For modules:** the hook `getTRGActorItemContextOptions(sheet, options)` adds entries to a row's right-click menu.

## R-0199 — Charged items reading "NaN/12 PP" (3.721.121)

- **Reported by Graham**, 29 December 2026, with a picture: "Why do some have NaN displayed."
- **The fault:** a charged item keeps its PP as one number in `system.uses`; other gear keeps a `{value, max}` pair in the same field. The item sheet drew the pair's boxes for all gear, so any edit to a wand's sheet stored `{value: null, max: null}` over its PP.
- **What followed:** nothing compared with NaN is refused, so the item cast for nothing. A release or a daily recharge then stored NaN, kept as null and read as 0.
- **Changed:** `storedCharge` (`charged-items.mjs`) reads one number from whatever is stored, in the item's own preparation, so every reader (core and modules) is right without a migration; the next spend stores the number. The item sheet has one box for the PP held and one for the maximum.
- **What was lost is lost:** a wiped item reads as full.

## R-0198 — The character sheet, reviewed (3.721.120)

- **Asked by Graham**, 29 December 2026: "examine the sheet and offer any suggestions that you have to make it better", and of the eight put to him, "Lets do them all". Equipped weapons only on the Attacks card, as recommended.
- **Attacks card** (`combat/standing-strike.mjs`): the bonus and the damage a Strike starts from, by the helpers the rolls use (`weaponManeuverModifiers`, `buildWeaponDamageFormula`). It leaves out what only the roll knows: target, range, flanking, cover, repeat attacks, ammunition, anything the player is asked. `verify-fixes-3721-120` counts the rows `rollWeaponAttack` and the damage add, so a new one there has to be answered for here.
- **`standingDamageBonus`** reads the damage conditionals taken without asking. It asks and spends nothing.
- **Conditions** (`sheets/condition-strip.mjs`) from the effects in force; each chip opens the Effects tab. Found live: Prone, Encumbered and the other conditions without a value carry a status and not the system's flag, so the first build missed them.
- **Combat tab folds** with the Magic tab's handler (R-0193). The attack bonuses only a roll adds, a doubled-suit warning, Doomed, Soul Drain and Luck stay on show.
- **Tab bar:** ten fixed columns gave a GM's eleventh tab a row of its own. It takes as many as there are.
- **Narrow sheets:** the rules asked the browser window's width; they ask the sheet's (`@container`).
- **Search:** by name, not saved. Not the facet filters 3.248.0 removed.
- **Hints:** "Character tab", "Attributes tab", "Identity tab" and "Foundations below" named places that are not there.

## R-0197 — The saving throw buttons were too short (3.721.119)

- **Seen while testing 3.721.118; asked by Graham**, 29 December 2026: "Please fix the saving throws".
- **The fault:** Foundry gives every button a fixed height of 28px. These hold 22px of text and 14 of padding, so the text ran to the bottom edge.
- **Changed:** `.save-row button` takes its content's height, 36px at least.

## R-0196 — The Summary tab, tidied (3.721.118)

- **Asked by Graham**, 29 December 2026, of four suggestions put to him: "Go with your recommendations".
- **Cramped cards:** an attribute's name is under its number, the medallion's whole width; the combat figures are three to a row, where the sixth sat alone.
- **Load:** the allowance was a read-only input, which looks like one to type in; it is text. `loadWarning` (`encumbrance.mjs`) says how far over and what it costs, from the same step counts as the penalties.
- **Personal details** are behind a button, hidden and not left out. Inner Tempest inserts Age Category and Natural Lifespan after the Age field, so they go with it.
- **Wrong hint:** "add a Race below" dated from when Race was below.

## R-0195 — The Summary and Combat tabs showed different speeds (3.721.117)

- **Reported by Graham**, 29 December 2026: "movement on this tab always seems to be different to the combat tab."
- **The fault:** the Summary tab's boxes hold the base speed, because they are where it is typed; the Combat tab reads the total. In armour with a Speed penalty of 10 one said 30 and the other 20, with nothing on either to say why.
- **Changed:** `speedRows` (`combat/speed-pool.mjs`) makes the five rows and both tabs draw them. The base boxes are behind a button on the Summary card, hidden and not left out, so the form still holds each field once; burrow's box joins them from the Combat tab.
- **`resolveMovement` records what each step did** (`why`, derived only), since a speed's own tooltip stopped at the bonus pool and read "Total +30" beside 20.

## R-0194 — The Summary tab's Archetype field was never filled (3.721.116)

- **Reported by Graham**, 29 December 2026: "Any selected archetypes do not currently populate the archetype field."
- **The fault:** the field was a free-text box nothing wrote to.
- **Changed:** `archetypeNames` (`archetype-progression.mjs`) reads the feats of the Archetype category; the template reads them out, and keeps the box for a character with none. Nothing is written: `system.identity.archetype` holds whatever was typed, and shows again if the feats go.

## R-0193 — The top of the Magic tab, folded (3.721.115)

- **Asked by Graham**, 29 December 2026: "the Magic tab is very cluttered with a lot of information displayed at the top that is not used frequently. I would like non-essential information to be hidden by default and opened up when selected as we have done with skills."
- **Changed:** `sheets/magic-folds.mjs` (pure) gives each card its line; the template draws every card with its body `hidden` until opened, so the form still holds every field; `toggleMagicCard` opens one in place and the sheet remembers it until it is closed, as a skill's details (R-0100).
- **What is owed is never hidden with its card:** picks, preparations, empty slots, a spell with no slot and an empty Spellbook are said on the line.
- **Left on show:** Active Spells and Stored Spell, which are used in play, and the spell lists.

## R-0192 — A Specialist Spell's Spell Concentration DC (3.721.114)

- **Ruling (Graham, 29 December 2026: "Yes"):** when a caster is hit during extra casting time, the Spell Concentration check is made against the DC the casting would be read against, a Specialist Spell's Very Easy step (-5) taken off.
- **Changed:** `cast-workflow.mjs` hands `awaitPendingCast` that DC. A sustained spell's entry carries it too (Graham, the same day: "Yes"); one sustained since before the update keeps the DC it was cast with. It is a figure of its own (`concentrationDC`): the entry's `castingDC` is also what a second polymorph must beat to counter the first, which no ruling changed.

## R-0191 — Standing rules in the Casting DC (3.721.114)

- **Ruling (Graham, 29 December 2026: "Yes"):** Ley Bond's "High Magic casting DC -1" lowers the DC on the Casting Conditions box.
- **Changed:** `registerCastingDCRule` (module API): a rule that only reads, asked before the box opens and named as a part of the DC on the box, the card, the roll and a ritual's check. Eldritch Arts 0.19.3 and Dreams & Shadows 1.0.4 move every such rule of theirs to it and keep the old gate for an older core.
- **Left as gates:** Resonant Defiance and Arcane Feedback, which a creature chooses after Cast is pressed.
- **The same degree either way:** a DC lower by n against a roll higher by n. A spell attack never took these rows and still does not.

## R-0190 — The Casting DC on the Casting Conditions prompt (3.721.113)

- **Asked by Graham**, 29 December 2026: "on the final box before it is cast I would like the DC of the cast to be displayed (after all modifiers)."
- **Changed:** `cast-workflow.mjs` does the DC's sum in one function (`castingDCAt`), settled before the prompt opens; the prompt asks it as the boxes are ticked, and the roll asks it once they are made. `casting-dc.mjs`: `promptCastingDC` adds the Specialist Spell's Very Easy step (DC -5), which the check engine applies as it reads the roll.
- **Modules:** a `registerCastOption` offer may say `castingDC`, the amount its `apply` will answer. Echoes of Steel 0.22.5 and Eldritch Arts 0.19.2 say theirs. One that does not is not counted on the box, only on the roll.
- **The chat card (Graham, the same day: "Yes"):** its subtitle, the Strike-carried cast's and the extra-time card's say the DC after a Specialist Spell's step. The Spell Concentration DC of an interrupted cast is left as it was: the casting DC before the step.
- **Not on the box:** what is decided after Cast is pressed (a spell-check gate, a drain). They are modifiers to the roll, as before. Ley Bond's "High Magic casting DC −1" is one: a gate that gives +1 to the roll.

## R-0189 — Race-only spell copies on every caster's list (3.721.112)

- **Found** in the live check of the Dilettante, 29 December 2026; Graham: "Yes" to taking them out.
- **Changed:** `repertoire.mjs`: `grantOnlySpell`, read by `pickFromPack`, both memorisation pools and the feats' spell chooser. Echoes of Steel 0.22.4 declares its three.

## R-0188 — The Class column ignored Jack of All Trades (3.721.112)

- **Reported by Graham**, 29 December 2026: "Jack of All Trades gives full class bonus at the moment?"
- **The fault:** the sheet worked out its own figure, Class Bonus × sources. The total, the tooltip and the rolls were reduced (3.721.49).
- **Changed:** `actor.mjs` derives `skill.classSkillValue` from the bonuses the total takes; the sheet shows it.
- **Ruling (Graham, the same day):** a second source for the same skill (a background, a race, a feat) keeps its full Class Bonus; Jack of All Trades reduces only the class's own.

## R-0187 — Sourcebook icons on items already held (3.721.112)

- **Asked for by Graham**, 29 December 2026: "Icons for feats, spells and abilities from the different sourcebook should be the same as core but with a different hue for each sourcebook (as I have done with pillars of faith)."
- **The books** carry the pictures (Echoes of Steel, Dreams & Shadows, Inner Tempest, Eldritch Arts). **The core**, `module/sourcebook-icons.mjs` (new): at ready, the acting GM gives an owned item its compendium entry's picture where it has a placeholder. Pattern: `token-size-workflow.mjs`.
- **Harness:** `verify-fixes-3721-112` (E) and its mutations.

## R-0186 — A grip button on the weapon's row (3.721.112)

- **Asked for by Graham**, 29 December 2026: "A weapon that may be held one or two handed should have a button to toggle it as an interact action."
- **Changed:** `held-change-workflow.mjs`: `changeGripOnSheet`, routed through the Interact action as a draw is (3.702.0). `held-change.mjs`: `regripChange`. The sheet's row, its button and its action.
- **Ruling (Graham, the same day):** "Release is free and change grip should be free once per round." The button's first change each round is free; `flags.trg-prime.gripChanged` is shared with Echoes of Steel's Change Grip.
- **Harness:** `verify-fixes-3721-112`, `mutate-fixes-3721-112`; `verify-`/`mutate-fixes-3721-4` and `verify-`/`mutate-held-change-3702` re-anchored.

## R-0185 — BAB and criticals added one die, not the base damage (3.721.111)

- **Reported by Graham**, 28 December 2026: a greatsword (2d6) at BAB +6 "should do a total damage … of 4d6. A minor critical should add 2d6, serious 4d6 and deadly 6d6."
- **The fault:** `buildWeaponDamageFormula` added the Combat Damage Table's "+1 base" and the critical table's bonus as single dice. A one-die weapon hides it. The spells' critical (`criticalBonusDamage`) already multiplied.
- **Creatures' printed Strikes are left alone.** 50 of Fiends & Fables' 571 store more than one die, chosen so that a die for each step gives the printed total (Fire Giant: stored 4d6, printed 6d6). All 571 carry `flags.trg-prime.statBlockWeapon`, which the rule reads.
- **Rulings (Graham, the same day):** a creature's critical follows the weapon rule; "A spell adds whatever its base damage value is. If it has no base damage value, it adds nothing."
- **Changed:** `module/combat/attack.mjs`: `baseDamageDice`, `criticalBaseDice` (a printed Strike's base, found from its printed total). `strike-riders.mjs`, `spell-effects.mjs`: a replacing rider carries its spell's Base Damage. `attack-workflow.mjs`: whose base it is (the weapon's; a rider's or trained fists' when they take its place; an extra die is no part of it). `creature-area.mjs`: the same for an area's or a fumble's blow.
- **Harness:** `verify-fixes-3721-111` and `mutate-fixes-3721-111`.

## R-0184 — Armour never penalised a spell of several traditions (3.721.110)

- **Found** in the live check of the Warmage, 28 December 2026: Shield ("arcane, ethereal") in Full Platemail took no penalty.
- **The fault:** `castSpell` handed `armourCastingPenalty` the spell's whole tradition line, which was compared as one word. 298 of the core's 345 arcane spells print more than one.
- **Ruling (Graham, the same day):** by the caster's own tradition, as "Casting in Armour" is worded.
- **Changed:** `module/magic/armour-tradition.mjs` (new): a feat slot's tradition, an archetype's, else the caster's own, when the spell lists it. `casting.mjs`: a list left over is charged by its easiest tradition. `cast-workflow.mjs`: asks it.
- **Live:** Test world, 28 December 2026, as PC Tester; details in the release notes.
- **Harness:** `verify-fixes-3721-110` (D) and its mutations; `verify-fixes-3721-10`, `verify-ea-block2-core` and `mutate-ea-block2-core` re-anchored.

## R-0183 — A class spell added by hand was not the class's (3.721.110)

- **Reported by Graham**, 28 December 2026, of the Warmage: "The Defensive Casting still showed as +5 on the casting card."
- **The fault:** `isClassSpell` read a repertoire pick by its record, and Add from Compendium or a drag leaves none. Battle Casting's armour and Defensive Casting rules, and Arcane Momentum's spell half, then passed the spell by.
- **Ruling (Graham, the same day, "Yes"):** a spell added by hand counts when it is of the class's tradition and schools, unless it is innate or came from a race, feat or item.
- **Changed:** `module/magic/class-casting.mjs`. The class item is read off the spell's own actor, so the module needs no change.
- **Harness:** `verify-fixes-3721-110` and `mutate-fixes-3721-110`.

## R-0182 — A sourcebook's archetype could not prepare cantrips (3.721.109)

- **Reported by Graham**, 28 December 2026: "the archetype feat Mentalist from Dreams & Shadows is not allowing the character to pick a class skill or spells."
- **The fault:** in the module. Mentalist registered its class-skill choice and nothing asked it; its two cantrips were offered only at daily preparation, and were marked innate with the ability "spellcraft", which is no ability, so they were cast on ability + level and not on Spellcraft. The core's archetype casting, which does this for the Priest, knew only its own four.
- **Changed:** `module/magic/archetype-casting.mjs`: `addArchetypeCasting`; the lookups read it. `module/module-api.mjs`, `module-api-workflow.mjs`: `registerArchetypeCasting`. `module/feats-workflow.mjs`: `helpers.runArchetypeCasting`. `cast-workflow.mjs`: the attributes are passed, for an "any tradition" cantrip. `archetype-casting-workflow.mjs`: wording for one cantrip.
- **Found live and corrected:** a character with no tradition reads Intelligence as the casting ability by default, and an "any tradition" cantrip took it for their own. Only a character with a tradition has one now.
- **Live:** Test world, 28 December 2026, as PC Tester; details in the release notes.
- **Harness:** `verify-fixes-3721-109` and `mutate-fixes-3721-109`. The module's half is Dreams & Shadows 1.0.2.

## R-0181 — A sourcebook heritage's choice had no Use button (3.721.108)

- **Reported by Graham**, 28 December 2026: "Numari Heritage does not allow the character to select their specialist skill."
- **The fault:** the choice is declared on the item (`specialistChoice`) and `useBackground` asks it, but the sheet drew Use only for names in `FEAT_AUTOMATION`. The core's own ten choosers are listed there; Numari, Undgar and Taurin (Echoes of Steel) were not, and the module registers no entry for them. The grants card told the player to press a button that was not there.
- **Changed:** `module/feats-workflow.mjs`: `declaredChoiceAutomation`, read by `hasFeatAutomation`, `featAutomationHint` and `useFeat` when no entry goes by the item's name. Foundation items only.
- **A pick list**, asked for by Graham the same evening ("SHould be a pick list"): `specialistChoice.from` names the options and `useBackgroundSpecialistChoice` offers them as a list. Without it the text box stays. Echoes of Steel 0.22.3 carries the lists for Numari and Undgar.
- **Live:** Test world, 28 December 2026, as Gamesmaster and as PC Tester: Numari, Undgar and Taurin; details in the release notes.
- **Harness:** `verify-fixes-3721-108` and `mutate-fixes-3721-108`.

## R-0180 — A module can add a condition (3.721.107)

- **Asked by Graham**, 28 December 2026 ("4. Yes", to the Codex's core proposal CP-9).
- **Why:** a condition designed with the Codex worked from the token, but the system's list was fixed when it loaded, so a feat, spell, peril or affliction naming one was read out and laid nothing.
- **Changed:** `conditions/registry.mjs`: `addRegisteredCondition`, `removeRegisteredCondition`, `registeredConditionId`; the printed conditions cannot be replaced or removed. `module-api.mjs` and `module-api-workflow.mjs`: `registerCondition`, `unregisterCondition`. `documents/actor.mjs`: a registered condition is put on by its module's `lay`, after the immunity and the relay. `combat/effect-application-workflow.mjs`: a new application goes to it with its value as it came, and is given the clock of what laid it. `peril-effect.mjs`, `effect-parser.mjs`, `defences.mjs`, `effects/add-effect-dialog.mjs`, `conditions/manager.mjs`: the names are read when asked.
- **Also:** the save that ends a condition names a registered one by its name on the card, not its key.
- **Differs from CP-9:** it proposed that the system build the effect from the module's `effect(value)`. The module lays it instead, so how it stacks and ends is decided in one place.
- **Live:** Test world, 28 December 2026, Codex 0.30.0, as Gamesmaster and as PC Tester: a designed condition laid by an ability's use, a Strike rider, an aura, a spell, a peril and an affliction's stage, with its value and its clock; refused by two immune creatures; and ended in combat by rounds, by a value falling and by its save. Not live: the last wording change, that save's card naming the condition.
- **Harness:** `verify-fixes-3721-107`.

## R-0179 — A player's ability stopped after the save when it gives immunity (3.721.106)

- **Asked by Graham**, 28 December 2026 ("Yes to all questions").
- **The fault:** the immunity is a flag on the target. `runPerilEffect` wrote it directly, before the damage and conditions, and a player may not write to a creature they do not own: "lacks permission to update Actor", and nothing after it ran. A strike rider's immunity and an escalating drain's tally were written the same way.
- **Found:** live, testing Codex 0.27.0 as PC Tester.
- **Changed:** `peril-workflow.mjs`, `declared-after-strikes-workflow.mjs`: the three are written through `setTargetFlag`, which asks the GM's client. `target-relay.mjs`: the three names join the records it may write.
- **Live:** Test world, 28 December 2026, as PC Tester: damage, Frightened 2 and the card all land, and a second use finds the creature immune.
- **Harness:** `verify-fixes-3721-106`.

## R-0178 — Notes in card headings could not be read (3.721.105)

- **Asked by Graham**, 28 December 2026 ("Yes please fix").
- **The fault:** the notes beside Temporary and Permanent on the Effects tab, and the one over the permanent list's Notes, took the light gold meant for the dark sheet header, on cream.
- **Changed:** `styles/trg-prime.css`: they are the headings' dark red. The sheet header and the tabs' own notes are unchanged.
- **Live:** Test world, 28 December 2026: both headings' notes dark red. The Notes line needs an effect that explains a rule, and was not looked at.
- **Harness:** `verify-fixes-3721-105` A3, A4.

## R-0177 — The "+ Affliction" button was cut off (3.721.105)

- **Asked by Graham**, 28 December 2026 ("Yes to both").
- **The fault:** a heading's bare button is the 28 px round icon button, and "+ Affliction" on the Effects tab is a bare button with a label. It drew 28 px wide with its label over the card's edge.
- **Changed:** `styles/trg-prime.css`: a labelled button in a heading takes its label's width. The icon buttons are unchanged.
- **Live:** Test world, 28 December 2026: 97 px wide with the label whole; the icon buttons on Items, Magic Items and Effects still 28 px.
- **Harness:** `verify-fixes-3721-105` A1, A2.

## R-0176 — An affliction no clock can begin never began (3.721.104)

- **Asked by Graham**, 28 December 2026 ("Yes please"), found while making R-0175.
- **The fault:** since 3.583.0 an incubation with no countable time ("until full moon") waits for the Gamesmaster, and the card said to begin it from the affliction. There was no control that did.
- **Changed:** `awaitsFirstStage` in `module/afflictions.mjs`; `beginAffliction` and `beginFirstStage` (shared with the clock) in `module/combat/affliction-workflow.mjs`; `module/sheets/actor-sheet.mjs`; `templates/actor/actor-sheet.hbs`.
- **Harness:** `verify-fixes-3721-104` and `mutate-fixes-3721-104`. `verify-fixes-3721-103` B2 now looks in the shared function.

## R-0175 — An affliction's duration was counted from the exposure (3.721.103)

- **Graham's ruling**, 27 December 2026: the duration runs from the first stage ("Yes"), as the Codex's Affliction Worksheet has it ("Maximum time from first stage").
- **The fault:** the end was stamped at the exposure save, so incubation used it up. Arsenic (incubation 10 minutes, duration 5 minutes) ended while incubating and never reached Stage 1.
- **Changed:** `module/combat/affliction-workflow.mjs` (`rollInitialExposureSave`, `sweepAfflictions`). An end recorded before this release is ignored while the affliction incubates and counted afresh at the first stage.
- **Harness:** `verify-fixes-3721-103` B1 to B4.

## R-0174 — A Partial on an affliction's stage save changed nothing (3.721.103)

- **Graham's ruling**, 27 December 2026: "The default rule is that a partial is treated as a failure unless it has a specific entry."
- **The fault:** `STAGE_DELTA.partial` was 0, an interpolation recorded in the file's header. The exposure save, one-save poisons, perils and actions already read a Partial with no entry as a Failure.
- **Changed:** `module/afflictions.mjs`.
- **Harness:** `verify-fixes-3721-103` A1 to A5.

## R-0173 — A critical injury from damage the creature is immune to (3.721.102)

- **Graham's ruling**, already in the code: "an immunity to damage means you take no damage or critical from that type."
- **Found live**, 27 December 2026, testing 3.721.101: a creature immune to mundane attacks took 0 from a Short Sword and Bleeding 4 from its critical; a Liquid Ice that did it 0 damage killed it with the injury; a creature immune to critical injuries took one from a Fire Bolt.
- **Changed:** `injuryImmunity` in `module/defences.mjs`; `immuneToThisStrike`, `strikeSourceFacts` (the two facts the damage worked out for itself, now asked by both) and `rollCriticalInjury` in `module/combat/attack-workflow.mjs`; `module/alchemical-workflow.mjs`; `module/combat/held-strike.mjs`; `module/modifier/tables.mjs`.
- **Harness:** `verify-fixes-3721-102` and `mutate-fixes-3721-102`.

## R-0172 — A creature that cannot be Flat-Footed was still treated as Flat-Footed (3.721.101)

- **Asked by Graham**, 27 December 2026 ("everything needs to work"), for the Codex's "Cannot be Flanked and cannot be Flat-Footed" bundle.
- **The fault:** immunity to the Flat-Footed condition refused the condition and nothing else. `rollWeaponAttack` treated the target as Flat-Footed from a hidden attacker, Surprise Attack or a declared "treat as Flat-Footed" without asking.
- **Changed:** `module/combat/attack-workflow.mjs` (`targetNeverFlatFooted`, `flatFootedToAttacker`).
- **Harness:** `verify-fixes-3721-101` F1 to F6.
- **Live:** see the release notes.

## R-0171 — Complete immunity to critical results (3.721.101)

- **Asked by Graham**, 27 December 2026 ("everything needs to work"), for the Codex's "Complete immunity to critical results, including critical damage" (+12).
- **Changed:** `IMMUNITY_TOKENS.criticalDamage`, the printed words and `immuneToCriticalResults` in `module/defences.mjs`; `criticalNone` in `attackOutcome` (`module/combat/attack.mjs`); asked in `module/combat/attack-workflow.mjs`, `module/magic/cast-workflow.mjs`, `module/magic/spiritual-weapon-workflow.mjs`, `module/bombs.mjs` and `module/alchemical-workflow.mjs`.
- **Harness:** `verify-fixes-3721-101` E1 to E12.
- **Live:** see the release notes.

## R-0170 — A weapon group as a defence; "mundane" as an Immunity and a Weakness (3.721.101)

- **Asked by Graham**, 27 December 2026, on the Codex's Chapter 10 schedule (Resistance, Immunity and Weakness; "One weapon group +3 / +4 / -2"): the core is to apply it ("Yes please").
- **Changed:** `defenceWeaponGroup`, `classifyDefence`, `resolveDefenceField`, `resolveDamageTypeField` and `resolveImmunities` in `module/defences.mjs`; `actorDefences` in `module/creature-traits.mjs` (new `weaknessCategories`, `resistanceWeaponGroups`, `weaknessWeaponGroups`, `immuneWeaponGroups`); `resolveDamagePacket` in `module/combat/damage.mjs`; the Strike passes its weapon's groups in `module/combat/attack-workflow.mjs`; `module/combat/damage-workflow.mjs` carries the weakness to a source.
- **A fault found on the way:** "mundane" on the Immunities line and "mundane" or "magic" on the Weaknesses line resolved without complaint and did nothing. Fixed here.
- **Harness:** new pair `verify-fixes-3721-101` (sections A to D) and `mutate-fixes-3721-101`.
- **Live:** Foundry v14 build 367, world "Test", 27 December 2026, as Testing Dude (GM), with the changed files of this release over the installed 3.721.100 (Foundry went on reporting 3.721.100, having read the manifest before the files were copied). A creature built in the Codex module's Creature Builder with "sword, fire, cold" on its Resistances line and "hammer" on its Weaknesses line, natural armour 2, struck by a second creature: Short Sword, "6 Slashing → DR 2 → 4 → resistance to sword weapons halves → 2 = 2 taken"; Warhammer, "6 Bludgeoning → DR 1 → 5 → weakness to hammer weapons +50% → 7 = 7 taken"; Zokarrin (Axe group, slashing), "11 Slashing → DR 2 → 9 = 9 taken", no resistance. With "mundane" put on its Immunities line through the builder: Zokarrin, "9 Slashing → immune to non-magical attack forms — no damage = 0 taken". The test actors, tokens and cards were deleted afterwards and the released 3.721.100 files were put back on the machine. NOT tested live: a weapon-group Immunity (its place in `resolveDamagePacket` was moved below the other immunities after the live run, to keep an older check whole; unit-checked, B4), a Weakness to "mundane" or "magic", a magical weapon against the mundane Immunity, a weapon of two groups, a second client.

## R-0169 — Standing up provokes, and a failed Kip Up always stands (3.721.100)

- **Ruled by Graham**, 26 December 2026: "Kip Up is not quite correct. If the attempt is a failure, the player still stands but expends 1 AP doing (normal stand action forced on the character). On a Fumble, you expend 1 AP and do nothing. Also, the Stand action should provoke reactions."
- **Corrects R-0167:** its "a Failure with no AP left stays Prone" was my reading, and wrong.
- **Changed:** `kipUpAftermath` (a Failure never stays; a new `provokes`) and `standingProvokes` in `module/combat/basic-action-conditions.mjs`; `resolveAction` raises `detectStationaryAoO(actor, "stand")` in the no-check path (the Stand action) and the rolled path (Kip Up), before Prone is removed; `TRIGGER_LABEL.stand` in `module/combat/opportunity.mjs`. `verify-fixes-3721-98` E3 and its mutations were brought to the ruling.
- **Harness:** new pair `verify-fixes-3721-100` (18 checks) and `mutate-fixes-3721-100`.
- **Live:** Foundry v14 build 367, world "Test", core 3.721.99 with the changed files over it, an encounter of three test creatures in its second round. STAND AND KIP UP, as Testing Dude (GM), a Prone character beside an enemy holding its reaction: the Stand action spent 1 AP, removed Prone and posted "provokes — standing up in your reach" offering the enemy its Attack of Opportunity; the Stand action by a character not Prone posted no offer; Kip Up Success: no AP, Prone removed, no offer; Kip Up Failure with 3 AP: 2 AP after, Prone removed, the offer posted, "The Stand action is forced on you: 1 AP spent"; Kip Up Failure with 0 AP: Prone removed, the offer posted, "no AP left to spend"; Kip Up Fumble with 3 AP: 2 AP after, Prone stays, no offer. Not tested live: the offered Attack of Opportunity taken (the offer is the existing card), Stand from the sheet button (the action was called directly).
- **Two clients, for 3.721.97 and 3.721.98:** TWO CLIENTS on 26 December 2026, Testing Dude (GM) in one tab and PC Tester (a player owning the two test characters) in another, for the reactions of 3.721.98 that had been tested on one client only. Cutting Words: the GM's NPC struck the player's caster; the question "Reaction — ZZ100 Bard … Take a reaction before the attack is rolled? Cutting Words" appeared on the PLAYER's client only; taken there, the spell's Warp and Casting Conditions questions and its cards came from the player's client (authored PC Tester), 1 PP and the reaction were spent, and the GM's Strike waited and then rolled. From the answer to the end of the cast took about 11 seconds with the dialogs clicked straight through; the attacker's wait is 30 seconds in all. Unyielding Tenacity, in the encounter: the GM dealt 30 to the player's character at 30 HP; the question appeared on the player's client; Yes: 1 HP, not Dying, Injured 1, the reaction 1 to 0, the feat 1 use to 0, resolved 3.3 seconds after the damage. With no reaction left: not asked, "has no reaction left this round", Dying. Not now: Dying, the use and the reaction kept. Charge (3.721.97), as GM on the NPC's turn: nothing targeted, the list opened, the caster 30 ft away chosen, "up to 60 ft, costing 3 AP"; the token moved 25 ft to stand beside it: 3 AP spent, the Strike rolled with "Charge Circumstance +4", the charge flags cleared. All test creatures, their tokens, the encounter and 36 cards were deleted afterwards; the world was at 34 actors and 3,354 messages before and after.

## R-0168 — A proficiency feat that would give nothing is not offered (3.721.99)

- **Asked by Graham**, 24 December 2026: "If a class gains proficiency with Light, Medium or Heavy armour, the respective Armour feats are still showing as options in the feats selection."
- **Changed:** `heldProficiencyFeats` in `module/proficiency-rules.mjs` (pure); `withFeatGates` in `module/picker-filters.mjs` hides those feats and `actorPrerequisiteStats` counts them as owned names. Shields included though not asked for (the same fault).
- **A consequence fixed with it:** "Armour Proficiency, Medium" (prerequisite "Armour Proficiency, Light") was closed to a class that had light armour without the feat.
- **Harness:** new pair `verify-fixes-3721-99` (21 checks; section B runs the picker's gates) and `mutate-fixes-3721-99`.
- **Live:** Foundry v14 build 367, world "Test", as Testing Dude (GM), the two changed files over 3.721.98. Four test characters with one class each, the general-feat gates run over the six proficiency feats of the pack (1,653 feats read). Fighter: none of the six offered. Shaman (Pillars of Faith; light armour, all shields but tower): Light armour and Light and Heavy shields not offered; Medium and Heavy armour and Tower shield offered, and Armour Proficiency, Medium open to it. Druid: Light armour not offered; Medium and Heavy offered. Wizard: all six offered; Medium and Heavy closed by their prerequisites as before. Not tested live: the picker window itself (the gates were called directly), an archetype that grants armour, a character holding the feat and the class proficiency both.

## R-0167 — Kip Up charges a Failure's Stand and a Fumble's wasted AP (3.721.98)

- **Ruled by Graham**, 24 December 2026, asked "Do you want Kip Up's AP costs charged automatically?": "Yes".
- **Changed:** `kipUpAftermath` in `module/combat/basic-action-conditions.mjs` (pure); `resolveAction` spends the AP through `spendActionCost` and adds the card's line, and Prone is removed only if the character stands. A Failure with no AP left stays Prone: a reading of "You stand normally" (the Stand action costs 1 AP), not a printed sentence.
- **Live:** Foundry v14 build 367, world "Test", as Testing Dude (GM), a test character in an encounter on its own turn, Kip Up rolled with the dialogs skipped. Failure with 3 AP: 2 AP after, Prone removed, "Standing normally costs 1 AP (the Stand action)". Failure with 0 AP: Prone stays, "No AP left for the ordinary Stand: you stay Prone". Fumble with 3 AP: 2 AP after, Prone stays, "1 AP is wasted". Fumble with 0 AP: "No AP left to waste". Success twice: AP unchanged, Prone removed. The test character, its token, the encounter and the cards were deleted afterwards.

## R-0166 — Cutting Words is offered when an enemy attacks (3.721.98)

- **Asked by Graham**, 24 December 2026: "The spell Cutting Words should prompt a reaction in the same way that Stone Shield does." Supersedes, for attacks, the cast-from-the-sheet-only half of his ruling of 28 August 2026; that cast remains.
- **Changed:** `cuttingWordsOfferRefusal` in `module/magic/cutting-words.mjs` (pure); `registerCuttingWordsOffers` in `module/magic/cutting-words-workflow.mjs` registers "Cutting Words" and "Cutting Words (for an ally)" (`forAlly`, `protects`) with the defence-offer registry; called at ready beside Stone Shield's in `scripts/trg-prime.mjs`. The spell's own gate (`dispositionReasonFor`) decides enemy and range.
- **Not done:** an offer before a skill check; an ally's offer on anything but a Strike.
- **Live:** Same session, out of an encounter, one GM client. A test caster with the spell and 10 PP, struck by an adjacent enemy: after the Strike's target list, "Reaction — ZZ98 Bard … Take a reaction before the attack is rolled? Cutting Words"; taken, the spell's own Warp and Casting Conditions questions and casting check followed, the enemy failed its Will save, "-2 circumstance penalty to their next attack roll", and the Strike that then rolled carried "Cutting Words (ZZ98 Bard) Circumstance -2"; 1 PP spent, nothing left waiting on the enemy. With 0 PP the offer's own check answered "needs 1 PP". The same enemy striking an ally beside it: the caster was asked "React to protect ZZ98 Ally before the attack is rolled?"; No reaction, and the Strike rolled with no penalty. Not tested live: a player answering from another client (the wait is 30 seconds from the question to the end of the cast, as for Stone Shield, and the cast has two questions of its own), in an encounter, out of range, a spell attack, a second caster.

## R-0165 — Unyielding Tenacity is asked at the moment it answers (3.721.98)

- **Asked by Graham**, 24 December 2026: "Unyielding Tenacity should also prompt when the character first goes into dying that day".
- **Changed:** `featDeathGuardCarriers` in `module/combat/death-guard.mjs`; three optional guard fields (`usesItemId`, `injured`, `note`); `tryDeathGuards` in `module/combat/death-guard-workflow.mjs` asks the feat's guard beside the effects' and the runes', spends the feat's use, lays Injured and says the note.
- **Live:** Same session, out of an encounter. A test character at 30 HP with the feat (1 use) dealt 31: asked "would be reduced to 0 HP … Use Unyielding Tenacity (once per day) (a reaction) and stay at 1 HP, gaining Injured 1?"; Yes left it at 1 HP, not Dying, not Unconscious, Injured 1, the feat at 0 uses, with the card and the bleed note. Dealt 5 more the same day: not asked, "cannot answer this blow — no uses remain today", and it fell Dying as usual. Not tested live: in an encounter (the reaction spent, none left), "Not now", a player answering from another client, Incredible Tenacity, a blow that kills outright.

## R-0164 — Kip Up removes Prone (3.721.98)

- **Asked by Graham**, 24 December 2026: "Kip Up use does not remove the prone condition."
- **Changed:** a `kipUp` row in `BASIC_ACTION_CONDITION_EFFECTS` (`module/combat/basic-action-conditions.mjs`): Success and Failure remove Prone.
- **Live:** Same session. A test character, Prone, Kip Up rolled seven times with the dialogs skipped: Success twice (Prone removed), Failure twice (Prone removed, "You stand normally"), Fumble once (Prone stays, "You freeze"). Not tested live: from the sheet's skill chooser.

## R-0163 — A creature that is down is not offered an Attack of Opportunity (3.721.98)

- **Asked by Graham**, 24 December 2026: "Dead or dying creatures still seem to be prompting for an attack of opportunity".
- **Changed:** `downReason` in `module/combat/opportunity-rules.mjs`; `downStateOf` in `module/combat/opportunity.mjs`, read in `hostileTokens` (left out, not listed as blocked) and `eligibleReactor` (a card answered late).
- **Live:** Foundry v14 build 367, world "Test", as Testing Dude (GM), the changed files over 3.721.97. An encounter of four test creatures in its second round. A living enemy walking out of two allies' reach: the card offered both their Attacks of Opportunity. A creature Dying 2, hostile to the mover, holding a reaction, beside it as it walked away: no card of any kind. A creature killed outright (massive damage, reaped from the encounter), beside a mover that walked away: no card. Read off the two fallen creatures before the walk: both Flat-Footed, the dead one no longer in the encounter, so under 3.721.97 neither was eligible and each was listed on the GM's "No Attack of Opportunity … nobody in reach can answer" card; with Improved Combat Reflexes, which waives Flat-Footed once a round, the Dying one would have been offered the attack. Not tested live: that feat on a Dying creature, Unconscious and Petrified, a card answered after its reactor fell.

## R-0162 — Fourteen skill actions choose their target from a list (3.721.97)

- **Asked by Graham**, 24 December 2026, in answer to whether skill actions should ask as the basic actions now do: "Lets take a look at skill actions as well".
- **Identified** from `module/data/skill-actions.mjs`: 31 of the 99 skill actions roll against a number of a target's and, with nothing targeted, warn "target a token first, or roll without one". Fourteen are used on one creature the character addresses: Aggravate, Feint, Command, Command an Animal, Coerce, Demoralise, Make an Impression, Detect Deception, Pierce Disguise, Read Emotion, Discern Secret Message, Pick Pocket, Resuscitation, Stunned Manoeuvre.
- **Changed:** `SKILL_ACTIONS_ON_ONE_CREATURE` in `module/combat/action.mjs`; `basicActionAsksForTarget` asks for those as for a basic action. A list by name, not a rule read from `against`, because the rule would ask for the seventeen below.
- **Left as they were, by Graham's ruling of 24 December 2026 (asked whether any of them should ask as well: "No"):** Hide, Sneak, Bluff, Create a Diversion, Trickery, Conceal an Object (every observer); Rally (an emanation); Barter selling and purchasing (the trader); Assess Tracks (the quarry); Ambush, Sniping (reactions after a critical); Healing Trance, Power Recovery (own level, Rest macro); Tumble (its own question).
- **Harness:** `verify-fixes-3721-97` section D (5 checks, D1 to D4 run against the real list); three more mutations.
- **Live:** Foundry v14 build 367, world "The Dimming Begins", as Testing Dude (GM), the changed file installed; `resolveAction` called for an unlinked NPC (Tress) with nothing targeted, once for each of the fourteen. Nine opened the list (Aggravate, Coerce, Demoralise, Detect Deception, Discern Secret Message, Make an Impression, Pierce Disguise, Resuscitation, Stunned Manoeuvre). Pick Pocket asked its own "where is it?" first and then opened the list. Feint, Read Emotion and Command were refused before the list because the NPC is untrained in the skill ("a Trained action"), which is the existing order; Command an Animal showed no list, and the notice seen was Command's, so it is taken as the same refusal but was not separately confirmed. Every list was cancelled: no card, no target left set, the NPC's token data equal to before. Not tested live: the four above on a trained character, a roll carried to its card, and the skill-action chooser on the sheet (the action was called directly).

## R-0161 — The other targeted basic actions choose their target from a list (3.721.97)

- **Asked by Graham**, 24 December 2026: "there are a number of other basic actions which require you to select a target first such as Aid Defensive. Can you please identify each of these for me and apply the same fix."
- **Identified** from `module/data/basic-actions.mjs`: eight core basic actions are used on a creature and did not ask. Seven roll against a number of the target's and, with nothing targeted, warned "target a token first, or roll without one for the GM to compare" and rolled with no DC: Aid Defensive, Aid Offensive, Shield Bash (Defence), Disarm Attack (Attack DC), Grapple Attack, Shove Attack (Fortitude DC), Trip Attack (Acrobatics DC or Fortitude DC). Coup de Grace stopped with "select the helpless opponent's token first".
- **Changed:** `basicActionAsksForTarget` in `module/combat/action.mjs` (pure). `resolveAction` in `module/combat/action-workflow.mjs` calls the core's `promptTargetSelection` just before it reads the target, so before the module hook, the reach check, the AP and the roll. A cancelled list returns. Coup de Grace's stop and its description no longer say "first".
- **Left as it was:** the list's "Continue anyway" (an empty choice) rolls with no target; with several creatures targeted the first is used, as before; reactions resolved for the character (`reachExempt`), a shared roll (`presetDice`, `dcOverride`) and a skipped dialog are not asked; skill actions and module actions are not asked.
- **Harness:** `verify-fixes-3721-97` section C (11 checks, C1 run against the real action list) and ten more mutations in `mutate-fixes-3721-97`.
- **Live:** Foundry v14 build 367, world "The Dimming Begins", as Testing Dude (GM), the changed files installed over 3.721.96; pressed from the sheet of an unlinked NPC (Tress), no encounter running, nothing targeted. Each of the eight opened its list ("Aid Defensive — Choose Your Target" and so on) with the ten tokens of the scene; Cancel left no card and no notice. Coup de Grace with a creature 35 ft away picked from the list: refused with "Echo (1) is 35 ft away — it must be adjacent", so the picked creature is the one read. Trip Attack with nothing ticked: the list's own "No target selected" warning, and Go back returned to the list. Aid Defensive with a creature already targeted: no list. Not tested live: a roll carried through to its card (no creature stood within the NPC's reach, and nothing in the campaign world was moved), the reaction path (Guardian Defence), the modifier-key skip. Afterwards: 788 chat messages as before, no encounter, the NPC's token data equal to before.

## R-0160 — Charge chooses its target from a list (3.721.97)

- **Asked by Graham**, 24 December 2026: "It asks you to select a target first. I would like it to produce a drop down like strikes, hunt prey and death mark from which you select your target."
- **What it did:** `module/combat/action-workflow.mjs` read the user's first target and, with none, stopped with "Charge: target the creature you are charging first."
- **Changed:** `chargeTargetChoice` in `module/combat/charge.mjs` (pure) decides: exactly one creature targeted other than the charger is the target; anything else asks. The action then calls the core's `promptTargetSelection`, as Hunt Prey has since R-0153, before the charge is armed or the action taken. After the list: one creature is the target; several, or the charger's own token, or none is refused with a notice.
- **A change in behaviour worth knowing:** with several creatures targeted, Charge used to take the first of them without saying which. It now asks.
- **Not changed:** `armCharge`, the armed move and its validation, the Strike on arrival.
- **Harness:** new pair `verify-fixes-3721-97` (22 checks) and `mutate-fixes-3721-97` (11 mutations).
- **Live:** Foundry v14 build 367, world "The Dimming Begins" at Graham's instruction, as Testing Dude (GM), the two changed files installed over 3.721.96; an encounter of one unlinked NPC (Tress), pressed from its sheet. No target: the list opens, titled "Charge — Choose Your Target", every token on the scene a row. Cancel: nothing armed, no card. Own token chosen: "Charge: you cannot charge yourself." Two chosen: "Charge: you charge a single creature. Choose one." Two targeted beforehand: the list opens with both ticked; one unticked and confirmed arms the Charge on the other ("Charging Merrick, currently 25 ft away", up to 50 ft, 3 AP). One creature targeted: armed with no list. Not tested live: the move itself and the Strike on arrival (their code is unchanged; a move beside player characters could have raised an Attack of Opportunity prompt for a connected player). Afterwards the encounter and the two test cards were deleted and the NPC's flags put back; its token data compared equal to before.

## R-0159 — The In Sunlight condition is removed once (3.721.96)

- **Found** in the TRG Prime Codex's live checks, 23 December 2026; fix asked for by Graham the same day ("Yes please"), and released on his word: "Yes please release all".
- **What was wrong:** when a creature loses its Sunlight ability, `dropInSunlightCondition` in `module/sunlight-workflow.mjs` removes its In Sunlight condition. A template coming off (Fiends & Fables' Vampire) deletes its items in one go; each deletion ran the removal, and each read the condition before the first had deleted it. Seventeen of them then failed with "In Sunlight remove failed ... does not exist" in the console. The character ended up correct.
- **Changed:** one removal at a time per actor, as `ensureInSunlightCondition` has had for adding it since 3.721.81. A removal already running for the actor is waited on.
- **Harness:** `verify-fixes-3721-81` B4b; `mutate-fixes-3721-81` gains "removals run side by side again" and its "removed without lifting" mutation is re-anchored. Both pass, with `verify-`/`mutate-fixes-3721-79` and `-rolled-auras-sunlight`; `verify:names` and `verify:callers` pass. The rest of the harness was not re-run for this change.
- **Live** (Foundry v14 build 367, world "Test", the changed file installed for the check and the released file put back afterwards): Vampire applied to a copy of a player character and removed. Before: 17 warnings. After: none; the condition and the Sunlight Weakness ability both gone.

## R-0157 — A granted trait is no longer stored again at every save (3.721.95)

- **Asked by Graham**, 23 December 2026, of a character whose traits read "Vesperyn" 51 times: "why Vesperyn 51 times?" Fix and release on his word the same day: "Yes make the traits fix".
- **Cause:** the Pillars of Faith feat Vesperyn (and its ability Shared Unliving Base Mods, and the core's Half-Orc and Furini) grant a trait with an Add change on `system.details.traits`. The sheet's Creature Traits box was filled from the derived line, and the sheet submits the whole form on every change: each save stored the granted trait, and the effect added it again. The fault fixed at 3.666.4 for the three defence lists; the traits line was left out of that fix. In his Test world six characters held 10 to 107 copies.
- **Changed, the same three parts as 3.666.4:** `module/sheets/actor-sheet.mjs` and `templates/actor/actor-sheet.hbs`: the box is filled from the stored line (`traitsStored`) and what effects add is listed under it (`traitsGranted`). `module/documents/actor.mjs` `prepareTextLists`: the derived line is de-duplicated by `tidyDefenceList` (its own non-de-duplicating tidy removed). `module/migration.mjs` `migrateBakedTraits`, gated at 3.721.95, schema raised from 3.721.85: a stored line with a repeat is cleaned by `bakedDefenceList` against the traits the actor's enabled effects add (`traitEntriesAddedBy`, new in `module/defence-lists.mjs`). World actors and unlinked tokens.
- **Not changed:** `creatureTraits()` and everything that reads traits (they already split, trim and take each once); `details.grantedTraits`; the granting effects; compendium actors (fixed when next saved, since the sheet now saves only what was typed).
- **Harness:** new pair `verify-baked-traits` (18 checks) and `mutate-baked-traits` (16 mutations). `verify-fixes-3721-85` B3 and `verify-fixes-3721-39` accept the raised schema; `mutate-fixes-3721-85` re-anchored to it.
- **Checks:** `verify:names`, `verify:callers`, `verify:self` pass; 510 verify files pass (all but `verify-checks-read-source`, not finished in the container); 14 of 507 mutation files run, all pass, 493 not run. Detail in `Reports/release-notes-3.721.95.md`.
- **Live, after release** (Foundry v14 build 367, world "Test"): the migration cleaned seven actors (Valmorious 107 entries, Valmorius 97, Valmorius 2 90, Valmorius 3 50, Hishtar 50, Kharon 10, Syn 2) to an empty stored line, each still reading its trait from the effect; six actors with no repeat were left as typed. On a copy of Kharon three sheet saves stored nothing; typing "Evil" stored "Evil" and the line read "Evil, Vesperyn, Unliving".
- **Noted after release:** the release commit also carried LevelDB housekeeping files of `packs/alchemical` renamed by a harness run (log and manifest numbers). Its 50 entries are identical to 3.721.94's.

## R-0156 — Average Party Level rounds down (3.721.94; CR-1)

- **Ruled by Graham**, 22 December 2026, on the TRG Prime Codex audit's question about rounding: "The default as explained in the Core Rulebook is always round down unless a specific rule states otherwise." Released on his word, 23 December 2026: "Yes please release".
- **Before:** `averagePartyLevel` in `module/rewards.mjs` returned `Math.floor(exact + 0.5)`: the nearest level, a half rounding up. Levels 7, 7, 6, 6 gave APL 7.
- **Changed:** it returns `Math.floor(exact)`. One line and its comment. The exact average is still returned.
- **Not changed:** its two callers, `module/party-dashboard.mjs` and `module/party-rewards-workflow.mjs`; the EL − APL table; Effective Level.
- **Harness:** `verify-block38-rewards` A8 re-anchored to the ruling (7/7/6/6 gives 6; 4/5 gives 4; 5/5/5/6 and 6/6/6/5 give 5) and `mutate-block38-rewards` now breaks it both ways (nearest, and up). `verify-party-sheet-stage2` D3 re-anchored (3.5 gives 3). No new pair: the rule is one the existing pair already holds.
- **Checks:** `verify:names`, `verify:callers` and `verify:self` pass. All 509 per-rule verify files pass (every one but `verify-checks-read-source`, which does not finish in the container it was run in). Of the 505 mutation files, 13 were run: the 7 that read `rewards.mjs` or the party sheet's summary and 6 others that carry the version anchor; all 13 pass. The other 492 were not run. A static count of every mutation anchor against `rewards.mjs` shows only the two re-anchored here changed. Not run live before release.

## R-0155 — A level rule a module can supply (3.721.93; CP-1 and CP-2)

- **Asked by Graham**, 23 December 2026, on the TRG Prime Codex module's proposals CP-1 and CP-2: "1. Yes"; and on Class Bonus for creatures, "2. Yes, class bonus keeps increasing in the same increments". Released on his word the same day: "Yes, please merge".
- **Before:** a character's level came from two fixed numbers, `XP_PER_LEVEL` (10,000) and `MAX_CHARACTER_LEVEL` (20); a level past a class table read its last row; Class Bonus stopped at 6. A module could change none of them.
- **Changed**, all inert unless a module registers:
  - `module/module-api.mjs`: registry `levelRules`; `registerLevelRule(key, { xpPerLevel, maxLevel, extendProgression })`; `levelRuleFor(actor)`; `extendedProgressionRow(ctx)`. Published in `module/module-api-workflow.mjs`.
  - `module/config.mjs`: `levelForXP`, `xpForLevel`, `xpForNextLevel` and `deriveLevelFromXP` take the rule, defaulting to the core's own; `classBonusForLevel(level, { epic })`.
  - `module/documents/actor.mjs`: `prepareIdentity` and the three other places that read a level from XP pass `levelRuleFor`; Class Bonus is asked with `epic` when the campaign maximum is above 20, for every actor type.
  - `module/class-progression.mjs`: a level past the table asks `extendedProgressionRow`; `extended` on the resolved row.
- **Not changed:** feat picks, ability increases, Conviction, invested items, Hit Points and Skill Points (already formulas); `rewards.mjs`'s treasure guide and starting wealth, which stop at 20; NPC levels.
- **Harness:** new pair `tools/verify-cp1-level-rule.mjs` (27 checks; the registry, the level arithmetic and the class row are driven; the actor document is read) and `tools/mutate-cp1-level-rule.mjs` (21 mutations, all caught). Re-anchored for the changed lines: `verify-block38-rewards` D2 and L1, and one mutation in `mutate-classes`.
- **Checks:** `verify:names`, `verify:callers` and `verify:self` pass. All 509 per-rule verify files pass (every one but `verify-checks-read-source`, which does not finish in the container it was run in). Of the 505 mutation files, the 75 that read a changed file were run: 70 pass and 5 fail exactly as they did before the change (`mutate-block9c-core`, `-ea-block6c-core`, `-fixes-3721-5`, `-fixes-3721-64`, `-module-feats`); the other 430 were not run. Every quoted `from:` anchor in all of them was counted in the five changed files before and after, and only the re-anchored one in `mutate-classes` differs. At 3.721.93 the three structural checks and the 509 verify files were run again and pass. Live in Foundry 14.367 with the Codex module 0.13.0 (that module's CODEX_TEST_REPORT.md, L1 to L10): a Human Fighter to Level 30, a Level 25 creature's Class Bonus, and everything back to 20 with the rules off.

## R-0154 — A seam for Codex Chapter 28 Chaos Results (3.721.92; CP-8)

- **Asked by Graham**, 22 December 2026, approving the TRG Prime Codex module's proposal CP-8: "Yes make the core change please." Released on his word the same day: "you are authorised to publish".
- **Before:** with the "Chaos Results" setting on, a check was flagged Chaos and its degree left as the total gave it; an attack's Fumble Check that failed on an unmodified 1 rolled the fumble table. Codex 3.16 Chapter 28 (optional rules) makes a skill or save Chaos a Success, and makes an unmodified 1 followed by a Fumble Check of unmodified 1 Chaos "instead of a confirmed Fumble". A module could only say so on a second card, after the core had acted.
- **Changed**, all inert unless a module has registered and its `active()` is true:
  - `module/module-api.mjs`: registry `chaosRules`; `registerChaosRules(key, { active })`; `chaosRulesActive()`. Published in `module/module-api-workflow.mjs`.
  - `module/dice/check.mjs`: `#chaosIsSuccess()`, asked in `evaluate()` and `reroll()` once the dice are known. For a `skill` or `save` check that is Chaos, not flat, with no automatic difficulty and not opted out (`chaosSuccess: false`), it sets `_outcomeArgs.auto = "success"`, which `buildOutcome` already reads and the card already stores as `autoArg`. `reroll()` now re-reads `auto` from the difficulty, so a first throw's Chaos Success does not carry to the second. `trgPrimeCheckResolved` carries `chaos`.
  - `module/combat/attack-workflow.mjs`: `confirmAttackFumble` takes `attackFace`, `melee` and `thrown` from both its callers; on `attackFace === 1` and a Fumble Check unmodified 1 it posts a "Chaos" card, calls `Hooks.callAll("trgPrimeAttackChaos", { attacker, weapon, trigger: "fumble-check", melee, thrown })` and returns by the averted path. `trgPrimeStrikeResolved` carries `unmodified`.
- **Not changed:** the Dying Check (it rolls its own dice in `dying-workflow.mjs`, not a `TRGCheck`); spell checks, Initiative and flat checks (by the type test); Vicious's automatic fumble (no check is rolled); an unmodified 2 from non-proficiency or Clumsy (`attackFace` is not 1); the extra d20 an unmodified 20 calls for, which the module rolls from the hook.
- **Known edge:** Dual Minds rolls a save twice and keeps the better. If the kept throw is the first and it was Chaos, its Success stands but its "Chaos" detail line may have been cleared by the second throw.
- **Harness:** new pair `tools/verify-cp8-chaos-seam.mjs` (29 checks; the registry is driven, the check and the Strike are read) and `tools/mutate-cp8-chaos-seam.mjs` (17 mutations, all caught). Re-anchored for the changed lines: `verify-block2-core` A6 (window 6600 to 6800), `verify-block5-core` D3 and D5, `verify-chapter6-gear-161-170` F3b, and one mutation in `mutate-block5-core`.
- **Checks:** `verify:names`, `verify:callers` and `verify:self` pass. All 508 per-rule verify files pass (every one but `verify-checks-read-source`). Of the 504 mutation files, the 296 paired with a verify file that reads a changed file were run: 278 pass and 16 fail exactly as they do on `main` at 3.721.91 (an anchor missing or doubled, or one mutation not caught, in `mutate-archetype-abilities`, `-block2-core`, `-block9c-core`, `-chapter7-critical-211-220`, `-ea-block6c-core`, `-dedicated-rows`, `-defence-lists`, `-drive-3622`, `-effect-expiry`, `-ff30-codex`, `-fixes-3721-64`, `-fixes-3696-0`, `-fixes-3721-16`, `-fixes-3721-5`, `-fixes-3721-9`, `-module-feats`); two did not finish. The other 208 were not run; every quoted `from:` anchor in all 504 was counted in the four changed files before and after, and only the re-anchored one differs. Live in Foundry 14.367 with the Codex module 0.11.0 (that module's CODEX_TEST_REPORT.md, S1 to S12). At 3.721.92 the three structural checks and the 508 verify files were run again and pass, and the 167 version anchors in the mutation files each match once. **The whole `npm run verify` was not run to the end**: in the container it was run in, `verify-checks-read-source`, its mutation file and `mutate-fixes-3685-3b` do not finish, on `main` either.

## R-0153 — Hunt Prey chooses its prey from a list (3.721.91)

- **Asked by Graham**, 19 December 2026: "At the moment the character that uses this must select a target first. I would like to change it so that a target can instead be selected from the target drop down the same way Death Mark is implemented."
- **Before:** Hunt Prey's Use read the user's first Foundry target and, with none, stopped: "Hunt Prey: target the creature first, then press Use."
- **Changed** `module/feats-workflow.mjs` ("hunt prey"), as Death Mark (3.721.64, R-0126):
  - exactly one target set: that creature, as before;
  - otherwise the core's `promptTargetSelection` asks ("Hunt Prey — Choose Your Prey"); cancelling stops with nothing spent; more than one chosen is refused (the prey is a single creature).
  - The choice comes before the Concentrate check and the 1 AP, so a cancelled choice costs nothing. Everything after (the flag, the class bonus, Hunter's Method, the card) is unchanged.
- **Not changed:** Death Mark keeps a typed-name fallback for a mark with no token; Hunt Prey has none, because its bonus is scoped to the prey's token and a name would scope nothing.
- **Checks:** verify-fixes-3721-91; mutate-fixes-3721-91.

## R-0152 — The aura toggle reads a trait printed in the text (3.721.90)

- **Found by Graham**, 19 December 2026: "Okay I have just added a Marilith to the map and cannot turn aura off anywhere?"
- **Cause:** the Marilith's Aura of Command emits an aura, and its text prints "Aura of Command (aura, divinity, enchantment)", but its Traits field is blank, so `hasAuraTrait` (3.721.89) said no and the sheet showed no toggle. A survey of every pack found one other: the Khavar's Aura of Paranoia ("(aura, divinity, mental)"). Both are in the Fiends & Fables creatures pack.
- **Changed** `module/aura-toggle.mjs`: when the Traits field is blank, `hasAuraTrait` reads the trait list printed in brackets straight after the item's name at the start of its text. A filled Traits field is still the only source when there is one.
- **Not changed:** aura-giving feats whose own text prints no Aura trait (Harmonious Aura, Beacon of Hope, Radiant Presence and others) still get no toggle, as Graham's rule names the Aura trait.
- **Checks:** verify-fixes-3721-90; mutate-fixes-3721-90.

## R-0151 — An aura toggle on Aura-trait feats and abilities (3.721.89)

- **Asked by Graham**, 19 December 2026: "At the moment any ability with the Aura trait is always turned on. Any ability with the Aura trait needs a toggle button so that the aura can be turned off. This would be a free action."
- **Before:** only an ability's Active box (item sheet) switched its aura off, and the circle on the map stayed; a feat's aura could not be switched off at all.
- **Added** `module/aura-toggle.mjs` (rule): the switch is `flags.trg-prime.auraOff` on the item, on by default; it turns off the item's auras only, not its other declarations. An ability with Active unticked still counts as off.
- **Changed:**
  - `aurasOf` (creature-auras.mjs) skips an item switched off, so its saves, terrain and ally effects all stop.
  - `updateItem` (creature-aura-workflow.mjs) redraws the circle when the switch or an ability's Active box changes.
  - The actor sheet shows a toggle on each of the seven feat and ability tables for a feat or ability with the Aura trait that emits an aura. Clicking it flips the switch and posts "X turns Y off (a free action, 0 AP)". Turning an ability on also ticks its Active box.
- **Not given a toggle:** spells (cast, with a duration), gear (the Censer has its own lit state; runes are commanded), and Aura-trait items with no automated aura (Telepathy, Honourable Legacy, Beacon for the Departing).
- **Checks:** verify-fixes-3721-89; mutate-fixes-3721-89.

## R-0150 — The chat keeps hidden creatures hidden (3.721.88)

- **Asked by Graham**, 19 December 2026: "This is working but the chat log still gives the game away. So I need the chat log to not show any information to players involving actors that are hidden to them."
- **Hidden to a player:** a token the GM has hidden, or a combatant the combat tracker hides.
- **Added** `module/chat-secrecy.mjs` (rule) and `module/chat-secrecy-workflow.mjs` (hooks):
  - **A hidden creature's own message** (speaker token hidden, or a linked actor whose tokens on the scene are all hidden) is made a whisper to the GMs in `preCreateChatMessage`, on the creating GM client. Its text never reaches a player.
  - **A message that mentions one**, on a player's client (`renderChatMessageHTML`): each hidden name (unless a visible creature shares it) reads "an unseen creature", in text and in title/alt/tooltip attributes, and the hidden creature's pictures are removed.
  - Revealing or hiding a token, or a combatant, re-draws the last 100 messages on players' screens.
  - The GM's view is unchanged.
- **Checks:** verify-fixes-3721-88; mutate-fixes-3721-88.

## R-0149 — Reports moved to Reports/ (3.721.87)

- **Asked by Graham**, 19 December 2026: "My trg-prime system file is filling up with live-testing reports and release notes. I would like you to move all of these to an adjacent folder called Reports and moving forward place all such files in that folder." Asked, he chose the folder inside trg-prime and all the reports.
- **Moved** 347 files to `Reports/`: release notes, live-testing reports, handovers, party-sheet reports, the token finding, and the TRG_CORE_ / TRG_PRIME_ audit and test reports. `CHANGELOG.md`, `TRG_PRIME_REPAIR_LOG.md` and `TRG_CORE_API_REFERENCE.md` stay at the root.
- **Tools repointed:** 91 references in 76 files, and `audit-inventory`'s scan of live-testing reports.
- **New check:** `verify-reports-folder` fails if a report lands at the root, or if this version's release notes are not in `Reports/`. No game code changed.

## R-0148 — Awareness-based target selection (3.721.86)

- **Asked by Graham**, 19 December 2026, in a brief ("Awareness-Based Target Selection"): a target list holds only creatures the acting character is aware of, or that are active participants in the current combat; either is enough.
- **Before:** every list (`promptTargetSelection`) offered every token on the scene, GM-hidden ones included. Actions and item uses read Foundry's targets with no check.
- **Limitation found:** awareness in TRG Prime is a set of conditions on the creature itself (Hidden, Concealed, Invisible, Undetected, Unnoticed), global rather than per observer. **Smallest extension:** a per-token "detected by" list (`flags.trg-prime.detectedBy`, observer actor uuids). The GM fills it from the unseen token's HUD ("Detected by…"), and it is cleared when the creature stops being Undetected.
- **Rule** (`module/combat/target-eligibility.mjs`, `targetEligibility`): a target is eligible if it is the actor itself, or if it is not Undetected/Unnoticed, or if the observer is in its detected-by list, or if it is on the same side (both Friendly or both Hostile; confirmed by Graham), or if it is on the combat tracker: a combatant of an encounter not tied to another scene, matched by token, or by actor for a linked character (Graham: "A character should be able to target an Actor from the dropdown if that actor is on the combat tracker"). A hidden combatant counts only for the GM. A GM-hidden token is never offered to a player.
- **Applied to the target list only** (`promptTargetSelection`): it offers the eligible tokens, plus any token the user has already targeted by hand, and checks the ticked ones again on confirm. **Targeting by hand is not touched** (Graham: "Targeting manually (using shift T) should be unaffected"): no T-key gate, and nothing drops a user's targets; actions, attacks and casts read them as before. Areas are untouched.
- **Re-scoped:**
  - verify-self-target A3: the list's only filter is the rule, which keeps the actor first.
  - verify-dedicated-rows E5: `candidateTokens(actor)`.
  - mutate-self-target: two mutations re-anchored.
- **Hostile NPCs start hidden** (Graham, 19 December 2026: "all NPC actors that are added to the scene begin hidden by default"; asked, he chose "Both", "Hostile NPCs only", and that allies on the same side still know). A token of an NPC actor placed with a Hostile disposition is GM-hidden as it is created (`preCreateToken`) and made Undetected by the client that placed it (`createToken`). World setting "Hostile NPCs start hidden", on by default. A Codex creature's split twin and the allies it calls are placed with `trgKeepRevealed`.
- **Checks:** verify-fixes-3721-86; mutate-fixes-3721-86.

## R-0147 — Every player character's token linked (3.721.85)

- **Reported by Graham**, 19 December 2026: Fly cast on Valmorious's token showed nothing on his sheet; "a fix for all PC's to be linked should already be there as I thought this had been a long time ago. If not, go ahead and fix please."
- **Found:** since 3.633.1 a new character's prototype token defaulted to linked, but `_preCreate` let the incoming data override it, so a duplicated or imported character (Valmorious) kept an unlinked token. The spell landed on the token's own copy.
- **Fixed** in `module/documents/actor.mjs` `_preCreate`: a character's prototype token is always linked.
- **Migration** (schema 3.721.85, `migrateCharacterTokenLinks`): every existing character's prototype token is linked. Unlinked character tokens already on a scene are listed in the migration report, not converted, because each holds its own changes.
- **Checks:** verify-fixes-3721-85; mutate-fixes-3721-85.

## R-0146 — Hover a sheet item's name for its description (3.721.84)

- **Asked by Graham**, 19 December 2026: "yes to have the same hover on character sheet" (following R-0145).
- **Added** in `module/sheets/actor-sheet.mjs` `_onRender`: every `.item-row[data-item-id] .item-name` gets its owned item's UUID and `attachHoverDescriptions` shows the item's description on hover, as the pickers do.
- **Changed** in `module/picker-workflow.mjs`: only compendium descriptions are kept between hovers, because a sheet item can be edited; each element is bound once (`data-hover-bound`), because the sheet re-renders over the same elements.
- **Checks:** verify-fixes-3721-84; mutate-fixes-3721-84.

## R-0145 — Hover a picker row for its description (3.721.83)

- **Asked by Graham**, 19 December 2026: "hovering over a feat name (in the selection menu) to bring up just the description would save me having to click many times looking for the thing i wanted! This would also be useful for spells and every item that is added to the sheet."
- **Added** in `module/picker-workflow.mjs`: `attachHoverDescriptions` shows a row's name and enriched description in Foundry's tooltip, beside the list, when the row is hovered; it is loaded the first time (`fromUuid`) and kept. Every `pickFromPack` row carries `data-uuid` (feats, spells, abilities, equipment, the spellbook pickers, every list a character picks from), and the spell preparation checklist (`memorisation-workflow.mjs`) marks its rows the same way: an owned book spell by its own UUID, a compendium spell by its pack's.
- **Styles:** `#tooltip.trg-hover-tooltip`, at most 420 px wide and 60% of the window high, scrolling.
- **Checks:** verify-fixes-3721-83; mutate-fixes-3721-83.

## R-0144 — The fumble card's buttons do something (3.721.82)

- **Reported by Graham**, 19 December 2026: "A 100 rolled on a melee fumble produces an item on the chat card but when clicked it does nothing. This should trigger a basic save against the damage rolled."
- **Cause:** `applyFumbleRiders` (3.582.0) printed two buttons on the Fumble! card, `fumbleLevelDCSave` (every table's 100: "Make a basic Fortitude Saving throw with a DC equal to your Level DC (Hard) inflicting damage to yourself and a potential critical based upon the result") and `fumbleInteractEscape` ("until you spend 2 Interact actions to free yourself"), and stored their flags. Nothing listened for either.
- **Fixed:** both are bound in `dice/check-card-interactions.mjs`, beside the critical rows' buttons, and retire once done.
  - The save (`resolveFumbleLevelDCSave`): the weapon's damage is rolled once (base dice + BAB dice + Strength, none for a missile weapon; kept on the card at the fumble), and each creature saving makes the basic save against it through `basicSaveHit`, which every basic save uses: the degree's share of the damage and its critical. As a weapon's blow (neither magical nor an area: `basicSaveHit` gains `magical`/`area`, default true). Unarmed 100's "All targets including yourself" is the fumbler and the creatures they have targeted.
  - The escape (`resolveFumbleInteractEscape`): 1 AP per Interact, checked and spent in an encounter; the condition the row named is removed.
- **Checks:** verify-fixes-3721-82; mutate-fixes-3721-82.

## R-0143 — In Sunlight is carried switched off, and switched on and off (3.721.81)

- **Reported by Graham**, 19 December 2026, after 3.721.79: "taking Unliving Vampire does not add the condition straight away. Secondly, the condition when added should always be inactive by default. Thirdly, turning the condition off does not remove Injured and Slowed."
- **Cause of the third:** the Effects tab's switch disables an effect (`effectToggle`: `disabled: !disabled`); it does not delete it. Only `createActiveEffect` and `deleteActiveEffect` were watched, so switching In Sunlight off on the sheet left injured 2 and slowed 2 in place.
- **Fixed** in `module/sunlight-workflow.mjs`:
  - `updateActiveEffect`: In Sunlight switched on applies the weakness; switched off lifts it (when no other In Sunlight is on).
  - `ensureInSunlightCondition`: a creature with Sunlight Weakness or Vulnerability is given In Sunlight, switched off, when it gains the ability (`createItem`, so Unliving Vampire's grant gives it at once) and, once at `ready` by the GM, for every actor in the world that has the ability and not the condition. Added switched off, nothing is applied.
  - Losing the ability (`deleteItem`) lifts the weakness and removes the condition.
  - **Found in the live test:** Unliving Vampire grants five items in one go, each fires `createItem`, and each check ran before the first condition existed, so four were made. The check now runs one at a time per actor (`ensuring`).
- **And in `documents/actor.mjs` `toggleStatusEffect`:** for In Sunlight, a toggle with one already present switches it on or off instead of deleting it (Foundry's own toggle deleted the switched-off one on the first click and added a fresh one on the second).
- **Checks:** verify-fixes-3721-81; mutate-fixes-3721-81. verify-fixes-3721-79 B1 widened for the new line.

## R-0142 — Press the Advantage does what it says (3.721.80)

- **Reported by Graham**, 19 December 2026: "Press the Advantage the core Fighter Class ability does not seem to work at all. It displays in the chat log but doesn't do anything."
- **Cause:** on each trigger (a critical hit, a successful Shove/Trip/Disarm/Grapple, an enemy disabled, or the Use button) `maybePromptPressTheAdvantage` only posted a card saying the Fighter "may Step 5 feet or Interact". Nothing made the Step free, so a drag was charged as a Stride, and nothing made the Interact.
- **Fixed** in `combat/attack-workflow.mjs` (`askPressTheAdvantage`) and `fighter.mjs` (`pressTheAdvantageLeg`): the Fighter's owner is asked Step 5 ft / Stride (13th: half land Speed, rounded down to 5 ft) / Interact / Not now. A Step or Stride is armed as a free compound leg (no AP; a Step provokes no reactions, a Stride provokes as a Stride does; it must be the next action, `nextAction`), as Agile Display's and Skirmish's Steps are. An Interact is the core's Interact at 0 AP. Declined, the round's use is still spent ("immediately"). A client that does not own the Fighter keeps the old card.
- **Unchanged:** the four triggers, once per round (reset at the start of the Fighter's turn), the Stride's placement rule on the card rather than in geometry.
- **Checks:** verify-fixes-3721-80; mutate-fixes-3721-80.

## R-0141 — Sunlight Weakness is the In Sunlight condition (3.721.79)

- **Asked by Graham**, 19 December 2026: Sunlight Weakness "produces a message in the chat log every round in a combat and is very busy. I would like you to create this as a condition that the player can check on or off manually." His answers: ticking applies injured 2 and slowed 2, unticking puts back what was there; remove the scene and token Sunlit settings; Sunlight Vulnerability's damage still applied each turn while ticked, with a short card; the per-turn reminder card goes entirely.
- **Added:** the **In Sunlight** condition (`inSunlight`, token HUD and sheet). Ticked on a creature with Sunlight Weakness or Vulnerability (`sunlightAbilityOf`, the turn-start reader), `applySunlight` applies injured 2 and slowed 2 once and records what they replaced; unticked, `liftSunlight` restores it (`sunlightRestore`, unchanged). Run by the client that ticked it, so a player needs no GM online. Ticked on any other creature it is a marker and does nothing.
- **Turn start:** no Sunlight card at all. With In Sunlight ticked, Sunlight Vulnerability deals its 2 Essence per level with one short card. Pillars of Faith's Fast Healing stays suppressed while the weakness applies.
- **Removed:** the Sunlight fields in Scene and Token config, their update hooks, `sunlightState`/`sunlightStateOfToken`, and both turn-start cards. Old scene and token flags are left in place, unread.
- **Found in the live test, fixed here:** Injured ADDS, so a creature already injured 1 became injured 3 in the sun, and `sunlightRestore` read the 3 as "raised past the sun's 2 by something else" and kept it when the sun ended (a bug since 3.627.0). The weakness now records what the creature held just after (`after`), and the restore takes off exactly the sun's share (after − before), leaving anything added since. A record without `after` is restored the old way.
- **Pillars of Faith 0.13.6:** Sunlight Weakness's and Unliving Vampire's text now say to tick the condition.
- **Checks:** verify-fixes-3721-79; mutate-fixes-3721-79. verify-rolled-auras-sunlight B1, B5–B8 re-scoped (and two mutations).

## R-0140 — The item sheet no longer saves worked-out values as entered ones (3.721.78)

- **Reported by Graham**, 19 December 2026: during a session a weapon with a Potency I rune reached +6 item bonus to attack.
- **Cause:** `_applyRunes` sets `system.attackBonus` to the entered value (`_source`) plus the runes' bonus, every preparation, correctly. The item sheet's Attack Bonus box showed that derived total under the stored field's name, and the sheet submits every field on any change (`submitOnChange`). So each save of the weapon's sheet, for any reason, wrote the total back as the entered value, and the rune was added on top again: +1, +2 … +6 after five saves. The same leak as R-0133 (the Wizard's HP field), on the item sheet.
- **Same leak, two more fields:** a companion's natural attack grown by size (`_resizeNaturalAttack`): the grown damage saved as printed, and grown again from it; a natural attack's always-ready `equipped`, saved as stored.
- **Fixed** in `module/sheets/item-sheet.mjs` and `templates/item/item-sheet.hbs`: the three boxes show and save the entered value (`_source`). Beside them: "+1 from runes: +N in all", the grown damage at its size, and "always ready".
- **Not repaired automatically:** an entered bonus already inflated cannot be told from one a GM typed on purpose. A weapon that climbed should have its Attack Bonus box set back (to 0 for a pack weapon).
- **Checks:** verify-fixes-3721-78; mutate-fixes-3721-78.

## R-0139 — A Spell Adder pays where the pool cannot (3.721.77)

- **Found in the live test of R-0138**, 18 December 2026: Valmorius 2, 0 PP and one Spell Adder use left, cast Reaper's Resonance (1 PP) and was refused "costs 1 PP (1 base + 0 warp); only 0 remain" before the adder was offered. Graham: "Yes you should fix that". A Spell Adder casts a spell "with no power point cost" (the familiars pack's Spell Battery, which defines it).
- **Cause:** the PP test (both branches: the core's, and the one with a discount or a module's PP source) refuses before the Spell Adder is offered, which is after the warp and the target cap.
- **Fixed** in `module/magic/cast-workflow.mjs`: the adder's uses are read by one closure, `spellAdderUsesToday`, used by the PP test and the offer. When the pool (with any rod or module draw) cannot pay but a use is left, the test lets the cast on and keeps its refusal; the offer then asks as before, and if it is declined the same refusal is given there. Nothing is spent before the offer, so a cast cancelled in between costs nothing.
- **Not covered, deliberately:** a surcharge the pool cannot meet on its own (the adder pays the spell's PP only), a ritual variant (its PP are substituted), Spell Storing (it spends the pool and returns before the offer) and a released stored spell. The PP-per-cast cap still applies.
- **Checks:** verify-fixes-3721-77; mutate-fixes-3721-77.

## R-0138 — A built wondrous item can be carried, not worn (3.721.76)

- **Reported by Graham**, 18 December 2026: a book he built with a +1 Spell Adder did not offer a free cast. "Ah this is the issue, the item is a book and only needs to be invested to add the bonus, not held."
- **Cause:** every wondrous item must be invested and worn (R16 of block 37, 3.617.0); only an item whose abilities are all containers was exempt. A book is carried, so its adder never counted.
- **Added:** the wondrous item builder's "Carried, not worn" tick box (`build.carried`, stored as `flags.trg-prime.wondrous.carried`). Such an item works once invested, worn or not; with "Works without investment" too, it works whenever carried. R16 is unchanged for every item without the box. An existing built item takes it by being edited.
- **One phrase for what an item needs** (`wondrousNeeds`: invest and wear it, wear it, invest it, carry it), used by the item's Use refusals, the sheet's item-line tooltip, the build card and the item's description.
- **Checks:** verify-fixes-3721-76; mutate-fixes-3721-76. Re-anchored: mutate-block37 (R16) and mutate-fixes-3721-56 (E9), whose return lines now read `carried`.

## R-0137 — "Applied by hand" no longer lists what is applied (3.721.75)

- **Reported by Graham**, 18 December 2026, with a screenshot of the Magic Items tab's "Applied by hand" card: "Acts as a Spell Adder +1." and "Holds 50 lbs and always weighs the same, whatever is in it."
- **Cause:** both abilities are flagged `reported` in `wondrous-data.mjs` from before they were modelled, and `wondrousBonusesFor` still pushed their notes into `reported`, which the card lists. A wondrous Spell Adder has paid for casts since 3.332.0 (`magic/spell-adder.mjs`); the Never-Ending Stash Sack's weight and capacity are the Stowed tick box's since 3.617.0 (`stowage.mjs`).
- **Fixed** in `module/wondrous-effects.mjs`: a Spell Adder that applies goes on the item's own line ("Spell Adder +1"); one restricted for this character is reported as not applied, as every other restricted ability is. A container goes on the item's line ("Holds 50 lbs, weight unchanged") and is never reported. No item data changes, so existing rings and sacks read the new way at once.
- **Checks:** verify-fixes-3721-75; mutate-fixes-3721-75.

## R-0136 — The PC helper (3.721.74)

- **Asked by Graham**, 18 December 2026: "a PC helper to be added to the PC actor sheet. This helper will be an icon that the character can click on and it will show any outstanding resources that have not been spent after a level increase or at character generation."
- **Added:** `module/outstanding-resources.mjs`, pure: `outstandingResources()` turns the budgets the sheet already prepares into rows {label, count, detail, tab}. Nothing is worked out a second way, so the helper cannot disagree with the banner it sends the player to. It covers: no race, background or class; unplaced ability points (creation and the +1 every third level); unspent skill points; feat picks left in each group (racial, class, general, a module's archetype pick, a companion's pool); languages left; instinctive repertoire spells, known cantrips, an archetype's cantrips and free spellbook additions; a missing Divine Aspect (the sheet's own warning); a missing Wizard School; unclaimed starting wealth.
- **Sheet:** characters only. An icon in the header beside the Level DC glows with a count while anything is left; clicking it (players too: it writes nothing) lists the rows, each with a button that opens its tab.
- **Starting wealth, not needed** (Graham, the same day: "The starting wealth should have a button to clear it if not needed"): a "Not needed" button beside "Take starting wealth" on the Items tab, and an × on the helper's starting-wealth row, both calling `dismissStartingWealth`: asked first, it sets `flags.trg-prime.startingWealthDismissed` and pays nothing. `startingWealthSettled` (taken or waived) now decides whether the sheet offers it; `startingWealthGranted` still says only whether coin was paid.
- **Found live and fixed:** the list's arrows did nothing; Foundry's `changeTab` finds no tab on this sheet, so they click the sheet's own `selectTab` button.
- **Checks:** verify-fixes-3721-74; mutate-fixes-3721-74. verify-fixes-3721-3 A2/A3 re-scoped: showOutstanding joins the view-only controls a player may use.

## R-0135 — The Level DC is shown (3.721.73)

- **Asked by Graham**, 17 December 2026: "A characters Level DC does not show anywhere on the character. I would like this to be shown."
- **Added:** the sheet's context carries `levelDC` (`levelDC(identity.level)` from `dice/resolution.mjs`, level + 14: the number every check against a creature's Level DC uses). The header shows it in a small "Level DC" seal beside the Level seal, for characters, NPCs, companions and familiars, with a tooltip saying how it is worked out.
- **Checks:** verify-fixes-3721-73; mutate-fixes-3721-73.

## R-0134 — Pick Lock and Disable Device take the GM's DC; Gather Herbs the herb's (3.721.72)

- **Reported by Graham**, 17 December 2026: "the way the DC is generated for a Pick Lock action. The system seems to generate this as a level DC at the moment which is wrong. The DC should be determined by the complexity of the lock, thus GM assigned. Disable Device should also be the same."
- **The book:** Pick Lock's difficulty depends "on the complexity and construction of the lock being picked (lock difficulties can be found in their descriptions)"; Disable Device's "complexity of the device" sets it. Neither is a level DC.
- **Found:** since 3.565.0 both sat in `DEGREE_GATED_WITHOUT_DC`, so `defaultActionDC` pre-filled the acting character's level DC (Medium, level + 14) and the card captioned it so.
- **Changed:** both move to a new `GM_ASSIGNED_DC` list in `combat/action-default-dc.mjs`: no pre-fill and no caption. The check dialog opens on "Set by the GM"; the GM can type the lock's DC there, or later with the card's Set DC, which works out the degree and applies the outcome (successes earned, a triggered device, broken tools). A targeted peril still sets Disable Device's DC. Cover Tracks, Gather Herbs and the other defaulting actions are unchanged.
- **Gather Herbs, the same day.** Graham: "Cover Tracks is fine. Gather Herbs should have its DC based upon the Herb you are looking for so also needs changing." The book: "Each herb has a level-based difficulty. … attempt a Survival check against each herb's difficulty." It had defaulted to the gatherer's level DC. Now in `GM_ASSIGNED_DC` too; its dialog lists every Item-compendium entry with the printed Herb trait and a level (`herbChoices`, `survival-rules.mjs`), each with its DC (`herbGatherDC`: the herb's level + 14), plus "A herb not listed: the GM sets the DC". An Uncommon herb is +2 to find and a Rare one +5, the trait's own raise (`rarityDCIncrease`; Graham: "Yes it should be harder to find"). The chosen herb sets `resolved.dc` (an override the ratchet sees) and names the card's yield. One roll per herb, as before.
- **Checks:** verify-fixes-3721-72; mutate-fixes-3721-72. verify-action-default-dc B5, B6 and B8 re-scoped to the two lists.

## R-0133 — Derived fields are not submitted (3.721.71)

- **Reported by Graham**, 17 December 2026, of the ZZ SW Wizard's maximum HP: "please fix the field, I cannot having it displaying the wrong value."
- **Found:** maximum HP is worked out in `prepareResources` every time the actor is prepared, and only that value is ever read or shown. But the sheet's read-only maximum-HP input had a `name`, so any edit on the sheet submitted the derived value and saved it into the stored data. The saved copy was then never updated until the next edit: the Test world's ZZ SW Wizard had 150 stored against a derived 130; its Bard, Cleric, Crusader and Druid had 30. A character's Conviction maximum, the Weight Allowance and Reach had the same fault.
- **Changed:** those four inputs have no `name` (an NPC's Conviction maximum keeps its, as the GM sets it), so the form never writes them. What the sheet, the token bars and the party sheet show is unchanged: the derived value.
- **Checks:** verify-fixes-3721-71; mutate-fixes-3721-71.

## R-0132 — The GM's feat allowance adjustment (3.721.70)

- **Asked by Graham**, 17 December 2026: "an option on the GM tab of each character sheet to amend the amount of feats that a character gains … a box for each feat type (Racial, Class and General) which allows me to add or deduct feats from the character."
- **Added:** `system.gm.featAdjust.{racial,class,general}` (template.json, default 0). `featBudget` (`feats.mjs`) takes `gmAdjust` and adds it to each group's available picks, never below 0, and reports `gmAdjust` / `gmAdjustText` when any is set. The sheet passes it; the GM tab has a Feat Allowance card with the three boxes (not on a companion or familiar, whose allowance is one pool); the Feats tab's banner adds "Adjusted by the GM: …".
- **Checks:** verify-fixes-3721-70; mutate-fixes-3721-70.

## R-0131 — A touch warp asks who is touched (3.721.69)

- **Reported by Graham**, 17 December 2026: "the warping option on the spell Invisibility to make it touch does not allow you to select a target."
- **Found:** the target picker (`castSpellResolved`) opens before the warp dialog, and only for a spell that names creatures (`spellNeedsTarget`). A self-only spell never asked; its touch warp (`rangeOverride: "touch"`, `retargetSelfRows`) or Distant Spell is bought afterwards, and `selfRowRecipients` then gave the rows to whatever was already targeted, or to nobody.
- **Changed:** once the warps and metamagic are settled, a cast with `retargetSelfRows` that has not been asked for a target opens the picker ("Range touch: choose the creature you touch."). Before the Spellcraft check and the PP spend, so cancelling costs nothing; the range gate then measures the chosen creature against touch. Not while storing a spell or with preset targets.
- **Checks:** verify-fixes-3721-69; mutate-fixes-3721-69.

## R-0130 — Healing Channel's d10s reach a warped Cure's dice (3.721.68)

- **Reported by Graham**, 17 December 2026: "The die increases to d10 from d8 but is still applying d8's when warped, this should also be d10's."
- **Found:** Healing Channel rewrites the AP mode's own formula (`healingChannelFormula`, 3.475.0), but Cure's warp ("the amount of healing increases by 1d8") adds its die later through `warpMods.damageDice`, read by `warpedHealFormula`. A Channel Cure warped once rolled `1d10 + 1d8`.
- **Changed:** `healingChannelWarpMods(warpMods)` (`magic/healing-channel.mjs`) makes the healing dice the warps, metamagic and reagents added d10s; `castSpellResolved` applies it once they are all in. The warp's flat step is unchanged code: `warpedRowExtra` multiplies the row's own constant, which Healing Channel has already made 10, so the 30-foot version grows by 10 per warp, consistent with "increased to … +10".
- **Checks:** verify-fixes-3721-68; mutate-fixes-3721-68.

## R-0129 — A Sustain that only adds asks no Spell Concentration check (3.721.67)

- **Reported by Graham**, 17 December 2026, on Protective Ward: it "forces spell concentration when the target takes damage due to it having a sustain option … the sustain is only used as an action each round to increase the radius, not continue the spell which has a static duration when cast."
- **Found:** the HP hook (`sustain-workflow.mjs`) asks every entry `interruptedByDamage`, which is true for any `sustained` entry. Protective Ward is `sustained: true` (so the Sustain action can widen it) with a plain "1 minute" duration.
- **Changed:** `sustainOnlyAdds(spellData)` (new pure `magic/sustain-only-adds.mjs`, re-exported by `active-spells.mjs`): a sustained spell whose printed duration is neither "(S)" nor "Sustained". `castSpell` registers such a cast `uninterrupted`. In the core that is Protective Ward, Blink and Luminance; no module spell has this shape.
- **And metamagic:** Graham, the same day: "Yes, extend spell and Temporal Extension should affect these spells". `isSustainedDuration` (`metamagic.mjs`) answers no for them, so both are offered and lengthen the printed minute.
- **Not changed:** the spells' own data; their Sustain action (still widens / blinks / adds healing); "(S)" and "Sustained" spells, which are still interrupted by damage and still not extended.
- **Checks:** verify-fixes-3721-67; mutate-fixes-3721-67.

## R-0128 — Coup de Grace's DC from the creature being killed; the last "Easy (+2)" labels (3.721.66)

- **Ruled by Graham**, 17 December 2026, answering two long-open questions: "coup de grace DC is set by the character being killed and the healing DC should be -2".
- **Coup de Grace:** `coupDeGraceSaveDC` (`combat/coup-de-grace.mjs`) took the attacker's level, and `action-workflow.mjs` passed it. It now takes the target's (`targetActor.system.identity.level`). The basic action's description says so.
- **Healing Trance:** the roll was already Easy (−2) since 3.317.2 (`rest-workflow.mjs`, `difficulty: "easy"`). Only its description, and the same printed "+2" on Rally and on the Inferior quality's `craftDC` label, still read "+2"; they now read "Easy (DC -2)", as 3.8.1 did elsewhere.
- **Temporal Extension:** confirmed as built (Rounds → Minutes → 10 minutes → Hours → 12 hours, half the base PP per step); Graham: ignore his Shield of Faith example. No change.
- **Checks:** verify-fixes-3721-66; mutate-fixes-3721-66.

## R-0127 — The sheet reads the item's own automation variant (3.721.65)

- **Asked by:** Dreams & Shadows Block 12 (docs/blocks/BLOCK12_AUDIT.md in that module). Graham, 17 December 2026: "Yes make the sheet change".
- **Found:** Echoes of Steel's Carnivaleur (a 2 AP action) and the Dreams & Shadows Explorer (a passive) each have "Mobile Strike". Since 3.721.50 (D15) the Use picks the variant by the item's `sourceClass`, but the sheet asked `hasFeatAutomation(name)` and `featAutomationHint(name)` by name only: the Explorer's row showed a Use button, and both rows showed the two hints joined.
- **Changed:**
  - `registerFeatAutomation`: an entry may declare `passive: true` (nothing to press). A single passive registration keeps a one-entry `variants` list.
  - `featAutomationVariantFor(entry, item)` (`module-api.mjs`): the item's variant, or null without variants or an item.
  - `hasFeatAutomation`, `isPassiveAutomation` and `featAutomationHint` (`feats-workflow.mjs`) take the item: a passive variant has no Use and shows the info control; the hint is the variant's own.
  - The sheet (ability and foundation rows) and the grants nudge pass the item; the flush (`module-api-workflow.mjs`) keeps `variants` on `FEAT_AUTOMATION`.
  - Callers that pass no item are unchanged.
- **Checks:** verify-fixes-3721-65; mutate-fixes-3721-65.

## R-0126 — Death Mark chooses its mark from the scene (3.721.64)

- **Reported by Graham**, 16 December 2026: "I need you to have a look at the Death Mark assassin ability. It does not seem to allow the character to target their opponent at the moment."
- **Found:** `feats-workflow.mjs` "death mark" read `game.user.targets.first()`. With nothing targeted it went straight to `enterText`, a typed name: the note-only half, which no rule can scope to (no uuid). A player who had not targeted first was never offered the creatures.
- **Changed:**
  - A single Foundry target is taken as before.
  - Otherwise `promptTargetSelection` (the attack's picker) is shown. Cancelling returns before the AP is spent; more than one chosen is refused ("a single creature").
  - The typed name remains only for an empty choice.
- **Checks:** verify-fixes-3721-64 E1–E4; mutate-fixes-3721-64.

## R-0125 — World-clock frequencies (1/minute, 1/hour) for rune and wondrous activations; unknown frequencies refused (3.721.64)

- **Asked by:** Dreams & Shadows Block 11 (Chapter 9: 17 entries at 1/hour, 11 at 1/minute). Graham's Q1 ruling of 16 December 2026: "Core seam 3.721.64".
- **Found:**
  - `rune-declarations.mjs` `runeFrequencyAllows` knew minute and round only, and returned true for anything else, so an unknown frequency ran unlimited.
  - The wondrous use gate knew daily and Focus only.
- **Changed:**
  - `FREQUENCY_SECONDS` gains hour / 1/hour (3600). An unknown frequency now returns false.
  - `wondrous-use.mjs`:
    - `wondrousFrequencyKey`, `wondrousClockSpan`, `wondrousClockLeft`; `WONDROUS_USED_AT_FLAG` ("wondrousUsedAt", world seconds).
    - `wondrousUseRefusal(item, now)` refuses an unknown frequency and a clock still running.
    - `wondrousUseLabel(item, now)` counts down.
    - "1/day" reads as daily.
  - `wondrous-use-workflow.mjs` passes the world time and stamps a clock use once it ran.
  - `rune-actions.mjs` gives a declared rune action its `clockFrequency`. `rune-actions-workflow.mjs` `useDeclaredRune` refuses a running clock before paying, and stamps it once paid.
- **Checked:** every frequency the core and the published modules (PoF, IT, EA, EoS) pass to the rune clock is daily, 1/minute, at will or empty.
- **Found live** (D&S 0.15.0 test): `checkReactionsAfter` returned before asking on a Partial, which is neither success nor failure, so Bastion of the Waking Self (Graham's Q4, "Offered on the save") was never offered. `registerCheckReaction` now keeps `partial: true`, and a Partial is put only to the reactions that asked for it.
- **Checks:** verify-fixes-3721-64; mutate-fixes-3721-64.

## R-0124 — A poison stage's conditions with their own durations, and rolled values (3.721.63)

- **Asked for:** Dreams & Shadows Block 10 audit, Graham's Q1 ("Core seam: own durations") and Q2 ("Roll it, give Bleeding"), 16 December 2026.
- **Added:**
  - **The plan** (poisons.mjs `stageConditionPlan`, pure): each stage condition `{key, value?, duration?}` is resolved against the registry. A valued condition's value may be a die, returned as `rollValue`; `duration` is the condition's own clock.
  - **The workflow** (combat/affliction-workflow.mjs `applyPoisonConditions`): it rolls the dice when the stage takes hold, then applies one group per clock — each condition's own duration, else the stage's `conditionDuration`. The record keeps the rolled value, so `conditionsToWithdraw` takes back what was given.
  - The core's own poisons are unchanged: no own durations, numbered values.
- **Found live** (D&S 0.14.0 test, 16 December 2026), both ruled by Graham the same day:
  - **Own duration vs page 232** ("Printed duration wins"): the affliction lock (`registerAfflictionConditionLock`) refused the world-clock sweep's delete of False Dawn's 1-round Confused. The record now marks a condition with its own duration `ownClock`; `heldEntries` leaves it out of the lock and out of the stage withdrawal.
  - **The false "expires"** ("Yes, fix it in 3.721.63"): `expireTimedConditions`, `expireAtTurnEnd` and `expireSpellEffects` pushed the label before the delete, which the lock refused quietly, so "Confused expires." was posted while the effect stayed, and again on every tick. Each now pushes the label, and removes the cast's items, only after `endedForReal` (the effect is no longer on the actor).
- **Checks:** verify-fixes-3721-63; mutate-fixes-3721-63.

## R-0123 — Character sheet colours (3.721.62)

- **Asked for:** "implement some sort of ability to change the background colour of character sheets with an in-built colourwheel just to give different characters a bit of individuality. This would be an option that could be turned on and off in settings." (Graham, 16 December 2026.)
- **Added:**
  - **Rules** (sheet-colour.mjs, pure): hex, RGB and HSV conversions; the wheel's point ↔ hue and saturation; `sheetColourOf` (a stored choice made safe, strength 0.05–0.8); `sheetTintStyle` (the two custom properties, or none with the setting off).
  - **Workflow** (sheet-colour-workflow.mjs):
    - The world setting `sheetColours`, off by default; its onChange re-renders open actor sheets.
    - `applySheetTint`.
    - The colour-wheel window: a canvas wheel, Brightness and Strength sliders, a hex box, live preview. Save sets `flags.trg-prime.sheetColour`; Clear unsets it; Cancel restores.
  - **Sheet** (actor-sheet.mjs): the "Sheet Colour" header control, shown only to the owner or the GM while the setting is on; `_onRender` draws the tint.
  - **CSS:** `.trg-sheet-tinted` lays the tint over the parchment's own layers (`--trg-sheet-tint`), over the banner and the tab bar more strongly (`--trg-sheet-tint-strong`, at most 0.85), and over the cards lightly (`--trg-sheet-tint-soft`, 0.4 of the strength); a band of `--trg-sheet-accent` runs under the header.
  - **Found live:** the dialog's content is cleaned of canvas elements, so the wheel's canvas is made in code. The first look showed the colour only between the cards, which led to the banner, tab and card washes.
- **Checks:** verify-fixes-3721-62; mutate-fixes-3721-62.

## R-0122 — The Death or Fatal save decides, not the row's words (3.721.61)

- **Asked for:** "Please look into it" (the Dead status found in the Dreams & Shadows 0.13.0 live test), then "Yes: the save decides" (Graham, 16 December 2026).
- **Found:** `resolveEffectiveConditions` reads "Target dies instantly" as a `dead` tag on six rows (Bludgeoning 99, Piercing 96 and 99, Acid 99, Electricity 96, Mental 99), all Death or Fatal rows. `rollCriticalInjury` applied the row's tags after the Death/Fatal branch, whatever the save or a damage route had decided. Live: Mental 99 on a dream form routed to Dream Defeat, and the waking actor was left Dead at 12 HP, with `isDead` false.
- **Fixed** (combat/attack.mjs `tagsAfterDeathSave`; combat/attack-workflow.mjs): on a Death or Fatal row the `dead` tag is dropped before any tag is applied. The death is the save's (Dying past the Death State, then `reapDead`) or the route's. Every other tag, and a failed save, is unchanged.
- **Checks:** verify-fixes-3721-61; mutate-fixes-3721-61.

## R-0121 — A registered class access passes the source gate (3.721.60)

- **Asked for:** Graham approved the fix ("Yes please", 16 December 2026). It was found in the live check of Pillars of Faith 0.13.5.
- **The bug** (picker-filters.mjs, the classFeat branch): a feat whose `sourceClass` named another class was refused before `hasRegisteredFeatAccess("class", …)` was read. As a result, Echoes of Steel's Primal Endurance (Beastwalker) was never offered to the Folkwarden or the Shaman, although Pillars of Faith's V1.2 list opens it to both. The racial branch already accepted either the tag or the list; the class branch now does the same. Core feats carry no source tag, so lists of core feats were never affected.
- **Re-anchored:** mutate-block7-core's "an opened trait never passes the source gate" (the line is now split in two; the check is unchanged).
- **Found on the way:** the mutation suites' "the version is not raised" anchors are written escaped (`\"version\": \"3.721.58\"`). The version raises of 3.721.59 missed them, so 96 suites reported ANCHOR MISSING for that one mutation. They now read 3.721.60. mutate-block7-core, mutate-fixes-3721-57, mutate-release-links and mutate-chapter4 were rerun: all caught.
- **Checks:** verify-fixes-3721-60; mutate-fixes-3721-60.

## R-0120 — Seams for Dreams & Shadows Block 8 (3.721.59)

- **Asked for:** Dreams & Shadows Block 8 ("Okay lets continue"), on the Block 8 audit's C1 and Graham's rulings of 15 December 2026 (Q1: "Enforce it, as Pick Pocket"; Q5: "One release").
- **C1, coating a weapon for less** (poisons.mjs `poisonCoatApDownOf`, `coatApAfter`; poison-workflow.mjs): an item or effect declares `poisonCoatAPDown { by, label }`. Coating a weapon with an injury poison costs its activation less `by`, never below 1 AP; free stays free. Declarations do not stack (the largest). The other deliveries are unchanged. The card names the reduction.
- **Q1, the automatic failure for a module's action** (combat/action-workflow.mjs, general-skill-options-workflow.mjs, thievery.mjs `guardedAttemptRaiseOf`): an action registered with `guardedAutoFail: true` (and `guardedAutoFailCite`) runs Pick Pocket's rule: it fails automatically, AP spent and not rolled, against a creature in combat or one the player says is on guard. Only the "on guard" box is asked; the module prices its own location. An item or effect may declare `guardedAttemptRaise { actions: [keys], dc, label }`: for those actions the attempt is rolled instead with the DC raised (the smallest raise among several). Pick Pocket's own dialog and +5 are unchanged; its in-combat warning now adds "unless an ability says otherwise".
- **Re-anchored** (no check weakened): verify-chapter6-gear-181-190 C5 (the coat's AP is now reduced before it is spent, still after the hands check). Pick Pocket's automatic failure keeps its single branch, so verify-chapter4-skills-91-100 W11 is unchanged.
- **Checks:** verify-fixes-3721-59; mutate-fixes-3721-59.

## R-0119 — Seams for Dreams & Shadows Block 7c (3.721.58)

- **Asked for:** Dreams & Shadows Block 7c ("lets do it"), on the Block 7 audit's S5, S7 and Q9 ("Your recommendations for all", 15 December 2026).
- **S5, movement reactions denied** (combat/movement-denial.mjs): an effect on a reactor declares `movementReactionsDenied { moverUuid, mode: "all" | "first", label }`. `offerAttacksOfOpportunity` sorts its reactors for the movement provokes only (movement, approach, movementRule, enterReach): "all" joins the blocked list with its reason; "first" is offered and its card entry carries `lostTo`. Taking it, by the Strike or another answer, runs `loseOpportunityReaction`: the reaction is spent, the denial's effect deleted, the card says "lost without effect", the button is marked. And `nextMoveReactionsAvoided` on an actor (helper `avoidReactionsOnNextMove`) makes its next move provoke nothing, declared rules included, read and cleared as `jumpReactionsAvoided` is.
- **S7, a feat lent** (picker-filters.mjs `countsAsNoPrerequisite`): `flags.trg-prime.notPrerequisite` keeps an item out of the prerequisite names and out of the feat gates' and exclusive groups' names. Its pick is free by the existing `grantedBy` rule.
- **Q9, extra rest** (rest/rest-rate.mjs): `restExtraHours { per, extra, label }` on any rester's effect or item; `performRest` finds the most generous and every entry's benefit hours become `hours + floor(hours / per) × extra` (not for an active night, nothing on a denied rest). The clock keeps the real hours; the card names the hours added.
- **Venom in the Shadow** (poison-workflow.mjs): `takePoisonDose(item)` spends one injury dose and returns its affliction data; `deliverPoisonDose(attacker, dose, target)` exposes as a coated weapon does (delivery "weapon"). Helpers for both.
- **`trgPrimeStrikeResolved`** adds `declaredPrecision` (the labels of the declared precision dice dealt) and `rangeBand`.
- **Not built, found unneeded:** S6 (Feint at range): the core does not measure Feint's reach and its Flat-Footed is the plain condition, so Distant Feint and Vexing Throw are the module's. S8 (add +2 and recalculate) was built for Whispered Counsel in 3.721.54.
- **Checks:** verify-fixes-3721-58; mutate-fixes-3721-58.

## R-0118 — Seams for Dreams & Shadows Block 7b (3.721.57)

- **Asked for:** Dreams & Shadows Block 7b ("Okay, 7b please"), on the Block 7 audit's S1–S4 and S9 ("Your recommendations for all"), and Graham's four rulings of 15 December 2026: Sense Weakness per attacker; Hidden kept as card lines; One with the Kill's Fumble and Blunder both read row 100; any Deadly counts for Deadly 2.
- **S1, strike riders** (`registerStrikeRider`, combat/strike-riders.mjs): asked in `rollWeaponAttack` once `targetWasFlatFooted` is known. Advantage joins the roll's bias; precision dice and base damage join the damage, each named; DR ignored is taken off the worn armour's DR first, then natural armour's, never below 0; Keen and Deadly feed `attackOutcome`. Deadly 2 is `criticalSeverity`'s increment 8 with its Deadly band one higher (5–12, 13–21, 22+), through a new `deadlyShift`. An upward raise is offered on the injury card by `raisedAdjustableRows`, stacking with Killer's Edge. Spends are awaited before `trgPrimeStrikeResolved`, which now carries `sneakAttack`, `deathMark`, `attackerHidden`, `riders` and `weaponGroup`. `criticalKnownVerdict` takes an `injuryResult` (the first holds).
- **S3, afflictions** (`registerAfflictionModifier`, afflictions.mjs): `afflictionSource { uuid, delivery }` is stamped by the poison Use, a coated weapon and a strike's or area's exposure. Every affliction save takes the modifiers' rows; the exposure's starting stage is raised on a taking exposure, capped by `exposureStartingStage`; stage damage adds n a die.
- **S4, Sense Weakness** (sense-weakness.mjs, sense-weakness-workflow.mjs): **rule changed on Graham's ruling.** It no longer applies the Flat-Footed condition. An effect on the user carries `flatFootedTargets` (the 3.721.9 seam), so only its attacks see the creature flat-footed. Clocks: start of your next turn, end of it when declared, 1 minute on a Critical, 6 or 60 seconds out of combat. A fresh read of the same creature replaces the last. Declarations: `senseWeaknessObservation`, `senseWeaknessSuccessUntil`. Helpers: `useSenseWeakness`, `senseWeaknessTargets`, `senseWeaknessEffectData`. Hook: `trgPrimeSenseWeakness`.
- **S9, Swift Pursuit** (ranger.mjs): `swiftPursuitReach { halfAt, fullAt, note }`; the modes are step, stride (half) and strideFull. Read by the map's offer, its button and the manual Use.
- **Not built:** the core does not end Hidden on attacking, so "you remain Hidden" needs no seam (card lines in the module).
- **Re-anchored** (the code moved; no check was weakened):
  - verify-archetype-abilities B7 and B8 (Sense Weakness's new shape), E1 (`let deadly`) and E6 (the Deadly test's own read);
  - verify-block3-core C9 and verify-chapter10-281-290 A3/A3b (`let`); verify-block39-conditions E7 and verify-fixes-3721-28 W4's mutations (a rider's Advantage joins the bias); verify-block4-core E6, verify-ff30-block34 F1/F1d and verify-fixes-3721-49 D10 (a rider's precision dice); verify-chapter6-gear-181-190 C6 and D1 (who gave the poison; the raised starting stage);
  - their mutations follow, with mutate-chapter7-critical-201-210's D13 pair (Deadly 2's band shift).
  - mutate-block4-core's "the dice never reach the damage" had been unmatched since 3.721.49 (the sum gained Shadow Attack's dice); now matched and caught.
  - verify-restricted-ap S8 counts Sense Weakness's general-AP gate where it moved.
  - mutate-fixes-3721-54 S3d's anchor became ambiguous (a rider's flat precision uses the same push); it now names the weapon's call. mutate-block7-core's Death Mark mutation survived while the rider's context read the Strike's unarmed view in the same words; the rider's read is worded apart.
- **Flat precision** (S1, added while building Blood Signature): a rider's `precision` is met as Knife Fighter's flat precision is (`enhancementPrecisionRiders`).
- **Not changed, found on the way:** mutate-block2-core's "a Strike leaves the bonus behind" is ambiguous (its line appears twice in attack-workflow.mjs) and mutate-chapter7-critical-211-220's "verbal lockout" anchor is missing; both were so before this release.
- **Checks:** verify-fixes-3721-57; mutate-fixes-3721-57.

## R-0117 — The Wondrous Item Builder, rebuilt (3.721.56)

- **Reported:** Graham's to-do (15 December 2026), "Wondrous item builder needs work", with WONDROUS_ITEMS.docx and TRG_Prime_Wondrous_Item_Creation_Guide.docx: "Lots of things wrong with it." Rulings: "I am happy with your recommendations" (eleven, recorded in `module/wondrous-build.mjs`).
- **Root cause:** the pricing arithmetic matched every worked example in the Guide, but each ability's adjustments were a free list beside its subject, and only the price read them.
  - A single save was priced as all three unless "oneSave" was also ticked; two saves could not be chosen.
  - A non-status type was priced and not applied.
  - A narrow scope (one action, one DB aspect, part of a save, a situational stat) was priced cheaper and applied to the whole.
  - Extra equal stats were charged and not applied.
  - Restrictions and limited use were discounted and not enforced.
  - Resistance (n) took one type and was "apply by hand".
  - A level off the table was clamped.
  - The attribute pass pooled wondrous bonuses with no context, so a class-restricted stat could never apply.
- **Fix:**
  - `wondrous-build.mjs` (new): the line, its derived adjustments, its price and its abilities.
  - `wondrous-build-workflow.mjs` (new): the screen and the edit.
  - `wondrous.mjs`: off-table refused, not clamped.
  - `wondrous-effects.mjs`: ticked saves, conditionals and DB rows for narrow scopes, race restrictions, limited use, works without investment.
  - `documents/actor.mjs`: one context for every pooling call; the tick-boxes and DB rows published.
  - `combat/defence-dc.mjs`: reads the DB rows.
  - `wondrous-use.mjs` and `wondrous-use-workflow.mjs`: the Use.
  - `uses-workflow.mjs`: daily renewal.
  - `magic-item-builder-workflow.mjs`: the old dialog removed.
  - Item sheet: Edit build.
- **Found in the live test (15 December):**
  - Choosing "A class" under "Who may use it" redrew the line as "Anyone" before a class could be picked; the screen now keeps what is being chosen.
  - The Build and Cancel buttons floated over the scrolling list; now only the list scrolls.
  - A skill action with a capital in its key (Recall Knowledge) lost its tick on the next redraw: the tidied line lower-cased it. Keys keep their case now (the roll already compared them lower-cased).
  - A built wondrous item was no longer offered to the Custom Magic Items compendium (the new route returned before the offer every built item gets); it is again.
- **Tests:** `verify-fixes-3721-56`, `mutate-fixes-3721-56`. Re-anchored: verify-block37 J5, verify-mage-armour C6 and its mutant.
- **Added with it (Graham's ruling, 15 December 2026):** the Mental conditions. "Confused, Controlled, Dazed, Fixated, Fleeing, Frightened" carry `traits: ["mental"]` in `conditions/registry.mjs`; `conditionHasTrait` answers it and is in the module helpers. Core conditions only, as ruled. Checks C1–C4, five mutations.

## R-0116 — Caster Level on the sheet; Specialist Skill names (3.721.55)

- **Reported:** Graham's to-do (Foundry_To_Do.docx, 15 December 2026): "Caster level not being added on by Arcane Knight and other feats that grant it (the system recognises it but does not show it physically on the sheet)" and "Add a custom Specialist Skill does not allow you to change the name."
- **Root cause:**
  - The Magic tab showed the resolved caster level only when its source was a class. A Knight feat's caster level (Test Arcanist: 4) was used everywhere but the sheet showed the hand-set field, 0.
  - Each Specialist Skill's name field was inside its roll button, where it cannot be typed in, and a click rolled the skill. The Add dialog's "name it yourself" had no name box, so a custom skill arrived as "New Specialist Skill" with no way to rename it.
- **Fix:**
  - `sheets/actor-sheet.mjs`: the box is read-only for a class or a Knight feat; the tooltip names the feat.
  - `templates/actor/actor-sheet.hbs`: the name field beside the dice button; the hand-set field's tooltip corrected.
  - `styles/trg-prime.css`: the name cell's layout.
  - `specialist-skill-table-workflow.mjs`: a name box for "name it yourself", used for the new skill.
- **Tests:** `verify-fixes-3721-55`, `mutate-fixes-3721-55`.

## R-0115 — Seams for Dreams & Shadows' archetypes (3.721.54)

- **Reported:** Dreams & Shadows Block 7 audit (`docs/blocks/BLOCK7_AUDIT.md`, 15 December 2026), Q3 and Q6; Graham the same day: "Your recommendations for all but please rename the Eaveswalker Ghost Entry ability, Silent Ingress."
- **Root cause:** two things the core could not express. A module could add a feat with the same name as a core feat, but not retire the core's copy from the pickers. And a "when you would fall unconscious" offer could keep a creature up only by raising it above 0 HP; Entity Control prevents Dying with temporary HP alone. Found in the live test (15 December): a weapon rule's damage packet takes dice only, so Knife Fighter's flat "2 points of precision damage" was silently dropped; and every token was a creature, so the Detached Shadow was judged as one striding (AP, Speed, refused squares, opportunity attacks) and could block, threaten and flank.
- **Fix:**
  - `module-api.mjs`: `registerSupersededFeats`, `registeredSupersededFeats`, `supersededCoreFeat`; the registry's `supersededFeats`.
  - `module-api-workflow.mjs`: the API entry.
  - `picker-filters.mjs` `withFeatGates`: hides a superseded core entry.
  - `combat/zero-hp-moment.mjs` `unconsciousOfferHeld(hp, answer)`: an answer's `held: true` holds at 0.
  - `combat/zero-hp-moment-workflow.mjs`: passes the answer and names who held the creature.
  - `module-api.mjs`: `registerNonCreatureTokens`, `nonCreatureToken`; `combat/movement-workflow.mjs` (the move gate and occupied squares), `combat/opportunity.mjs` (who threatens) and `combat/attack-workflow.mjs` (flanking allies) ask it.
  - `weapon-enhancements.mjs`: an answer's `precision: n`, and `enhancementPrecisionRiders`; `combat/attack-workflow.mjs` adds them to each Strike's riders.
- **Tests:** `verify-fixes-3721-54`, `mutate-fixes-3721-54`.

## R-0114 — Seams for Dreams & Shadows' racial feats (3.721.53)

- **Reported:** Dreams & Shadows Block 6 audit (`docs/blocks/BLOCK6_AUDIT.md`, 14 December 2026), seams C1–C9; Graham the same day: "Go with your recommendations for all".
- **Root cause:** nine feat effects the core had no way to express — a fall fraction other than half, an offer on the Dying Check, declared Study Target capacity and times, Shadow Stance's condition, a non-ally-type flanking partner, a granted spell's cost and components, an hour's rest's healing for a module, a degree treated as another, and a bonus on a reaction's reroll.
- **Fix:**
  - **C1** (`focus-declarations.mjs`, `combat/falling-workflow.mjs`): `fallHalving.factor`, `fallFactor`, `fallDistanceTreated(…, { factor })`.
  - **C2** (`module-api.mjs`, `module-api-workflow.mjs`, `documents/combat.mjs`): `registerDyingCheckOffer`; asked after Deathless; `hpFloor` healed in a `finally` after the check.
  - **C3** (`study-target.mjs`, `study-target-workflow.mjs`, `combat/action-workflow.mjs`): `declaredStudyTarget`, `studyTimeOptions`, `studiedTargetCapacity(system, declared)`, `promptStudyTime(actor)`.
  - **C4** (`feats-workflow.mjs`): `shadowStanceConditionFor`; Shadow Stance applies the declared condition.
  - **C5** (`combat/strike-options.mjs`, `combat/attack-workflow.mjs`): `declaredFlankPartner`, `flankWordForms`; read only when no ally already flanks.
  - **C6** (`focus-declarations.mjs`, `grants-workflow.mjs`): `grantedSpellOverridesFor`, `withAddedTraits`.
  - **C7** (`module-api-workflow.mjs`): `helpers.naturalHealingHP`.
  - **C8, C9** (`reactions/reactions-workflow.mjs`): a degree answer; a reroll answer's modifiers on the new roll.
  - **C10, found in the live test** (`combat/attack-workflow.mjs`): a Strike the Hidden/Concealed flat check avoids now spends the one-attack defences it answered (Nimble Dodge, Umbral Interposition), which were left up for the next attack.
- **Delivered:** installed and live tested in the Test world, 14 December 2026: Nine Lives on a dying check, Softwing Landing and Free Faller falls, Sovereign of the Veil's Hidden stance, Umbral Interposition (C10 found and fixed), Blackwing Omen, Fortress of Self's +2 on the reroll, Hunter's Gaze's granted spell. World restored exactly. Merged and published 15 December 2026 (main `426060cf`, release v3.721.53), with Dreams & Shadows 0.7.0.
- **Tests:** `verify-fixes-3721-53`, `mutate-fixes-3721-53`; re-scoped verify-chapter2 I6 and verify-focus-declarations I4/I7–I9 (the new `swap` and `factor`), with mutate-chapter2 I2 and mutate-focus-declarations' halving mutant; verify-agile-display N19 and its mutant re-anchored for C10; `uncalled-exports.json` keeps `flankWordForms`, `shadowStanceConditionFor` and `fallFactor` (called in their own files, exported for the harness).

## R-0113 — The Arcanist's note names the Spellbook (3.721.52)

- **Reported:** found in the 3.721.51 live test (14 December 2026); Graham the same day: "Yes please correct the text."
- **Root cause:** the Arcanist feat's note effect (feats pack) still said the book was filled "from the Magic tab (Arcanist card)", the card 3.721.51 replaced.
- **Fix:** `tools/data-fixes.json` `arcanist-note-spellbook` (applied to `packs/feats`; only that note changed); `module/data/pack-repairs.mjs` EFFECT_REPAIRS `arcanist-note-spellbook` for owned copies; the effect-repairs pass (`migrateOwnedEffectRepairs`) and `TRG_SCHEMA_VERSION` re-gated to 3.721.52 (`migration.mjs`).
- **Graham's other answer the same day:** removing the Arcanist feat taking its book's spells with it "is fine as you have done it" — unchanged.
- **Tests:** `verify-fixes-3721-52`, `mutate-fixes-3721-52`; schema and effect-pass gate anchors re-pointed in verify-fixes-3721-8/-39/-51, verify-lunge-3704, and the mutants that name them (mutate-lunge-3704, mutate-live-fixes-3-627-1, mutate-joint-audit-3699, mutate-movement-trait-3700, and the schema mutants).
- **Delivered:** built 14 December 2026 on `fix/arcanist-note`, installed live with Foundry closed (feats pack replayed equal to the repo), then merged and published the same day (Graham: "okay merge and publish please").

## R-0112 — The Arcanist keeps the Spellbook (3.721.51)

- **Reported:** Graham, 14 December 2026 (with the Arcane Caster Feats document): "Arcanist does not grant the character a spellbook (like a wizard or archmage) and instead has its own system built into the magic tab. This is very confusing." Rulings Q1–Q4 the same day.
- **Rules:** Arcanist: "You gain a spellbook containing four arcane cantrips"; the caster-tier feats' slots are memorised from it (R1/R2 of 29 October 2026 unchanged).
- **Root cause:** the Arcanist's book (3.676.0) was drawn on the Magic tab as a card of its own; the core Spellbook item only knew book-style classes and told an Arcanist their "class doesn't keep a growing spell book"; the feat granted no item; the arcane slots sat on a separate card.
- **Fix:**
  - **Q1** (`magic/archetype-spellbook.mjs` new; `grants-workflow.mjs`; `grants.mjs`; `grant-autorun.mjs`): the feat entry grants gear with a derived name (`archetypeGrantedGear`); `declaresGrants` counts a derived grant. The Spellbook item sheet (`sheets/item-sheet.mjs`, `templates/item/item-sheet.hbs`) shows the Arcanist's book and grows it (Add Cantrip, Add Spell). Open Spellbooks re-draw on spell changes (`registerSpellbookRefresh`).
  - **Q1/Q4** (`grant-cleanup.mjs`): the book passes to another keeper (`bookKeeperAfter`) instead of being deleted.
  - **Q2** (`sheets/actor-sheet.mjs`, `templates/actor/actor-sheet.hbs`): `mergeArchetypeSlots` gives the Arcanist's card its book's slot group; one Memorisation card with Open Spellbook.
  - **Q3** (`migration.mjs`): `migrateArcanistSpellbook`, gated 3.721.51; `TRG_SCHEMA_VERSION` 3.721.51.
  - **Q4**: `spellbookSections` — the class's book and the Arcanist's under separate headings in one item.
- **Tests:** `verify-fixes-3721-51`, `mutate-fixes-3721-51`; re-anchored `verify-feat-grants`, `mutate-feat-grants`, `verify-module-classes`, `verify-block3-core` on the new `declaresGrants(…, item)` call.
- **Delivered:** built 14 December 2026 on `fix/arcanist-spellbook`; installed and live tested in the Test world the same day (migration adopted Test Arcanist's Spellbook; one Memorisation card; Memorise from the book refreshed the open Spellbook; feat removed and re-added; a Wizard Arcanist showed two sections and kept the book when the class was removed). World restored exactly. Merged and published the same day (Graham: "yes please merge and publish").

## R-0111 — The Mindweaver's seams, D7, D9–D15 and E5 (3.721.50)

- **Reported:** Dreams & Shadows Block 5 audit (13 December 2026), Graham's rulings Q1–Q12 the same day.
- **Rules:** the Undying Mindweaver's table replaces the class's BAB, BDB, BSB and PP; Undying may spend 1 PP to use Charisma for a Strength or Dexterity skill check; Undying gains martial weapon proficiency; Metamorphosis' natural attack adds Charisma to damage; Wild Psion replaces a Mindweaver spell's Chaos Resonance event.
- **Root cause:** a class's table came only from its class item; a check could not charge for a tickbox; proficiency grants were keyed by feat name; a weapon's damage ability was always Strength (or a declared "may"); the Resonance suppressor knew only the actor and a reason.
- **Fix:**
  - **D7** (`progression-override.mjs`, new; `class-derive.mjs`): `flags.trg-prime.progressionOverride` on a feature replaces the columns it names.
  - **D9** (`conditionals.mjs`, `dice/conditional-costs.mjs` new, `apps/check-dialog.mjs`, `dice/offered-conditionals.mjs`): a conditional's `cost: { pp }`, never automatic, paid when ticked, refused when unaffordable.
  - **D10** (`proficiency-rules.mjs`): `flags.trg-prime.proficiencyGrant` on a feat, live ability or enabled effect.
  - **D11** (`combat/melee-ability.mjs`, `combat/attack-workflow.mjs`): `flags.trg-prime.damageAbility` on a weapon.
  - **E5** (`magic/cast-workflow.mjs`, `magic/cast-hooks.mjs`, `module-api.mjs`): the suppressor's context gains `trigger`, `pp`, `cast` and `highMagic`; both Chaos calls pass `trigger: "chaos"`.
  - **D12** (`magic/slot-choice.mjs`): `chooseFrom: "physical"` (Body).
  - **D13** (`magic/scaled-bonus.mjs`, `magic/spell-effects.mjs`): a bonus row's `valueFrom: { ability, times }` (Precognition).
  - **D14** (`magic/module-metamagic-workflow.mjs`, found live 14 December 2026): a cast cost modifier's positive `ppDelta` is added to what is paid (Psychic Surge 18).
  - **D15** (`module-api.mjs`, `module-api-workflow.mjs`, found live 14 December 2026): same-named feat automations from two modules are kept and picked by `sourceClass` (the Warmage's and the Nightblade's Specialist Spells).
  - **D12's prompt** (`magic/slot-choice.mjs`, found live): Body asks for an ability score, not a saving throw.
- **Tests:** `verify-fixes-3721-50`, `mutate-fixes-3721-50`.
- **Delivered:** in 3.721.50, installed and live tested in the Test world on 14 December 2026 (D14, D15 and Body's prompt found and fixed there), then merged and published the same day (Graham: "Yes please merge and publish").

## R-0110 — The Nightblade's and the Dilettante's seams, D3, D4, D6 and E4 (3.721.49)

- **Asked by:** Dreams & Shadows Block 4 (docs/blocks/BLOCK4_AUDIT.md in that module). Graham's rulings Q1–Q8, 13 December 2026.
- **What the core lacked:**
  - (D3) Class magic had `traditions: "any"` but no High Magic exclusion, no per-tradition cap, no "different traditions" rule, and no answer to "your tradition" for a class with none.
  - (D4) A class could not print "All" class skills; nothing could reduce the class-skill bonus; `untrainedActions` needed every key named.
  - (E4) Precision dice were Sneak Attack's (hard-wired names, every 3 ranks, agile or finesse) or ambush dice (by level, no flanking, first declaration only).
- **Added:**
  - **D3** (`magic/class-magic.mjs`): `noHighMagic`, `perTradition`, `distinctFirstPicks`, `distinctCantrips`, `traditionPerSpell`; `eclecticRefusal`, `distinctTraditionsPossible`, `castTraditionFor` / `actorCastTradition`, `casterTraditionsFor` / `actorCasterTraditions`. They are asked by `repertoire-workflow.mjs` (picks, swaps without the outgoing spell, cantrips); `charged-items.mjs` (a list of caster traditions); `cast-workflow.mjs` and `component-gate.mjs` (warps and waivers read the cast's tradition).
  - **D4** (`class-skills.mjs`): "All" class skills; `declaredClassBonusAdjustments`, `adjustedClassBonus`, and `classSkillBonuses` with the class's own source reduced; applied in `class-derive.mjs` and to specialist skills in `documents/actor.mjs`. `untrainedActions: "*"` in `combat/action-workflow.mjs`.
  - **D6** (`magic/mind-component.mjs`, new; `actorMindComponent` in `magic/casting-restriction-workflow.mjs`): a declared Mind component passes the verbal lockout (`castingRefusal`) and keeps held breath (`cast-workflow.mjs`, page 202), unless the caster is Fixated or raging. The audit had said the core never gates verbal components; these two were missed.
  - **Live test (13 Dec):** the class-skill tooltip showed the full bonus under a reduced total; `classSkillTooltip` now takes the adjustment (`class-skills.mjs`, `documents/actor.mjs`).
  - **E4** (`combat/declared-precision.mjs`, new): read in `combat/attack-workflow.mjs` with Sneak Attack's target test; the dice join the precision dice and parts; the round marker `declaredPrecisionRound` is burnt on a hit that rolls damage.
- **Known limits, stated:**
  - "X Caster" prerequisites stay unread by the core.
  - Declared precision dice are not in the manual damage dialog.
  - The core has no cantrip exchange: a Dilettante removes a cantrip and picks again, and the picker keeps them different.
- **Delivered:** in 3.721.49, installed and live tested in the Test world on 13 December 2026, then merged and published the same day (Graham: "Yes please, merge and publish").

# TRG Prime — Repair Log

The durable history of individual rules-automation repairs, one entry per repair. Each entry records:

- the state the repair started from;
- the diagnosis and what was changed;
- what was tested, and what was not;
- what was delivered.

Read it before repairing a feature, to see whether that feature or its mechanic was repaired before. Release-by-release detail stays in `release-notes-<version>.md` and `CHANGELOG.md`.

A repair is recorded as verified only when its stated tests actually ran and passed. Live Foundry verification is listed separately and is never inferred from the harness.

---

## R-0001 — Lunge (and Lunging Stance's penalty negation)

### Repair identification

- **Date:** 20 November 2026
- **Reference:** R-0001
- **Feature:** Lunge (Chapter 5 feat, Martial / Rogue); also Lunging Stance's "penalties … negated" clause.
- **Reported:** Graham: "The Lunge feat does not work correctly."

### Source state

- **Starting version:** 3.703.1, from the release zip Graham supplied on 20 November 2026.
- **GitHub:** `main` is at 3.699.0 (`29ebb45`); `release/3.700.0` is the newest pushed branch (`75e9551`). 3.701.0 to 3.703.1 have not been pushed.
- **Working base:** branch `fix/feat-lunge`, from `origin/release/3.700.0`. The 3.703.1 snapshot was committed over it unchanged as `caf2a1b` ("Import trg-prime 3.703.1 release snapshot"), and the repair was built on that.
- **Existing changes:** the clone was clean. Graham's local working copies (Foundry Data, Codex folders) were not touched; no device folder was connected.
- **Relevant external changes:** none to Lunge since its pack entry (systemVersion 3.215.3). The `ACTION_FEATS` framework, Quick Draw (3.702.0) and Skirmish (3.700.0) were the most recent work on the same machinery.

### Diagnosis

- **Rule** (Core 3.7 text, `tools/source/rulebook-core-3.7.txt` L8867–8872, identical to the pack entry): "Requirements You are wielding a melee weapon. Using your melee weapon, you may take an action with the attack trait. This action gains the reach trait for that Strike. This strike is subject to a -1-circumstance penalty."
- **Reach trait** (L12163, with Graham's earlier ruling): +5 ft, −2 AB only at the extended distance.
- **Lunging Stance** (L8878): "any penalties associated with performing standard Lunge strikes are completely negated."
- **Actual behaviour:** `feats-workflow.mjs` `"lunge".use` queued a −1 pending modifier and posted a card. No Strike gained Reach. `rollWeaponAttack`'s reach gate (`reachPenalty`, `weaponReachExtension`) still used the weapon's own traits, so a target at 10 ft was refused as out of reach. The −1 was a manual tick-box on any next check.
- **Root cause:** there was no way for a Strike to gain a trait for itself, and Lunge was a reminder card, not a Strike.
- **Relevant files:**
  - `module/feats-workflow.mjs`
  - `module/combat/attack-workflow.mjs`
  - `module/combat/attack.mjs`
  - `module/combat/action-feats.mjs`
  - `module/combat/action-feats-workflow.mjs`

### Implementation

**Files modified:**

- `module/combat/attack.mjs`
- `module/combat/attack-workflow.mjs`
- `module/combat/action-feats.mjs`
- `module/combat/action-feats-workflow.mjs`
- `module/feats-workflow.mjs`
- `module/data/pack-repairs.mjs`
- `module/migration.mjs`
- `tools/data-fixes.json`
- `packs/feats` (two note effects)
- `system.json`, `package.json`, `package-lock.json`
- 61 harness files (version pins only)
- re-anchors: `verify-chapter6-gear-151-160` (G6, H3), `verify-skirmish-3700` (C4, E4), `verify-session-faults-1014` (F6b)
- seven mutation files whose anchors name the schema stamp or the effect-pass gate
- new: `tools/verify-lunge-3704.mjs`, `tools/mutate-lunge-3704.mjs`

**Functions and data changed:**

- New:
  - `traitsWithGranted`;
  - `rollWeaponAttack` options `grantTraits` and `waiveReachPenalty`;
  - `ACTION_FEATS.lunge` (`strikePays`, `lunge`);
  - `REQUIREMENTS.meleeWeapon`;
  - `lungeWeapons`, `lungingStanceActive`, `lungeStrikeTerms`;
  - `chooseLungeWeapon`, `RUN.lunge`.
- Changed:
  - `strikePlan` (grant, waiver, `apPaid: !strikePays`);
  - `runActionFeat` (Lunge's chooser; no spend for `strikePays`);
  - `actorActionState` (`meleeWeapon`);
  - the Lunging Stance handler (declaration flag, text).
- Removed: the old `"lunge"` handler.

**Summary:** Lunge's Use is now a Strike with Reach (+5 ft, the trait's −2 in the band) and −1 circumstance. The Strike pays its own AP and is refused before cost when out of reach. Lunging Stance negates the −1 and the Reach −2.

**Migration:** the owned-effect repair now covers the two notes, re-gated to 3.704.0, and `TRG_SCHEMA_VERSION` is raised to 3.704.0. It matches the old value and is idempotent.

### Testing

**Executed and passed:**

- `verify-lunge-3704`: 66 checks. Section R reproduces the defect against the reach gate.
- `mutate-lunge-3704`: 23 of 23 mutations caught.
- `verify-chapter6-gear-151-160`: 158 checks, after re-anchoring G6 and H3.
- `mutate-chapter6-gear-151-160`: 43 of 43 caught.
- `verify-rules-have-callers`: 505 uncalled, backlog unchanged.

**Core regression, 773 of 773 scripts run:**

- The first pass had 16 failures, all from this change: the migration stamp wasn't raised with the re-gate, and source anchors sat on the reshaped lines.
- Fixed: `TRG_SCHEMA_VERSION` 3.704.0, and the anchors re-aimed.
- The affected 73 scripts and the whole-tree checks were re-run, and all pass.

**Modules** (Pillars of Faith 0.12.6, Inner Tempest 1.0.4, Eldritch Arts 0.17.2): identical results on 3.704.0 and on the untouched 3.703.1 core. 90 run, 74 pass, and the same 16 fail on both (module version pins, blocked book text, known module-side survivors).

**Pack:** a record diff against 3.703.1 shows only the two note descriptions changed.

**Live Foundry:** passed, 20 November 2026, in the "Test" world after Graham installed 3.704.0 (`live-testing-report-3.704.0.md`):

- the control Strike at 10 ft was refused;
- Lunge at 10 ft hit with −1 and −2 for 1 AP;
- Lunge at 15 ft was refused with no AP spent;
- in Lunging Stance there were no penalties, and the MAP was applied normally;
- a Glaive alone, or no weapon, was refused with the reason.

No console errors. The world migration to 3.704.0 ran.

### Delivery

- **Version:** 3.704.0
- **Branch:** `fix/feat-lunge` (committed locally, not pushed)
- **Package:** `trg-prime.zip`, top folder `trg-prime/`
- **Readings for Graham:** see `release-notes-3.704.0.md`.
  - L1: the stance also waives the Reach −2.
  - L2: natural attacks are excluded.
  - L3: Lunge is offered with Strike only, not other Attack-trait actions.
- **Found, not changed:** Lunging Stance's +5 ft Attack of Opportunity reach is not automated.

---

## R-0002 — Lunge: −1 only (ruling on R-0001's reading L1)

### Repair identification

- **Date:** 20 November 2026
- **Reference:** R-0002, following R-0001
- **Feature:** Lunge, and Lunging Stance's negation
- **Reported:** Graham asked what the −2 was. Told it is the Reach trait's own penalty, which the Strike carried once Lunge gave it Reach, he ruled: "-1 only for lunge". He will amend the feat's wording in the rulebook.

### Source state

- **Starting version:** 3.704.0, on branch `fix/feat-lunge` at `7dff3ae`.
- **Working tree:** clean.
- **Remote:** unchanged (`main` 29ebb45, `release/3.700.0` 75e9551). No external changes.
- **Live Test world:** at 3.704.0 and schema 3.704.0 after R-0001's live test.

### Diagnosis

- **Expected:** a Lunge Strike reaches 5 ft further with a −1 circumstance penalty and nothing else. In Lunging Stance it has no penalty.
- **Actual (3.704.0):** at the extended distance a Lunge also took the Reach trait's −2, for −3 in total. Lunging Stance removed both.
- **Cause:** R-0001's reading L1 treated the gained Reach trait as bringing its penalty with it. The ruling reverses that.
- **Relevant files:** `module/combat/action-feats.mjs` (`lungeStrikeTerms`), the card text in `action-feats-workflow.mjs`, and the two note effects.

### Implementation

**Code:**

- `lungeStrikeTerms` always sets `waiveReachPenalty`.
- The Lunge card, the Lunging Stance card and its effect description now name only the −1.
- Comments are updated in `attack-workflow.mjs` and `strikePlan`.

**Data:**

- `tools/data-fixes.json`: `lunge-note-3704-1` and `lunging-stance-note-3704-1`. The 3.704.0 rows are marked `supersededBy`.
- `tools/apply-data-fixes.mjs`: `supersededBy` is honoured for `editEffect` rows.
- `module/data/pack-repairs.mjs`: the 3.704.0 rows now lead to the final wording, and two rows are added for copies already at the 3.704.0 wording.
- `packs/feats`: the two note effects.

**Migration:** the owned-effect pass and `TRG_SCHEMA_VERSION` are at 3.704.1.

**Harness:**

- `verify-lunge-3704` and `mutate-lunge-3704` are updated.
- 68 harness files have their version, schema or gate pins raised to 3.704.1.
- One comment is re-worded in `verify-chapter6-gear-151-160`.

### Testing

- `verify-lunge-3704`: 70 checks pass.
- `mutate-lunge-3704`: 24 of 24 mutations caught.
- `apply-data-fixes`: 2 applied, 780 already done or superseded. The 25 refusals are pre-existing and identical to 3.703.1.
- The re-run of the 414 affected scripts is recorded in `release-notes-3.704.1.md`.

### Delivery

- **Version:** 3.704.1
- **Branch:** `fix/feat-lunge` (local, not pushed)
- **Package:** `trg-prime.zip`
- **Outstanding:**
  - The compendium feat descriptions wait for Graham's amended wording.
  - Readings L2 (natural attacks) and L3 (other Attack-trait actions) are still open.
  - Lunging Stance's Attack of Opportunity reach is still not automated.

---

## R-0003 — Lunge with any attack action; reach for the attack actions

### Repair identification

- **Date:** 20 November 2026
- **Reference:** R-0003, following R-0002
- **Feature:** Lunge (readings L2 and L3), and the reach of Trip, Shove, Disarm, Grapple, Shield Bash, Aid and Coup de Grace.
- **Reported:** Graham, "Yes to the two questions": natural attacks can Lunge, and Lunge works with any action with the attack trait.
  - Investigating L3 found that those actions had no reach check at all. Asked, Graham chose "Add reach check + Lunge".
  - Later: "Yes disarm does use reach", so the reaction Disarms are measured too.

### Source state

- **Starting version:** 3.704.1, on branch `fix/feat-lunge` at `84d71c4`.
- **Working tree:** clean.
- **Remote:** unchanged.

### Diagnosis

- **Rules (Core 3.7):**
  - reach is "how far it can make melee attacks";
  - the Trip, Shove and Disarm traits "use the weapon's reach";
  - Grapple may target a creature you already hold;
  - Aid is "a melee Strike against the target";
  - Coup de Grace needs "an adjacent helpless opponent".
- **Actual:** `resolveAction` measured distance only for Prone's ±4, so these actions worked at any range. Lunge offered only Strike, and refused natural attacks.
- **Root cause:** no reach check existed for the basic actions. The Strike had its own, in `rollWeaponAttack`.
- **Relevant files:**
  - `combat/action-workflow.mjs`
  - `combat/attack-workflow.mjs`
  - `combat/action-feats(-workflow).mjs`
  - `combat/charge-workflow.mjs`
  - the reaction workflows

### Implementation

**New modules:**

- `combat/action-reach.mjs` (pure): which reach each action uses, the verdict, and the refusal text.
- `combat/lunge-scope.mjs`: a Lunge in scope for one action on this client, always cleared.

**Changed:**

- **`resolveAction`:** the reach check before any spend, a `reachExempt` option, and the Reach −2 and Lunge −1 rows. Charge records its Lunge.
- **`rollWeaponAttack`:** a melee, non-reaction Strike made in a Lunge's scope takes its terms.
- **Charge:** the charge record carries the Lunge to the Strike on arrival.
- **Lunge:** `lungeWeapons` admits natural attacks. New `lungeActionOptions` and `runLunge`.
- **Reactions:** Guardian Defence's Aid and Offensive Parry's Shove are `reachExempt`. Disarm Block and Reactive Disarm are measured.

**Data and migration:**

- `lunge-note-3705`; the 3.704.1 row is superseded by it.
- `EFFECT_REPAIRS` take every earlier Lunge note to the new text.
- The migration and `TRG_SCHEMA_VERSION` are at 3.705.0.

**Harness:**

- New `verify/mutate-lunge-actions-3705`.
- `verify/mutate-lunge-3704` updated.
- Source anchors widened: `verify-block5-core` G1, `verify-block6-core` C10, `verify-fixes-3669-1` C4, `verify-ea-block3b-core` W24, `verify-it-fixes-3668-1` C7.
- Pins raised to 3.705.0.

### Testing

- `verify-lunge-actions-3705`: 65 checks pass. R reproduces a Trip at 30 ft that used to go ahead.
- `mutate-lunge-actions-3705`: 26 of 26 caught. `verify-lunge-3704`: 70. `mutate-lunge-3704`: 24 of 24.
- **Core, every one of the 775 scripts run:**
  - The first sitting reached 471 passes before it was stopped for the Disarm change. Its only failures were the five widened anchors' pairs.
  - The second sitting re-ran the remaining scripts and everything touched since: 355 of 355 pass, including the whole-tree checks and `verify-checks-read-source`.
  - `mutate-fixes-3685-3b` and `mutate-checks-read-source`: see the release notes.
- **Modules:** Pillars of Faith 0.12.6, Inner Tempest 1.0.4 and Eldritch Arts 0.17.2 give identical results on 3.705.0 and on 3.703.1. 90 run, 74 pass, and the same 16 fail on both.
- **Live Foundry:** not yet run for 3.705.0.

### Delivery

- **Version:** 3.705.0
- **Branch:** `fix/feat-lunge` (local, not pushed)
- **Package:** `trg-prime.zip`
- **Outstanding:**
  - Lunging Stance's Attack of Opportunity reach is still not automated.
  - The compendium feat descriptions wait for Graham's amended Lunge wording.

---

## R-0004 — Lunge, revised: the Reach trait whole, no −1

### Repair identification

- **Date:** 20–21 November 2026
- **Reference:** R-0004, following R-0003
- **Feature:** Lunge, and Lunging Stance's negation
- **Reported:** Graham revised the feat: "the Lunge feat should apply the reach trait rather than a -1 circumstance penalty". New text: "… This action gains the reach trait for that Strike." (the −1 sentence removed).
- **Ruling:** asked whether the Reach trait's −2 then applies, he chose "Reach −2 at extra 5 ft". This supersedes R-0002's "-1 only for lunge".

### Source state

- **Starting version:** 3.705.0, on branch `fix/feat-lunge` at `cff1539`.
- **Working tree:** clean.
- **Remote:** unchanged.

### Diagnosis

- **Expected:** a Lunge gains the Reach trait. That means +5 ft, no penalty against a foe within normal reach, and −2 in the extra 5 ft. Lunging Stance negates that −2.
- **Actual (3.705.0):** a Lunge took −1 at any distance and never the Reach −2. The feat's text and notes printed the −1.
- **Relevant files:**
  - `lungeStrikeTerms` (`combat/action-feats.mjs`)
  - `actionReachVerdict` (`combat/action-reach.mjs`)
  - the waiver's use in `resolveAction`, `rollWeaponAttack` and the Charge Strike
  - the Lunge item's description and the two note effects

### Implementation

**Code:**

- `lungeStrikeTerms` returns no modifier row; `waiveReachPenalty` is set only in Lunging Stance.
- `actionReachVerdict` gives −2 whenever the reach is extended.
- `resolveAction` skips the row when the Lunge's stance waives it.
- `rollWeaponAttack` and Charge pass the waiver on, and no longer always set it.
- Cards and comments are reworded.

**Data:**

- `system.description` is Graham's text (`lunge-description-3705-1`, plus a `PACK_REPAIRS` row for owned copies).
- Two note fixes; the earlier rows are retired with `supersededBy`.
- `EFFECT_REPAIRS` take every earlier note straight to the new one.

**Migration:** the pack-copy and owned-effect passes and `TRG_SCHEMA_VERSION` are at 3.705.1.

**Harness:**

- `verify/mutate-lunge-3704` and `verify/mutate-lunge-actions-3705` updated.
- Three mutation files' pack-copy gate anchors raised.
- Pins raised to 3.705.1.

### Testing

- `verify-lunge-3704`: 72 pass. `mutate-lunge-3704`: 24 of 24 caught.
- `verify-lunge-actions-3705`: 66 pass. `mutate-lunge-actions-3705`: 27 of 27 caught.
- `apply-data-fixes`: 3 applied; the 25 refusals are pre-existing.
- **Core, 495 scripts:** every script reading a changed file or carrying a pin, plus the whole-tree checks and `verify-checks-read-source`. **495 of 495 pass.**
- The two long mutation files are recorded in `release-notes-3.705.1.md`.
- **Modules:** not re-run. Nothing they call changed since 3.705.0's comparison, which was identical to 3.703.1.
- **Live Foundry: passed** on 21 November 2026 in the "Test" world (`live-testing-report-3.705.1.md`):
  - the migration repaired a stale Lunge's text and notes;
  - a plain Trip at 10 ft was refused;
  - a Lunge Trip at 10 ft went through at −2 (no −1);
  - a Lunge Strike at 10 ft took −2, and none against an adjacent foe;
  - in Lunging Stance, no penalty;
  - a Lunge Trip at 15 ft was refused;
  - no console errors.

### Delivery

- **Version:** 3.705.1
- **Branch:** `fix/feat-lunge` (local, not pushed)
- **Package:** `trg-prime.zip`
- **Outstanding:** Lunging Stance's Attack of Opportunity reach is still not automated.

---

## R-0005 — Four defects found by the player-perspective live test

### Repair identification

- **Date:** 21 November 2026
- **Reference:** R-0005, following R-0004
- **Feature:** Lunge's card after an action feat; Coup de Grace's card; Reactive Disarm; Disarm Block's card
- **Reported:** found, not reported. Graham asked: "Okay can you now test everything that you have not. Including tests from a player perspective. Please use PC Tester profile for this." The pass is `live-testing-report-3.705.1-player.md`.

### Source state

- **Starting version:** 3.705.1, on branch `fix/feat-lunge` at `0463a95`.
- **Working tree:** clean. Work is on the new branch `fix/live-test-3705-2`.
- **Remote:** unchanged; nothing pushed.

### Diagnosis

- **A, Lunge card:**
  - *Expected:* a Lunge made with an action feat posts the Lunge card, as a Lunge Strike or Trip does.
  - *Actual:* no card. The Combat Grapple, Distracting Strike, Quick Draw and Vital Strike handlers return nothing, which `runLunge` reads as "cancelled". The Reach trait and its −2 were applied correctly.
- **B, Coup de Grace:**
  - *Expected:* the card names the severity, or "no critical" against a critical-immune target.
  - *Actual:* "[object Object] critical". The template predates 3.548.0, which made the critical an object and kept it against immune targets.
- **C, Reactive Disarm:**
  - *Expected:* the button attempts the Disarm.
  - *Actual:* `TypeError: game.user.updateTokenTargets is not a function` (V14), so the reaction could never be taken.
  - *Also:* the card and the once-a-round frequency were marked before the Disarm was tried, so a refusal (3.705.0's reach check) would have used them up.
- **D, Disarm Block:**
  - *Expected:* nothing claims a grab that didn't happen.
  - *Actual:* the "turns the blow and grabs for the weapon" card was posted before the Disarm was refused for reach.
- **Relevant files:**
  - `combat/action-feats-workflow.mjs`
  - `combat/coup-de-grace.mjs` and `combat/action-workflow.mjs`
  - `combat/reactive-disarm-workflow.mjs`
  - `combat/reaction-feats-workflow.mjs`

### Implementation

**Code:**

- `struckOrNull(checks)` is returned by the four feat handlers.
- `coupDeGraceHitLine(result, immune)` builds the card's line.
- Reactive Disarm targets with `Token#setTarget`. It marks the card and the round only when `reactiveDisarmTaken(result)`, and re-enables its button otherwise.
- Disarm Block tries its Disarm first, and posts its card only after one that happened.

**Data:** none. **Migration:** none. The schema and gates stay at 3.705.1.

**Harness:**

- new `verify-live-findings-3705-2` (32) and `mutate-live-findings-3705-2` (12);
- `verify-lunge-actions-3705` E8 and two `mutate-lunge-actions-3705` anchors re-anchored, intent unchanged;
- version pins raised to 3.705.2.

### Testing

- `verify-live-findings-3705-2`: 32 pass. `mutate-live-findings-3705-2`: 12 of 12 caught.
- **Core:** 158 verify scripts and 111 mutation scripts (every script reading a changed file or carrying a pin, plus the whole-tree checks, including `verify-checks-read-source`). **All pass**, including the two long mutation files, `mutate-fixes-3685-3b` (56 min) and `mutate-checks-read-source` (50 min).
- **Modules:** the four module scripts that read the action workflow give the same results as on 3.703.1.
- **Live Foundry:** not yet run for 3.705.2.

### Delivery

- **Version:** 3.705.2
- **Branch:** `fix/live-test-3705-2` (local, not pushed)
- **Package:** `trg-prime.zip`
- **Outstanding** (observations, need a ruling or a separate repair):
  - the Whip's adjacent Trip;
  - Combat Grapple doesn't apply Grabbed;
  - Lunge's "1 AP" tooltip;
  - reaction offer cards are readable by the attacking player;
  - a weapon feat spends its AP before its Strike is checked;
  - Lunging Stance's Attack of Opportunity reach.

---

## R-0006 to R-0011 — Graham's answers to the player-perspective live test (3.706.0)

These six repairs went into one release, 3.706.0, so they share a source state, a test run and a delivery. Each has its own diagnosis and change below.

### Source state

- **Starting version:** 3.705.2, on branch `fix/live-test-3705-2` at `23d1ed2`. It has not been installed or live-tested.
- **Working tree:** clean. Work is on the new branch `fix/live-test-rulings`.
- **Remote:** unchanged; nothing pushed.
- **Rulings:** Graham, 21 November 2026, answering the questions of R-0005's report:
  1. "Free hand"
  2. "Yes"
  3. "Yes"
  4. "No"
  5. "Please automate and players should not be able to read this card"

### R-0006 — The Whip's adjacent Trip

- **Ruling:** 1, "Free hand".
- **Expected:** the Whip "Can't be used against adjacent creatures". Graham's ruling: a Trip against an adjacent foe is made with a free hand.
- **Actual:** made "with Whip" (`maneuverWeapon` took the first equipped Trip-trait weapon), with its −4 for an exotic weapon.
- **Change:**
  - `maneuverWeapon(items, trait, { adjacent })` passes over a `noAdjacent` weapon when the target is adjacent.
  - `resolveAction` measures adjacency (`targetAdjacent`: 5 ft or less, positional automation on) and hands it to the check.

### R-0007 — Combat Grapple applies Grabbed

- **Ruling:** 2, "Yes".
- **Expected:** a hit Grabs the target until the end of the grappler's next turn or an Escape.
- **Actual:** the card said so; nothing was applied.
- **Change:**
  - `combatGrappleGrab` (pure) gives the grab and its clock.
  - The handler lays Grabbed on the creature struck (`check.strikeTarget`, newly returned by `rollWeaponAttack`) through `applyBasicActionConditionEffects`, and records grabbed-by.
  - The card names the creature, and says when it couldn't be Grabbed.

### R-0008 — A player's conditions on the GM's creature

- **Found:** reproducing R-0007 live as PC Tester (3.705.1 installed). A successful Grapple Attack on ZZ Foe laid Grabbed (the toggle relays, 3.666.1), then threw "User PC Tester lacks permission to update ActiveEffect [VRd6sKfT8XezWOA6] in parent ActorDelta [wLo5jLR45eV7FbcN]". No outcome card was posted, no clock was stamped, and grabbed-by was not recorded.
- **Expected:** the condition, its clock and who laid it, as when the GM acts.
- **Actual:** the clock and conditionals were stamped, and `grabbedBy` and `flatFootedFrom` written, from the player's client. The same affected Feint, Create a Diversion, and both Grab strikes made by a player's creature.
- **Change:**
  - `applyBasicActionConditionEffects` hands the target's share to the GM's client when this client may not write it (`relayConditionsNeeded`; new request `CONDITION_EFFECTS`), and lays it there with `direct`.
  - `recordInflictedBy` writes grabbed-by and flat-footed-from directly or through the GM's client (`INFLICTED_BY`). The GM's client builds the record and requires the condition.
  - Both requests are accepted only for a creature the asking player owns.

### R-0009 — Strike feats pay when their Strike is made

- **Ruling:** 3, "Yes".
- **Expected:** a Strike feat whose Strike is refused costs nothing.
- **Actual:** `runActionFeat` spent the feat's AP before the attack workflow could refuse its Strike (Vital Strike at 15 ft: 2 AP gone, "No Strike was made").
- **Change:**
  - `paysAtStrike` names the feats whose handler is a Strike.
  - `runActionFeat` doesn't spend for them.
  - `strikePlan` gives `rollWeaponAttack` a `commitCost` that spends the feat's AP once, after every refusal, where a Strike's own AP is spent.
  - The card adds "No AP was spent." when none was.
  - Quick Draw puts the weapon back (`quickDrawRestore`) when its Strike is refused.

### R-0010 — Lunging Stance's Attacks of Opportunity

- **Ruling:** 5, "Please automate".
- **Expected:** in the stance, an Attack of Opportunity reaches as far as a Lunge would.
- **Actual:** not automated (left to the table since R-0001).
- **Change:**
  - `lungingStanceThreatExtension` (pure) and `opportunityReachOf` decide how far a reactor threatens; the provoking measurements read it.
  - A Charge and a Strike still read `reachOf`.
  - The stance's card says so.

### R-0011 — Reaction offers hidden from the players they're not for

- **Ruling:** 5, "players should not be able to read this card".
- **Expected:** a reaction offer is read by the GM and the reactors' own players only.
- **Actual:**
  - The offers raised by a player's move or attack were created on the player's client, and a whisper's author reads it.
  - Reactive Disarm and Savage Jaw weren't whispered at all.
- **Change:**
  - `postOfferCard` (`combat/offer-card.mjs`) whispers to `offerRecipients` (GMs, and the reactors' owners). It creates the card here only when this client is a reader; otherwise the GM's client creates it (`OFFER_CARD`, fire and forget).
  - Used by:
    - Attacks of Opportunity, and "nobody in reach can answer";
    - the reaction feats;
    - creature reaction moves;
    - Knife Flurry (read by the GM and the wielder's own players);
    - Swift Pursuit;
    - Reactive Disarm and Savage Jaw.

### Not changed

- **Lunge's tooltip** (ruling 4, "No").

### Testing

- `verify-live-rulings-3706`: 62 pass. `mutate-live-rulings-3706`: 29 of 29 caught.
- **Re-anchored, intent unchanged:**
  - `verify-block4-core` E8;
  - `verify-ff30-codex` B21;
  - `verify-ff30-block19` S1;
  - `verify-ff30-block24` S4;
  - `verify-quick-draw-3702` D6;
  - `verify-session-decisions-1015` D5;
  - their mutation anchors.
- **Core:**
  - Scope: every script reading a changed file or carrying a pin, plus the whole-tree checks.
  - 246 verify scripts and 206 mutation scripts, plus `verify-checks-read-source`, `mutate-fixes-3685-3b` (56 min) and `mutate-checks-read-source` (50 min). **All pass.**
  - Two mutation anchors went stale and were re-anchored, then passed:
    - `mutate-fixes-3692-0`: the asker-owns line now appears in three relay cases;
    - `mutate-live-findings-3705-2`: Quick Draw's card tail.
  - Knife Flurry's readers were corrected afterwards, and the seven scripts reading it re-ran and pass.
- **Modules:** the 21 module verify scripts that read a changed core file give the same results as on 3.703.1. The failures are the modules' own version pins and a missing local book file, as before.
- **Live Foundry:** not yet run for 3.706.0.

### Delivery

- **Version:** 3.706.0
- **Branch:** `fix/live-test-rulings` (local, not pushed)
- **Package:** `trg-prime.zip`

---

## R-0012 and R-0013 — What the 3.706.0 live test found (3.706.1)

### Source state

- **Starting version:** 3.706.0 (installed by Graham, live-tested in the Test world), on branch `fix/live-test-rulings` at `24dcce5`.
- **Working tree:** clean. Work is on the new branch `fix/live-test-3706-1`.
- **Remote:** unchanged; nothing pushed.
- **Report:** `live-testing-report-3.706.0.md`

### R-0012 — Combat Grapple's clock

- **Found:** live test L6. A Combat Grapple hit in round 1 stamped Grabbed to expire at round 2. A Grapple Attack in the same round (L7) stamps round 3.
- **Expected:** "Until the end of your next turn", two rounds on the clock, as `extractDurationRounds` reads it for every action.
- **Actual:** `combatGrappleGrab` (3.706.0) gave round + 1. This was introduced by R-0007.
- **Change:** round + `UNTIL_END_OF_NEXT_TURN_ROUNDS` (2).

### R-0013 — An Attack of Opportunity thrown

- **Found:** live test L11. The player moved from adjacent to 15 ft, and the foe's Attack of Opportunity (the GM's button) was made "Club — Attack (thrown) … thrown 15 ft … Threw Club — that was the last one".
- **Expected:** an Attack of Opportunity is a melee Strike. The provoker was in reach when it provoked.
- **Actual:** `thrownByDistance` read the current distance even with `reachAlreadyEstablished`. This predates 3.706.0.
- **Change:** `thrownByDistance` requires `!reachAlreadyEstablished`.

### Testing

- `verify-live-fixes-3706-1`: 11 pass. `mutate-live-fixes-3706-1`: 4 of 4 caught.
- `verify-live-rulings-3706` B1's expectation, and its mutation anchor, updated for the new clock.
- **Core:** every script reading a changed file or carrying a pin, plus the whole-tree checks: 189 verify and 141 mutation scripts, plus `verify-checks-read-source`, `mutate-fixes-3685-3b` (56 min) and `mutate-checks-read-source` (52 min). **All pass.**
- **Modules:** the six module verify scripts that read a changed core file give the same results as on 3.703.1.
- **Live Foundry:** 3.706.0's results are in `live-testing-report-3.706.0.md`. 3.706.1, installed by Graham and tested the same day: Combat Grapple's and a Grapple Attack's Grabbed both read round 4 in round 2, and the foe's Attack of Opportunity on a player 15 ft away is a melee Club Strike, with the Club kept. Both pass; see `live-testing-report-3.706.1.md`. The Test world was cleaned up afterwards.

### Delivery

- **Version:** 3.706.1
- **Branch:** `fix/live-test-3706-1` (local, not pushed)
- **Package:** `trg-prime.zip`

---

## R-0014 — Stone Shield (3.707.0)

### Repair identification

- **Date:** 21 November 2026
- **Reference:** R-0014
- **Feature:** Stone Shield (Chapter 10 spell, PP 2, Earth Translocation Utility, Cast R).
- **Reported:** Graham: "despite your repeated assurances that the core system is fully implemented I am discovering things that are not. The latest is the Spell Stone Shield … Can you please fully implement this".

### Source state

- **Starting version:** 3.706.1, `main` at `6af3921` (GitHub). Clean clone.
- **Working tree:** clean. Work is on the new branch `fix/spell-stone-shield`.
- **Remote:** unchanged; nothing pushed.
- **Rulings:** Graham, 21 November 2026:
  1. Cover: "+4 DB only, as printed";
  2. Area damage: "Area damage does not attack against your DB so why would it be needed. A damage the shield button for the GM would however be useful when used for the actual parameters of the spell";
  3. Earth or stone: "Ask, and refuse on No";
  4. "this spell is a reaction cast so a GM prompt (similar to what is used for Nimble Dodge) could work".

### Diagnosis

- **Rule (Core 3.7, Stone Shield):** cover from one chosen opponent, +4 circumstance to DB, until the start of your next turn. A miss by 4 or less from that opponent strikes the shield. The shield has Hardness 8 and Hits 15, and when it is destroyed the spell ends. Area effects damage the shield. The spell can't be cast unless the caster is adjacent to a large area of earth or stone.
- **Actual (3.706.1):**
  - Only the +4 was automated: the 3.406.0 ward, correctly scoped by uuid.
  - The miss rule and the Hardness/Hits were a `note` that nothing read. Nothing ended the spell, and the requirement was never asked.
  - The spell was cast only by hand from the sheet.
  - No owned-copy repair had ever been written for Stone Shield, so a pre-3.406.0 copy on a sheet still gave +4 against every attacker.
- **Found on the way:** Spiritual Weapon's strike read the sheet DB alone, so no `defenceDC` row (a ward's +4 among them) ever applied against it.

### Change

- **Rule:**
  - `magic/barrier.mjs` (pure): the barrier spec, the state at the cast (with the ward's own scope), the miss window, damage through Hardness, finding the shield in the way, and the `castQuestion` reader.
  - `magic/barrier-workflow.mjs`: damage applied directly or through the GM (`BARRIER_DAMAGE`), the spell ended at 0, the shield's card and the GM's button, the cast-time question gate, and the Stone Shield defence offer.
- **Applier:** the `ward` case writes `flags.trg-prime.barrier` on the ward's effect, and the cast card carries the button.
- **Attacks:** a miss by 1–4 from the warded foe strikes the shield on all four attack paths:
  - Strike (`attack-workflow`): asked before the stray shot. Damage is rolled through `resolveWeaponDamage` with `struckObject`, so no creature is under it.
  - spell attack (`cast-workflow`);
  - bomb (`alchemical-workflow`): breaks on the shield and doesn't scatter;
  - Spiritual Weapon (`spiritual-weapon-workflow`): now also reads the defender's DB rows.
- **Cast:** `castQuestionGate` sits beside the elemental gate, before anything is spent. `castAsReaction` gained `{ castQuestionsAnswered }`.
- **Offer:** a defence offer's `requires` now receives `{ kind, attackerUuid }`. Stone Shield is registered synchronously in `ready`, beside Nimble Dodge.
- **Data:**
  - pack: the declared fix `stone-shield-barrier-3707` (it supersedes `stone-shield-ward-scope`);
  - owned copies: `PACK_REPAIRS` `stone-shield-barrier-3707`, whose `alsoFrom` is the pre-3.406.0 row;
  - migration: the pack-copy gate and the schema are raised to 3.707.0.

### Testing

- **Core verify:** all 393 verify scripts at the final commit, run one at a time in a clean worktree, with the packs restored after each. **393 of 393 pass.**
- **Core mutation:** every mutation script that reads a changed file or carries a pin: 291 scripts. **291 of 291 pass**, after the `castAsReaction` anchor in `mutate-ea-block3b-core` was re-anchored and re-run (103 of 103 caught).
- **Long whole-tree mutations:** `mutate-fixes-3685-3b` and `mutate-checks-read-source` (about 55 min each) were started at the final commit and had **not finished** when this was written. They are not counted as run.
- **Modules:** every verify script of Pillars of Faith (0.12.6), Inner Tempest (1.0.4) and Eldritch Arts (0.17.2), run against 3.706.1 and against 3.707.0 (`TRG_PRIME_ROOT`), gives **identical results**. The only failures, on both, are the modules' own version pins.
- **Pack:** a record diff against 3.706.1 shows exactly one change: Stone Shield. The other packs are byte-identical. The zip's pack reads back with 692 spells.
- **Live Foundry:** not yet run. The Test world is on 3.706.1, waiting for Graham to install 3.707.0.
- **New:** `verify-stone-shield` (64 checks), `mutate-stone-shield` (23 of 23 caught).

### Delivery

- **Version:** 3.707.0
- **Branch:** `fix/spell-stone-shield` (local, not pushed)
- **Package:** `trg-prime.zip`

---

## R-0015 and R-0016 — Graham's answers to the 3.707.0 questions (3.707.1)

### Source state

- **Starting version:** 3.707.0, on branch `fix/spell-stone-shield` at `5d40094`. It has not been installed or live-tested.
- **Working tree:** clean, except that a killed whole-tree mutation run had left one mutant in `pending-cast-workflow.mjs`. It was restored from the harness snapshot and checked clean against git before work began.
- **Branch:** new, `fix/next-turn-start-clock`.
- **Remote:** unchanged; nothing pushed.
- **Rulings:** Graham, 21 November 2026:
  1. "Any spell that has a duration of 'until the start of your next turn' should end at the beginning of the characters turn, so yes change it and other spells that have the same issue."
  2. "Yes it should" (Stone Shield from the sheet: one foe).

### R-0015 — "Until the start of your next turn"

- **Expected:** the effect ends when the caster's next turn starts.
- **Actual:** `parseSpellDuration` read it as one round. In an encounter, the effect ended at whichever came first:
  - the world clock's next round;
  - the bearer's own turn, once the round had moved on.
- **Change:**
  - `parseSpellDuration` marks the phrase (`untilTurnStart`, "your" only).
  - `applySpellEffects` stamps the caster on each effect's own duration.
  - `spellExpiryTiming`, through `turnStartClock` (pure), drops the round clock in an encounter, carries `turnStartOf`, and keeps a two-round world-clock backstop.
  - All 60 writers that copy the round clock copy `endsAtTurnStartOf` beside it.
  - `applyConditionTags` and its relay carry it too.
  - `expireTimedConditions(subject, round, { turnOf })` ends it at that caster's turn start; both turn-start sweeps in `documents/combat.mjs` name the turn.
  - The sheet label reads "Until the start of the caster's next turn".

### R-0016 — Stone Shield's one foe

- **Expected:** a ward against one foe names exactly one.
- **Actual:** a sheet cast warded against every enemy targeted. With none targeted it spent its PP and reaction, then applied nothing.
- **Change:**
  - the row declares `foes: 1`;
  - `wardFoeRefusal` (pure, `magic/ward.mjs`) is asked in `castSpell` after the target set is final and before anything is spent;
  - pack: declared fix `stone-shield-one-foe-3707-1`;
  - owned copies: the `PACK_REPAIRS` row is moved on, with 3.707.0's row in `alsoFrom`;
  - migration: re-gated to 3.707.1.

### Testing

- **Core verify:** all 394 verify scripts at the final commit, in a clean worktree, with the packs restored after each. **All pass.** Four checks in older scripts were re-anchored first (below).
- **Core mutation:** every mutation script that reads a changed file or carries a pin, run in their own worktree: 262 scripts. **262 of 262 pass.** Four had anchors on lines this release reshaped and were re-anchored, then re-run.
- **Re-anchored** (the same rule, on its new line):
  - `verify-session-decisions-1015` D4b (the relay's carried options);
  - `verify-session-fixes-0829` D4 (the sweep refuses what is not due);
  - `mutate-effect-expiry` R3;
  - `mutate-chapter7-critical-211-220` I;
  - `mutate-session-fixes-0829` (three anchors).
- **Not run this release:** the two long whole-tree mutation scripts (`mutate-fixes-3685-3b`, `mutate-checks-read-source`, about 55 min each). They passed on 3.706.1; a run started at 3.707.0 was stopped when the session paused. Not counted.
- **Modules:** every verify script of Pillars of Faith 0.12.6, Inner Tempest 1.0.4 and Eldritch Arts 0.17.2 gives **identical results** on 3.707.1 and 3.706.1. The failures, on both, are:
  - the modules' own version pins;
  - Inner Tempest's missing book file;
  - one Eldritch Arts script that errors on both.
- **Pack:** a record diff against 3.707.0 shows exactly one change: Stone Shield's row gains `foes: 1`. The other packs are byte-identical.
- **Live Foundry:** not yet run. The Test world is on 3.706.1.

### Delivery

- **Version:** 3.707.1
- **Branch:** `fix/next-turn-start-clock` (local, not pushed)
- **Package:** `trg-prime.zip`

---

## R-0017 — "Until the end of your next turn" (3.707.2)

### Source state

- **Starting version:** 3.707.1, on branch `fix/next-turn-start-clock` at `1010c65`, not yet installed.
- **Branch:** new, `fix/next-turn-end-clock`.
- **Working tree:** clean.
- **Remote:** unchanged; nothing pushed.
- **Ruling:** Graham, 21 November 2026: "Yes is the answer to your one question, please implement that before testing."

### Diagnosis and change

- **Expected:** the effect ends as the caster's next turn ends.
- **Actual:** two rounds on the round clock and the world clock. It ended at the bearer's turn start two rounds on, or 12 s on.
- **Change:**
  - `parseSpellDuration` marks the phrase (`untilTurnEnd`, "your" only).
  - The cast stamps its caster. `turnEndClock` (pure) gives the caster, the turn of the cast (`turnKey`: the round and the combatant acting), and a three-round backstop.
  - All 60 writers copy `endsAtTurnEndOf` beside `endsAtTurnStartOf`, as do the condition writer and its relay (two strings only).
  - `expireAtTurnEnd` ends the effect when `dueAtTurnEnd` (pure) says so, which is never on the cast's own turn. It is called from `_onEndTurn` for every combatant, with `context.round`, after the stasis check.

### Testing

- **Core verify:** all 395 verify scripts at the final commit, in a clean worktree. **395 of 395 pass.**
- **Core mutation:** every mutation script that reads a changed file or carries a pin, run in their own worktree: 183 scripts. **183 of 183 pass.** Five needed a re-anchor and were re-run:
  - `mutate-block35b` (its verify's A9 now counts four stasis-aware sweeps);
  - `mutate-block9-core` and `mutate-wild-morph`: the new sweep had a line, and an ending, in common with the world-clock sweep. The sweep's line is now worded differently, and the wild-morph anchor names the world-clock sweep;
  - `mutate-chapter7-critical-211-220` and `mutate-session-fixes-0829` (the condition writer's guarded block).
- **Not run:** the two long whole-tree mutation scripts, as in 3.707.1.
- **Modules:** Pillars of Faith, Inner Tempest and Eldritch Arts give **identical results** on 3.707.2 and 3.706.1.
- **Pack:** unchanged from 3.707.1.
- **Live Foundry:** not yet run. The Test world is on 3.706.1.

### Delivery

- **Version:** 3.707.2
- **Branch:** `fix/next-turn-end-clock` (local, not pushed)
- **Package:** `trg-prime.zip`

---

## R-0018 to R-0020 — What the 3.707.2 live test found (3.707.3)

### Source state

- **Starting version:** 3.707.2, installed by Graham and live-tested in the Test world (`live-testing-report-3.707.2.md`). Branch `fix/next-turn-end-clock` at `71126d7`.
- **Branch:** new, `fix/stone-shield-range`.
- **Remote:** unchanged; nothing pushed.

### R-0018 — Stone Shield couldn't be cast against a foe

- **Found:** live tests S1b and S10: "ZZ Orc is 5 ft away — beyond Stone Shield's range of self."
- **Cause:** the range gate (3.519.0, read through Graham's 8 September ruling for a spell printing neither range nor area) measured the targeted foe against "self". This predates 3.707.0.
- **Change:**
  - `targetOnlyNamesWardFoe` (pure, `magic/ward.mjs`): no range, no area, and every non-note row a ward on the caster;
  - the gate skips such a spell. It reads the warped range and area, so a warp that grants one brings the gate back.

### R-0019 — Seer's Vision's glimpse never lapsed

- **Found:** live test T4.
- **Cause:** the recorded d20 is a flag with no clock.
- **Change:**
  - `seersVisionRecord` carries `endsAtTurnEndOf` (two strings);
  - the cast passes its spell's turn-end stamp;
  - `expireAtTurnEnd` drops due records and keeps the rest.

### R-0020 — "no target" on the shield's damage card (cosmetic)

- **Change:** the summary reads "N type to <shield> (before its Hardness)".

### Testing

- **Core verify:** all 396 verify scripts at the final commit, in a clean worktree. **All pass**, after two checks on lines this release changed were re-anchored:
  - `verify-fixes-3685-1` O3 (the range gate's condition);
  - `verify-fixes-3681-2` W3 (the damage card's summary).
- **Core mutation:** 261 scripts reading a changed file or carrying a pin, in their own worktree. **261 of 261 pass.** Two anchors (in `mutate-fixes-3685-1` and `mutate-fixes-3681-2`) were re-anchored and re-run.
- **Not run:** the two long whole-tree mutation scripts, as in 3.707.1.
- **Modules:** Pillars of Faith, Inner Tempest and Eldritch Arts give **identical results** on 3.707.3 and 3.706.1.
- **Live Foundry:** 3.707.2's results are in `live-testing-report-3.707.2.md`. 3.707.3 was installed by Graham and retested the same day: all of R-0018 to R-0020 pass (`live-testing-report-3.707.3.md`). The Test world was cleaned up afterwards.
- **New:** `verify-live-findings-3707-2` (11), `mutate-live-findings-3707-2` (8 of 8).

### Delivery

- **Version:** 3.707.3
- **Branch:** `fix/stone-shield-range` (local, not pushed)
- **Package:** `trg-prime.zip`

## R-0021 and R-0022 — Party Sheet V2 Stage 1 (3.708.0)

Found while auditing the Party sheet's drop handling for Stage 1. Branch `feature/party-sheet-v2-stage1`.

### R-0021 — a non-loot item dropped on the party was hidden on it

- **Found:** code audit; the party sheet passed a GM's item drop to Foundry's default `_onDropItem`.
- **Cause:** the default creates any item type. `lootSummary` shows only `LOOT_ITEM_TYPES`, so a spell, feat, class or affliction became an embedded item no one could see or remove from the sheet.
- **Change:** `planLootDrop` (party.mjs) runs in the sheet's `_onDropItem` before anything is created: GM only, a loot type, quantity ≥ 1 read from the item. A re-sort within the pile is allowed. Effect drops are refused.
- **Existing data:** untouched. A hidden item already on a party stays where it is; none is deleted.

### R-0022 — party loot could be copied by dragging

- **Found:** the v14 client source. `ActorSheetV2._canDragStart` returns true for every user, and the character sheet uses the default drop, which copies.
- **Cause:** a player with Observer on the party could drag a loot row onto their own character and get the item while the party kept it.
- **Change:** the party sheet's `_canDragStart` is GM-only, and a `dropActorSheetData` guard (`refusePartyLootDrag`) refuses a non-GM's drop of party loot onto any actor. Taking goes through the Take button and the GM relay, as designed.

### Testing

- See `release-notes-3.708.0.md` and the Stage 1 report. New: `verify-party-sheet-stage1` (115), `mutate-party-sheet-stage1` (47 of 47).

### Delivery

- **Version:** 3.708.0
- **Branch:** `feature/party-sheet-v2-stage1` (local, not pushed)
- **Package:** `trg-prime.zip`

## R-0023 to R-0025 — What the 3.708.0 live test found (3.708.1)

Report: `live-testing-report-3.708.0.md`. Branch `feature/party-sheet-v2-stage1`.

### R-0023 — the roster's Remove button never appeared

- **Found:** live test L13.
- **Cause:** a bare `isGM` inside `{{#each members as |m|}}` is read from the member, so it was always false. This predates 3.708.0.
- **Change:** `{{#if ../isGM}}`.

### R-0024 — an unlinked token's base actor wasn't watched

- **Found:** live test L15.
- **Cause:** v14's synthetic actor has no `baseActor`; the token holds it.
- **Change:** `watchKeysFor` reads `actor.token.baseActor`, falling back to `actor.baseActor`.

### R-0025 — a taken stack didn't join the character's stack

- **Found:** live test L28.
- **Cause:** `findMergeTarget` compared stored data with prepared data (`totalWeight` is derived from the quantity). This predates 3.708.0. Totals were conserved.
- **Change:** both sides use `_source`.

### Testing

- `verify-party-sheet-stage1` F1–F4 (120 checks); `mutate-party-sheet-stage1` 51 of 51.

### Delivery

- **Version:** 3.708.1
- **Branch:** `feature/party-sheet-v2-stage1` (local, not pushed)
- **Package:** `trg-prime.zip`

## R-0026 and R-0027 — What the 3.709.0 live test found (3.709.1)

Report: `live-testing-report-3.709.0.md`. Branch `feature/party-sheet-v2-stage2`.

### R-0026 — a player could use no button on a Party sheet

- **Found:** live test P1, clicking as PC Tester.
- **Cause:** v14 `DocumentSheetV2._onRender` calls `_toggleDisabled(true)` when the sheet isn't editable, and a player has Observer on a party. This predates V2 and affected the tabs, Take Item and Take Coin since v14.
- **Change:** `_toggleDisabled` re-enables `data-player-ok` controls that the template didn't disable itself. Party-writing fields and GM controls stay locked.

### R-0027 — a stepper's + at the maximum stored a value above it

- **Found:** live test O9.
- **Cause:** preparation clamps what's shown, not what's stored.
- **Change:** `stepResource` takes the maximum and stops a raise there.

### Testing

- `verify-party-sheet-stage2` L1–L10 (140 checks); `mutate-party-sheet-stage2` 48 of 48.

### Delivery

- **Version:** 3.709.1
- **Branch:** `feature/party-sheet-v2-stage2` (local, not pushed)
- **Package:** `trg-prime.zip`

## R-0028 — What the 3.710.0 live test found (3.710.1)

Report: `live-testing-report-3.710.0.md`. Branch `feature/party-sheet-v2-stage3`.

### R-0028 — a second press of the toolbar's Award XP opened a second chooser

- **Found:** live test S13.
- **Cause:** `runOnce` wrapped `#awardXP` (the confirmation and the award) but not the chooser that `partyAwardXP` showed first.
- **Change:** `partyAwardXP` takes the party's `:xp` lock itself and calls the un-locked `#awardXPNow`; the Encounter tab's buttons go through `#awardXP`, which takes the same lock.

### Testing

- `verify-party-sheet-stage3` S10 and S11 (66 checks); `mutate-party-sheet-stage3` 25 of 25.

### Delivery

- **Version:** 3.710.1
- **Branch:** `feature/party-sheet-v2-stage3` (local, not pushed)
- **Package:** `trg-prime.zip`

## R-0029 — One check of each kind for a whole rest (3.710.2)

Ruling: Graham, 22 November 2026. Branch `feature/party-sheet-v2-stage3`.

### R-0029 — a multi-hour rest rolled every recovery check every hour

- **Found:** 3.710.0 live test. A group rest of five characters over 8 hours raised 49 Conviction prompts.
- **Ruling:**
  - "If the party are resting for a long period of time which provoke multiple checks, just make one check for the whole duration per character."
  - Reach: Healing Trance's multiplier covers the whole rest; Power Recovery's bonus is paid once; Fatigue moves once.
- **Change:**
  - `performRestForActor` (`module/rest/rest-workflow.mjs`): the per-hour loop is gone. With `wholeHours > 0` and not Active, the function makes one Healing Trance check (safe environment, attempted), adds Natural Healing for each hour times that multiplier and Quick Recovery, makes one `rollFatigueRecovery`, and makes one Power Recovery check (attempted, not sustaining) whose bonus is added once. The daily-first doubling is kept.
  - The roll records carry `hours` instead of `hour`.
  - `postRestSummaryCard` prints one line per check.
  - `rollFatigueRecovery` (`module/combat/exhaustion-workflow.mjs`) takes an optional `subtitle`. Its default is unchanged.

### Testing

- `verify-rest-single-check` (26 checks): behavioural, through `performRestForActor`. 17 of its checks fail on 3.710.1's code.
- `mutate-rest-single-check`: 11 of 11 caught.
- `mutate-daily-firsts` and `mutate-recovery-companions` re-anchored for indentation only.
- `tools/uncalled-exports.json`: `performRestForActor` leaves the backlog (505 → 504).
- **Live (23 Nov 2026):** 8-hour group rest of 5 characters: 10 Conviction prompts (was 49), one per check at most; Fatigue moved once, Power Recovery paid once. Pass. See `live-testing-report-3.710.2.md`.

### Delivery

- **Version:** 3.710.2
- **Branch:** `feature/party-sheet-v2-stage3` (local, not pushed)
- **Package:** `trg-prime.zip`

## R-0030 — The Fatigue Recovery lines printed the earned step, not the change (3.710.3)

- **Found:** in the 3.710.2 live test, 23 November 2026. Syn and Valmorius 2 had no Fatigue, passed the save, and the rest card read "-1". The standalone card said "reduces by 1, to 0" from 0. Both are older than 3.710.2.
- **Fix:**
  - `rollFatigueRecovery` computes `applied = result - current` and returns `from` and `applied` (its `delta` is unchanged). Its card reports `applied`, and reads "No Fatigue to recover." for an earned reduction with nothing to lower.
  - `postRestSummaryCard` writes one line per result: the degree, then "Fatigue a → b", "no Fatigue to recover", "holds steady at n", or "held at n (it cannot be lowered)".
- **Requested by:** Graham, "Please fix the fatigue line before moving on."
- **Testing:**
  - `verify-rest-single-check` section F: 8 checks, 7 of which fail on 3.710.2.
  - `mutate-rest-single-check`: 18 of 18 caught.
  - Sweeps: 400 of 400 verify scripts pass, and the 15 rest-related mutate scripts pass.
  - `postRestSummaryCard` leaves the callers backlog.
- **Live (23 Nov 2026):** rest-card and standalone-card lines match the applied change in every case seen (Failure, Partial, Success at 0, Heroic, Fumble). Pass. See `live-testing-report-3.710.3.md`.
- **Delivery:** 3.710.3, `feature/party-sheet-v2-stage3`, local and not pushed.

## R-0031 — The GM's drags duplicated party inventory (3.711.0)

- **Found:** while building Party Sheet V2 Stage 4, 23 November 2026, reading the existing drop paths.
- **Defects (both older than Stage 4):**
  - A GM dragging a party item onto a character's sheet got Foundry's default drop, a copy, and the party kept its own.
  - A GM dragging an item from a character onto the party sheet also made a copy, and the character kept theirs.
  - Either way, one drag made two items.
- **Fix:**
  - The `dropActorSheetData` guard sends the GM's drag of party loot onto a holder's sheet to `TRGPartySheet.distributeByDrag`, a validated withdrawal (a move). A drag onto someone outside the party asks first.
  - On the party sheet, an item dropped from an actor is a deposit (a move), through the same engine.
  - New loot dragged from the sidebar or a compendium is still created, by the GM only, as before.
- **Testing:** `verify-party-sheet-stage4` P1–P7, and `mutate-party-sheet-stage4` "the GM's drag onto a character is Foundry's copy again" and "a drop on the member strip creates a copy".
- **Delivery:** 3.711.0, `feature/party-sheet-v2-stage4`, local and not pushed.

## R-0032 — Stage 4 live findings (3.711.1)

- **Found:** in the 3.711.0 live test, 23 November 2026 (`live-testing-report-3.711.0.md`), with the GM and a player in the Test world.
- **Defects:**
  1. The Deposit Item chooser read `button.form.elements.item.value`. `item` is the form collection's own method, so the value was undefined and nothing was deposited.
  2. A player's drag-to-deposit was ignored, because `_canDragDrop` defaulted to `isEditable` and a player has Observer on the party.
  3. The GM's Give card read "X took".
  4. Item types had no labels in `lang/en.json`, so "TYPES.Item.weapon" showed in the Type column and on item sheet titles. This was older than Stage 4.
- **Fixes:**
  1. The chooser's field is now `depositItem`, read with `namedItem`.
  2. `_canDragDrop` returns true, and `_onDrop` decides; the GM's client checks every request again.
  3. The card reads "was given" when a GM requested it, or it came from a drag.
  4. `TYPES.Item` labels were added for all 19 types, with a fallback in the Type column.
- **Testing:**
  - `verify-party-sheet-stage4`: L1–L4 and G4b;
  - `mutate-party-sheet-stage4`: four LIVE mutations.
- **Live (23 Nov 2026):** all four fixes pass, for the GM and the player. See `live-testing-report-3.711.1.md`.
- **Delivery:** 3.711.1, `feature/party-sheet-v2-stage4`, local and not pushed.

## R-0033 — The party sheet's whole-form submit could write stale values (3.712.0)

- **Found:** building Party Sheet V2 Stage 5, 23 November 2026, by reading the submit path against the live-render deferral.
- **Defect (older than Stage 5):**
  - The party sheet submits on change, and a submit sent every named field as the sheet had last drawn it: the five coin balances, the threat, and so on.
  - Live renders are deferred while a field has focus. So if the treasury changed through a transfer while the GM was editing another field, saving that field wrote the old balances back, and the transfer's coin was undone.
  - The Notes editor (Stage 5) would have made this routine.
  - Separately, the deferral didn't recognise the rich-text editor, so a member's update could redraw the sheet over an open editor and lose the typing.
- **Fix:**
  - `_processFormData` returns only the changed field on a change event.
  - `#isBusy` counts an open `prose-mirror` and any contenteditable element as busy.
  - `whenIdle` waits for focus to leave or for the editor to close, and re-checks before rendering.
- **Testing:**
  - `verify-party-sheet-stage5` N4 and N5;
  - `mutate-party-sheet-stage5`: "the whole form is written on a change" and "a live render replaces the open editor".
- **Delivery:** 3.712.0, `feature/party-sheet-v2-stage5`, local and not pushed.

## R-0034 — Flat-Footed with its own turn clock was removed at its owner's turn end (3.712.2)

- **Found:** live test of Inner Tempest 1.1.0 in the Test world, 24 November 2026.
  - An Orc missed the Gymnast on the Orc's own turn.
  - Redirection Stance made the Orc flat-footed "until the end of its next turn", stamped `endsAtTurnEndOf {of: Orc, castTurn: this turn}`.
  - `_onEndTurn` removed it at the end of that same turn.
- **Ruling:** Graham, 24 November 2026: "The core should apply unless a local rule overrides it."
- **Source state:**
  - Branch `fix/core-flatfooted-own-clock`, from `origin/main` at 3.712.1 (`17b7554`), in a separate worktree.
  - The main checkout's uncommitted pack files were left untouched.
- **Diagnosis:**
  - `_onEndTurn` (`module/documents/combat.mjs`) ran `toggleStatusEffect("flatFooted", {active: false})` on any flat-footed creature whose turn was ending.
  - That came after the turn-end sweep, which correctly passes over the turn the stamp was laid in.
  - So the blanket removal won over every turn clock.
- **Fix:**
  - New `keepsOwnTurnClock(flags)` in `magic/effect-duration.mjs`, true for an `endsAtTurnEndOf` or `endsAtTurnStartOf` stamp.
  - New `shedFlatFootedAtTurnEnd(actor)` in `combat/effect-application-workflow.mjs`:
    - no clocked Flat-Footed: the toggle, exactly as before;
    - otherwise: deletes only the unclocked single-status Flat-Footed effects.
  - `_onEndTurn` calls the helper in place of the toggle.
- **Testing:**
  - `verify-turn-end-clock` F1–F6.
  - `mutate-turn-end-clock`: seven new mutations, all caught.
  - The full `verify-*` corpus.
  - The turn and condition mutation files.
  - Pillars of Faith's harness, the same on 3.712.1 and 3.712.2.
  - Inner Tempest 1.1.1's harness.
- **Live verification:** passed on 24 November 2026, Test world, with 3.712.2 installed (Inner Tempest `docs/LIVE_TESTING_REPORT_1.1.1.md`, tests 1–4). A Skeleton missed on its own turn; the player's Redirection Stance made it flat-footed; it kept Flat-Footed past that turn's end and lost it as its next turn ended. Pinnacle of Motion's clocked Flat-Footed ended at the end of the Gymnast's turn (tests 5 and 8).
- **Delivery:** 3.712.2, local and not pushed.

## R-0035 — The Wizard's Spellbook renamed Spellbook (3.712.3)

- **Requested:** Graham, 24 November 2026. The Archmage and the Archivist keep spell books too, so the core item is no longer only the Wizard's.
- **Source state:** branch `fix/core-spellbook-rename`, from `origin/main` at 3.712.2 (`b0f08d8`).
- **What links to the name:**
  - the gear item itself;
  - the Wizard class's `grantedGear`, which is resolved by name;
  - the `grantedBy.requested` stamp on every owned copy;
  - the `grantedGear` on every owned Wizard class copy;
  - the sheet text.
  - The spell book machinery reads the `spellbookContainer` flag, not the name.
- **Risk found:** if only the pack were renamed, the next grant pass on an existing Wizard would ask for "Spellbook". It would find neither a held item nor a stamp by that name, and would grant a second book.
- **Fix:**
  - Three declared data fixes: the name, the description and the Wizard's grant.
  - `migrateSpellbookRename`, which changes old values only and covers actors, unlinked tokens and world items.
  - The schema stamp is raised to 3.712.3.
  - `apply-data-fixes` gains `formerName`.
- **Testing:**
  - `verify-spellbook-rename` 26 and `mutate-spellbook-rename` 13.
  - The full `verify-*` corpus.
  - The schema-gate, pack-repair, migration-safety and class mutation files.
- **Live verification:** see R-0036.
- **Delivery:** 3.712.3, branch pushed, not merged to `main`.

## R-0036 — One Spellbook for every book caster (3.712.4)

- **Ruling:** Graham, 24 November 2026: the Archmage and the Archivist receive the free Spellbook as well ("keeping it to one item makes things much easier in the long run"). He added the Spellblade. Existing Prayer Books are converted, and the compendium entry stays.
- **Modules:**
  - Eldritch Arts 0.17.3 (Archmage and Spellblade `grantedGear: "Spellbook"`).
  - Pillars of Faith 0.13.3, patched from the installed 0.13.1 package. Graham's latest zip held no source tree.
- **Core:** `spellbookRenameUpdate` now also covers:
  - the owned Prayer Book (a spell book container only);
  - Archivist class copies ("Prayer Book" → "Spellbook");
  - blank Archmage and Spellblade book-style class copies (gain "Spellbook").
  - The pass is re-gated to 3.712.4, with the schema stamp at 3.712.4.
- **Testing:**
  - `verify-spellbook-rename` 34 and `mutate-spellbook-rename` 19.
  - The full `verify-*` corpus.
  - Eldritch Arts' suite: 29 of 30 pass. `verify-block10` was already failing.
- **Live verification:** passed in the Test world on 25 November 2026 (`live-testing-report-3.712.4.md`).
- **Delivery:** 3.712.4, branch `fix/core-spellbook-rename`.

## R-0037 — Tumble gave no Stride, provoked from all, and had no enemy (3.715.1)

- **Reported:** Graham, 26 November 2026, after Wednesday's game: "the Tumble action on the Acrobatics skill. This is not working." Confirmed symptoms: the move after it cost extra AP; it still provoked Attacks of Opportunity; the DC was wrong or had no target.
- **Source state:** branch `fix/skill-tumble`, from `feature/spellbook-free-spells` at 3.715.0 (`090e06c`), the version installed live. The Tumble files on the live install matched it exactly.
- **Rule:** Acrobatics, Tumble (Core 3.7 text; 3.8 not re-checked): 1 AP, a Stride as part of the action, past one enemy's threatened area or through its space without provoking; Acrobatics against its Fortitude DC or Acrobatics DC, whichever is higher, +2 through its space; a failure ends the movement and triggers reactions as if leaving the starting square.
- **Root causes:**
  - the outcome only set the `tumbledThrough` passage marker, so the action's 1 AP bought no movement;
  - nothing exempted the Tumbled enemy from the movement AoO;
  - no step chose the enemy, and the space's +2 was never applied;
  - failure and fumble only cleared the marker.
- **Fix:**
  - `combat/tumble.mjs` (rules, pure) and `combat/tumble-workflow.mjs` (the chooser, the leg, the failure's reactions);
  - `resolveAction` asks for the enemy before the target is read and adds the +2; `tumbleSetup` travels in the outcome context (live, pending and resumed);
  - a pass arms a land-Speed compound leg, free of AP, `nextAction`, provoking except from `exemptReactorTokenIds`; `movementReactors` and `detectMovementAoO` honour the exemption;
  - a failure calls the new `detectDepartureAoO` (the stationary reactors, offered as a movement provoke);
  - the lapse notice says "move" for a non-Step leg.
- **Testing:**
  - `verify-skill-tumble` 48 and `mutate-skill-tumble` 35.
  - `verify-chapter7-combat-191-200` O9 re-pointed; `mutate-agile-display` one anchor moved.
  - The full `verify-*` corpus.
- **Readings confirmed:** Graham, 26 November 2026: the exemption covers the Tumbled enemy only, and the failure's reactions are read from the current square ("as you have written them are correct"). Offensive Momentum is unchanged.
- **Live verification:** passed in the Test world on 26 November 2026, from both the GM's and the player's clients, with Inner Tempest's Pinnacle of Motion (`live-testing-report-3.715.1.md`).
- **Delivery:** 3.715.1, branch `fix/skill-tumble`.

## R-0038 — Metamagic charged for what it did not do; Graham's spell-matrix rulings (3.716.0)

- **Reported:** the spell matrix (`tools/spell-matrix`, branch `test/spell-matrix`, 26 November 2026) against 3.715.1. Confirmed live from a GM and a Player client at once:
  - Temporal Extension left the effect's clock unchanged;
  - Reach Spell did not double the range;
  - Distant Spell was never offered.
- **Rulings:** Graham, 26 November 2026, U1–U12 (TRG_PRIME_SPELL_UNRESOLVED.md).
- **Source state:** branch `fix/spell-metamagic-rulings`, from `fix/skill-tumble` at 3.715.1 (`c19b6de`), the version installed in the Test world.
- **Rule:** Core 3.7 Chapter 5 (the Metamagic feats' own text), l.20033–20042 (warping), page 236 (a cantrip counteracts at the PP its caster can cast), and Chapter 8 (counteract, ±2 per PP).
- **Root causes:**
  - **Temporal:** `temporalDurationText` put the printed duration first, and `parseSpellDuration` reads the first number. The option's `max` was a constant 4.
  - **Reach, Widen, Distant, Component Mastery, Lingering Performance:** they fell through `aggregateMetamagicSelection`'s `default:` branch, so they were charged and printed but nothing read them.
  - **Distant's gate:** it asked for a range of "self", which no spell prints.
  - **The component gate:** it ran before the Warp dialog, so Component Mastery and Still Spell could never lift it.
  - **The NPC save:** it was rolled with the caster client's `TRGCheck.roll`.
  - **The bad gates:** Extend's gate admitted unlimited and sustained durations, Split's tested "damage and no save", and Selective and Split had hard-coded ceilings.
  - **The ceilings:** `areaGrowthMaxTimes` returned 1 with no `areaMax`; `warpMaxTimes` never read `healingRateMax`; three warps lacked `once`.
  - **The touch warps:** True Seeing's and Unshakable's carried no mods.
- **Fix:**
  - `metamagic.mjs`:
    - the ladder (`TEMPORAL_LADDER`, `temporalRung`, `temporalStepsLeft`) and a parseable `temporalDurationText`;
    - the gates per the rulings, and new aggregate fields (`rangeFactor`, `areaFactor`, `distant`, `componentSwap`, `linger`);
    - `metamagicWarpConflicts` (U8).
  - `cast-workflow.mjs`:
    - the U8 refusal right after the spell's warps are aggregated;
    - Reach and Widen through the module fold's `scaledRangeText` and `scaledAreaGrowth`, Distant as Invisibility's touch warp;
    - the early component gate quiet and held, then judged on the cast's own components;
    - `noteCastPower`, `linger` on the registered entry, and the save through `rollSaveFor`.
  - `cast-power.mjs` (new): each cast's counteract PP, stamped as `counteractAs` before a relay and by a `preCreateActiveEffect` hook.
  - `active-spells.mjs` and `trait-rules-workflow.mjs`: `lingeringEntry`, `lingeringOverLimit`, `lingerOnEnd`.
  - `target-relay*.mjs`: `RELAY_ACTIONS.SAVE`, `rollSaveFor` and `saveOutcomeOf`.
  - `warp-area.mjs` and `spell-warp.mjs`: the uncapped growth, and `healingRateFrom`.
  - Pack data (`tools/declare-spell-matrix-fixes.mjs`): seven spells, with owned-copy repairs (six new, and Unliving Vitality's 3.613.0 entry amended). The pack-copy pass and the schema are re-gated to 3.716.0.
- **Testing:**
  - `verify-spell-metamagic-rulings` 91 checks, and `mutate-spell-metamagic-rulings` with all 54 caught.
  - The spell matrix's baseline went from 4,112 failing cases to 8, all explained.
  - The census checks moved with the data, each with its reason, and the version and schema anchors were re-pinned. Four mutation files that still anchored on a schema of 3.707.1 (and so already failed at 3.715.1) were re-pinned too.
  - The full sweep: all 813 files of `tools/verify.mjs` were run. This release's four faults are fixed; one pre-existing gap is recorded (`verify-ea11-seams` is unpaired).
- **Readings for Graham:** the Hours step (12 hours, or the "2 hours" of the Shield of Faith example); counts carried up the ladder; damage under U8; the four note-only feats; and the unstructured Geas, Pass Without Trace and Unshakable "(arcane only)".
- **Live verification:** passed in the Test world on 26 November 2026, from the GM's and the player's clients at once: 14 of 14 cases (`live-testing-report-3.716.0.md`, `tools/spell-matrix/data/live-3.716.0.json`). Case 13 also found R-0039.
- **Delivery:** 3.716.0, branch `fix/spell-metamagic-rulings`.

## R-0039 — A lingering performance was ended twice, and called a lapse (3.716.1)

- **Reported:** the 3.716.0 live retest, case 13 (26 November 2026).
  - When the performance ended, the server logged `ActiveEffect "…" does not exist!` twice.
  - At the round it began to linger, the turn card said "lapses (not sustained)".
- **Source state:** branch `fix/spell-metamagic-rulings` at 3.716.0 (`c14b27f`), the version installed in the Test world.
- **Root cause:**
  - **The error:** `sweepActiveSpellExpiry` runs from `TRGCombat._onStartTurn` and from the `updateWorldTime` hook. A new round fires both, and each read the entry before the other removed it. Found by wrapping the deletes live: two calls, the same ids, one stack through each clock. The race predates 3.716.0. A lingering entry, with both `endsAtWorldTime` and `endsOnRound`, meets it every time.
  - **The card:** `sweepSustainedLapses` returned every lapsed name, including those `lingerOnEnd` had kept.
- **Fix:**
  - `active-spells.mjs`:
    - `endActiveSpell` claims `actor|id` in a module set before its first await. A second caller gets `null`, and the claim is released in `finally`.
    - `sweepActiveSpellExpiry` reports only what it ended.
    - `sweepSustainedLapses` returns the spells that ended, plus `.lingered` (`{name, rounds}`).
  - `combat.mjs`: the card's lingering line.
- **Testing:**
  - `verify-spell-metamagic-rulings`: E1–E4 (two concurrent ends end once; the claim is released; different entries are not held up; "fades" is said once between the two sweeps) and N1–N3. 99 checks.
  - `mutate-spell-metamagic-rulings`: 7 new mutations, 61 in all, every one caught.
  - Every verify and mutate file that pins the version, or touches the changed lines, was re-run.
- **Live verification:** passed, 27 November 2026, on 3.716.1 as installed. The player cast Inspire Courage with Lingering Performance and the GM advanced the turns. It lingered from round 3 to round 6 and came off both creatures it was on, with no server error. The card said "lingers … for 3 rounds (Lingering Performance)", and "fades" was said once.
- **Delivery:** 3.716.1, branch `fix/spell-metamagic-rulings`.

## R-0040 — Selective, Split, Aligned and Imposing Will charged PP and did nothing; Geas, Pass Without Trace and Unshakable's warps were unstructured (3.717.0)

- **Reported:** the spell matrix (RC4, RC9), and Graham's answers to O4, O5 and O6 on 27 November 2026: "Should be automated", "Need building", "Needs checking".
- **Source state:** branch `fix/spell-metamagic-rulings` at 3.716.1 (`baa6030`).
- **Root cause:**
  - **The four feats:** they were note-only by design. The aggregate's default branch charged the PP and set no field the cast read.
  - **Geas:** its three warps had empty `mods`, so the unwilling creature's save was never rolled and the year or unlimited duration never reached the clock. U8 could not see them either.
  - **Pass Without Trace:** the same for its area warp.
  - **Unshakable:** the "(arcane only)" in its touch warp was text, and nothing checked it.
- **Fix:**
  - `metamagic-targets.mjs` holds the pure rules, and `selective-spell-workflow.mjs` the dialog.
  - The aggregate carries the four choices.
  - The cast applies them where it already prunes targets:
    - the targeted immunity check waits for Imposing Will;
    - a new check after the Warp dialog applies Imposing Will and Aligned to targeted spells;
    - the area's catch applies Imposing Will, Aligned and Selective;
    - the target cap and the attack apply Split.
  - The warps gain two new mods, `defence` and `onlyTradition`. The pack is edited, owned copies are repaired, and the migration is re-gated.
- **Testing:**
  - `verify-metamagic-targets`: 67 checks. `mutate-metamagic-targets`: 47 mutations, all caught.
  - Six existing checks were updated for the new code, and six mutation anchors were re-pinned.
  - The spell matrix found no regressions. 7 cases now pass that failed before (U8 against the new warps, and O8), and the baseline is 1, which is an error in the model.
- **Live verification:** passed on 27 November 2026, from the GM's and the Player's seats at once: 16 of 16 cases (`live-testing-report-3.717.0.md`). Three defects were found, all fixed by R-0042.
- **Delivery:** 3.717.0, branch `fix/spell-metamagic-rulings`.

## R-0041 — Distant Spell and Aligned Spell read the spell's tradition list, not the caster's (3.717.0)

- **Reported:** the 3.716.0 live retest, case 7. An arcane Wizard's Distant Mage Armour cost +6, the Ethereal price. On 27 November, checking Unshakable's "(arcane only)" (O6), I found the Wizard's own tradition is `arcane`. The report had called case 7's 10 PP correct; it was not.
- **Source state:** branch `fix/spell-metamagic-rulings` at 3.716.1.
- **Root cause:** `buildMetamagicOptions` takes `tradition`, and the cast passes it `effectiveSpellTradition(spellData.tradition, …)`, the spell's own list ("arcane, ethereal"). But both feats name the caster: *"Ethereal Casters can use this option for PP +6"* and *"Requirement Divine Caster only"*.
- **Fix:**
  - `casterTradition` is a new argument. The cast passes `system.magic.tradition`, and the catalogue passes the actor's own when it has a spell.
  - Distant and Aligned read it. A caller that passes nothing falls back to `tradition`.
- **Testing:**
  - `verify-metamagic-targets` C1–C5. C1 is case 7 itself: an arcane caster pays 4 on a spell that also lists ethereal.
  - Four mutations, all caught.
  - Every verify and mutate file that touches the metamagic builder or the catalogue was run, and all passed.
- **Live verification:** passed on 27 November 2026, case D1: an arcane Wizard's Distant Mage Armour cost 6 PP (2 + 4) and landed on the ally.
- **Delivery:** 3.717.0, branch `fix/spell-metamagic-rulings`.

## R-0042 — Split's critical dice unstepped; Unshakable's stale note; a doubled full stop (3.717.1)

- **Reported:** the 3.717.0 live test, 27 November 2026, in cases X2, X4, U1 and IW2.
- **Source state:** branch `fix/spell-metamagic-rulings` at 3.717.0 (`bd31262`).
- **Root causes:**
  - **Split:** Split stepped the hit's damage row, but `resolveSpellAttack` read the critical's dice afresh from the spell's Base Damage, so a crit dealt "4d4 + 2d6 critical".
  - **Unshakable:** the 3.609.0 `effects` carried a note about casting the touch warp by hand, and 3.716.0 automated the warp without removing it.
  - **The full stop:** `imposingWillLine` ended in a full stop, and the metamagic notes add their own.
- **Fix:**
  - `resolveSpellAttack(…, { dieSteps })` steps the critical's formula, and Split passes it on both calls.
  - Unshakable's note was removed from the pack. The `unshakable-effects-3609` repair was amended with `alsoFrom`, and the pack-copy pass and the schema were re-gated to 3.717.1.
  - `imposingWillLine` no longer adds a full stop.
- **Testing:**
  - `verify-metamagic-targets`: 72 checks. `mutate-metamagic-targets`: 51 mutations, all caught.
  - Every verify file was run except `verify-checks-read-source`, together with every mutate file that pins the version, schema or pack-copy gate, except `mutate-fixes-3685-3b`, whose only anchor here is the version.
- **Live verification:** passed on 27 November 2026, on 3.717.1 as installed, from the GM's and the Player's seats (`tools/spell-matrix/data/live-3.717.1.json`):
  - a split Acid Bolt's critical read "4d4 + 2d4 critical" from both seats;
  - Unshakable's touch warp carried no note, on the pack copy, on an owned copy, or on the card;
  - Imposing Will's line ended with one full stop.
- **Delivery:** 3.717.1, branch `fix/spell-metamagic-rulings`.

## R-0043 — A player's spell stops partway on somebody else's creature (3.718.0)

- **Reported:** the player-seat sweep of all 692 core spells, 27 November 2026. Graham asked for the core spells to be worked through ("I know at least two that are not working correctly").
- **Source state:** branch `fix/spell-metamagic-rulings` at 3.717.1 (`e9b79a9`), installed live.
- **Root cause:** the relay layer covered damage, conditions, effects, heals and saves. A further set of target-side writes went straight to the document:
  - attitude flags;
  - conjured items;
  - `pendingModifiers`, `temporaryImmunity`, `imprisoned`, `cuttingWords`, `spellDrain` and `flatLadderCurse` flags;
  - granted ability items;
  - Region behaviours and Wall documents;
  - stamps on a freshly laid condition's effect;
  - Stasis's effect;
  - a forced Step's token move.

  A GM owns everything, so every GM-side test passed. A player's cast threw at the first such write, which lost the Result card after the PP and the save had already gone.
- **Fix:**
  - **New module:** `combat/relayed-writes.mjs` writes directly when this client may, and otherwise relays.
  - **Eight new relay actions** in `target-relay.mjs`, each bounded:
    - `ATTITUDE`: the asker must own the caster, and the floor must be a real attitude.
    - `CONJURE_ITEM`: the GM's client re-normalises the spec against the pack allow-list.
    - `SPELL_FLAG`: an allow-list of six flags, and object values only.
    - `SPELL_ITEMS`: abilities stamped `spellItem` only.
    - `REGION_BEHAVIOURS`: `modifyMovementCost` only, on a Region the asker placed.
    - `EFFECT_STAMP`: five named stamps, and removal only of a spell's own effect.
    - `FORCED_MOVE`: the asker must own the source, the distance is capped at 120 ft, and the GM's client plans the move.
    - `SPELL_WALLS`: segments rebuilt from their coordinates and senses, up to 64, on a Region the asker placed.
  - Bless Water's card no longer blames the compendium for a refused write.
- **Testing:**
  - `verify-core-sweep-3718` (96 checks) runs each action through the real router with hostile payloads, and checks every call site.
  - `mutate-core-sweep-3718`: 44 mutations, all caught.
  - The full verify battery passed, including `verify-checks-read-source`, along with the full mutate battery.
  - GM-seat re-casts confirmed the same spells' downstream behaviour.
- **Live verification:** passed on 27 November 2026, on 3.718.0 as installed, from the player's seat with the GM connected. No permission errors remained, and every write landed on a creature the player does not own. The details are in `release-notes-3.718.1.md`.
- **Delivery:** 3.718.0, branch `fix/spell-core-sweep`.

## R-0044 — Nightvision grants nothing; Conjuration Shield makes its own area save (3.718.0)

- **Reported:** the same sweep. Nightvision's card read "declares a malformed ability grant". Conjuration Shield's cast rolled a Will save for every creature in its radius.
- **Root causes:**
  - **Nightvision:** its `grantAbility` row carried `ability: "Nightvision"` and no `uuid`, and `normaliseGrantedAbility` reads only a uuid. `verify-chapter10-291-300` F1b pinned the name, so it checked the vocabulary rather than the behaviour.
  - **Conjuration Shield:** `category: "save"` and `defence: "Will"`. The page gives that save to "the conjuring caster" of a creature conjured later, inside the area.
- **Fix:**
  - **Nightvision:** the row is now the pack's own Nightvision ability, by uuid, and its touch warp is capped at one target, as Darkvision's is.
  - **Conjuration Shield:** category utility, no defence, and a card note giving the conjurer's save.
  - The changes were made through `declare-spell-matrix-fixes.mjs`, with five `PACK_REPAIRS` entries, and the schema and pack-copy pass were re-gated to 3.718.0.
- **Testing:** `verify-core-sweep-3718` J1–J6, including J4, which checks that every `grantAbility` row in the pack normalises. F1b was corrected, and `verify-target-cap` C1 now counts 12.
- **Live verification:** passed on 27 November 2026, on 3.718.0.
  - Conjuration Shield caught eight creatures and rolled no saves.
  - Nightvision still said "already has" on its caster, which is R-0045.
- **Delivery:** 3.718.0, branch `fix/spell-core-sweep`.

## R-0045 — Cure's 3 AP surge reaches one creature; Size Alteration leaves the weapons; Darkvision on yourself grants nothing (3.718.1)

- **Reported:**
  - Graham, 27 November 2026: "Cure. When the 3 AP action of the spell is cast, it states that you may only affect one target when it should affect all creatures (friend or foe) in a 30 foot radius. Size Alteration does not affect the size of the targets weapons (they should increase by one die step)."
  - The Darkvision fault was found in the 3.718.0 live re-check.
- **Source state:** branch `fix/spell-core-sweep` at 3.718.0 (`d2b3fbb`), installed live. All three were reproduced from the player's seat:
  - Cure 3 AP: "Cure targets 1 creature or object; 2 were chosen".
  - A Large Ranger's Short Sword still rolled d6.
  - The Wizard's own Nightvision: "already has Nightvision".
- **Root causes:**
  - **Cure:** the target gates read `spellData` (the item), not the chosen AP option. Inflict's 3 AP option shares the fault.
  - **Size Alteration:** the size step changed `identity.size` and nothing told the weapon.
  - **Darkvision and Nightvision:** `alreadyHasAbility` matched any item by name, including the caster's own spell.
- **Fix:**
  - **Cure:** `castShape` in `cast-workflow`.
  - **Size Alteration:** `equipmentGrows` on the row, `EQUIPMENT_SIZE_FLAG` on the effect, and `strikeBase` stepped in `attack-workflow`, for weapon items only.
  - **Darkvision and Nightvision:** spells are ignored by `alreadyHasAbility`.
  - The Size Alteration repair was amended (since 3.718.1), and the schema and pack-copy pass were re-gated.
- **Testing:**
  - `verify-fixes-3718-1`: 22 checks. `mutate-fixes-3718-1`: 10 mutations, all caught.
  - The full verify battery passed.
  - Every mutate file that touches the cast workflow, the attack workflow, size steps or the version pins passed (224 files).
- **Live verification:** passed on 27 November 2026, on 3.718.1 as installed, from the player's seat with the GM connected:
  - **Cure 3 AP:** no picker appeared, and the eight creatures in the radius were healed, friend and foe. At 1 AP it still refuses two.
  - **Size Alteration:** a Large Ranger's Short Sword rolled 7d8 + 1. With the +6 PP warp the Ranger became Huge, at 2 steps.
  - **Darkvision and Nightvision on yourself:** each granted its ability.
- **Delivery:** 3.718.1, branch `fix/spell-core-sweep`.

## R-0046 — False Health's multiplier warp did nothing; the migration weighed spell repairs against abilities (3.718.2)

- **Reported:**
  - Graham's answer to Q2 on 27 November 2026: "Yes it should increase the multiplier by 1 each time."
  - The migration report came from the 3.718.1 migration's own card: "Kharon — Nightvision: effects … left alone".
- **Source state:** branch `fix/spell-core-sweep` at 3.718.1 (`247cfa4`).
- **Root causes:**
  - **False Health:** warp 0 carried `mods: {}`, so it was charged and did nothing.
  - **The migration:** `repairsForName` matched on name alone, so the Nightvision spell's repairs were classified against characters' Nightvision abilities and reported as "custom".
- **Fix:**
  - **False Health:**
    - The warp now carries `abilityMultiplierBump`, `abilityMultiplierMax` and `abilityMultiplierFrom`.
    - `warpMaxTimes` reads them as three purchases.
    - The `tempHP` row raises `@castingAbility * N` through `multipliedAbilityFormula`.
    - New repair `false-health-warps-3718-2`.
  - **The migration:** `repairsForName(…, itemType)` keeps a spells-pack repair to spells, and the migration passes the type.
  - The schema and the pack-copy pass were re-gated to 3.718.2.
- **Testing:**
  - `verify-fixes-3718-2`: 16 checks. `mutate-fixes-3718-2`: 6 mutations, all caught.
  - `verify-warp-repeats` was recounted (P2b 63, P2c 457).
  - The full verify battery passed.
  - Every mutate file touching the warp, effects, pack-repair, migration or version anchors passed (180 files).
- **Live verification:** passed on 28 November 2026, on 3.718.2 as installed, from the player's seat:
  - **False Health:** a count box with a maximum of 3. At Intelligence 3, no purchases, one and three gave 6, 9 and 15 temporary HP.
  - **The migration report:** it no longer names the Nightvision ability or the Animal Staff spell.
- **Delivery:** 3.718.2, branch `fix/spell-core-sweep`.

## R-0047 — The pack-copy pass misreads copies that carry a schema default newer than the repair (3.718.3)

- **Reported:** the 3.718.2 live migration card, 28 November 2026. It listed "ZZ SW Wizard — Shock Bolt: damage" and eight more as left alone, though each was identical to the compendium.
- **Source state:** branch `fix/spell-core-sweep` at 3.718.2 (`b6a4c63`).
- **Root cause:** Foundry's data model fills `damage.persistentOn: ""` into every copy. The 3.608-era manifest entries predate the field, and `deepEquals` required identical key sets. So a current copy read as custom, and a stale one was never repaired.
- **Fix:**
  - `deepEquals` treats a one-sided key holding an empty default as equal: an empty string, null, an empty list or an empty object, but not 0 or false.
  - The pass and the schema were re-gated to 3.718.3 so every world reads its copies again.
  - `verify-pack-repairs` F1b allows a pass gated to the matcher's revision, provided it is newer than the newest entry.
- **Testing:**
  - `verify-fixes-3718-3`: 12 checks. `mutate-fixes-3718-3`: 6 mutations, all caught.
  - `mutate-pack-repairs` was re-anchored.
  - The full verify battery passed.
  - The 72 mutate files touching pack-repair, migration or the version anchors passed.
- **Live verification:** passed on 28 November 2026, on 3.718.3 as installed.
  - The world migrated to 3.718.3, and the pass posted no card, because nothing was stale and nothing was custom.
  - The classifier, run over every world and token actor, found 322 repaired-item copies: 322 current, 0 stale, 0 custom.
  - A player-seat smoke cast of False Health, with two purchases at Intelligence 3, gave 12 temporary HP (×4).
- **Delivery:** 3.718.3, branch `fix/spell-core-sweep`.

## R-0048 — Companion-module spell sweep: HTML narration, Writ of Restraint's stamp, Restoration's record (3.719.0)

- **Reported:** the module spell sweep, 28 November 2026, from the player's seat. All 230 Eldritch Arts 0.18.3, Pillars of Faith 0.13.3 and Inner Tempest 1.1.1 spells were cast. The beneficial ones were cast again on an ally the player does not own.
- **Source state:** branch `fix/spell-core-sweep` at 3.718.3 (`0d717cf`).
- **Defects and root causes:**
  1. **HTML narration.** Dark Whispers, Observe the Weave and Message Rune printed escaped HTML. `spellNarration` assumed the core pack's plain-text descriptions, but every Eldritch Arts description is HTML.
  2. **Writ of Restraint.** "lacks permission to update ActiveEffect": the `noReactions` stamp was written directly, and the error was swallowed. The 3.718.0 EFFECT_STAMP relay did not list `fumbleNoReactions`.
  3. **Restoration.** "lacks permission to update Actor", and no Result card: the `conditionRelief` row wrote `reliefUsedToday` straight onto another player's character.
- **Fix:**
  - `htmlNarration` turns HTML back into paragraphs. It drops the banner and stat lines, decodes entities and stops at WARPING OPTIONS.
  - `fumbleNoReactions` joins `EFFECT_STAMP_FLAGS`, and `reliefUsedToday` joins `SPELL_RELAY_FLAGS`.
  - The three call sites (relief, noReactions and the follow-on carry) write through `setTargetFlag` / `setEffectFlags`.
- **Testing:**
  - `verify-fixes-3719-0`: 12 checks. `mutate-fixes-3719-0`: 5 mutations, all caught.
  - `verify-spell-narration` B9–B18. `mutate-spell-narration`: 7 new mutations, all caught.
  - The full verify battery passed, including `verify-checks-read-source`.
  - All 154 related mutate files passed.
  - The 54 companion-module verify scripts give identical results on 3.718.3 and 3.719.0.
- **Live verification:** owed once installed.
- **Delivery:** 3.719.0, branch `fix/spell-module-sweep`.

## R-0049 — HTML descriptions shown as markup on item and actor sheets and item cards (3.719.0)

- **Reported:** Graham, 28 November 2026, after R-0048: "the HTML error that you have picked up is also present on feats and other items, can you please fix them all."
- **Source state:** branch `fix/spell-module-sweep` at `bebc325` (3.719.0 before this).
- **Scope, measured in the Test world:**
  - 1,855 compendium items have HTML descriptions: all of Eldritch Arts and Inner Tempest, most of Pillars of Faith, Fiends & Fables' three feats, and the core's origins, creature classes, creature attacks and creature abilities.
  - Two actor packs carry HTML text fields: `pof-haunts` (biography, GM notes) and `trg-prime.vehicles` (notes).
- **Root cause:** every core text field is plain text in a `<textarea>`.
  - The item sheet's description and the actor sheet's notes and biography printed HTML as its source.
  - Five card sites printed an item's description either escaped (oil) or inside a `<p>` (uses, magic items, two consumable paths).
- **Fix:**
  - New `description-html.mjs` decides whether a field is HTML and reads it.
  - The sheets show an HTML field in Foundry's `<prose-mirror toggled>` editor; plain text keeps its textarea.
  - The cards print through `cardDescription`.
  - Spell narration (R-0048) is rebuilt on the same reader.
- **Testing:**
  - `verify-fixes-3719-0` D1–D21: 50 checks in all. `mutate-fixes-3719-0`: 18 mutations, all caught.
  - Hot-checked in the Test world with the template and context applied in the browser only, nothing installed:
    - An Eldritch Arts feat's sheet showed the formatted text, edited and saved (`<p><strong>SPELLWARDEN EDITED</strong></p>…`).
    - Another field's change left the description untouched.
    - A Pillars of Faith haunt's Biography showed as text.
    - A use card with the feat's HTML rendered cleanly.
- **Live verification:** owed once installed.
- **Delivery:** 3.719.0, branch `fix/spell-module-sweep`.

## R-0050 — An Effective Level of 0 could not be stored (3.719.1)

- **Reported:** Graham, 28 November 2026, from the Fiends & Fables creature balance audit: "it seems to me that EL 0 needs to be created."
- **Source state:** branch `fix/spell-module-sweep` at 3.719.0 (`262de13`; first built on `2a491d0` and merged forward the same day, when it was numbered R-0049).
- **Root cause:** `effectiveLevelOf` reads a 0 in `system.gm.challenge` as a blank box and returns the creature's level. A level-1 creature under 90% of the Development Point benchmark has EL `floor(1 × 0.9) = 0`, and 21 Fiends & Fables creatures are in that position. Each was budgeted as EL 1: 400 XP against a level-1 party where EL 0 is 300.
- **Fix:**
  - A new field, `system.gm.challengeZero` (default false), marks a 0 that is meant. `effectiveLevelOf` returns 0 when it is true and the box holds 0.
  - A number above 0 in the box wins over the marker.
  - The GM tab has an "Effective Level 0" tick box beside the Effective Level box.
  - A 0 without the marker keeps its old meaning, so no stored actor reads differently and no migration is needed. The schema stays at 3.718.3.
- **Not done:** the alternative of making a blank box distinct from a typed 0 would have needed every saved actor's 0 rewritten, with no way to tell a meant 0 from a default one.
- **Testing:**
  - `verify-fixes-3719-1`: 13 checks. `mutate-fixes-3719-1`: 9 mutations, all caught.
  - `verify-block38-rewards`: 59 checks, unchanged.
  - All 413 per-rule verify files passed, run one by one, with `verify-no-undefined-names`, `verify-rules-have-callers` and `verify-checks-can-fail`.
  - Of the 63 mutate files that touch `rewards.mjs`, `template.json`, the actor sheet or the version anchors, 62 passed. `mutate-fixes-3685-3b` was stopped after 12 minutes (58 mutations at about a minute each); its only anchor affected here, the version string, was checked by hand.
  - **Not run:** `verify-checks-read-source` and the mutate files that touch none of those sources. The sweep was not run end to end.
- **Live verification:** owed once installed, with Fiends & Fables 0.47.1. The tick box's layout on the GM tab has not been seen in a browser.
- **Delivery:** 3.719.1, branch `fix/creature-effective-level-zero`, on top of `fix/spell-module-sweep`.

## R-0051 — A token's size was not linked to its creature's Size (3.720.0)

- **Reported:** Graham, 28 November 2026: "there seems to be no link between the Size characteristic of the actor and its token size. This affects a number of things such as starting character size and changes if a temporary effect changes an actors size (such as size alteration)." He gave the table: Diminutive 0.4, Tiny 0.6, Small 0.8, Medium 1, Large 2, Huge 3, Gargantuan 4, Colossal 5, for the token's X, Y and Z size.
- **Source state:** `main` at 3.719.1 (`8743d36`).
- **Root cause:** nothing general wrote a token's dimensions. Three workflows did it for themselves (Change Shape, Luna Frenzy, a companion's growth), each from a whole-square table. A Size set on the sheet or by any other effect, Size Alteration included, changed `system.identity.size` and nothing read it for the token. No code wrote `depth` at all.
- **Fix:**
  - New `token-size.mjs` holds Graham's table and the pure rules.
  - New `token-size-workflow.mjs` keeps tokens and prototype tokens at the prepared Size:
    - `preCreateToken` sets a new token's source.
    - A change to the actor, or to an effect or item on it, queues one deferred look per actor.
    - `canvasReady` and `ready` correct what was already there.
    - The acting GM writes. The write is marked as a resize (`asTokenResize` in `movement-workflow.mjs`) and written as a displacement, so it is not charged as a move.
  - `geometry.mjs` reads the square of a token under one square across from its centre (`tokenOriginSquare`). Foundry snaps 0.4 and 0.6 tokens to quarter squares, and rounding the edge named the neighbouring square.
  - `resizeCompanionTokens` uses the same table.
- **Not done:**
  - Change Shape and Luna Frenzy keep their own whole-square resize; the link corrects a form under Medium a moment later.
  - Foundry's snapping is unchanged, so a 0.8 token sits at its square's top-left corner.
  - No per-token opt-out.
- **Checked in the Test world before building (Foundry 14.367, temporary actor and tokens, deleted):**
  - A token update with `width`, `height` and `depth` and a `displace` waypoint carrying `depth` is accepted at 0.8, 0.6 and 2.
  - An effect overriding `system.identity.size` changes the prepared Size and not the stored one.
  - `updateSource` in `preCreateToken` gives a new token all three dimensions.
  - `getDependentTokens()` also returns token documents that were never created (no id); the link skips them.
  - Snapping on a square grid: a 0.8 token to the square's corner, 0.4 and 0.6 tokens to quarter squares.
- **Testing:**
  - `verify-fixes-3720-0`: 48 checks. `mutate-fixes-3720-0`: 39 mutations, all caught.
  - All 412 per-rule verify files passed, run one by one, with `verify-no-undefined-names` and `verify-rules-have-callers`. `verify-block10-core` C3 was re-anchored on the shared table.
  - The 31 mutate files that touch `geometry.mjs`, `movement-workflow.mjs` or `companion-workflow.mjs` passed; `mutate-ff30-block19` needed `asTokenResize` to keep its `RESIZING.add` line distinct from `resizeTokenInPlace`'s.
  - Hot-checked in the Test world with the new code loaded in the browser only: Small 0.8 at creation (linked, unlinked and prototype); Large 2; a `sizeStepChange` effect to Huge 3 and back; an unlinked token's own effect resizing only it; a Tiny token at a quarter square regrown onto its square; Diminutive 0.4; Colossal 5; a blank Size left alone.
  - **Not run:** `verify-checks-read-source`, `verify-checks-can-fail`, the other mutate files, and the companion modules' suites.
- **Live verification:** passed, 28 November 2026 (`live-testing-report-3.720.0.md`): creation, the first-run correction, a real Size Alteration cast, resizes in combat with no AP charged, and a player's own change.
- **Delivery:** 3.720.0, branch `fix/token-size-link`.

## R-0052 — A tick box to keep a token at its own size (3.720.1)

- **Asked for:** Graham, 28 November 2026: "Yes I would like the tick box please."
- **Source state:** branch `fix/token-size-link` at 3.720.0 (`17727d7`).
- **Why:** 3.720.0 puts any hand-set token size back to the creature's Size, so one creature could not be drawn at another size.
- **Change:**
  - A flag, `flags.trg-prime.keepTokenSize`, on a token or a prototype token (`keepsOwnSize` in `token-size.mjs`).
  - `renderTokenConfig` and `renderPrototypeTokenConfig` add the box under the Size row; the sheet's own form saves it.
  - The Size link skips a kept token, a kept prototype, and a new token carrying the flag from its prototype.
  - `resizeTokenInPlace` skips a kept token, so forms and a companion's growth do too; `resizeCompanionTokens` skips a kept prototype.
  - Unticking (`updateToken` with the flag) resizes the token at once.
- **Testing:**
  - `verify-fixes-3720-1`: 19 checks. `mutate-fixes-3720-1`: 23 mutations, all caught.
  - All 413 per-rule verify files passed, with `verify-no-undefined-names` and `verify-rules-have-callers`; the 31 other mutate files that touch the changed sources passed.
  - Hot-checked in the Test world with the markup added in the browser only: layout under the Size row, saving on a token and on a prototype, and a prototype's flag carried to a new token.
  - **Not run:** `verify-checks-read-source`, `verify-checks-can-fail`, the other mutate files, and the companion modules' suites.
- **Live verification:** passed, 28 November 2026 (`live-testing-report-3.720.1.md`): the box on both sheets, a kept token held against a Size change, an effect, the scene reopening and a form's resize, a kept prototype handing the tick to a new token, and unticking.
- **Delivery:** 3.720.1, branch `fix/token-size-link`.

## R-0053 — Powerful Fists deal bludgeoning by default (3.721.0)

- **Asked for:** Graham, 28 November 2026, of Inner Tempest's Powerful Fists: "This ability allows the character to select Bludgeoning as a versatile damage. This works well, but in reality most characters will always choose Bludgeoning as default damage. When a character has this ability, can you please make Bludgeoning the default and Subdual the versatile option."
- **Source state:** `main` at 3.720.1 (`d98de9e`); Inner Tempest `main` at 1.1.1 (`7a5f6c1`).
- **Rule:** Inner Tempest, Chapter 3: "your unarmed attacks gain the versatile bludgeoning trait." The printed rule is unchanged; this is which of the two types the Strike deals when nothing is chosen.
- **Change:**
  - `unarmed-profile.mjs`: an `unarmedDamage` row may declare `versatileDefault: true`. The profile reports it, and `withUnarmedProfile` marks the Strike's view. The fists' own data is not rewritten, so `isUnarmedStrike` and everything that reads it are unaffected.
  - `strike-type-options.mjs`: `strikeTypeChoices` puts the Versatile type first, as "normal", for a marked view, and the weapon's own type second, as "Versatile".
  - `attack-workflow.mjs`: `rollWeaponDamage` reads the fists through the unarmed profile and Fist of Rock, as the Strike does, and deals the default type when none was chosen.
- **Found on the way:** the standalone damage button never read the unarmed profile for its type choice, so a Disciple's fists dealt subdual there with no question. Fixed with the change.
- **In the module (1.1.2):** Powerful Fists and the Brawler declare the default; a start-up pass by the acting GM adds it to copies taken earlier, world actors and unlinked tokens, leaving alone a copy set either way by hand.
- **Testing:**
  - `verify-fixes-3721-0`: 24 checks. `mutate-fixes-3721-0`: 25 mutations, all caught.
  - All 416 per-rule verify files passed, with `verify-no-undefined-names` and `verify-rules-have-callers`; four failed in the sweep on a pack-file lock held by a module run and passed alone.
  - The eight other mutate files anchored on the changed code passed (342 mutations).
  - Inner Tempest 1.1.2: `verify-block3` 1051 and `verify-block7` 231, and every other block except Block 5 (needs the book text); `mutate-block3` 122 and `mutate-block7` 121, and every other block except Block 5 and the known `mutate-block8` survivor.
  - **Not run:** `verify-checks-read-source`, `verify-checks-can-fail`, the other mutate files that touch `attack-workflow.mjs`, and the Pillars of Faith and Eldritch Arts suites (neither declares trained fists nor calls the changed code).
- **Live verification:** passed, 28 November 2026 (`live-testing-report-3.721.0.md`). No core defect. The module's start-up correction read the prepared item, which inherits the pack's declaration, and so could pass over an old copy; fixed in Inner Tempest 1.1.3.
- **Delivery:** 3.721.0 and Inner Tempest 1.1.3 (1.1.2 as first installed), branch `fix/powerful-fists-default-bludgeoning` in each repository.

## R-0054 — The first batch on a newly placed unlinked token (3.721.1)

- **Found:** live testing of Inner Tempest 1.1.3, 28 November 2026. An unlinked test token's own items read as empty after a reload. Graham: "Please investigate further the not explained", then "Confirm the exposure", then, of the options, "Your recommendation please".
- **Source state:** branch `fix/powerful-fists-default-bludgeoning` at 3.721.0 (`7ac3fc3`).
- **Reproduced in the Test world (Foundry 14.367), with plain gear items:**
  - One item on a newly placed unlinked token: the server holds it.
  - Two or three in one call, or two effects: the server reports no stored changes for the token. The next change to its actor returns them all.
  - Two of the base actor's items deleted in one call: the same.
  - A batch update, a token already holding a change, a linked actor: unaffected.
  - No token, scene or delta hook fired during the failing calls; only `createItem`.
- **Confirmed in play:** an Archangel, a Virtue and a Guardian placed together. The ally-aura pass (`ally-aura-effects-workflow.mjs`) creates each token's effects in one call. After a reload and 1 point of damage the Guardian held four aura effects. Change Shape makes the same kind of batch but writes again straight after, and was unharmed.
- **Root cause:** the platform's handling of a multi-row create or delete on an unlinked token with no stored delta. Not TRG Prime code. Foundry's server code was not read.
- **Fix:** new `module/documents/fresh-token-batch.mjs`. `TRGItem` and `TRGActiveEffect` override `createDocuments` and `deleteDocuments` to pass through `sendFirstAlone`, which sends rows singly while the parent is an unlinked token's actor whose delta is blank, then the rest together.
- **Not done:**
  - A batch on the base `Item` or `ActiveEffect` class by name bypasses the guard (seen live); no caller exists in the core or the three modules read.
  - No repair of tokens already holding doubled effects or hidden rows.
  - Not reported to Foundry.
- **Testing:**
  - `verify-fixes-3721-1`: 32 checks. `mutate-fixes-3721-1`: 33 mutations, all caught.
  - All 417 per-rule verify files passed, with `verify-no-undefined-names` and `verify-rules-have-callers`.
  - The 16 other mutate files that touch `documents/item.mjs` or `documents/active-effect.mjs` passed (688 mutations).
  - Inner Tempest 1.1.3: every verify file green except Block 5 (not run). Pillars of Faith 0.12.6: 9,655 checks, failing only its own stale version pin (0.12.5) in nine files. Eldritch Arts: not run (no harness in its repository).
  - Hot-checked in the Test world with the guard's source loaded in the browser only: the reproduction cases and the three angels, through a reload.
  - **Not run:** `verify-checks-read-source`, `verify-checks-can-fail`, the other mutate files.
- **Live verification:** passed, 28 November 2026 (`live-testing-report-3.721.1.md`). No defect.
- **Delivery:** 3.721.1, branch `fix/unlinked-token-batch-create`.

## R-0055 — Doubled ally-aura effects are removed (3.721.2)

- **Asked for:** Graham, 28 November 2026: "Run the clean up pass and then release please".
- **Source state:** branch `fix/unlinked-token-batch-create` at 3.721.1 (`11bef41`).
- **Why:** R-0054 stops new doubles. A token from a world played before it can still hold one aura grant two or more times.
- **Change:**
  - `ally-aura-effects.mjs`: `doubledAllyGrantIds(held)` names every effect after the first for its grant key.
  - `ally-aura-effects-workflow.mjs`: the pass reads each token's grant effects again after its own writes and deletes the ones named.
- **Not done:** copies still waiting on the server for a token that has not changed since are only seen after that token's next change; they are removed at the pass after it. Not tested live.
- **Testing:**
  - `verify-fixes-3721-2`: 15 checks. `mutate-fixes-3721-2`: 19 mutations, all caught.
  - All 418 per-rule verify files passed, with `verify-no-undefined-names` and `verify-rules-have-callers`.
  - The four other mutate files on the ally-aura code, and `mutate-fixes-3721-1`, `mutate-fixes-3721-0` and `mutate-release-links`, passed.
  - Inner Tempest 1.1.3: every verify file green except Block 5 (not run).
  - Hot-checked in the Test world with the changed pass loaded in the browser only: a doubled and a tripled token each reduced to one of each aura effect; unrelated same-named effects untouched; a second pass wrote nothing.
  - **Not run:** `verify-checks-read-source`, `verify-checks-can-fail`, the other mutate files, the Pillars of Faith and Eldritch Arts suites.
- **Live verification:** owed on the installed release.
- **Delivery:** 3.721.2, branch `fix/ally-aura-doubles`; merged to `main` and published as `v3.721.2` on Graham's instruction, with 3.721.0 and 3.721.1.

## R-0056 — The tabs of a read-only actor sheet did nothing (3.721.3)

- **Reported:** found by Claude during the companion-module spell sweep; Graham, 28 November 2026: "Yes please fix it".
- **Source state:** `main` at 3.721.2 (`971e617`). The installed 3.721.1 held the same two files, byte for byte.
- **Reproduced:** in the Test world on 3.721.1. A compendium vehicle's sheet, as GM: all 11 tab buttons disabled, 96 of 101 buttons disabled. An actor held at Observer, as PC Tester: every tab click stayed on Summary.
- **Root cause:** Foundry's `_toggleDisabled` disables every control in the form of a sheet its user may not edit. The actor sheet's tabs are buttons in that form, and the sheet had no pass of its own, as the Party sheet has had since Party Sheet V2.
- **Change:**
  - `actor-sheet.hbs`: `data-player-ok` on the tab buttons and on the Attributes breakdown, Proficiencies and permanent-effects buttons.
  - `actor-sheet.mjs`: `_toggleDisabled` re-enables the marked controls on a read-only sheet whose user has Observer or better. A control the template disabled stays disabled.
- **Chosen:** Limited is left as it was (the Description tab only), so the fix shows a Limited player nothing new.
- **Testing:**
  - `verify-fixes-3721-3`: 18 checks. `mutate-fixes-3721-3`: 16 mutations, all caught.
  - All 419 per-rule verify files passed. The 52 mutate files touching the actor sheet, 3.721.0 to 3.721.2 or the release links passed.
  - Hot-checked in the Test world with the same logic loaded in the browser only: compendium actor as GM, Observer and Limited as PC Tester, and an owned world actor.
  - **Not run:** `verify-checks-read-source`, `verify-checks-can-fail`, the other mutate files, the companion modules' suites.
- **Graham's ruling (28 November 2026):** Limited stays as it is.
- **Live verification:** passed on the installed 3.721.3 (`live-testing-report-3.721.3.md`): three compendium actors as GM; Observer, Limited and Owner as PC Tester.
- **Delivery:** 3.721.3, branch `fix/readonly-sheet-tabs`. Not merged to `main`, not published.

## R-0057 — Release's "Change Grip" changed nothing (3.721.4)

- **Reported:** Graham, 30 November 2026: "check the change grip from core. This should enable a weapon to be changed from one-handed to two handed (for a weapon with the hand and a half trait). Is this actually working." Repair approved the same day ("1. Yes").
- **Source state:** `fix/readonly-sheet-tabs` at 3.721.3 (`f4bfcda`), the version installed in the Test world.
- **Reproduced:** in the Test world on 3.721.3. Bastard Sword, Strength 4: 1d8+4 one-handed. Release, "Release Hold / Change Grip Only": `system.twoHandedGrip` still false, damage unchanged. Unequip and re-equip two-handed: 1d10+6.
- **Root cause:** the grip is stored on the weapon and was written in one place only, the equip toggle on the sheet. Release's dialog still carried a comment from when the grip was chosen per attack, and its button did nothing.
- **Change:**
  - `combat/grip-change.mjs` (new, pure): which held weapons can change grip, and the weapon as it would be after.
  - `held-items-workflow.mjs`: `changeWeaponGrip(actor, item)`, the one write, after `canEquip` is asked about the new grip.
  - `combat/action-workflow.mjs`: Release lists the candidates, has a Change Grip button, and reports the result. The do-nothing button is renamed "Release Hold Only".
  - `module-api.mjs`, `module-api-workflow.mjs`, `feats-workflow.mjs`: `registerGripChangeRule`, and the helpers `changeWeaponGrip` and `gripChangeCandidates`.
  - `basic-actions.mjs`: Release's description says the picker changes grip.
- **Graham's ruling (30 November 2026):** Echoes of Steel's Change Grip "should replace core when installed". The register is how: with a rule registered, Release leaves the grip rows out and names the module's action.
- **Testing:**
  - `verify-fixes-3721-4`: 39 checks. `mutate-fixes-3721-4`: 40 mutations, all caught.
  - 421 of 422 per-rule verify files passed; `verify-checks-read-source` ran past its time limit and was not completed.
  - 23 mutate files passed: the 14 that touch the held-item code, the basic actions, the release links or 3.721.0 to 3.721.3, and 9 of the 147 that touch the action workflow. The other 138 were not run (the full set takes over an hour).
  - **Not run:** `verify-checks-can-fail`, the other mutate files, the companion modules' suites.
- **Live verification:** passed as GM on the installed 3.721.4 (`live-testing-report-3.721.4.md`); a damage roll after the change, in an encounter, passed on 3.721.5 (1d10 + 6).
- **Delivery:** 3.721.4, branch `fix/release-change-grip` (local). Installed in the Test world's system folder on Graham's instruction. Not pushed, not merged to `main`, not published.

## R-0058 — A module could not add a basic action (3.721.5)

- **Reported:** found by Claude building Echoes of Steel Block 2; Graham, 30 November 2026: "Yes on the decision".
- **Source state:** `fix/release-change-grip` at 3.721.4 (`72e5f4f`), the version installed in the Test world.
- **The gap:** `registerSkillActions` needs a skill. Change Grip, Defensive Stance, Offensive Stance and Dirty Trick belong to none. `BASIC_ACTIONS` is frozen and read directly by the sheet, Ready and resumed cards. An action with no check returned before `trgPrimeActionResolved`, so a module could not act on one. The hook did not carry the ladder option chosen, and a module could not vary an action's cost.
- **Change:**
  - `data/basic-actions.mjs`: a second list for modules, `addBasicActions`, `allBasicActions`, `isModuleBasicAction`. The core's table is untouched.
  - `module-api.mjs`, `module-api-workflow.mjs`: `registerBasicActions`, queued and pushed after the skill actions, sharing their key namespace.
  - `sheets/actor-sheet.mjs`, `combat/action-workflow.mjs`: the grid, its button, Ready (two places) and a resumed card read `allBasicActions()`.
  - `combat/action-workflow.mjs`: `trgPrimeActionAttempt` listeners may set `apCost`; a module's no-check action fires `trgPrimeActionResolved` with `noCheck: true`; the hook carries `timeOption`, kept on a held card.
- **Chosen:** only a module's own no-check action is announced, so no listener written before this hears a core action it never heard.
- **Testing:**
  - `verify-fixes-3721-5`: 37 checks. `mutate-fixes-3721-5`: 44 mutations, all caught.
  - 421 per-rule verify files passed, three of them after their pinned hook text was updated. Seven mutation files passed.
  - **Not run:** `verify-checks-read-source`, `verify-checks-can-fail`, the other mutation files, the companion modules' suites.
- **Live verification:** passed through Echoes of Steel 0.3.0, as GM and as a player (`live-testing-report-3.721.5.md`). Owed: `timeOption`, Ready with a module's basic action.
- **Delivery:** 3.721.5, branch `fix/module-basic-actions` (local). Installed in the Test world's system folder on Graham's instruction. Not pushed, not merged to `main`, not published.

## R-0059 — A conjuring spell's limit was worded and checked as a level, not an Effective Level (3.721.6)

- **Reported:** Graham, 1 December 2026: "conjure spells (and other spells such as animate dead) are currently using the creatures level to determine what can be summoned. This in fact should be EL and not level."
- **Source state:** `fix/module-basic-actions` at 3.721.5 (`8c7c0bb`), the version installed in the Test world. `origin/main` is at 3.721.2.
- **The rule:** this is a ruling, and it differs from the print. The Conjure Spells box (Chapter 8, printed under Conjure Eternal) says "This level is either the creatures level or effective level (EL), whichever is highest." The ruling is EL alone. After the Codex EL audit 131 of Fiends & Fables' 294 creatures have an EL below their level and 108 above it, so the readings differ for most of the book. The spell text in the pack is left as printed.
- **What the system did:** it never read a creature at all. A warped conjure printed "Conjured creature: up to level N" on the card, and the Control Levels prompt said "conjures a level N creature" and recorded N. Whatever token was selected was recorded without its level or EL being looked at.
- **Change:**
  - `magic/conjured-creature.mjs`: the card line says "up to Effective Level N". New `conjuredFit(effectiveLevel, ceiling)` and `conjuredControlPrompt(...)`.
  - `magic/control-register-workflow.mjs`: the prompt names the ceiling as an Effective Level, reads the selected token's EL with `effectiveLevelOf` (the encounter tools' reader: stored EL, a stored 0, else level), shows it beside the creature's level, and warns when it is above the ceiling. It warns and does not refuse: the creature is the GM's choice. The register entry is named "(up to EL N)".
- **Not changed, for Graham's decision:**
  - What is recorded against the caster's control levels is still the ceiling N, as since 3.585.0, whatever creature is chosen. Whether page 242's "creature levels" should count a creature's EL is not ruled.
  - An unwarped conjure still prints no line and offers no record (as before).
  - Animate Dead has no level automation at all (its "+1 PP: increase the maximum level" option carries no data), so nothing there read a level.
  - Spells that test a target's level and summon nothing (Control Undead, Turn Undead, Massacre, Shapechange, Resurrection, Aligned Control) still read level.
- **Testing:**
  - `verify-fixes-3721-6`: 30 checks. `mutate-fixes-3721-6`: 29 mutations, all caught.
  - `verify-conjure-warp` (74 checks; one pinned phrase updated) and `mutate-conjure-warp` (11) pass.
  - 422 per-rule verify files passed after the pinned current version was raised in the tools that name it. `verify-rules-have-callers` passes (`conjuredFit` is called by the workflow).
  - Mutation files run: `mutate-control-register-api` (17), `mutate-fixes-3721-5` (44), `mutate-fixes-3721-4` (40), all caught.
  - **Not run:** `verify-checks-read-source`, `verify-checks-can-fail`, the other mutation files, the companion modules' suites (none of them names the changed text or functions).
- **Live verification:** not yet run. 3.721.6 is not installed anywhere.
- **Delivery:** 3.721.6, branch `fix/summon-effective-level` (local, on top of `fix/module-basic-actions`). Not pushed, not merged to `main`, not published.

## R-0060 — A conjured creature counts its own Effective Level; Animate Dead's option raised nothing (3.721.7)

- **Reported:** Graham, 1 December 2026, on the two points R-0059 left for him: control levels, "Go with EL rather than Level"; Animate Dead printing the Effective Level line and offering the control record from EL 0, "Yes". Spells that test a target's level and summon nothing stay on level ("Yes").
- **Source state:** `fix/summon-effective-level` at 3.721.6 (`bff35b3`), not installed anywhere.
- **Change:**
  - `magic/conjured-creature.mjs`: `conjuredControlLevels(ceiling, effectiveLevel)`. A selected creature counts its own EL against the caster's control levels (less than the limit for a weaker creature, more for one allowed above it); with no creature selected the casting's limit counts, as before. The prompt says what will count.
  - `magic/control-register-workflow.mjs`: the register entry takes that number.
  - `magic/conjured-creature.mjs`, `magic/spell-warp.mjs`: two new option fields. `conjuredUncapped` lifts the caster-level ceiling; `conjuredLabel` names what arrives on the card.
  - `packs/spells` (by `tools/author-animate-dead-el.mjs`) and `data/pack-repairs.mjs`: Animate Dead's "+1 PP: increase the maximum level of the animated undead by 1" carried `mods: {}`. It now carries `conjuredLevel 1, conjuredBase 0, conjuredUncapped, conjuredLabel "Animated undead"`. The book prints no caster-level ceiling on it, so none is applied. Owned copies are repaired, old value matched.
- **Result:** Animate Dead warped by 3 prints "Animated undead: up to Effective Level 3 (printed 0, warped +3)." and offers the control record. Unwarped it prints nothing, like an unwarped conjure.
- **Not changed:** Create Undead and Control Undead already carried the conjure option with the caster-level ceiling, which their text does not print either; left as they were. Aligned Control still records the target's level against control levels. Animate Dead's second option (more targets) offers one record, not one per corpse.
- **Testing:**
  - `verify-fixes-3721-7`: 31 checks. `mutate-fixes-3721-7`: 25 mutations, all caught.
  - `verify-fixes-3721-6` (31 checks, four brought in line with the new prompt) and `mutate-fixes-3721-6` (31) pass.
  - `migration.mjs`: the owned-copy repair pass and the schema stamp are re-gated to 3.721.7, so each world reads its owned copies of Animate Dead once more. The pass is old-value matched, as always: a house-ruled copy is left alone.
  - 423 per-rule verify files passed, after the tools that pin the current version, the repair gate and two option counts (`verify-warp-repeats`: 182 to 183 uncapped, 457 to 456 one-shot) were brought up to date.
  - Mutation files run, all caught: `mutate-conjure-warp` (11, two anchors updated), `mutate-metamagic-targets` (51), `mutate-fixes-3718-3` (6), `mutate-fixes-3721-5` (44).
  - **Not run:** `verify-checks-read-source`, `verify-checks-can-fail`, the other mutation files, the companion modules' suites.
- **Live verification:** passed as GM in the Test world (`live-testing-report-3.721.7.md`).
- **Delivery:** 3.721.7, branch `fix/summon-effective-level` (local). Installed in the Test world's system folder on Graham's "Yes". Not pushed, not merged to `main`, not published.

## R-0061 — An innate spell is cast, warping included, at a PP equal to the level (3.721.8)

- **Reported:** found by Claude testing Echoes of Steel's Animal Shift (the form gave 0 temporary HP). Graham, 1 December 2026: "For any innate spell it is cast (and potentially warped) at a PP cost equal to the level of the character. This should apply to any innate spell or ability that produces an innate spell effect (such as wildshape)." Asked whether the warping comes out of the level or sits on top of it: "Yes you have the innate rules correct" (it comes out of it). On the form prompt: "Yes lets do the cosmetic change here."
- **Source state:** `fix/summon-effective-level` at 3.721.7, the version installed in the Test world.
- **What the system did:**
  - An innate cast's PP was 0 for everything that read it, because the one number served for "what is paid" and "what the spell is". Shape Of The Animal's "temporary HP equal to the PP cost" gave an innate caster 0.
  - Warping was free up to the level, on top of the printed cost: a 6th-level character's PP 4 spell could be cast with 6 PP of warps.
- **Change:**
  - `magic/cast-pp.mjs`: `innateCastPP(level)` and `innateWarpRoom(level, printedPP)`. `castRiderPP` and `metamagicCastPP` take the level: an innate cast counts as its level, plus metamagic paid from the caster's own pool. A caller that passes no level gets the old count.
  - `magic/cast-workflow.mjs`: the warping room is the level less the spell's printed PP (never below 0). A spell's own effects, a shape change arriving and Spell Turning read the level as an innate cast's PP. The chooser and the card say what the cast is ("cast at 6 PP (your level). The spell itself is 4 PP of that, leaving 2 PP of free warping").
  - `packs/spells`, `data/pack-repairs.mjs`, `migration.mjs`: Shape Of The Animal's form prompt read "Both cost the same 2 AP"; it reads "Both forms cost the same". The owned-copy pass is re-gated to 3.721.8.
- **Unchanged:** an innate cast still costs no Power Points; the gate that refuses a spell printed above the level (and its allowance); an item's cast (the item's PP); an innate spell's attack and save DC, which already read the level.
- **This narrows what innate casters can do.** Every innate spell-like, creatures' and Inner Tempest's included, now has less warping than it had. A spell cast by an allowance (printed above the level) has none.
- **Testing:**
  - `verify-fixes-3721-8`: 34 checks. `mutate-fixes-3721-8`: 27 mutations, all caught.
  - 424 per-rule verify files passed, two after their pinned budget text was updated; `mutate-ea-block6d-core` (154) passes with one anchor updated.
  - Inner Tempest: 11 of its 12 verify tools pass against this core (the twelfth needs the book file, which this workspace does not have). Pillars of Faith's tools fail on their own version pins, as before this change. Eldritch Arts has no tools in its repository.
  - **Not run:** `verify-checks-read-source`, `verify-checks-can-fail`, the other mutation files.
- **Live verification:** passed as GM in the Test world on 4 December 2026 (`live-testing-report-3.721.8.md`), on the copy Graham installed himself on 3 December (its files match this build).
- **Delivery:** 3.721.8, branch `fix/innate-cast-at-level` (local, on top of `fix/summon-effective-level`). Not pushed, not merged to `main`, not published.

## R-0062 — Five seams for Echoes of Steel's Bravo (3.721.9)

- **Reported:** proposed by Claude while building Echoes of Steel's Block 4 (its D19 to D25). Graham, 4 December 2026: "Yes to all".
- **Source state:** `fix/innate-cast-at-level` at 3.721.8, the version installed in the Test world.
- **What the system lacked:**
  - No way to read one check's degree a step higher. `registerDegreeUpgrades` is standing; the named shift was Fateful Temptation's alone.
  - `criticalBoost.severityUp` stepped a critical's damage dice only: the injury was rolled first, from the unboosted severity, and a plain hit could not be made a critical.
  - A check reaction could reroll a result or make a hit a miss, but not add to it once seen.
  - Flat-footed "to you" came only from the attacker's own conditions or a per-Strike option.
  - An attack of opportunity was offered for leaving a reach, never for coming adjacent.
- **Change:**
  - `dice/degree-shift.mjs`: the named shift `stepUp`; `knownDegreeShift`. `combat/action-workflow.mjs`: `resolveAction` takes `degreeShift` and `degreeShiftBy`. `dice/check.mjs`: the card's line names who moved the degree.
  - `combat/critical-raise.mjs` (new): `raisedStrikeOutcome`. `combat/attack-workflow.mjs`: `rollWeaponAttack` takes `criticalRaise`, applied once the hit is final and before the card, the injury and the damage read it; a Deadly's bonus is passed to the injury roll.
  - `reactions/reactions-workflow.mjs`: an after-answer's `modifiers` are added to the check and the outcome rebuilt. The attack workflow re-reads its outcome.
  - `combat/strike-options.mjs`: `declaredFlatFootedTo`. The Strike asks it before the per-Strike option is paid.
  - `combat/opportunity-rules.mjs`: `approachProvokes`, `declaresApproachOpportunity`. `combat/opportunity.mjs`: `approachReactors`, offered beside the departure offer.
- **Unchanged:** with the core alone nothing at the table changes; each seam does nothing until a module uses it. No pack, no migration.
- **Not built:** D21 needed no seam (Perfect Parry and Blade Diversion fit the check reaction's `miss` answer). D24 needed none either, once ruled (below).
- **Limits:** the approach offer is made only on a move that provokes (a Step draws none). It is not told to the GM when a declared reactor could not answer.
- **Testing:**
  - `verify-fixes-3721-9`: 54 checks. `mutate-fixes-3721-9`: 65 mutations, all caught.
  - 425 per-rule verify files passed, five after pinned text was brought up to date.
  - Mutation files run, all caught: `mutate-fixes-3721-8` (27), `mutate-fixes-3669-1` (18), `mutate-block5-core` (58), `mutate-block6-core` (49), `mutate-double-slice-3668-2` (20), `mutate-ea-block3b-core` (103), `mutate-ea-block7-core` (82).
  - **Not run:** `verify-checks-read-source`, `verify-checks-can-fail`, the other mutation files, the companion modules' suites.
- **Live verification:** passed as GM and as a player in the Test world (`live-testing-report-3.721.9.md`), installed on Graham's "Yes" of 4 December 2026.
- **D24 closed without a seam:** Graham ruled Strategic Mind's Aid is made against the DC the aided ally faces, set by the GM; Echoes of Steel 0.6.1 builds it as its own action.
- **Delivery:** 3.721.9, branch `fix/echoes-block4-seams` (local, on top of `fix/innate-cast-at-level`). Not pushed, not merged to `main`, not published.

## R-0063 — Three seams for Echoes of Steel's Warmage (3.721.10)

- **Reported:** proposed by Claude in Echoes of Steel's Block 5 audit (its D26 to D28), after reading the core's repertoire, casting and Strike code. Graham, 4 December 2026: "Yes please" (and W5-12 (a): Arcane Impact as the Strike's own secondary damage).
- **Source state:** `fix/echoes-block4-seams` at 3.721.9, the version installed in the Test world.
- **What the system lacked:**
  - A repertoire filter knew a tradition and one category (the Ranger's "utility"), not a school. Schools are traits.
  - Arcane casting prohibits every armour piece, and the only change to Defensive Casting's +5 was a creature that always casts defensively. Nothing was scoped to one class's spells.
  - A Strike's secondary packets were all known before the blow; nothing could add one once the HP damage was seen.
- **Change:**
  - `magic/repertoire.mjs`: `repertoireTraitRule`, `spellHasAnyTrait`, `repertoireTraitLabel`; `repertoirePickEligible` takes `traitsAny`. `magic/repertoire-workflow.mjs`: the class's pick, swap and further tracks read it; the pack index carries `system.traits`; the title names the schools.
  - `magic/class-casting.mjs` (new): `declaredClassCasting`, `isClassSpell`, `classCastingRules`, `armourPieceTier`, `piecesStillProhibited`, `cheaperDefensive`. `magic/cast-workflow.mjs`: the excused pieces leave both armour readings (Transcend Armour's too; High Magic's rule untouched); the cheaper defensive price is used when the caster ticks Defensive Casting; the prompt names it. `magic/casting-dc.mjs`: `armourExcused`, said on the card at +0.
  - `combat/strike-secondary-offer.mjs` (new): `offeredSecondaryPackets`, `strikeOffersAsked`. `module-api.mjs`: `registerStrikeSecondaryOffer`, `registeredStrikeSecondaryOffers`, exposed through the module API. `combat/attack-workflow.mjs`: asked after the main damage lands, its packets added to the secondary loop.
- **Unchanged:** with the core alone nothing at the table changes; each seam does nothing until a module declares or registers it. No pack, no migration.
- **Limits:** the class's spells are its repertoire picks and its specialist spells; a spell another feature grants is not. A strike offer is asked on the attacking client only, once per Strike, and not for a Strike whose damage was replaced by a flat figure.
- **Testing:**
  - `verify-fixes-3721-10`: 45 checks. `mutate-fixes-3721-10`: 59 mutations, all caught.
  - The per-rule battery: 426 pass, none fails. Nineteen further mutation files on the changed code, all caught (listed in `release-notes-3.721.10.md`); `mutate-ea-block6a-core`'s anchor, stale since 3.721.8, brought up to date.
  - Echoes of Steel 0.7.0's harness against this core: verify-block1 to 5 and mutate-block1 to 5 pass.
- **Live verification:** not installed on its own; run live inside 3.721.11 (R-0064), passed.
- **Delivery:** 3.721.10, branch `fix/echoes-block5-seams` (local, on top of `fix/echoes-block4-seams`). Not pushed, not merged to `main`, not published.

## R-0064 — Three more seams for Echoes of Steel's Warmage spells (3.721.11)

- **Reported:** proposed by Claude while building Echoes of Steel's Block 5 (its D29 to D31). Graham, 4 December 2026: "Yes please" to each.
- **Source state:** `fix/echoes-block5-seams` at 3.721.10 (not installed). Branch `fix/echoes-block5-seams-2`.
- **What the system lacked:**
  - A reduction of one blow's HP damage after its defences and before temporary HP. A damage reaction grants resistance or immunity, which meet the blow with its defences; Sacrificing Shield moves damage below temporary HP onto another creature.
  - A spell whose emanation's members keep its benefit after leaving, without a warp. Only the `freezeMembership` warp froze the list.
  - A warp that says how many times it may be bought. The chooser counts from the mods, so a warp whose effect a module reads (empty mods) was a checkbox, and a bonus warp whose maximum counts the spell's own bonus was sold once too often.
- **Change:**
  - `combat/damage-reduction.mjs` (new): `normaliseDamageReduction`, `damageReductionSplit`, `reductionCarrier`, `damageReductionLine`. `combat/dying-workflow.mjs` `applyDamageDirect`: the declaration is read and spent first, before the damage-since-turn record, Delayed Respite, temporary HP and Sacrificing Shield; not in stasis or for a redirected wound. `magic/declared-effect.mjs`: `damageReduction` is declarable. `magic/spell-effects.mjs`: a bonus warp grows it.
  - `magic/emanation.mjs` `membershipFrozen(warpMods, effects)`: a live row's `freezeMembership: true` freezes the list. `magic/cast-workflow.mjs`: both readings pass the live rows.
  - `magic/spell-warp.mjs`: `authoredMaxTimes`; `warpMaxTimes` reads it first.
- **Unchanged:** with the core alone nothing at the table changes; no core spell carries any of the three. No pack, no migration.
- **Not changed (Graham: "Leave it"):** the chooser's count for a bonus warp whose maximum includes the spell's own bonus (22 core spells).
- **Testing:**
  - `verify-fixes-3721-11`: 22 checks. `mutate-fixes-3721-11`: 29 mutations, all caught. Battery 426 pass; 64 mutation files on the changed code, all caught.
- **Live verification:** passed as GM and player with Echoes of Steel 0.7.2, D26 to D31 (`live-testing-report-3.721.11.md`).
- **Delivery:** 3.721.11, branch `fix/echoes-block5-seams-2` (local, on top of `fix/echoes-block5-seams`). Not pushed, not merged to `main`, not published.

## R-0065 — Six openings for Echoes of Steel's racial feats (3.721.12)

- **Reported:** proposed by Claude in Echoes of Steel's Block 6 audit (its D32 to D39). Graham, 4 December 2026: "Yes" to the recommended D32, D33, D34, D35 and D37; R6-Q10 "When you inflict a critical not receive" (D39). D36 (Titan's Grip) and D38 (Regal Defence) are not built.
- **Source state:** `fix/echoes-block5-seams-2` at 3.721.11, the version installed in the Test world. Branch `fix/echoes-block6-seams`.
- **What the system lacked:**
  - An armour check penalty reduction a module's feat could declare. Iron Walker and Armour Exemplar are read by name.
  - An ally aura held only while its source is conscious, or only for those who can see it.
  - A Strike that knows it is a Charge's (the Charge flag is cleared before its Strike is rolled), and a module's weapon rule that adds base dice, traits or a thrown range multiple.
  - A trade-off price a declaration lowers rather than waives, and a trade-off option a character's own item adds.
  - An edge on a critical's injury roll that a module offers (only a Harmony Edge rune could).
- **Change:**
  - `armour-check-reduction.mjs` (new): `declaredAcpReductions`, `acpReductionFor`. `documents/actor.mjs` `prepareArmourCheckPenalty`: read off the total after Armour Exemplar. `magic/class-casting.mjs`: `armourPieceTier` exported for it.
  - `creature-auras.mjs` `normaliseAura`: `whileConscious`, `mustSee`. `ally-aura-effects.mjs` `wantedAllyGrants`: both read. `ally-aura-effects-workflow.mjs`: statuses carried; redrawn when Unconscious, Dying, Dead, Blinded or Invisible come or go.
  - `weapon-enhancements.mjs`: `fn(weapon, actor, ctx)`; `baseDice`, `traits`, `rangeMultiplier`. `combat/attack-workflow.mjs` `rollWeaponAttack`: `charge` option; the rules asked once with it; traits granted; base dice on the hit; the thrown multiple on the range increment; `charge` on `trgPrimeStrikeResolved`. `combat/charge-workflow.mjs`: passes `charge: true`.
  - `difficulty-tradeoffs.mjs`: a waiver's `dc`; `declaredTradeoffOptions`; `tradeoffOptions`, `hasTradeoffs` and `resolveTradeoffs` take the added options. `difficulty-tradeoffs-workflow.mjs`, `combat/action-workflow.mjs`: carry them.
  - `reactions/reactions-workflow.mjs` `criticalReactionsFor`: an answer's `advantage`.
- **Unchanged:** with the core alone nothing at the table changes; nothing in the core declares any of these. No pack, no migration.
- **Limits:** "can see" is read from the board's plain facts (Blinded, Invisible); line of sight, darkness and concealment are the GM's. A weapon rule's traits are the Strike's, not the token's standing reach.
- **Testing:**
  - `verify-fixes-3721-12` (32 checks) and `mutate-fixes-3721-12` (48 mutations, all caught).
  - The battery: 428 verify files pass. 35 mutation files on the changed code, all caught. Seventeen pinned anchors moved (listed in `release-notes-3.721.12.md`).
  - Run live with 3.721.13: see `live-testing-report-3.721.13.md`.
- **Delivery:** 3.721.12, branch `fix/echoes-block6-seams` (local, on top of `fix/echoes-block5-seams-2`). Not pushed, not merged to `main`, not published.

## R-0066 — Two more openings for Echoes of Steel's racial feats (3.721.13)

- **Reported:** D36 and D38 of Echoes of Steel's Block 6 audit, held back from 3.721.12. Graham, 4 December 2026: "Core changes".
- **Source state:** `fix/echoes-block6-seams` at 3.721.12 (built, never installed). Branch `fix/echoes-block6-seams-2`.
- **What the system lacked:**
  - A weapon one size larger than its wielder always took two hands, and two sizes larger could not be held at all. Titan's Grip lets a Mithgarim do both at −2.
  - A Flat-Footed creature could never react. Regal Defence lets it, once it has acted in the combat. Nothing recorded whether a creature had yet started a turn.
- **Change:**
  - `held-items.mjs`: `requiredHands` takes `{ oversizedGrip, oneHanded }`; `itemRequiredHands` reads the item's actor's declaration and the weapon's `oversizedOneHand`; `twoHandedStrengthApplies` is false for a one-handed oversized grip; `declaredOversizedGrip`, `oversizedGripState`, `oversizedGripAttackRow` (new). `combat/attack-workflow.mjs`: the penalty row on the Strike and in `weaponManeuverModifiers`; the Strike's two grip questions see the weapon's flags and actor.
  - `combat/reactions.mjs`: `reactionBlockReason`'s `flatFootedWaived`; `declaredFlatFootedReactions`, `actorHasActedInCombat`, `flatFootedReactionsWaived` (new); `actorReactionBlock` asks it. `documents/combat.mjs`: the combatant stamped `actedInCombat` at the start of its first turn.
- **Unchanged:** with the core alone nothing at the table changes; nothing in the core declares either. No pack, no migration. The stamp is written once per combatant per combat.
- **Limits:** a weapon two sizes larger held by the grip takes no ×1.5 (the book's ×1.5 is for one size larger). "Acted" is "its first turn has started": a surprised creature skipped in the surprise round has not; a creature that Delays has.
- **Testing:** `verify-fixes-3721-13` (19 checks) and `mutate-fixes-3721-13` (30 mutations, all caught). The battery: 429 verify files pass. Eleven mutation files on the changed code, all caught (listed in `release-notes-3.721.13.md`). Installed in the Test world and run live as GM and player: `live-testing-report-3.721.13.md`.
- **Delivery:** 3.721.13, branch `fix/echoes-block6-seams-2` (local). Not pushed, not merged to `main`, not published.

## R-0067 — Nine openings for Echoes of Steel's class feats (3.721.14)

- **Reported:** proposed in Echoes of Steel's Block 7 audit (its D40 to D49; D46 withdrawn). Graham, 4 December 2026: "All of them please".
- **Source state:** `fix/echoes-block6-seams-2` at 3.721.13, installed in the Test world. Branch `fix/echoes-block7-seams`.
- **What the system lacked:** more than one Conviction point a round; an attack of opportunity on a move that does not provoke, and a hit that deals no damage; a bonus to the injury roll a feat gives; a reaction's bleed bonus or reroll of an injury roll; Revoke Rage's cost and rage's fatigue from a feat; resistance to the environment and an Exhaustion DC change; a thrown weapon's range penalty and damage ability from a feat.
- **Change:**
  - `conviction.mjs`: `convictionPerRound`, `spentThisRound`, `convictionRoundSpent`; the spend record counts. `traits-workflow.mjs`: Conviction-trait actions read it.
  - `combat/opportunity-rules.mjs`, `combat/opportunity.mjs`: the declared movement opportunity, its offer and card; `combat/movement-workflow.mjs`: asked on every permitted move; `combat/attack-workflow.mjs`: `opportunityRule`, the withheld damage and injury.
  - `combat/injury-roll-bonus.mjs` (new); `combat/attack-workflow.mjs` `rollCriticalInjury`: the bonus, the reaction's reroll and bleed. `reactions/reactions-workflow.mjs` `criticalAfterReactionsFor`: every answer asked, bleed and reroll gathered.
  - `combat/rage.mjs`, `combat/rage-workflow.mjs`, `combat/action-workflow.mjs`: the rage rules; `module-api-workflow.mjs`: `isRaging`, `endRage`.
  - `environment-declarations.mjs` (new); `environment-workflow.mjs`, `combat/exhaustion-workflow.mjs`.
  - `weapon-enhancements.mjs`, `combat/ranged.mjs`, `combat/attack-workflow.mjs`: the thrown penalty and Dexterity.
- **Unchanged:** with the core alone nothing at the table changes. No pack, no migration.
- **Limits:** Hold the Line's "any action with the Movement trait" is read from token moves on the mover's turn (an action that moves no token is the GM's). A thrown Strike's Dexterity is used only when it beats the Strength it replaces.
- **Testing:** see `release-notes-3.721.14.md`. Run live with 3.721.15: see `live-testing-report-3.721.15.md`.
- **Delivery:** 3.721.14, branch `fix/echoes-block7-seams` (local). Not pushed, not merged to `main`, not published.

## R-0068 — A thrown Strike that takes the bearer's melee benefits (3.721.15)

- **Reported:** proposed while building Echoes of Steel 0.9.0 (its D50). Graham, 4 December 2026: "Please do it".
- **Source state:** `fix/echoes-block7-seams` at 3.721.14 (built, not installed). Branch `fix/echoes-block7-d50`.
- **What the system lacked:** a way for "any benefits that you gain for melee attacks" (Flying Blade) to reach a thrown Strike. A thrown Strike's conditionals are asked with the ranged mode, so every melee-scoped row missed it.
- **Change:** `combat/thrown-as-melee.mjs` (new); `conditionals.mjs` `matchesCheck`: `alsoAttackModes` read for what a rule wants (never for an exclusion); `dice/check.mjs`: the config and the context carry it; `combat/attack-workflow.mjs`: asked on a thrown Strike, passed to the attack check, the damage roll and the declared rending, a card line, and `meleeBenefits` / `thrownAsMelee` on `trgPrimeStrikeResolved`.
- **Unchanged:** with the core alone nothing at the table changes. No pack, no migration. The core's own feats that test "melee" in code keep their rules.
- **Limits:** the attack ability (Strength or Dexterity) and the range penalty are the thrown Strike's own; only the declared melee benefits follow.
- **Testing:** see `release-notes-3.721.15.md`. Installed in the Test world and run live as GM and player: `live-testing-report-3.721.15.md`.
- **Delivery:** 3.721.15, branch `fix/echoes-block7-d50` (local). Not pushed, not merged to `main`, not published.

## R-0069 — Eleven openings for Echoes of Steel's feats of the core's archetypes (3.721.16)

- **Reported:** proposed in Echoes of Steel's Block 7b audit (its S1 to S8, then D59 to D61). Graham, 4 December 2026: "Go ahead" (D51 to D58); "Core change" (D59, Shielded Interpose's Shield Block); "Yes to both" (D60 Strongbow, D61 Legendary Defender).
- **Source state:** `fix/echoes-block7-d50` at 3.721.15 (installed in the Test world). Branch `fix/echoes-block7b-seams`.
- **What the system lacked:** a mounted pool other than the lower of the two (D51); a lighter armour amendment (D52); a declared rise of a shield's DB and DR (D53); a way to forbid actions (D54); Critical Resistance against one kind of attack (D55); defence rows scoped to melee or ranged (D56); a one-attack effect for melee Strikes (D57); a movement opportunity for one named creature moving away (D58); a Shield Block for an ally (D59); a declared ability for a ranged weapon group (D60); a hit moved onto another creature (D61).
- **Change:** new `combat/mounted-ap.mjs`, `armour-amendment.mjs`, `shield-bonus.mjs`, `forbidden-actions.mjs`, `critical-resistance-against.mjs`; `mounted-workflow.mjs`, `action-points-workflow.mjs`, `documents/combat.mjs` (D51); `attack-workflow.mjs` (D52, D55, D56, D57, D60, D61; `rollWeaponAttack` now wraps `rollOneWeaponAttack`); `documents/actor.mjs`, `items.mjs`, `shield-block.mjs`, `shield-block-workflow.mjs` (D53, D59); `traits-workflow.mjs`, `movement-workflow.mjs` (D54); `defence-dc.mjs` (D56); `one-attack.mjs`, `target-relay.mjs` (D57); `opportunity-rules.mjs`, `opportunity.mjs` (D58); `melee-ability.mjs` (D60); `reactions/reactions-workflow.mjs` (D61).
- **Unchanged:** with the core alone nothing at the table changes: every opening is read only from a declaration or an answer a module gives. No pack, no migration.
- **Limits:** a dragged move spends from a declared mounted pool without its share being asked first (D51). D61's moved hit is resolved with the attacker's original options; the reaction that moved it decides who and must move the token itself.
- **Testing:** see `release-notes-3.721.16.md`: verify-fixes-3721-16 36 checks, mutate-fixes-3721-16 50 caught, the battery 432 pass. Run live on 5 December 2026 (`live-testing-report-3.721.16.md`): ten of the eleven held; D51's pool was clamped by the actor's AP maximum (R-0070).
- **Delivery:** 3.721.16, branch `fix/echoes-block7b-seams` (local). Not pushed, not merged to `main`, not published.

## R-0070 — A declared mounted pool above a creature's own AP maximum (3.721.17)

- **Reported:** found in the live test of 3.721.16 with Echoes of Steel 0.10.0 (5 December 2026, Test world, as GM). A rider with Ride Like the Wind (D51) and a mount of 3 AP each: the turn start announced "one shared pool of 4 AP", but both sheets read 3 and the rider's three points emptied the pool, so the fourth point was never there.
- **Source state:** `fix/echoes-block7b-seams` at 3.721.16 (installed in the Test world). Branch `fix/echoes-3721-17-mounted-pool`.
- **Cause:** `syncSharedAP` wrote 4 to each half, and each actor's preparation (`prepareResourcePercentages`) clamped the derived value to its maximum of 3. The stored value was 4; everything that reads AP reads the derived 3. The harness tested the pool's arithmetic, not the clamp.
- **Change:** `combat/mounted-ap.mjs` gains `mountedApAllowanceRecord` and `mountedApAllowanceNow` (pure). `syncSharedAP` (`combat/mounted-workflow.mjs`) records on each half, in the same update as the value and only when a declared pool is applied at the turn start, how far the pool stands above that half's maximum (`flags.trg-prime.mountedApAllowance = { combatId, round, value }`). `documents/actor.mjs` adds it to the clamp's allowance beside Time Stop's `apOverflow` and the turn's `apGrant`. A record from another round or combat allows nothing.
- **Unchanged:** without a declared pool nothing is recorded and nothing changes. No pack, no migration.
- **Testing:** verify-fixes-3721-17 9 checks, mutate-fixes-3721-17 13 caught, the battery 433 pass; mutate-chapter7-combat-191-200 (112) and mutate-map-combat-only (12) re-run. Live on 5 December 2026: pool 4 on both sheets, the rider refused a fourth, the mount spent it (`live-testing-report-3.721.16.md`).
- **Delivery:** 3.721.17, branch `fix/echoes-3721-17-mounted-pool` (local). Not pushed, not merged to `main`, not published.

## R-0071 — The GM moves freely, asked (3.721.18)

- **Reported:** the live test of 3.721.16 (5 December 2026): a GM dragging a creature in Ironwall Stance on its own turn was refused, as the creature's own move. Graham: "The GM should always be able to freely move an icon." Asked whether such a move should be refused, charged or free, he chose "Ask each time".
- **Source state:** 3.721.17 on `fix/echoes-3721-17-mounted-pool` (installed in the Test world). Branch `fix/gm-moves-asked`.
- **Cause:** by design. The core treats a drag of a creature on its own turn as that creature's move (how the GM runs NPCs and charges their AP), so every rule of the move gate applies to the GM's drag as to a player's: space rules, a bind, conditions, auras, D54's forbidden actions, Speed, Full Defence, an armed action's limits, too little AP. Stasis refused any move by anyone.
- **Change:** new `combat/gm-move.mjs`. In `onPreMoveToken`, straight after the paused check: a move by the GM's own hand (`dragging` or `keyboard`) runs the existing rules once with their warning caught (`gmAskingGate`); if a rule refuses, the move is refused as before and the GM is asked, with that rule's reason, whether to move it anyway. "Move anyway" moves the token again to the same place (`method: "api"`) marked as a GM placement for that move only, which the hook lets through untouched: no AP charged, no reaction offered. Stasis's `preUpdateToken` asks the same way (the method from `options.movement[id].method`). Every line of the gate is unchanged.
- **Unchanged:** a player's move; a move the system writes (forced movement, teleportation, "api"); a GM move that no rule refuses (charged as before on that creature's turn).
- **Testing:** verify-fixes-3721-18 16 checks, mutate-fixes-3721-18 21 caught, the battery 434 pass (verify-block35b A11 and verify-sudden-charge re-anchored with notes; `moveAnywayText` and `moveDestination` declared harness-only exports). Live on 5 December 2026 (`live-testing-report-3.721.18.md`): Immobilised, too little AP, Ironwall, the space rule asked and answered as built; stasis did not ask and charged the refused move (R-0072).
- **Delivery:** 3.721.18, branch `fix/gm-moves-asked` (local). Not pushed, not merged to `main`, not published.

## R-0072 — The move method where Foundry puts it; stasis refused before anything is charged (3.721.19)

- **Reported:** the live test of 3.721.18 (5 December 2026, Test world, as GM). A GM's drag of a creature in stasis warned instead of asking, and the refused move cost the creature 1 AP.
- **Source state:** 3.721.18 on `fix/gm-moves-asked` (installed in the Test world).
- **Cause:** (1) `updateMoveMethod` read `options.movement[id].method`; Foundry V14 resolves the method into `options._movement[id].method`, and a `move` call's own method is `options.method`. (2) Stasis refused in `preUpdateToken`, which runs after `preMoveToken` has charged the Stride; a refused move kept its charge. That ordering predates 3.721.18 and charged a player's refused drag the same way.
- **Change:** `updateMoveMethod` reads `_movement`, then `movement`, then `method`. `onPreMoveToken` refuses a creature in stasis straight after the GM's question and before the space rules (so before anything is charged, and asked of the GM as any rule there is). Stasis's own `preUpdateToken` refusal stays as a backstop.
- **Testing:** verify-fixes-3721-19 8 checks, mutate-fixes-3721-19 8 caught, the battery 435 pass; mutate-fixes-3721-18's method mutation re-anchored (21 caught). Live on 5 December 2026: stasis asked, Cancel and Move anyway cost nothing; a player's drag in stasis or Immobilised refused with no question and no charge (`live-testing-report-3.721.18.md`).
- **Delivery:** 3.721.19, branch `fix/gm-moves-asked` (local). Not pushed, not merged to `main`, not published.

## R-0073 — Five openings for Echoes of Steel's archetypes (3.721.20)

- **Reported:** proposed in Echoes of Steel's Block 8 audit (its S1 to S6). Graham, 5 December 2026: "approve all".
- **Source state:** `fix/gm-moves-asked` at 3.721.19 (d146b41, installed in the Test world). Branch `fix/echoes-block8-seams`.
- **What the system lacked:** a way for a surprised creature to act in the surprise round on fewer AP than Ambush Awareness's Full Defence (S1); the firing-into-melee cover waived for anything but Precise Shot by name (S2); an improvised weapon that belongs to a weapon group (S3); an attack of opportunity on a foe ENTERING a reach, and any answer to a provoke other than a Strike (S4); a rage whose fatigue is more than the book's (S5), and a way for a module to begin a rage without Invoke Rage's roll.
- **Change:**
  - S1 `combat/surprise.mjs`: `declaredSurpriseRoundAP`, `shouldSkipSurprisedTurn`, `apForSurpriseTurn`. `documents/combat.mjs`: asked where a surprised turn is stepped past (start of combat, next turn, turn start) and where AP is granted.
  - S2 `combat/ranged.mjs`: `intoMeleeCoverWaiver`. `combat/attack-workflow.mjs`: asked beside Precise Shot. `weapon-enhancements.mjs`: a provider is told `thrown` on a thrown Strike's attack and damage rolls (the conditionals read a thrown Strike as ranged, so nothing could give "+1 with thrown weapons" without also giving it to a bow).
  - S3 `goods.mjs`: `declaredImprovisedGroup`, `improvisedProfileInGroup`. `goods-workflow.mjs`: the improvised attack's stand-in weapon is built through them.
  - S4 `combat/opportunity-rules.mjs`: `entersReach`, `declaredReachEntryOpportunity`, `declaredOpportunityAnswers`, `traitLineHas`. `combat/opportunity.mjs`: `reachEntryReactors` (asked with D41's, of every permitted move), the offer card's extra buttons, `executeOpportunityAnswer`, and a rule's `weaponTrait` choosing the Strike's weapon. `combat/movement-workflow.mjs`: tells the offer whether the move was a Stride.
  - S5 `combat/rage.mjs`: `fatigueMultiplier` in `declaredRageRules`, `rageFatigueOwed`. `combat/rage-workflow.mjs`: `rageFatigueFor`, applied in `endRage` and `endRageOnDisable`. `combat/action-workflow.mjs`: the ride-out line states the multiplied figure. `module-api-workflow.mjs`: helpers `rageRefusal`, `beginRage`.
  - S6 needed no change: `magic/class-magic.mjs` has read `classMagic.tradition` from a feat since 3.680.0. The harness checks it (F1, F2).
- **Unchanged:** with the core alone nothing at the table changes: every opening is read only from a declaration. No pack, no migration.
- **Limits:** S3 reaches the Improvised Attack action; the flask of oil's own throw keeps its -4 (Throw Anything's rule). S4's other answer is rolled as the core's Shove or Trip with the reach check waived (the provoke placed the target); it is offered only on the ordinary movement provoke, not on D41's or the entering-reach offer. A rule's `weaponTrait` takes the first ready weapon that carries it, without asking which.
- **Testing:** verify-fixes-3721-20 34 checks, mutate-fixes-3721-20 46 caught; the battery: all 872 verify and mutate files pass (the one standing gap, `verify-ea11-seams` unpaired, unchanged). A stale anchor in `mutate-restricted-ap`, left by 3.721.17, was found and repaired. See `release-notes-3.721.20.md`. Harness only: not installed, not run live.
- **Live:** Live on 5 December 2026 (Test world, as GM and as the player, through Echoes of Steel 0.11.0 and 0.11.1): S1, a surprised Constable acted with 1 AP and a surprised Bruiser was skipped; S2, a thrown dagger into melee had no cover with Hurling Master and +4 DB without; S3, a Bruiser's Improvised Attack had no -4 and counted as Brawling; S4, entering a long spear's reach was offered, and an ordinary provoke carried Shove instead and Trip instead (Trip instead spent the reaction at 0 AP); S5, a Furious Rager's rage ended at Fatigued 2; a rage begun through `beginRage` by Reactive Rage and by Invoke Mindless Rage. No defect found in the core. Not run live: Shove instead; `rageRefusal` refusing a fatigued creature.
- **Delivery:** 3.721.20, branch `fix/echoes-block8-seams` (local). Not pushed, not merged to `main`, not published.

## R-0074 — A late DC asks a module; a sustain damage does not interrupt (3.721.21)

- **Reported:** Echoes of Steel 0.11.0's live test (5 December 2026, Test world, as the player). Silent Flow was not asked when the player rolled with "Set by the GM" and the GM set the DC on the card; Inspiring Tale, "not magical", was asked for Spell Concentration when the Demagogue was hurt. Graham, 5 December 2026: "Yes" to a core change for the first, "Exempt it" for the second.
- **Source state:** `fix/echoes-block8-seams` at 3.721.20 (0cddfb2, installed in the Test world). Branch `fix/check-reactions-late-dc`.
- **What the system lacked:** a module's check reaction is asked in `TRGCheck`'s roll, where a check with no DC has no degree, and `onSetDC` resumed only the action's own outcome; every sustained entry was threatened by damage, with no way for a cast to say otherwise.
- **Change:**
  - `module-api.mjs`: a check reaction keeps `lateDC` (only with an `after`).
  - `reactions/reactions.mjs`: `lateReactionContext(card, outcome)`, pure. `reactions/reactions-workflow.mjs`: `checkReactionsLate(card, outcome, actor)` asks the `lateDC` reactions and reads only their `line`.
  - `dice/check-card-interactions.mjs`: `onSetDC` asks them once (`lateReactionsAsked` on the card), only for a card rolled without a DC, after the card is redrawn.
  - `magic/active-spells.mjs`: an entry's `uninterrupted`; `interruptedByDamage(entry)`, pure. `magic/sustain-workflow.mjs`: both lists of threatened entries (the hurt creature's own, and those it sustains for others) read it. `magic/cast-workflow.mjs`: the entry takes it from the spell as cast. `module-api-workflow.mjs`: `castInnateOnce`'s `uninterrupted` option.
- **Not changed:** `trgPrimeCheckResolved` is not fired for a DC set afterwards. A late reaction cannot reroll or add to the roll.
- **Testing:** verify-fixes-3721-21 16 checks, mutate-fixes-3721-21 41 caught. Every verify file on disk passes (439). Mutation files run: the 202 that name a changed source file, among them `mutate-checks-read-source` and `mutate-fixes-3685-3b`; all caught. The other 233 mutation files, which name none of the changed files, were not run again. Pins moved to the changed lines, each with a note: `verify-drive-3622` (B4), `verify-ea-block6d-core` (S6) and its mutation's anchor, `verify-live-3612` (A4: ten uses of the card's resolver), `verify-block7-core` (C12). Echoes of Steel 0.11.2 against this release: Blocks 1 to 8 verified and mutated, all pass.
- **Live:** Live on 5 December 2026 (Test world, as GM and as the player, with Echoes of Steel 0.11.2): a player's check rolled with "Set by the GM" asked Silent Flow on the player's client once the GM set the DC, and a check rolled with its DC known asked as before; a Demagogue sustaining Inspiring Tale took damage with no Spell Concentration check, while an ordinary innate sustained cast on another character was asked. No defect found. Not run live: a reaction's `line` posted after a late DC (Silent Flow returns none); a spell sustained for another creature and marked uninterrupted.
- **Delivery:** 3.721.21, branch `fix/check-reactions-late-dc` (local). Not pushed, not merged to `main`, not published.

## R-0075 — Four openings for Echoes of Steel's archetype feats (3.721.22)

- **Reported:** the Block 8b audit (`ECHOES_OF_STEEL_BLOCK8B_AUDIT.md`, 5 December 2026) listed seven openings, T1 to T7. Graham, 6 December 2026: "Approve all".
- **Source state:** `fix/check-reactions-late-dc` at 3.721.21 (4c1a977, installed in the Test world). Branch `fix/echoes-block8b-seams`.
- **Change:**
  - T1, `combat/thrown-weapons.mjs`: `declaredThrownReturn(carriers, { increment })`, pure; `consumeThrownWeapon` takes `declaredReturn`. `combat/attack-workflow.mjs` reads it at the increment the target stands in; the card names the rule.
  - T2, `combat/ranged.mjs`: `rangedStrikeProvokes(carriers, { thrown })`, pure; the ranged Strike's provoke asks it.
  - T6, `module-api.mjs`: a critical reaction's `known`; `registeredCriticalKnownOffers`. `reactions/reactions-workflow.mjs`: `criticalKnownAnswers`. `combat/critical-raise.mjs`: `criticalKnownVerdict`, pure. `combat/attack-workflow.mjs`: asked after the pre-roll raise and before the injury; `damageVoided` skips the damage step, says so on a card, and is told to `trgPrimeStrikeResolved`.
  - T7, `conditionals.mjs`: `when.reaction` kept by `normaliseConditional` and tested by `matchesCheck`. `combat/attack-workflow.mjs`: `reaction` in the attack's check; `dice/check.mjs` keeps it and tells the conditionals' context.
- **Approved and not needed:** T3 (a held thrown weapon already makes the attack of opportunity), T4 (`helpers.runStrikeSeries` already serves a module's own two-Strike action), T5 (Feint's range is not measured).
- **Testing:** `verify-fixes-3721-22` (24) and `mutate-fixes-3721-22` (40, all caught). All 440 verify files pass; five pins re-anchored with notes (the damage step's `!damageVoided`). 212 mutation files naming a changed file run in worktrees, all caught; five anchors re-anchored with notes, two kept by rewording the new block. Details in `release-notes-3.721.22.md`. Installed in the Test world and run live on 6 December 2026 with Echoes of Steel 0.12.0 and 0.12.1: T1, T2, T6 and T7 passed; no defect found in the core.
- **Delivery:** 3.721.22, branch `fix/echoes-block8b-seams` (local). Not pushed, not merged to `main`, not published.

## R-0076 — Flourish is once a turn, whoever's turn it is (3.721.23)

- **Reported:** the live test of Echoes of Steel 0.12.0 (6 December 2026): after Pitfighter's Precision on its own turn, a Bruiser was refused Drunken Footwork on the enemy's turn ("you may only use one Flourish action per turn"); after Warding Tip, a Longarm was refused Leverage the Blade.
- **Ruling:** Graham, 6 December 2026: "An action with the flourish trait can only be used once per turn. Therefore if it is used at any point during a turn, it should always be available again for the following turn."
- **Cause:** the trait record (`flags.trg-prime.traitUsage`) was cleared only in `_onStartTurn` for the creature whose turn began.
- **Source state:** `fix/echoes-block8b-seams` at 3.721.22 (228097a, installed in the Test world). Branch `fix/flourish-each-turn`.
- **Change:** `combat/turn-records.mjs`: `clearFlourishRecords(combat)`; `documents/combat.mjs` calls it as any turn starts, on the acting GM. Only the Flourish count is cleared.
- **Testing:** `verify-fixes-3721-23` (11) and `mutate-fixes-3721-23` (11, all caught). All 441 verify files pass with no pin re-anchored. 122 mutation files naming a changed file run in worktrees, all caught. Installed in the Test world and run live on 6 December 2026 in the Test world with Echoes of Steel 0.12.1, as GM: Piercing Step on the Longarm's own turn, and a second refused that turn ("you may only use one Flourish action per turn"); as the next creature's turn began the Flourish count was 0 with the attack count and the rest unchanged; Drunken Footwork was then allowed on that creature's turn, a second refused within it, and the count cleared again at the turn after. No defect found.
- **Delivery:** 3.721.23, branch `fix/flourish-each-turn` (local). Not pushed, not merged to `main`, not published.

## R-0077 — Three openings for Echoes of Steel's Grimoire spells (3.721.24)

- **Reported:** the Block 9 audit (`ECHOES_OF_STEEL_BLOCK9_AUDIT.md`, 6 December 2026) listed five openings, G1 to G5. Graham, 6 December 2026: "Approve all"; on Interposing Veil, "follow the same process that is used for nimble dodge and stone shield. If the caster has the spell and is in range, the option to cast the spell is offered before the attack is completely resolved."
- **Source state:** `fix/flourish-each-turn` at 3.721.23 (3a6f375, installed in the Test world). Branch `fix/echoes-block9-seams`.
- **Change:**
  - G2, `magic/difficult-terrain.mjs`: `normaliseDifficultTerrain` reads a warp's `terrainMultiplier`; `magic/spell-warp.mjs`: the warp aggregation carries it (the highest bought, never a product). The second half was missing from the first build and was found by Echoes of Steel's own harness (verify-block9 2.16) before any release: the row read the key and the aggregation dropped it.
  - G3, `combat/defence-offer.mjs`: `protects` and `rangedOnly` on an offer; `defenceOfferReaches`, `takenStepsIn` (pure). `combat/defence-offer-workflow.mjs`: the event carries `ranged`, `protectedUuid` and `allyDistance`; each offer is filtered by its own reach; a protecting answer ends the asking without changing the target; the question's wording. `combat/attack-workflow.mjs`: the Strike says whether it is ranged.
  - G4, `magic/condition-relief.mjs`: `oncePerMinute`, `relievedWithinMinute`, `markRelievedAt`, `relievedThisMinuteLine`. `magic/spell-effects.mjs` asks and marks.
- **A defect met on the way (G3):** allies were gathered within the largest reach of any `forAlly` offer and then asked about every such offer they held. Only one existed (5 feet), so nothing showed. Repaired with the opening.
- **Approved and not needed:** G1 (Graham chose a tick box for Bulwark Line's cover), G5 (the module's cast refusal reads the caster's own targets).
- **Testing:** `verify-fixes-3721-24` (21) and `mutate-fixes-3721-24` (33, all caught). All 442 verify files pass at the final code commit; six pins re-seated with notes (`verify-automation-pass` D6, `verify-block5-core` E3 and E5, `verify-stone-shield` G6, `verify-session-fixes-1022` D10 and D13). 265 mutation files naming a changed file run in worktrees, all caught; four anchors moved to the changed lines and one new line reworded to keep an older anchor single. Installed in the Test world. **Run live on 6 December 2026** in the Test world with Echoes of Steel 0.13.0, as GM and (the offer) as a player: G2, Riven Ground's +4 PP warp laid "Riven Ground (formidable terrain)" with movement ×3; G3, Interposing Veil was offered to an ally-caster before a short bow and a dart Strike were rolled, not for a melee or a spell attack, raised the ally's DB for that one attack (12 to 15 with a warp; 14 from the player's screen for an ally the player does not own), and at 40 feet was reached by the 45-foot warp; G4, Steadfast Heart reduced Frightened 3 to 2, refused a second reduction within the minute, and reduced 2 to 1 after 60 seconds. No defect in the core.
- **Delivery:** 3.721.24, branch `fix/echoes-block9-seams` (local). Not pushed, not merged to `main`, not published.

## R-0078 — A cast refused for the targets chosen (3.721.25)

- **Reported:** the live test of Echoes of Steel 0.13.0 (6 December 2026): Armour Lock's refusal is asked before the cast's own target picker, so a target changed there is not checked. Put to Graham as a core opening; Graham, 6 December 2026: "Yes please".
- **Source state:** `fix/echoes-block9-seams` at 3.721.24 (7517041, installed in the Test world). Branch `fix/cast-target-refusal`.
- **Change:** `registerCastTargetRefusal(key, refuse, moduleId)` in `module-api.mjs` and the workflow API; `castTargetRefusalFrom` in `magic/cast-hooks.mjs`; asked in `magic/cast-workflow.mjs` after the ward's foe count and before the kind gate, with the Actors targeted. Not for an area spell, a spell being stored, or a drunk potion. `registerCastRefusal` is unchanged.
- **Testing:** `verify-fixes-3721-25` (18) and `mutate-fixes-3721-25` (24, all caught). All 443 verify files pass with no pin re-seated. 214 mutation files naming a changed file run in worktrees, among them `mutate-checks-read-source` and `mutate-fixes-3685-3b`, all caught. Installed in the Test world. **Run live on 6 December 2026** in the Test world with Echoes of Steel 0.13.2, as GM: Armour Lock begun at an armoured creature and changed to an unarmoured one in the cast's own target picker was refused after the picker ("Armour Lock: B9 Bare is not wearing medium or heavy armour."), with no warp dialog and no PP spent; begun at the unarmoured creature it was refused before the picker, as before; begun and kept at the armoured one it was cast (Slowed 2 on a fumbled save).
- **Delivery:** 3.721.25, branch `fix/cast-target-refusal` (local). Not pushed, not merged to `main`, not published.

## R-0079 — Gear a table prints: typed armour DR, a shield's HP, a material's AR, a Versatile bash (3.721.26)

- **Reported:** Echoes of Steel Block 10a (0.14.0, 7 December 2026) carried four printed rules as notes for want of a core field. Put to Graham as three openings; Graham, 7 December 2026: "Yes please". The same day he ruled that Insulated and Flame Resistant are the Core Rulebook's traits (page 153) and should apply, and that Giantbone "increases any AR on the weapon by 1". The first is met by the typed-DR opening. The second needed a fourth, small property (`weaponArmourRending`), built to give effect to that ruling and reported to him as such.
- **Source state:** `fix/cast-target-refusal` at 3.721.25 (14ac54f, installed in the Test world). Branch `fix/echoes-block10a-gear`.
- **What the core had:** Insulated (+1 DR against electricity) and Flame Resistant (+1 against fire) exist as superior traits chosen at crafting (`ARMOUR_SUPERIOR_TRAITS`), each raising the item's level by one. Nothing read them from an armour's printed trait line, and no core armour prints them.
- **Change:** `typedDR` and `materialArmourRending` in `item-quality.mjs`; `armourDrByType` read in `computeArmourModifiers`; `shieldHpMultiplier` read in `computeShieldModifiers`; `flags.trg-prime.drByType` read in `effectiveArmourDR` (`items.mjs`); `shieldBashProfile(system, { versatile })` and `rollShieldBashDamage` in `combat/shield-bash.mjs`, with the card line in `combat/action-workflow.mjs`; the material's AR added to `arValue` in `combat/attack-workflow.mjs`.
- **Not changed:** how a superior trait is bought or priced; the core's own materials and items; `hpMultiplier`.
- **Testing:** `verify-fixes-3721-26` (35) and `mutate-fixes-3721-26` (38, all caught). All 444 verify files pass; one earlier pin was respected by reshaping the change (`verify-block4-core` D4), and one new check found vacuous by `verify-checks-read-source` was corrected in a follow-up commit. 196 mutation files naming a changed file run in worktrees, among them `mutate-checks-read-source` and `mutate-fixes-3685-3b`: all pass. Run in Foundry as GM on 7 December 2026 with Echoes of Steel 0.14.1 (Test world): the shield HP, the material's AR, the typed armour DR and the Versatile bash each seen at the table; world restored.
- **Delivery:** 3.721.26, branch `fix/echoes-block10a-gear` (local). Not pushed, not merged to `main`, not published.

## R-0080 — A weapon in more than one group (3.721.27)

- **Reported:** Echoes of Steel Block 10a. The Iron Fang prints its group as "Polearm/Spear"; Graham, 7 December 2026: "Both", and, told that the core compares a weapon's one group in about forty places, "Yes it needs to be built".
- **Source state:** `fix/echoes-block10a-gear` at 3.721.26 (cb17c3f, installed in the Test world). Branch `fix/weapon-groups-and-weight`.
- **Cause:** every rule keyed to a weapon group compared `system.group` for equality, in thirteen files.
- **Change:** `module/weapon-groups.mjs` (`weaponGroupsOf`, `inWeaponGroup`, `inAnyWeaponGroup`); each comparison goes through it. The conditionals' `attackGroups` axis reads each of the weapon's groups, which carries declared rending and declared damage with it. Weapon Exemplar takes the better pick.
- **Not changed:** the ammunition family (a fired weapon draws on its `ammunitionFamily`, or its group as written); the picker's Group filter, which shows the group as printed; any weapon with one group.
- **Testing:** `verify-fixes-3721-27` 35 checks, `mutate-fixes-3721-27` 43 mutations; all 445 verify files; the 168 mutation files naming a changed file (the two longest on a second run, the first lost to a workspace restart). Run in Foundry as GM on 7 December 2026 with Echoes of Steel 0.14.2: Weapon Focus by Spear and by Polearm on an Iron Fang; a Hornstone Talion at 3.75 lbs; a Mithril Sabre at 1 lb. Not run as a player.
- **Delivery:** 3.721.27, branch `fix/weapon-groups-and-weight` (local). Not pushed, not merged to `main`, not published.

## R-0081 — A material's weight did not reach weapons (3.721.27)

- **Reported:** seen in the live test of Echoes of Steel 0.14.1 (7 December 2026): a Hornstone Talion still weighed 3 lbs. Put to Graham; "Yes please".
- **Cause:** `computeWeaponModifiers` carried Lightweight's flat reduction and never a material's `weightPercent`, which `computeItemWeight` reads. Mithril, Silver and Alchemical Silver weapons were affected as well as a module's materials.
- **Change:** `weightPercent` on a weapon's modifiers (`item-quality.mjs`). `armourWeightPercent` is still armour's alone.
- **Not changed:** weapons already customised keep the weight stored on them until customised or refreshed again.
- **Testing:** with R-0080.
- **Delivery:** with R-0080.

## R-0082 — Openings for firearms (3.721.28)

- **Asked for:** Echoes of Steel Block 10b (firearms). The audit of 7 December 2026 listed what the core could not carry; Graham approved the openings the same day.
- **What the core could not do:** a weapon with a Magazine and a Load was refused unless a round was chambered before every shot, and its magazine took a flat full round; nothing could stop a weapon being fired or reloaded; a weapon's ammunition was always asked at the shot; a fumble was always rolled on one of the four core tables; nothing a module said could change a weapon's Fumble DC, make a shot fired engaged worse, or change Armour Rending by the armour it met.
- **Change:** `magazineReloadAp`, `loadsEachShot`, `halfReload` (`combat/reload.mjs`); `registerWeaponRefusal`, `registerReloadStep`, `registerFumbleTable` and the hook `trgPrimeWeaponReloaded`; `flags.trg-prime.loadedAmmunition`, `noRecovery`, `partialReload`; the `presetAmmunition` and `halfDamage` options of a Strike; the hook `trgPrimeAmmunitionSpent`; a fumble row's `reads` and `allyRangeIncrements`; `fumbleDc`, `engagedDisadvantage`, `rendingVersusNonRigid` on a weapon enhancement's answer; `wornArmourRigidity` and `rendingVersusArmour` (`combat/hit-location.mjs`).
- **Pins re-seated:** `verify-ea11-seams` A1 (the enhancement summary has six more keys); `verify-chapter8-221-230` N3 and its mutation (the ally's range passes through `allyRangeFeet`). Four other pins were kept by shaping the change around them.
- **Not changed:** every core weapon. The Repeater's magazine still takes a full round. Reloading a magazine outside combat is still refused.
- **Readings built on, confirmed by Graham on 8 December 2026 ("Yes to all readings to confirm"):** a firearm fired engaged takes disadvantage beside the core's −4 for firing engaged, not instead of it; half a reload costs half the Load rounded up and restores half the capacity rounded down; worn armour is rigid or not by the pieces covering the torso.
- **Testing:** `verify-fixes-3721-28` 64 checks, `mutate-fixes-3721-28` 100 mutations; all 446 verify files; the 198 mutation files naming a changed file, and `mutate-checks-read-source`. Run in Foundry as GM on 8 December 2026 with Echoes of Steel 0.15.0 (`release-notes-3.721.28.md`, Testing).
- **Follow-up, 8 December 2026 (live test):** a shot already paid for (`presetAmmunition`) printed "— null left" on its attack card and raised the Attack of Opportunity card a second time. It now reads "— the same shot." and provokes nothing again. Files: `module/combat/attack-workflow.mjs`; `verify-fixes-3721-28` W3b (65 checks), `mutate-fixes-3721-28` (102); `verify-fixes-3721-22` T2c re-seated with a note. Re-run: all 446 verify files; the 131 mutation files naming `attack-workflow.mjs`; and `mutate-checks-read-source`, all passing. Seen corrected on screen the same day.
- **Delivery:** branch `feat/firearm-openings`, on top of `fix/weapon-groups-and-weight`. Not pushed, not merged, not published.

## R-0083 — A module's forced save was rolled on the user's own client (3.721.29)

- **Seen:** 8 December 2026, live, from a player's screen (Echoes of Steel 0.15.1, Trick Shot). The companion helper `rollCheck` rolled whatever it was handed on the calling client. A player's Use that made the GM's creature save rolled that save with the player's dice and posted it as the player; the creature's reaction spells and its conviction were offered to nobody.
- **Approved:** Graham, 8 December 2026: "fix the decisions please, go with your recommendation on each". The recommendation was to correct it in the helper, so every sourcebook is corrected at once, rather than in each of nine automations.
- **Change:** `savesElsewhere(config, user)` (`dice/check-modifiers.mjs`, pure): a save, with a creature, that this user neither owns nor answers for as GM. `helpers.rollCheck` (`module-api-workflow.mjs`) sends such a save through the existing `rollSaveFor` (U11's relay) with the sheet's modifiers, and returns its plain `{ outcome }`.
- **What a caller must know:** a relayed save answers with `{ outcome: { total, margin, degree } }`, not the check. Echoes of Steel's nine forced saves read only `outcome.degree`. Other sourcebooks' callers were not read for this change.
- **Not changed:** the GM's client; a creature the user owns; every skill and flat check; `rollSaveFor` itself.
- **Pins re-seated:** `verify-feat-gates` F4; `verify-live-fixes-3-627-1` C11 and its mutation (both pinned the helper's old two lines).
- **Testing:** `verify-fixes-3721-29` 15 checks, `mutate-fixes-3721-29` 27 mutations; all 447 verify files; the 99 mutation files naming a changed file or carrying the version, with `mutate-checks-read-source`. Run in Foundry as GM and as a player on 8 December 2026 (`release-notes-3.721.29.md`, Testing): Drill Sergeant's Roar and Trick Shot from a player's screen, and the wording of R-0084.
- **Delivery:** branch `fix/module-saves-relayed`, on top of `feat/firearm-openings`. Not pushed, not merged, not published.

## R-0084 — "must attempt a Saving save" (3.721.29)

- **Seen:** 8 December 2026, live, on the GM's screen: Fateful Temptation's question for a save the check did not name (a Dying check) read "must attempt a Saving save".
- **Cause:** four reaction cards in `magic/save-reaction-spells-workflow.mjs` wrote `check.subject || "saving"` and then the word "save". Unity's question could write "Save save" the same way.
- **Change:** `saveWording(subject)` (`magic/save-reaction-spells.mjs`, pure): "Reflex save" for a named save, "saving throw" for one that is not. The five cards use it.
- **Not changed:** any card for a save that is named.
- **Testing and delivery:** as R-0083.

## R-0085 — A rune could not raise its own item's DR (3.721.30)

- **Asked for:** Echoes of Steel Block 11 (Chapter 8): Stoneguard, "Base DR of the armour is increased by 1 / 2 / 3", and Blocking, which raises a shield's "CR" (ruled its DR by Graham on 4 December 2026). Approved in principle on 8 December 2026 ("Yes to all"), and in this shape the same day ("Happy with your rulings").
- **What the core could not do:** a registered rune's declared bonuses go to the wearer's pooled figures. Nothing reached the armour's or the shield's own DR, which is what scales with BDB, follows coverage and is what Shield Block stops.
- **Change:** `runeItemDR(item)` (`rune-declarations.mjs`), read in `effectiveArmourDR` and `effectiveShieldDR` (`items.mjs`), the two places an item's own DR is worked out. The declaration `itemDR` is a number, one per tier, or `{ amount, categories }`.
- **A shield that prints no DR gains one** from such a rune, and so may Shield Block. Bulwark Stance's rise (D53) still applies only to a shield that has DR; a rune's is the shield's own figure. Put to Graham and accepted.
- **Not changed:** any core rune; any item with no such rune.
- **Testing:** `verify-fixes-3721-30` 21 checks, `mutate-fixes-3721-30` 33 mutations; all 448 verify files; all 153 mutation files, with `mutate-checks-read-source`. Run in the Test world on 8 December 2026 with Echoes of Steel 0.16.0 (Stoneguard I and Blocking II seen raising DR; a Ricochet shield thrown through Shield Bash at 30 feet); see `release-notes-3.721.30.md` for what was not seen.
- **Delivery:** branch `feat/rune-item-dr-and-thrown-bash`, on top of `fix/module-saves-relayed`. Not pushed, not merged, not published. Installed in the Test world only.

## R-0086 — A shield could not be thrown (3.721.30)

- **Asked for:** Echoes of Steel's Ricochet rune: "allows the shield to be thrown as a ranged weapon with a range of 20 feet … the shield magically returns to the thrower's hand at the end of their current turn". Approved with R-0085.
- **Change:** `runeThrownBash(shield)` reads the declaration `thrownBash: { range, returns }`. Shield Bash (`combat/action-workflow.mjs`) asks "melee or thrown" of a shield that carries it, before reach is asked. Thrown: range increments in place of reach (`thrownBashRange`, `combat/shield-bash.mjs`), refused beyond the sixth; the thrown weapons' fumble table (`shieldBashFumbleTable`); the ranged provocation; a line on the card. The choice travels with a held roll.
- **Readings built on:** the bash's own damage, Fumble DC and loss of shield DB are unchanged by throwing. Nothing is moved on the sheet for the return: the shield is back before the DB it lost would have returned anyway. "If your hands are full when the weapon returns, it falls to the ground" is said on the card and left to the table.
- **Not changed:** a Shield Bash with a shield that carries no such rune is not asked anything new.
- **Corrected before delivery:** the first cut added a term to the reach gate's line, which `verify-lunge-actions-3705` pins, and exported a table chooser nothing else called (`verify-rules-have-callers`). A thrown bash now sets `reachExempt` before the gate, and the chooser is private.
- **Testing and delivery:** as R-0085.



## R-0087 — A weapon rule's extra base dice were read before the attack roll (3.721.31)

- **Found:** 8 December 2026, live test of Echoes of Steel 0.16.0 (Spellshot II: 4 PP spent, damage unchanged at 7d6).
- **Defect:** `rollWeaponAttack` asked the module weapon rules once (`strikeEnhancement`, as the Strike begins) and used that answer's `baseDice` at the hit. A rule that settles its dice at the attack roll's question had answered already. `damage` and `packets` are asked for again at the damage step; `baseDice` was not, though the API reference describes the rules as asked "at the damage formula".
- **Repair:** in the hit path, before the damage's own questions and `resolveWeaponDamage`, the rules are asked again and `strikeEnhancement.baseDice` and `.baseDiceLabels` take the second answer. The lines that read them are unchanged.
- **Approved:** Graham, 8 December 2026: "Please fix spellshot".
- **Not changed:** traits, thrown range and the engaged rule (read once); any rule that answers the same both times.
- **Corrected before delivery:** the first cut sat just before `resolveWeaponDamage`, which pushed that call past the distance `verify-item-fixes-3626-1` B1 allows from the declared damage bonus. The asking was moved above the damage's conditionals, and the pin left as it was.
- **Files:** `module/combat/attack-workflow.mjs`; `tools/verify-fixes-3721-31.mjs`, `tools/mutate-fixes-3721-31.mjs`.
- **Approval:** Graham, 8 December 2026: "Please fix spellshot".
- **Testing:** verify-fixes-3721-31 11 checks, mutate 15; all 449 verify files and the 182 mutation files touching the change pass. Live in the Test world: Spellshot II's two dice added (9d8 against 7d8) only when its PP were spent.
- **Delivered:** installed in the Test world (three files). Branch `fix/weapon-rule-base-dice-at-damage`, tip f09184f; not merged, not pushed, not published.

## R-0088 — A specific item's rune line was read for one Spell Effect, and a shield's for none (3.721.32)

- **Found:** 8 December 2026, building Echoes of Steel Block 11b. The Luminous Aegis prints two innate spells and the Cyclone Shield, a shield, four.
- **Was:** `spellEffectRunesOf` returned nothing for a shield, and for a weapon or an armour read the first "Spell Effect (...)" of the rune field for the one Spell Effect entry `parseRunes` keeps. Right for an inscribed rune (weapon or armour, once an item); a printed specific item can carry more.
- **Opening:** an item flagged `specificItem` is read for every "Spell Effect (...)" in its rune field, and a specific shield is read (on the armour table, which only prices; a specific item's price is the page's). One function; its callers (`spellEffectGrants`, the item sheet's list) are unchanged.
- **Approval:** Graham, 9 December 2026 ("Yes", to installing it with Echoes of Steel 0.17.0). Branch `fix/spell-effect-each-rune-and-specific-shield`; not merged, not pushed, not published.
- **Not changed:** an item without the flag; where the rune may be inscribed; the sheet's report of a rune with no potency.
- **Files:** `module/rune-spell-effect.mjs`; `tools/verify-fixes-3721-32.mjs`, `tools/mutate-fixes-3721-32.mjs`.
- **Testing:** verify-fixes-3721-32 19 checks, mutate 22; the nine files that read the changed module pass. Live in the Test world, 9 December 2026, with Echoes of Steel 0.17.0: the Aegis's two spells and the Cyclone Shield's four granted and cast, and removed when the item was taken off.
- **Delivered:** installed in the Test world (three files). Merged and published with 3.721.32 (corrected 10 December 2026: this line had not been updated).

## R-0089 — A push answered by the creature pushed; an attempt says what a held change does (3.721.33)

- **Asked:** 9 December 2026, the Echoes of Steel Block 13 audit (seams C1 and C2). Brace Against: a Reaction against a Shove, negating it if a Weightlifting check beats the attacker's. Quick Sheath: sheathe a weapon as a free action once per round.
- **Was:** a Shove's push is a card button; nothing asked the creature pushed, and the card did not keep the check's total. `trgPrimeActionAttempt` let a module set an attempt's cost, but did not say whether an Interact was drawing or putting away a held item.
- **Opening:** `registerForcedMoveReaction(key, react)`, asked by `forcedMoveNegated` in `applyForcedPush` (for a card storing `checkTotal`) and in `forceMoveAway` (when given `checkTotal`; the at-total Shove passes it). The Shove card stores `checkTotal` and `actionKey`. The attempt carries `heldChange: { item, equip }` or null.
- **Approval:** Graham, 9 December 2026 ("Approve them"). Branch `fix/echoes-block13-seams`; not merged, not pushed, not published.
- **Not changed:** pushes no check made; any push when nothing is registered; how an attempt's cost is charged.
- **Files:** `module/module-api.mjs`, `module/module-api-workflow.mjs`, `module/combat/forced-movement-workflow.mjs`, `module/combat/basic-action-at-total-workflow.mjs`, `module/combat/action-workflow.mjs`; `tools/verify-fixes-3721-33.mjs`, `tools/mutate-fixes-3721-33.mjs`.
- **Testing:** verify-fixes-3721-33 18 checks, mutate-fixes-3721-33 21 mutations; the 337 files that read a changed module or pin the version pass (mutate-fixes-3685-3b stopped unfinished, as before). Live in the Test world, 9 December 2026, with Echoes of Steel 0.20.0: Brace Against negated a Shove; Quick Sheath read the held change.
- **Delivered:** merged to `main` (fast-forward, 0de1d7b) and pushed on 9 December 2026 with Graham's approval ("Ok please merge push and publish"), with 3.721.3 to 3.721.32; the repository's release workflow published v3.721.33 (`trg-prime.zip`).

## R-0090 — Healing Channel's PP and bonus were not asked at the Medicine check (3.721.34)

- **Reported:** Graham, 10 December 2026, from the 9 December session: "Healing channel is not applying the bonus to the medicine check correctly and not deducting the PP."
- **Was:**
  - Only the feat's Use button spent the PP. It queued the bonus unticked, and the bonus was offered on every roll.
  - Treat Wounds never asked. A cleric who rolled it directly spent nothing and gained nothing.
  - A cleric who pressed the button but did not tick the row lost the bonus after paying.
  - Reproduced in the Test world on 3.721.33: the row arrived unticked. Ticked, the +3 did reach the total.
- **Now:**
  - Treat Wounds and Treat Injury, rolled with Medicine by an actor with the feat, ask how many PP to spend. The prompt offers None up to the most: half the caster level rounded up, at most 5 and at most the pool.
  - The prompt comes after every prompt that can call the action back, and Cancel calls the action back.
  - The +1 class per PP goes into the roll. The PP is spent at commitment, after the AP, with a card.
  - The button's row now arrives ticked, offered only on those two actions. While it waits, the check does not ask.
- **Readings, for Graham to confirm:**
  - Treat Wounds and Treat Injury are the checks (the Healing trait). First Aid, Treat Disease and Treat Toxin are not.
  - Survival's Treat Wounds (Natural Medicine) is not offered.
  - Nothing below zero is offered.
- **Not changed:** the Cure half; every other pending row.
- **Files:** `module/magic/healing-channel.mjs`, `module/combat/action-workflow.mjs`, `module/feats-workflow.mjs`; `tools/verify-fixes-3721-34.mjs`, `tools/mutate-fixes-3721-34.mjs`.
- **Found in the live test and fixed:** the roll dialog spends a ticked row when it is submitted. The check therefore looked for the Use button's row afterwards, found none, and asked for the PP again. It now reads the queue before the dialog (W4; a mutation moves the read back).
- **Testing:**
  - verify-fixes-3721-34: 30 checks. mutate-fixes-3721-34: 28 mutations.
  - The battery of the 448 files that read a changed module or pin the version passes. `mutate-fixes-3685-3b` was left out, as before.
    - `verify-rules-have-callers` first flagged `HEALING_CHANNEL_CAP`, which is no longer exported. Its `--update` recorded 494: `pendingModifiers` now has a caller. The tool's regenerated harness-only list moved 10 entries, and its keeps are unchanged.
    - After the queue fix, the 224 files that read `action-workflow.mjs` were re-run.
  - verify-healing-channel 26 and mutate-healing-channel 11 (the Cure half) pass.
  - **Live in the Test world, 10 December 2026,** with Echoes of Steel 0.20.1, on a temporary copy of Valmorius (caster level 8) given the feat:
    1. Treat Wounds asked (None to 4 PP). 4 PP was spent at commitment (51 → 47), and the roll carried "Healing Channel (4 PP) Class +4".
    2. Cancel at the prompt called the action back: no PP spent and no card.
    3. The Use button (2 PP), then Treat Wounds: the row arrived ticked, the check did not ask again (after the fix above), one spend, and +2 in the roll.
    4. Treat Injury asked.
    5. First Aid rolled through without asking.
  - The actor and its 21 cards were removed afterwards.
- **Delivered:** branch `fix/healing-channel-at-check`, installed in the Test world (five files). Merged to `main` and published as v3.721.34 on 10 December 2026 (Graham: "merge push and publish").

## R-0091 — Full Defence's one Move was charged its AP (3.721.34)

- **Reported:** Graham, 10 December 2026: "Full defence action is not working correctly. It is not allowing the character to take an action with the Move trait for 0 AP as part of using it."
- **The rule** (Chapter 4): "You may take a single Movement action as part of Full Defence." The Move is part of Full Defence's 3 AP.
- **Was:**
  - The gate (since 3.336.0) let the one Movement action through, and the AP check then charged its printed cost.
  - Full Defence takes the whole of a standard 3 AP pool, so the Move could almost never be afforded: not a drag (a Stride), not a Step, not a Tumble.
- **Now:**
  - `fullDefenceMoveIsFree` (reactions.mjs) answers whether this is the Move Full Defence pays for: a Movement action that is not an Attack, a Reaction or already Free, while the one Move is unspent. It agrees with the gate.
  - `fullDefenceMoveCost` makes such a Move's cost 0 when it is a number of AP.
  - **Button actions:**
    - Stand and Drop Prone pay 0, and the card says why.
    - The Stride button in Full Defence spends nothing and says to drag, leaving the one Move to the drag.
    - Movement actions with a check (Tumble, Balance, the Jumps, Climb, Swim, Sneak and others) pay 0. This is applied after every other change to the cost (a Jump's traded AP).
    - A Natural Leaper's automatic jump pays 0 and is counted.
  - **Armed moves:** Step, Crawl and Reposition cost 0 through `armedApCost`, which is both the Armed card's number and the drag's charge.
  - **A plain drag** (a Stride) as the one Move goes up to Speed at 0 AP, is recorded in the Stride pool and counted. Further than Speed is refused: "Full Defence's one Move is a single Stride".
  - **A Movement action's own leg** (Tumble's Stride, a compound leg) is neither refused nor counted again. The action that armed it already spent the one Move at its button. Before, the gate refused it.
- **Readings, for Graham to confirm:**
  - A dragged Move is one Stride: up to Speed, no more.
  - Movement actions that cost time ("Varies": Squeeze, Track, Cover Tracks) are left at their cost.
- **Not changed:** the gate (one Move; Free actions allowed; everything else, Reactions included, refused); the +4 dodge; Charge (an Attack) stays refused.
- **Files:** `module/combat/reactions.mjs`, `module/combat/action-workflow.mjs`, `module/combat/movement-workflow.mjs`. Harness anchors moved, with their meaning unchanged: verify-armour-change-3703, mutate-armour-change-3703, verify-sustain-spell, verify-agile-display N19, mutate-agile-display.
- **Testing:**
  - verify-fixes-3721-34: 47 checks (F1 to F17). mutate-fixes-3721-34: 46 mutations.
  - Battery of the 335 files that read `reactions.mjs`, `action-workflow.mjs`, `movement-workflow.mjs` or `basic-action-stances.mjs`, or pin the version: all pass.
  - Pins and anchors moved with the code, each still guarding what it guarded: verify-ff30-block17 S12 (the drag is a third permitted move path), verify-unliving-mechanisms H5, verify-live-fixes-3-627-1 L2, verify-held-change-3702 D4, verify-agile-display N19, and five mutation files.
  - `fullDefenceMoveIsFree` is a declared keep (exported for F5).
  - **Live, in the Test world, 10 December 2026** (Graham: "Log in and test please"). As GM, on the Caves scene (not made active), with a temporary copy of Valmorius (Speed 25 ft) in its own combat. Full Defence took 3 AP to 0. The one-Move counter was reset between cases as test scaffolding.
    1. A drag of 25 ft at 0 AP went ahead and was counted: "Stride: 25 ft for 0 AP — the single Movement action Full Defence allows."
    2. A second drag was refused ("already taken it").
    3. A 30 ft drag was refused as more than one Stride, and the Move was left unspent.
    4. The Step button's card read "0 AP". The 5 ft Step cost 0 AP and was counted.
    5. The Stride button spent nothing, not even the Move, and said to drag. The 10 ft drag after it was free and counted.
    6. Drop Prone cost 0 AP and applied Prone. Stand with the Move spent was refused; after a reset, Stand cost 0 AP and removed Prone.
    7. Long Jump (traded cost offered and left) read 0 AP on both cards and was counted.
    8. Tumble past a temporary hostile cost 0 AP and was counted. Its own 20 ft Stride went ahead at 0 AP and was not counted again; before, it was refused.
    9. Charge was refused and nothing was spent. It was stopped by the Open rule ("an Open action must be your first salvo"; Full Defence is Open), before the Full Defence gate.
  - The combat, both temporary actors and tokens, and their 10 cards were removed. Graham's own Full Defence card from 03:22 (Syn) was kept, so chat stands at 3,241.
- **Delivered:** branch `fix/healing-channel-at-check`, with R-0090. Merged to `main` and published as v3.721.34 on 10 December 2026 (Graham: "merge push and publish").

## The readings of R-0090 and R-0091, confirmed (10 December 2026)

Graham, on the five readings (R-0090's three, R-0091's two): "Your recommendations are spot on so leave as is." They stand as built in 3.721.34.

## R-0092 — A caster-level step that replaces a spell's duration was never applied (3.721.35)

- **Reported:** Graham, 10 December 2026: "The spell Guidance: The CL 4 option does not seem to work (1 minute duration to use the bonus)."
- **The rule:** Guidance: "Duration until the start of your next turn … CASTER LEVEL MODIFICATIONS CL 4: increase duration to 1 minute."
- **Was:**
  - The step was prose in `casterLevelMods` (`text` only). `applyCasterLevelMods` could lengthen a duration (`duration: {amount, unit}`, 3.685.0) but never replace one, and the entry declared nothing.
  - So the held +1 always ended at the start of the caster's next turn, whatever their caster level.
  - The pure `guidanceDurationSeconds` (3.400.0) had the rule right, but nothing ever called it.
  - A sweep of every spell's caster-level steps for a duration found one more: **Tame**, "1 minute", CL 5: "The duration becomes 10 minutes". It too was prose, so the improved attitude lasted 1 minute.
- **Now:**
  - A step may carry `durationText`, the duration it sets, worded as a spell prints one (the same field a warp uses).
  - `applyCasterLevelMods` resolves it once, not per step. The highest step reached wins.
  - `casterLevelSpellDuration` gives the cast's duration: the replacement, then any lengthening on top, or null when no step touches the duration.
  - The cast hands that to the effects as their duration unless a warp chose one, as the lengthening already did. Guidance's held bonus at CL 4 and above is a 1-minute effect and no longer ends at the turn.
  - The card's caster-level summary says "duration 1 minute".
  - **Data:** `tools/declare-caster-level-durations.mjs` writes `durationText` onto Guidance's CL 4 step ("1 minute") and Tame's CL 5 step ("10 minutes") in `packs/spells`. It refuses a step that is no longer the printed one.
  - Owned copies are repaired by `guidance-cl-duration-3721-35` and `tame-cl-duration-3721-35`, old value matched. The owned-copy pass and the schema are re-gated to 3.721.35, so each world reads its copies again.
- **Not changed:** the printed durations; Guidance's +1, its spending and its 1-hour immunity; Tame's attitude step and 1-day immunity; every other caster-level step.
- **Files:** `module/magic/caster-level-mods.mjs`, `module/magic/cast-workflow.mjs`, `module/data/pack-repairs.mjs`, `module/migration.mjs`, `packs/spells`; `tools/declare-caster-level-durations.mjs`, `tools/verify-fixes-3721-35.mjs`, `tools/mutate-fixes-3721-35.mjs`. Schema pins moved in verify-metamagic-targets, verify-fixes-3721-8, verify-fixes-3718-3 and six mutation files.
- **Testing:**
  - verify-fixes-3721-35: 24 checks. mutate-fixes-3721-35: 17 mutations.
  - The committed `packs/spells` was read from a clean `git archive`: 692 spells, with Guidance at "1 minute" and Tame at "10 minutes".
  - Battery: the 576 files that read `caster-level-mods.mjs`, `cast-workflow.mjs`, the pack repairs, the migration or `packs/spells`, or pin the version; `mutate-fixes-3685-3b` was left out, as before.
    - Seven pins failed on the first run and were moved with the code (aff7467): verify-ea-block7-core H2e, the owned-copy gate in four mutation files, and mutate-fixes-3721-34's log anchor.
    - Those seven and mutate-ea-block7-core then passed, and the battery is all green. That includes `verify-checks-read-source` and `mutate-checks-read-source` (about 50 minutes); worker 1's last 13 files were run on aff7467.
  - **Live, in the Test world, 10 December 2026:**
    - Installed with a restart. The world asked to migrate from 3.721.8 to 3.721.35, and the owned-copy pass repaired exactly ZZ SW Cleric's Guidance and ZZ SW Druid's Tame (its report card is kept).
    - The same edit was made to the installed `spells` compendium through Foundry (unlocked, two entries, relocked), because the installed pack's LevelDB files differ from the repository's.
    - A temporary caster at CL 8 cast Guidance on a temporary ally. The card read "Caster Level 8 auto-warp: duration 1 minute" and "holds Guidance … (1 minute)". The held bonus's effect ends at world time 182 (122 + 60) and is no longer tied to the caster's next turn.
    - A temporary caster at CL 1 cast it: "(until the start of your next turn)", one round, as before.
    - The temporary actors, tokens and two cast cards were removed. Chat stands at 3,242 with the migration's card.
    - Tame was not cast live: it needs a domesticated animal and a Will save. It runs through the same duration line (verify P4).
- **Delivered:** branch `fix/cl-duration` (from `main` 6f38789). Merged to `main` and published as v3.721.35 on 10 December 2026 (Graham: "merge push and publish").

## R-0093 — Natural Healing and PP Recovery merged into the Daily Preparation button (3.721.36)

- **Asked:** Graham, 10 December 2026: "The PC/NPC actor sheet currently has a number of different rest options that I would like to merge into one button. These are: Natural Healing and PP Recovery. Rather than the two separate buttons, I would like to remove these and add them to the Daily Preparation button. I would like when clicked this button to ask how long the character is resting for and then ask if they need to daily prep if the amount of time rested is 8 hours or more. When clicked, this button will also prompt for Healing Trance and Power Recovery if applicable."
- **His rulings on the four open points (the same day, all as recommended):**
  1. The threshold is the character's full-night length: 8 hours for most, 4 for a tranced Elf, as the Daily Preparation gate uses.
  2. The activity is asked: Sleeping, Resting or Active.
  3. A full rest already on record that no preparation has used offers "Daily Preparation only".
  4. Healing Trance and Power Recovery are offered to a character trained in Meditation (their Trained Actions).
- **Was:**
  - **Three buttons.** Natural Healing (Combat tab), PP Recovery (Magic tab) and the sun button (Daily Preparation, refused without a full rest on record).
  - **Two partial dialogs.** The first two applied a single recovery each, and recorded no rest, so Daily Preparation still refused afterwards.
  - **The full rest was GM-only.** Healing Trance, Power Recovery, Fatigue, Doomed, Soul Drain, trance, food and water, and the rest record were only in the GM's party Rest macro and the Party sheet's Rest.
- **Now:**
  - **The sun button is Rest & Daily Preparation.** It runs the party Rest macro's own rest (`performRestForActor`, through `performRest`) for this one character, then:
    1. If a full rest is on record that no preparation has used, it first offers **Daily Preparation only / Rest again / Cancel**.
    2. **The rest:** hours (defaulting to the full-night length), Sleeping/Resting/Active, safe environment, sustaining a spell, ate, drank.
       - Healing Trance is shown only to a character trained in Meditation (or unlocked untrained) who is below full HP.
       - Power Recovery is shown under the same training condition, to a character with a PP pool.
       - Neither is attempted when Active. One summary card, as the macro posts.
    3. If the rest reached the full-night length (not Active), it asks **"Perform Daily Preparation now?"**.
  - **A preparation marks the rest it used** (`lastRest.prepared`), so the same night is not offered again. A new rest writes a new record.
  - The Natural Healing and PP Recovery buttons, their sheet handlers, and their dialogs (`rollNaturalHealing`, `rollPowerPointRecovery`) are removed. So is `naturalHPHealing` in `config.mjs`, which only the old dialog used; the rest uses `naturalHealingHP`.
    - The rest already did everything they did and more: the Dying rule, safe environment, sustained spells, locked PP and rest rates.
- **Not changed:**
  - The party Rest macro and the Party sheet's Rest.
  - Daily Preparation itself and its gate.
  - Every recovery rate.
- **Files:**
  - `module/rest/sheet-rest.mjs` (new, pure), `module/rest/rest-workflow.mjs` (`openActorRest`), `module/uses-workflow.mjs`, `module/sheets/actor-sheet.mjs`, `templates/actor/actor-sheet.hbs`, `module/combat/dying-workflow.mjs`, `module/magic/cast-workflow.mjs`, `module/config.mjs`;
  - `tools/verify-fixes-3721-36.mjs`, `tools/mutate-fixes-3721-36.mjs`. verify-block8b-core H15 and mutate-block8b-core now check that the old PP dialog is gone.
- **Found in the live test and fixed:**
  1. `setFlag` merges an object into the flag, so a new rest kept the last night's `prepared` mark, and the sheet never offered "Daily Preparation only" after the party macro's night. The rest now writes `prepared: false`.
  2. An 8-hour Active stretch was offered as a rest for "Daily Preparation only". The rest now records its `activity`, and an Active one is not offered.
  3. **Not changed, for Graham:** the Daily Preparation gate itself (3.582.0) still counts an Active stretch's hours as rest, as it always has.
- **Testing:**
  - verify-fixes-3721-36: 39 checks. mutate-fixes-3721-36: 28 mutations.
  - Battery: 567 files that read a changed file or pin the version.
    - verify-block2-core H2's window was widened for the preparation's mark. verify-block8b-core H15 and mutate-block8b-core now check that the old PP dialog is gone.
    - The files reading the rest workflow were re-run after the live-test fixes (50 files).
    - `verify-checks-read-source` found B4 vacuous for two files (an absence alone passes on a blank file); B4 now also reads what each file still holds. `verify-checks-read-source` and `mutate-checks-read-source` then passed at 2c53a08. Every file in the battery passes.
  - **Live, in the Test world, 10 December 2026,** with temporary copies of Valmorius (trained in Meditation, caster level 8) and Character (untrained):
    1. **The sheet:** no Natural Healing or PP Recovery button, and the sun button's tooltip names the rest.
    2. **The rest dialog:** 8 hours by default, Sleeping first, safe environment, and Healing Trance and Power Recovery for the trained, hurt character.
    3. **A short rest** (2 hours Resting, both attempted, a 19): one summary card. Healing Trance Critical (×3), HP to 70; Power Recovery +8 and resting +8, PP 10 → 26. No preparation offered.
    4. **A full rest** (8 hours Sleeping): HP +40, PP +44, then "Perform Daily Preparation now?". The preparation ran (study, memorisation, the Staff of Cure recharged), and the rest was marked used.
    5. **Pressed again:** straight to the rest dialog; Cancel changed nothing.
    6. **After the party macro's 8-hour rest:** "Daily Preparation only / Rest again / Cancel". "only" prepared without resting again (HP stayed 30).
    7. **The untrained character:** no Meditation options. 8 hours Active gave PP +2 and no Natural Healing, and offered no preparation. The next press went straight to the rest dialog (after fix 2). "Rest again" was also exercised.
  - The temporary actors and their 14 cards were removed. Chat stands at 3,242.
- **Delivered:** branch `feat/rest-daily-prep` (from `main` 77794d9). Merged to `main` and published as v3.721.36 on 10 December 2026 (Graham: "merge push and publish").

## R-0094 — Daily Preparation's gate refuses an Active stretch, with a GM override (3.721.37)

- **Asked:** Graham, 10 December 2026, on 3.721.36's note that the gate counted an Active stretch's hours as rest: "yes i would like it tightened with also having a gm override".
- **Was:** the gate (3.582.0, `dailyPreparationAllowed`) read only the last rest's hours. Eight hours Active passed as "fully rested". A refused preparation had no way past, even for the GM.
- **Now:**
  - **The gate refuses a rest recorded as Active**, however long. The rest has stamped its activity since 3.721.36. A record from before then names none and is read as the rest it was, so no information is not a refusal (the 3.586.2 lesson). No rest recorded still prepares, and says so.
  - **The refusal says why** (`preparationRefusal`): "The last rest was 8 hours Active — time spent active is not a rest. Page 229." A short rest keeps its old wording.
  - **The GM override:**
    - When the gate refuses and the person pressing is a GM, they are asked "As GM, prepare anyway?" ("Don't prepare" is the default).
    - A yes prepares, and the card carries "GM override: prepared without a full rest" with the reason.
    - A player is refused as before, and the card adds "The GM can override this from the character's sheet."
  - **The sheet's way in:** the rest dialog (R-0093) gains a GM-only **"Daily Preparation only (GM)"** button. It skips the rest and asks the gate, and so the override. Without it, the sun button never reached Daily Preparation after anything but a full rest.
- **Not changed:**
  - a full rest prepares, as before;
  - a short rest is refused, as before;
  - the sheet's flow for players;
  - the party Rest macro.
- **Files:**
  - `module/rest/daily-preparation-gate.mjs`, `module/uses-workflow.mjs`, `module/rest/rest-workflow.mjs`;
  - `tools/verify-fixes-3721-37.mjs`, `tools/mutate-fixes-3721-37.mjs`.
- **Testing:**
  - `verify-fixes-3721-37` 18 checks pass; `mutate-fixes-3721-37` catches all 16 mutations. `verify-chapter8-221-230` (154) and `mutate-chapter8-221-230` (102 caught) updated for the gate's new `active` field.
  - Battery at 93c6bc9: 261 of 261 harnesses pass, 0 failures.
  - Live in the Test world on 3.721.37 (10 December 2026, GM "Testing Dude", temporary character "ZZ Prep Gate Test"):
    1. 8 hours **Active** through the sheet's rest dialog: the rest stamped `activity: active`, and no "Perform Daily Preparation now?" prompt followed. The GM-only "Daily Preparation only (GM)" button showed in the dialog.
    2. "Daily Preparation only (GM)" after that rest: the override dialog asked "As GM, prepare anyway?" with the Active reason. **"Don't prepare"** posted the refusal card (no player line, since a GM pressed it) and left `prepared: false`.
    3. The same again with **"Prepare anyway (GM override)"**: Daily Preparation ran, the card opened "GM override: prepared without a full rest" with the reason, and `prepared` became true.
    4. **Player path**, simulated by masking `isGM` on this client for one call: no dialog, the refusal card ended "The GM can override this from ZZ Prep Gate Test's sheet.", not prepared.
    5. 8 hours **Sleeping**: Fatigue Recovery rolled (conviction passed), the summary card posted, "Perform Daily Preparation now?" was offered, and yes prepared (`activity: sleeping, prepared: true`).
  - The temporary actor and its 7 cards were removed. Chat stands at 3,242, 19 actors, 0 items, time 122, paused, no combat.
- **Delivered:** branch `fix/prep-gate-active` (from `main` 3ddd601). Merged to `main` with 3.721.38 and published inside the v3.721.38 release on 10 December 2026 (Graham: "merge push and publish"; ruled to publish the two together). No separate v3.721.37 release.

## R-0095 — consumables and ammunition stack (3.721.38)

- **Asked:** Graham, 10 December 2026: "Consumable item stacking – consumable items of the same type should have their quantities stack on the sheet" … "The above changes would need to be made to the party sheet as well."
- **Rulings (10 December 2026, as recommended):** consumables and ammunition stack; existing duplicate rows are left as they are; released as 3.721.38 on top of 3.721.37, published together.
- **Was:** both sheets used Foundry's own drop, and the picker created a new item every time, so every added elixir was its own row. Only party transfers merged into a stack (`findMergeTarget`, 3.708.1).
- **Now:**
  - New `module/item-stacking.mjs`: `findStackTarget` matches an incoming consumable or ammunition to a row that is the same item: name, type, every stored `system` field and every flag, with quantity, carry state (equipped, stowed, invested) and the picker's `addedFrom` flag set aside. Keys are compared in sorted order; documents by their stored data.
  - New `module/item-add-workflow.mjs`: `addOrStackItem` raises the stack's quantity by what arrives, or creates the item. `dropItemOntoActor` is Foundry's `ActorSheetV2#_onDropItem` (same-actor re-sort, `fromCompendium`/`toObject`, `keepId`) with the stacking, and the level question of R-0096.
  - The character sheet overrides `_onDropItem` with it. The party sheet's `_onDropItem` calls it after `planLootDrop`'s checks, which are unchanged. The party-loot drag guard (`dropActorSheetData`) still runs first.
  - The picker's Add and Buy stack too.
- **Not changed:** gear, weapons, armour and shields; party transfers (already merged); items created by spells, crafting, oils, thrown-weapon recovery and the magic item builder; existing duplicate rows.
- **Files:** `module/item-stacking.mjs` (new), `module/item-add-workflow.mjs` (new), `module/sheets/actor-sheet.mjs`, `module/sheets/party-sheet.mjs`, `module/picker-workflow.mjs`; `tools/verify-fixes-3721-38.mjs`, `tools/mutate-fixes-3721-38.mjs`.
- **Testing:** with R-0096, below.
- **Delivered:** branch `feat/stack-and-alch-level` (from `fix/prep-gate-active`). Merged to `main` and published as v3.721.38 on 10 December 2026 (Graham: "merge push and publish").

## R-0096 — an alchemical item is added at a level (3.721.38)

- **Asked:** Graham, 10 December 2026: "When adding an alchemical item, the sheet only allows me to add the base level one. This can be amended afterwards but that does allow the item to be bought at its actual cost. So, for example, a Health Elixir is a level 1 item and heals 1d6+2 HP. For every additional 2 levels of the elixir, the amount healed increases by 1d6+2." Also for the party sheet.
- **Ruling (10 December 2026, as recommended):** ask the level when the item is added, rather than a compendium entry per level; Buy charges that level's price.
- **Was:** the picker and drops added the base level at the base price. "Craft at Level" (3.249.0, 3.577.0) then raised the level, and the price field, without charging anything.
- **Now:**
  - New `module/alchemical-levels.mjs` holds the ladder Craft at Level showed: `asksLevelOnAdd` (a consumable with `alchemical.scaling`, the same items that carry the Craft at Level button: 18 in the pack), `alchemicalLevelChoices` (each level from base to 20 at the cost table's price with its effect, or Speed's plans), `currentAlchemicalChoice`, `alchemicalChoiceFor`, `alchemicalLevelUpdate`, `withAlchemicalLevel` (for data not yet created).
  - `chooseAlchemicalLevel` (alchemical-workflow) is Craft at Level's dialog, now shared. Craft at Level uses it and `alchemicalLevelUpdate`, so it is unchanged in what it offers and writes.
  - The picker asks before charging: Buy deducts the chosen level's price, and the item is made at that level. Cancelling adds and charges nothing.
  - A drop from a compendium or the Items sidebar onto a character or the party asks too (`dropItemOntoActor`). A drop from another actor keeps its level. Cancelling adds nothing. A drop charges nothing, as before.
  - **Only the levels that improve the item are listed** (Graham, 10 December 2026, on the first build's note that Health level 2 cost 50 gp to heal what level 1 does: "only list the levels that improve the item"). `improvingLevels` keeps the base level and each level whose effect differs from the level below. A bomb is compared on its damage, recurring damage, splash and bleed. The resulting lists: Health 1, 3, 5 … 19; the per-3 bombs 1, 4, 7 … 19 (Toxic Gas and Shard Bomb 2, 5 … 20); Antitoxin and Anti-Plague 1, 5, 9, 13, 17; Armourguard 4, 8 … 20; Blood-Block 2, 5 … 20; Soothe Syrup 1, 3, 5, 7, 9 (its ladder caps at 5 hours); Leaping Juice every level. Speed's plans are unchanged. Two levels are kept that the rule would drop: the level the item is already at, so Craft at Level opens on it; and every level of an item whose effect can't be read at any level.
- **Not changed:** Craft at Level on an item already owned still re-levels the whole row without charging (Graham, 10 December 2026: "The first one is fine"); the alchemical pack; items without a ladder.
- **Files:** `module/alchemical-levels.mjs` (new), `module/alchemical-workflow.mjs`, `module/item-add-workflow.mjs`, `module/picker-workflow.mjs`; harnesses as R-0095.
- **Testing (R-0095 and R-0096):**
  - `verify-fixes-3721-38` 47 checks pass, against the real alchemical pack; `mutate-fixes-3721-38` catches all 37 mutations (40 and 33 before the improving-levels ruling).
  - Battery at 2a6c414: 278 of 278 harnesses pass, 0 failures.
  - Live in the Test world on 3.721.38 (10 December 2026, GM "Testing Dude", temporary characters "ZZ Stack Test" and "ZZ Stack Test B"):
    1. Health dropped from the compendium onto the character sheet asked "Health — Add at Level", listing "Level 1 — 25 gp — heals 1d6+2", "Level 3 — 85 gp — heals 2d6+4", "Level 5 — 215 gp — heals 3d6+6"…; level 3 made a Health at level 3, 85 gp.
    2. A second level 3 Health stacked (×2); a level 1 Health got its own row.
    3. Cancel added nothing. Arrows (20) dropped twice stacked to 40. Silk Rope (gear) dropped twice kept two rows.
    4. The level 3 stack dragged from one character to another: no level question, and a second drag stacked it (2 + 2 = 4).
    5. The picker's Buy (alchemical slot): Health → "Health — Buy at Level" with a Buy button → level 3. It joined the dragged-in level 3 stack (×3, the picker's `addedFrom` set aside) and 85 gp was taken (500 gp became 4 mp, 1 pp, 5 gp = 415 gp).
    6. The party sheet, as GM: Acid asked "Acid — Add at Level" ("Level 4 — 130 gp — 2d4 acid, splash 2"); two at level 4 stacked (×2); Arrows (20) twice stacked to 40. The party's own Large Javelin and Dagger rows were untouched.
    7. Foundry's whole drop path (`_onDrop` with drag data, through the hooks): Acid asked its level; level 7 made it 525 gp.
    8. Craft at Level on the level 1 Health opened on level 1; level 5 wrote 215 gp and the card "Now heals 3d6+6".
  - The temporary actors, the 2 party rows added and the 1 card were removed. Chat stands at 3,242, 19 actors, 0 items, the party holds its 2 rows, time 122, paused, no combat.
  - **After the improving-levels ruling** (commit 22341d2):
    - Battery over the 67 harnesses that touch the alchemical code, the callers ratchet and the source-read check: 67 of 67 pass.
    - Live in Test, with `alchemical-levels.mjs` installed and reloaded, temporary character "ZZ Levels Test":
      - Health's dialog listed levels 1, 3, 5 … 19 only ("Level 1 — 25 gp — heals 1d6+2" … "Level 19 — 56875 gp — heals 10d6+20"); level 5 made Health at 215 gp.
      - Acid's listed 1, 4, 7 … 19 ("Level 4 — 130 gp — 2d4 acid, splash 2"); level 7 made Acid at 525 gp.
    - The actor was removed; the baseline stands as above.
- **Delivered:** with R-0095. Merged to `main` and published as v3.721.38 on 10 December 2026.

## R-0097 — a levelled alchemical item says its level in its name (3.721.39)

- **Asked:** Graham, 10 December 2026, on 3.721.38: "if an item is created at a higher level this needs to be represented in brackets in the item name so Health (3), Health (5) etc. Otherwise how does the player know which is which."
- **Rulings (10 December 2026, as recommended):** the base level keeps the plain name; items already made above their base level are renamed on Migrate World, but only where they still carry the compendium's own name.
- **Was:** the name never changed with the level. Two rows of "Health" could be level 1 and level 5, told apart only by opening them.
- **Now:**
  - `alchemical-levels.mjs`: `alchemicalLevelName` gives "Health" at the base and "Health (5)" above it. Speed's name carries its plan ("Speed (6: +10 ft, 1 minute)"), because two plans share levels 6, 10 and 14. `plainAlchemicalName` strips a bracket this system added (a number, optionally followed by ": …") and nothing else.
  - `withAlchemicalLevel` names the new item for its level, so the picker's Add/Buy and both sheets' drops make "Health (5)".
  - `alchemicalLevelUpdate(choice, item)` writes the name too. Craft at Level passes the item, so re-crafting replaces the bracket, and crafting back to the base takes it off.
  - Migration: `TRG_SCHEMA_VERSION` 3.721.39. The pass `migrateLevelledNames` covers world items, actors and unlinked tokens. `levelledNameFor` renames an item only if it has a ladder, sits above its base level, and its name is one the alchemical pack uses. A GM card lists every rename.
- **Not changed:** stacking (the name is part of the match, so Health (5) stacks with Health (5)); the pack.
- **Files:** `module/alchemical-levels.mjs`, `module/alchemical-workflow.mjs`, `module/migration.mjs`; `tools/verify-fixes-3721-39.mjs`, `tools/mutate-fixes-3721-39.mjs`; schema anchors in six harnesses.
- **Testing (R-0097, R-0098, R-0099):**
  - `verify-fixes-3721-39` 33 checks pass, against the real alchemical pack; `mutate-fixes-3721-39` catches all 25 mutations.
  - Battery at 3a99254: 320 harnesses. 316 passed first time. The other 4 (`verify-fixes-3721-8`, `verify-metamagic-targets` and their mutation pairs) pinned the schema to a list of versions without 3.721.39; both lists now admit it (ec2db5a), and all 4 pass.
  - Live in the Test world, 10 December 2026, GM "Testing Dude":
    1. **Before installing**, on 3.721.38: a temporary character "ZZ Names Test" was given a Health dropped at level 5 (named "Health") and a hand-named copy, "Brother Aldo's Tonic", at level 5.
    2. **Installed 3.721.39 and restarted.** "TRG Prime World Migration" asked to migrate from 3.721.35 to 3.721.39. Migrate World renamed "Health" → **"Health (5)"** and left "Brother Aldo's Tonic" as it was. It also found an existing Test character's levelled item: Valmorius 4's level-7 Health → **"Health (7)"** (its level-1 Health left plain). The GM card "Levelled alchemical items renamed" listed both renames. The world schema is now 3.721.39.
    3. **Use buttons**, read from the rendered sheet:
       - Health (5) and the tonic: "Drink it — heals 3d6+6", with the line "Drink: heals 3d6+6".
       - Leaping Juice: "Drink it — +2 status, for 1 minute".
       - Winterbite (herb): "Use it — +2 item, for 1 hour".
       - Silversheen (oil) and Arsenic (poison): "Apply it".
       - Acid (bomb): Throw and Craft at Level only, no Use button.
    4. **Drinking from the button:** a copy of Valmorius 4 ("ZZ Drink Test") was given a Health dropped at level 5, which arrived named "Health (5)". At 2 of 30 HP its Drink button posted "uses Health (5) (level 5)… healed 15 HP (3d6+6)", took 1 AP, brought HP to 17 and used up the dose.
    5. **Craft at Level:** the tonic at level 7 became "Brother Aldo's Tonic (7)", 525 gp. Leaping Juice at 4 became "Leaping Juice (4)", and back at 1, "Leaping Juice".
    6. **Refresh:** `planItemRefresh` on "Brother Aldo's Tonic (7)" against the compendium's Health proposed no change to its level or price.
  - The two temporary actors and 5 cards were removed. The migration's card was kept, as 3.721.35's was. Chat stands at 3,243; 19 actors, 0 items, the party's 2 rows, time 122, paused, no combat. Valmorius 4's level-7 Health keeps its new name, the migration's own work.
- **Delivered:** branch `fix/alch-level-names-use` (from `main` 1c866bc). Merged to `main` and published as v3.721.39 on 10 December 2026 (Graham: "merge push and publish").

## R-0098 — Refresh from Compendium keeps a levelled alchemical item's level and price (3.721.39)

- **Found:** while answering R-0097, 10 December 2026. Graham ruled to fix it: "Yes, keep level and price".
- **Was:** `planItemRefresh` copies the compendium's `itemLevel` and `price` onto every non-customisable item. A Health made at level 5 (via Craft at Level since 3.249.0, or added at a level since 3.721.38) would be put back to level 1 and 25 gp by a GM's refresh.
- **Now:** `refreshKeepsField(item, source, path)` (alchemical-levels.mjs) is true for `itemLevel` and `price` on a laddered alchemical item whose level differs from the compendium's. The refresh skips those two fields and refreshes everything else as before. The name is never refreshed, so the bracket survives.
- **Files:** `module/alchemical-levels.mjs`, `module/compendium-refresh.mjs`.
- **Testing / Delivered:** with R-0097.

## R-0099 — elixirs, herbs, oils and poisons get a Use button (3.721.39)

- **Asked:** Graham, 10 December 2026: "there is no button to use a Health elixir and this may affect others."
- **Was:** the sheet's consumable rows set `canUseConsumable` only inside `if (!alchemical)`. No alchemical item ever had the button, yet `useConsumable` has drunk an elixir and used a herb (`useAlchemical`, 3.577.0), applied a poison (`usePoison`) and applied an oil (`useOil`, both 3.578.0). It has been so since at least the 3.633.1 import; no harness covered it.
- **Now:** an alchemical item that is not a bomb gets the button. Its verb comes from the chapter section (`alchemicalUseVerb`): **Drink** for an Elixir, **Apply** for an Oil or Poison, **Use** for anything else (a Herb). The tooltip (`consumableTip`, new in the template) and the line under the name say what it does at its level (`alchemicalLevelSummary`), e.g. "Drink: heals 3d6+6". A bomb keeps only its Throw button.
- **Files:** `module/sheets/actor-sheet.mjs`, `templates/actor/actor-sheet.hbs`.
- **Testing / Delivered:** with R-0097.

## R-0100 — the Skills tab in two columns, details on demand (3.721.40)

- **Asked:** Graham, 10 December 2026: "At the moment they display a lot of information that is rarely needed to be looked at during play. I would like the skills table to display only the following headings all of the time: Skill, Ranks, Class, Total. The other information for each skill should be available to edit if a button next to the skill name is pressed. Also, at the moment the skills are displayed in one column. I would like this to be two evenly split columns."
- **Rulings (10 December 2026, as recommended or chosen):** the details open under the row (rather than a pop-up); the columns fill down then across; the Specialist Skills table is left as it is (Graham's choice).
- **Was:** one table of eleven columns: Skill, Attribute, Ranks, Class, Racial, Item, Status, Other, Total, DC, delete. It had a 1078 px minimum width, so it scrolled sideways on a narrower sheet.
- **Now:**
  - New `module/sheets/skill-columns.mjs` (pure): `skillColumns` splits the alphabetical rows into two halves, the left taking any odd one. `withOpenDetails` marks the rows whose details are open.
  - **Template:** one table per column, headed Skill, Ranks, Class, Total.
    - Each row is the roll button (d20 and name), a sliders button (`toggleSkillDetails`), Ranks, the Class tick (unchanged, with its value and any flat class bonus), and Total (with its breakdown tooltip).
    - Under it, `.skill-details` holds Attribute, Racial, Item, Status, Other and DC, plus the name field and delete button for a skill added by hand.
    - The details are always rendered and hidden with `hidden`, so the sheet's form still carries every field. Sheet-wide values inside the nested lists come from `@root`.
  - **Sheet:** the open keys are kept in `#openSkillDetails` on the sheet instance, so a save (which re-renders) leaves an open panel open. `toggleSkillDetails` shows or hides the panel in place, with no render. `skillCreate` opens the new skill's details, because a custom skill's name is now edited there.
  - **Styles:** `.skills-columns` is always two equal columns. The row is four tracks (name, 42, 60, 42 px). The 1078 px minimum width is gone. The details panel is a wrapped row of small labelled fields.
- **Not changed:** the Specialist Skills table; what is stored; rolling; the skill budget and over-level warnings; the party sheet's skills tab.
- **Files:** `module/sheets/skill-columns.mjs` (new), `module/sheets/actor-sheet.mjs`, `templates/actor/actor-sheet.hbs`, `styles/trg-prime.css`; `tools/verify-fixes-3721-40.mjs`, `tools/mutate-fixes-3721-40.mjs`.
- **Testing:**
  - `verify-fixes-3721-40` 29 checks pass; `mutate-fixes-3721-40` catches all 23 mutations.
  - Battery at 25b61d3: 241 of 241 harnesses pass, 0 failures.
  - Live in the Test world, 10 December 2026, GM "Testing Dude". Seen in screenshots:
    - Valmorius 4's Skills tab showed two side-by-side tables headed Skill, Ranks, Class, Total: Acrobatics to Medicine (13) and Meditation to Thievery (13).
    - The sliders button on Acrobatics opened Attribute (Dexterity), Racial, Item, Status, Other and DC 10 under the row.
  - On a temporary character, "ZZ Skills Test":
    1. Athletics' ranks were set to 1 with its details closed. Its Racial +2, set beforehand, survived, and the total went 2 → 3. The hidden fields are submitted unchanged.
    2. Arcana's Item bonus was set to 3 in its open panel. The total became 3, and the panel was still open after the re-render. Closing hid it.
    3. Arcana's attribute was changed to Wisdom in the panel.
    4. Add Skill made "New Skill" with its details already open, showing a name field and a delete button. Renaming it to "Sailing" changed the row's name. Clicking the name opened "Sailing Check". Delete asked "Delete Sailing" and removed it. 27 skills split 14 and 13.
    5. At sheet widths of 1024, 720, 600 and 520 px the two columns stayed side by side. Only on a very narrow sheet (about 450 px) are names shortened.
    6. A class skill showing both its tick value and a flat class bonus ("+2 +1") fits the Class column.
  - The temporary actor was removed. 3.721.40 was then installed whole and Test restarted on it: no migration prompt, two columns on Valmorius 4. Chat stands at 3,243.
- **Delivered:** branch `feat/skills-two-columns` (from `main` fd00d0f), merged to `main` (4a14c49) on 10 December 2026 (Graham: "merge push and publish"). The v3.721.40 release failed: GitHub returned HTTP 500 to the workflow's `gh release create`, leaving an empty draft v3.721.40 that this session may not delete, and a re-run then skipped as "already exists". **Published as v3.721.41** on 11 December 2026 at Graham's request ("Can you push it with a new version number"): the same code, with only the version raised.

## R-0101 — a fall can be halved, before the flat reductions (3.721.42)

- **Asked for by:** Dreams & Shadows Block 1, seam E1. Graham's ruling Q2 (11 December 2026): "Yes", meaning halve first, then take flat reductions off.
- **Was:** `rollFalling` took only the declared flat `fallReduction` feet off what the table entered.
- **Now:**
  - `declaredFallHalving(carriers, hasCondition)` reads `fallHalving: { label, unless? }` rows. A row is skipped when the actor has any condition its `unless` lists.
  - `fallDistanceTreated(entered, { halves, feet })` halves (rounded down), then subtracts, never below 0.
  - `rollFalling` uses both and names the halving on the card.
- **Files:** `module/focus-declarations.mjs`, `module/combat/falling-workflow.mjs`, `tools/verify-focus-declarations.mjs`.
- **Testing:** `verify-focus-declarations` 58 checks pass; the full battery on the branch (see release notes).
- **Delivered:** branch `fix/fall-halving-declaration` from `main` dcb3b33. Not merged; nothing pushed.

## R-0102 — the recipient of Aid can declare a boost (3.721.42)

- **Asked for by:** Dreams & Shadows Block 1, seam E3: the Fruga heritage's +1 to a successful Aid's bonus received, which does not stack.
- **Was:** only the aider's `aidBoost` could raise a grant. One grant was handed to every recipient.
- **Now:**
  - `aidReceivedBoost(effects)` reads `aidReceivedBoost: { label, value }`; the largest wins.
  - `grantForRecipient(grant, { degree, boost })` raises a Success-or-better positive grant by it.
  - `rollAidAnother` hands each recipient (the first, and Innate Teamwork's extras) its own grant.
- **Files:** `module/skill-aid.mjs`, `module/skills.mjs`, `tools/verify-feat-hooks-3625.mjs`.
- **Testing:** `verify-feat-hooks-3625` 22 checks pass; the full battery on the branch.
- **Delivered:** with R-0101.
- **Corrected after the live test (11 Dec, still 3.721.42, unpublished):**
  - The card printed the shared grant ("+4 circumstance waiting for the Fruga") while the Fruga held +5. `aidDeliveryLine(grant, delivered)` (pure) now names a recipient's own value and why: "+4 circumstance waiting for X (+5: +1 Fruga)". Seen live.
  - Harness files written for the code before 3.721.42, which the battery had not yet reached, re-anchored: `verify-skill-aid` D1/D8/D9, `mutate-skill-aid`, `mutate-feat-hooks-3625` (an anchor now matching twice; two new mutations), `mutate-focus-declarations` (two anchors moved into `fallDistanceTreated` and the new card line; one new mutation).
  - `verify-feat-hooks-3625` 25 checks (E6–E8 new); `verify-skill-aid` 61; `mutate-skill-aid` 17/17; `mutate-feat-hooks-3625` 8/8; `mutate-focus-declarations` 50/50.
- **Live (11 Dec, Test world):** a Corveth fell 40 feet "treated as 20: Winged Descent (half)"; a Felinaris 25 as 12; an Immobilised Corveth the full 40. A Heroic Aid gave a Fruga +5, "+4 … +1 Fruga".

## R-0103 — a sheet drop applies the item's grants (3.721.42)

- **Found by:** the Dreams & Shadows live test, 11 December 2026 (core finding F1). Approved by Graham the same day ("Fix in the core").
- **Was:** a race, heritage, class or feat dropped on a sheet from a compendium (or the sidebar) applied none of its grants until Apply Grants was pressed. Seen with the core's own Halfling as well as every Dreams & Shadows race.
- **Why:** Foundry V14's sheet drop passes `keepId: true` for any item the actor does not already hold, and the core's `dropItemOntoActor` (3.721.38) does as Foundry does. `grant-autorun.mjs` stood down on `keepId`, reading it as a compendium import. Deep Focus's top-up (`focus-extra-workflow.mjs`) did the same.
- **Now:**
  - `module/creation-origin.mjs` (new, pure): `SHEET_DROP` and `isImportOrCopy(options)`, true only for `keepId` without the sheet-drop mark.
  - `dropItemOntoActor` passes `{ keepId, trgPrimeSheetDrop: true }`.
  - The grant pass and Deep Focus's top-up stand down only for an import or a copy.
- **Files:** `module/creation-origin.mjs`, `module/item-add-workflow.mjs`, `module/grant-autorun.mjs`, `module/focus-extra-workflow.mjs`; `tools/verify-fixes-3721-42.mjs` (new), `tools/mutate-fixes-3721-42.mjs` (new), `tools/verify-block3-core.mjs` H6 re-pinned.
- **Testing:** `verify-fixes-3721-42` 11 checks; `verify-block3-core` 60; `verify-fixes-3721-38` 47 (W6 re-pinned).
- **Live (Test world, 11 Dec):** the core Halfling dropped on a blank sheet arrived with Extremely Nimble, Foolhardy, Sure Shot and Halfling Lore; a Dreams & Shadows Goblin then Gharvok with Darkvision, Nimble Escape, Goblin Lore and Goblin Defiance. A copy of the whole actor arrived with no duplicates.
- **Delivered:** in 3.721.42, before publication.

## R-0104 — Empower Spell and Intensified Spell as ruled (3.721.43)

- **Found by:** checking Graham's explanation of Base Damage (Eldritch Arts Block 12's Q12-6, 11 December 2026) against the core. Approved the same day: "Fix empower and option b is correct for Intensified. Also, 1 die per 4 PP should also be added as Empower."
- **Was:**
  - Empower Spell was offered once, on every spell with a base damage, including those with a damage warp.
  - Intensified Spell was offered once. It added one die to the whole damage roll and none to a critical.
- **Ruled:**
  - **Empower:** one base die per +1 PP, only on a spell with no damage warping option.
  - **Intensified:** one base die per +4 PP, bought as Empower is. The critical multiplies the grown base (option b: Fireball 2d6, 4d6, 6d6).
  - Each Empower die is the grown base; Intensified alone leaves the printed roll unchanged. Confirmed by Graham after the live test on 12 December 2026: "You have it right" (Fireball Intensified ×1 + Empower ×2: 10d6, minor critical +2d6, serious +4d6).
- **Now:**
  - Both options can be bought up to 20 times; the PP cap is the real limit.
  - `hasDamageWarp` gates Empower.
  - Intensified counts `baseDiceBonus`. The cast's criticals read `criticalBase(spell.system, warpMods)`.
  - Empower adds the grown base once per purchase.
- **Files:**
  - `module/magic/metamagic.mjs`, `module/magic/cast-workflow.mjs`.
  - `tools/verify-fixes-3721-43.mjs` and `tools/mutate-fixes-3721-43.mjs` (new).
  - Re-pinned: `verify-chapter9-241-250` (P3, R11), `verify-basic-save` (E1), `verify-spell-metamagic-rulings` (R4i, label), `mutate-chapter9-241-250`, `mutate-basic-save`.
- **Testing:** see the release notes.
- **Live:** tested 12 December 2026 in the Test world (Fireball, each d6 fixed at 3): Empower ×2 rolled 8d6 = 24; Intensified ×1 with Empower ×2 rolled 10d6 = 30, a minor critical 36 and a serious 42. Graham: "You have it right".
- **Delivered:** published as v3.721.43 on 12 December 2026.

## R-0105 — The sheet's to-do of 12 December 2026 (3.721.44)

- **Found by:** Graham's "Foundry To Do" list (12 December 2026), and the Basic Actions audit it asked for.
- **1. "Attack & Defence Table – modifiers applied from various options such as Full Defence from Core and Defensive Stance from Echoes of Steel do not show their modifier here (just add to the total)."**
  - **Was:** the table's columns are the sheet's own typed inputs. An effect's bonus joins the bonus pool and reaches only the total.
  - **Now:** under each row, a line "from effects" puts every effect's bonus under the column of its type (Class, Item, Status, Circ.), and any other type (dodge, untyped, racial…) under Other, naming each source and type on hover. A bonus the stacking rules set aside is shown struck through, "not counted". The totals carry the breakdown as a tooltip. Bonuses added only when an attack is rolled, such as Offensive Stance, are named under the table.
- **2. "I need an option on here to hide certain actions."**
  - **Now:** **Choose actions** on the Basic Actions heading. Each action becomes a show/hide toggle; the choice is the character's own flag (`flags.trg-prime.hiddenActions`). A hidden action still works wherever else it is offered.
- **3 and 4. "Defensive Stance and Offensive Stance … have no way of being turned off." "Can other Stances be ended in any way?"**
  - **Cause:** every stance's effect also carries `featSource`, which filed it under the collapsed **Permanent** effects, with a "may not come back" warning on its bin. The card said "delete the effect".
  - **Now:** a stance is filed as **Temporary**, deletable without the warning, and the Actions tab shows **Current Stance** with a **Leave** button for each stance that is up. Leaving costs no AP. This covers every stance: the core's feat stances, Shadow Stance, and every module stance (Inner Tempest, Echoes of Steel, Eldritch Arts), since all are entered through `enterFeatStance`.
- **5. "Basic Actions from the core rulebook – do they all work?"** All 32 were run live in combat (see the release notes for the table). One defect fixed here:
  - **Double Slice spent its 3 AP before checking for two weapons**, so a character with one weapon lost the AP to a warning. The requirement is now checked first.
  - **Graham's rulings (12 December 2026):** "Fix shield bash, coup de grace, trip damage. Please enforce requirement lines for aim, crawl, Grapple/Trip/Disarm & escape. Leave the push on shove as manual."
    - Shield Bash's damage is applied through the target's DR and defences (`action-damage.mjs`).
    - Coup de Grace refuses a target that is not helpless (reading: Unconscious, Paralyzed, Petrified or Dying), and is the chosen weapon's own Strike with its d20 preset to an unmodified 20; the save follows that Strike's outcome. The GM's two prompts are gone.
    - A Critical Trip rolls and applies a Tiny Unarmed attack (reading: 1d2 subdual, the Unarmed Strike stepped to Tiny).
    - Aim, Crawl, Grapple, Trip, Disarm and Escape refuse, before the AP, when their Requirements line is not met (`action-requirements.mjs`).
- **Files:** `module/sheets/combat-matrix-view.mjs` (new), `module/sheets/hidden-actions.mjs` (new), `module/combat/action-requirements.mjs` (new), `module/combat/action-damage.mjs` (new), `module/combat/trip-fall.mjs` (new), `module/combat/coup-de-grace.mjs`, `module/combat/charge-workflow.mjs`, `module/sheets/actor-sheet.mjs`, `templates/actor/actor-sheet.hbs`, `styles/trg-prime.css`, `module/effect-grouping.mjs`, `module/feats-workflow.mjs` (the stance card's wording), `module/combat/action-workflow.mjs` (Double Slice), `tools/verify-fixes-3721-44.mjs`, `tools/mutate-fixes-3721-44.mjs`.
- **Delivered:** published as v3.721.44 on 12 December 2026.

## R-0106 — The Choose actions button, and firearm actions hidden by default (3.721.45)

- **Found by:** Graham, 12 December 2026, on 3.721.44's Actions tab: "The Choose Actions button is hardly visible and pushed too far to the right of the sheet, can you please fix this. Also, any basic action that involves firearms should be hidden by default and only show if the character selects it to."
- **The button:**
  - **Cause:** a card heading's bare button is styled as the 28 px round icon button (`.card-heading > button`), so "Choose actions" was squeezed into a circle at the heading's edge.
  - **Fix:** it sits in a `button-group compact`, as every other heading's text buttons do.
- **Hidden by default:**
  - `registerBasicActions` accepts `hiddenByDefault: true`. Such an action is off the Actions tab until the character shows it with Choose actions.
  - The choice is kept in `flags["trg-prime"].shownActions`, apart from `hiddenActions`, so a default is never mistaken for a player's choice.
  - Echoes of Steel 0.21.2 marks Clear Jam, Cycle the Action, Scatter Shot and Firearm Repaired. Change Damage Type (Adaptive) is for Adaptive weapons, not firearms, and stays shown.
- **Files:** `templates/actor/actor-sheet.hbs`, `module/sheets/hidden-actions.mjs`, `module/sheets/actor-sheet.mjs`, `TRG_CORE_API_REFERENCE.md`, `tools/verify-fixes-3721-45.mjs`, `tools/mutate-fixes-3721-45.mjs`; `verify-fixes-3721-44` H7 re-pinned.
- **Delivered:** in 3.721.45, published 12 December 2026 (`main` 789c36b0).

## R-0107 — The Dreamscape seams for Dreams & Shadows Block 2a (3.721.46)

- **Asked by:** Dreams & Shadows Block 2a (Chapter 7, Dreamscapes). Graham's rulings of 12 December 2026: the dream form is a **linked** token of the character with Dream HP (seams D1 and D2); Dream Defeat or Nightmare Backlash denies that night's rest (Q6); a dream form may not use consumables, charged items or limited-use activations (Q7); the Dream actions show only in a Dreamscape.
- **What the core lacked:**
  - A dream form and its sleeping body are one linked actor, and the damage primitive took an actor, not a token. Nothing could tell a blow to the dream form from a blow to the body.
  - The damage share (`registerDamageShare`) runs after temporary HP, so a dream blow would have spent the body's temporary HP. Chapter 7 gives the dream form its own copy.
  - Healing had no module register; a Death critical always zeroed the body and rolled the save.
- **Added:**
  - `registerDamageRoute(key, { claims, damage, heal, death })` (`module/combat/damage-routes.mjs`). The core asks it after a declared reduction and before temporary HP; in `healActor` and Medicine's healing; and for a Death or Fatal critical before the target is zeroed. A claimed blow skips everything below it (temporary HP, Sacrificing Shield, shares, Dying, Massive Damage, the regeneration record).
  - The token hit (`hitTokenUuid`): the targeted token, else the creature's token on the viewed scene. Worked out on the applying client and carried across the damage, heal and Medicine relays.
  - `registerItemUseRefusal(key, refuse)`: asked by `useConsumable`, `activateItem` (charged and wondrous items) and `useGoodsItem` before anything is spent.
  - `shownWhen(actor)` on registered basic and skill actions: the Actions tab and the skill chooser leave an action off while it answers false.
  - The rest reads an effect with `flags["trg-prime"].restDenied` (the reason): no hours give benefit, the card says why, and the effect is spent. The table's clock still moves.
- **Files:** `module/combat/damage-routes.mjs` (new), `module/combat/dying-workflow.mjs`, `module/combat/target-relay.mjs`, `module/combat/target-relay-workflow.mjs`, `module/magic/spell-effects.mjs`, `module/dice/check-card-interactions.mjs`, `module/combat/attack-workflow.mjs`, `module/module-api.mjs`, `module/module-api-workflow.mjs`, `module/consumable-use-workflow.mjs`, `module/magic-items-workflow.mjs`, `module/goods-workflow.mjs`, `module/sheets/hidden-actions.mjs`, `module/sheets/actor-sheet.mjs`, `module/rest/rest-workflow.mjs`, `TRG_CORE_API_REFERENCE.md`; `tools/verify-fixes-3721-46.mjs`, `tools/mutate-fixes-3721-46.mjs`. Re-pinned: `verify-block3-core` F1 (the damage hook now also carries `tokenUuid` and `routed`), `verify-block34` J13, `verify-sacrificing-shield` L3, `verify-target-permission` H4 and H5, `verify-unliving-mechanisms` A12, `verify-fixes-3721-5` D1.
- **Live test (12 December 2026, Test world, GM and PC Tester):** damage and healing to a dream token reach Dream HP only, before temporary HP; the body's blows and temporary HP are untouched; the token crosses the relay from a player's client; a Death critical becomes Dream Defeat; a consumable is refused; the rest denial spends and says why; the Dream actions show only in a Dreamscape. Found and fixed in this release: the damage hook did not say which token was hit, so a struck projecting body could not be told apart reliably.
- **Delivered:** in 3.721.46, published 12 December 2026.

## R-0108 — Registered check modifiers, seam E1 (3.721.47)

- **Asked by:** Dreams & Shadows Block 2b, The Quiet Room: "Creatures within the Quiet Room suffer a -2-circumstance penalty to Concentrate and Mental actions." Graham's Q2, 12 December 2026: "Yes build it".
- **What the core lacked:** no way for a module to add a modifier to a check from what only it knows (where the roller stands). And a spell's casting check carried none of the spell's traits.
- **Added:** `registerCheckModifier(key, fn)` (`module/dice/module-check-modifiers.mjs`). Every check asks it in `evaluate()`, before the dice and before the outcome reads the modifiers; never for a flat check or one using another check's whole result. Each result is marked with its key, so a reroll replaces it. `fn` receives `{ actor, type, subject, traits, label }`, where `traits` are the check's new `actionTraits`: the roller's own action's (a skill action's, already set; the spell's on every casting check), never what provoked a save. `traits` itself is unchanged, so no trait-scoped conditional moves.
- **Files:** `module/dice/module-check-modifiers.mjs` (new), `module/dice/check.mjs`, `module/magic/cast-workflow.mjs`, `module/module-api.mjs`, `module/module-api-workflow.mjs`, `TRG_CORE_API_REFERENCE.md`; `tools/verify-fixes-3721-47.mjs`, `tools/mutate-fixes-3721-47.mjs`.
- **Live test (12 December 2026, Test world, GM and PC Tester):** the Quiet Room's −2 reached a skill action's check (Find the Seam), a Mental spell attack and a player's own roll; it never reached a save against a Mental effect, a Manipulate check, or a creature outside its area. Nothing in the core needed changing.
- **Delivered:** in 3.721.47, published 12 December 2026.

## R-0109 — The Explorer's and the Vexblade's seams, D5, E2 and E3 (3.721.48)

- **Asked by:** Dreams & Shadows Block 3 (docs/blocks/BLOCK3_AUDIT.md in that module). Graham's rulings, 12 December 2026: Q1 "Yes" (build D5), Q2 "Stride only".
- **What the core lacked:** (D5) a surprise-round AP declaration that ADDS to the round's AP and may not buy an Attack — `surpriseRoundAP` only lets a surprised creature act. (E2) a module release path for anything but a scroll. (E3) no way to declare "Flat-Footed after a Stride", no flat (non-dice) damage rider, no rider limited to a Flat-Footed target, and the Strike hook did not say whether the target was Flat-Footed.
- **Added:** `flags.trg-prime.surpriseRoundBonusAP` (`combat/surprise.mjs`: `declaredSurpriseBonusAP`, `withSurpriseBonusAP`; granted in `documents/combat.mjs` as a restricted entry after the round's cap). The restricted kind `nonattack` (`combat/restricted-ap.mjs`). `registerItemReleasePath` (`module-api.mjs`; asked in `charged-items-workflow.mjs` for every kind, with `actor` and `chargedKind`). `strideFeetThisTurn` (`combat/movement*.mjs`). `flags.trg-prime.flatFootedAfterStride` (`combat/strike-options.mjs`; asked in `combat/attack-workflow.mjs`, marker `strideFlatFootedUsed`). `strikeDamageRider` with `flat` / `flatFrom`, `precision`, `targetFlatFooted` (`combat/damage-riders.mjs`). `targetFlatFooted` on `trgPrimeStrikeResolved`.
- **Found live, 13 December 2026:** a surprised Explorer with only Danger Sense's point threw a Dagger, and the Strike spent the point. A Strike has never had an AP gate (`rollWeaponAttack` goes straight to `spendActionPoints`, the backstop). Fixed narrowly: `barredByRestriction` (`restricted-ap.mjs`) and `ensureStrikeAP` (`action-points-workflow.mjs`) ask the standard gate only when restricted points that cannot buy a Strike are all the pool holds. **Not changed, for Graham:** a Strike with an empty pool is still never refused.
- **Known limit, stated:** `nonattack` reads the Attack trait from the traits a spend passes. Strikes are known by name; basic and skill actions pass their traits. No core spell carries the Attack trait, so a spell is never barred.
- **Files:** `module/combat/restricted-ap.mjs`, `surprise.mjs`, `movement.mjs`, `movement-workflow.mjs`, `strike-options.mjs`, `damage-riders.mjs`, `attack-workflow.mjs`, `module/documents/combat.mjs`, `module/charged-items-workflow.mjs`, `module/module-api.mjs`, `module/module-api-workflow.mjs`, `TRG_CORE_API_REFERENCE.md`; `tools/verify-fixes-3721-48.mjs`, `tools/mutate-fixes-3721-48.mjs`; re-pins in `verify-chapter6-gear-181-190` I2, `verify-fixes-3721-20` A6, `verify-damage-riders` C1/C3/C4, `verify-ea-block1-core` C6 and three mutation anchors.
- **Live test, 13 December 2026** (Test world, restored exactly afterwards): Danger Sense surprised (1 AP, Strike refused, Hide paid) and unsurprised (3 AP, gone in round 2); Mobile Strike's row on the card and its once-a-turn marker; Veiled Strike's +5 precision once per round; Artifact Expert's Linguistics path on a wand. Re-pinned `verify-session-decisions-1015` D2b for the Strike's gate.
- **Delivered:** in 3.721.48, published 13 December 2026 (`main` 63aa1ae9; Graham: "merge and publish please").

