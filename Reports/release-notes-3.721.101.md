# TRG Prime 3.721.101 — a weapon group as a defence, "mundane" as an Immunity and a Weakness, complete critical immunity, and "cannot be Flat-Footed" (R-0170, R-0171, R-0172)

27 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95.

## R-0170

TRG Prime Codex 3.17, Chapter 10, Creature-Specific Cost Anchors, prints five scopes of Resistance, Immunity and Weakness. The Codex module's Creature Builder could offer four, because the core applied nothing for "One weapon group". Graham, 27 December 2026, asked for the core to apply it ("Yes please").

- **New:** a weapon group written on any of a creature's three defence lines is read (`defenceWeaponGroup` in `module/defences.mjs`: the group's name, its plural, or with "weapons") and applied in `resolveDamagePacket` to a Strike whose weapon is of that group. Resistance halves, Immunity prevents, Weakness adds half. A weapon of two groups ("Hammer/Pick") is of each. A material that overcomes the creature's Resistance ("mundane (silver)") overcomes a weapon-group Resistance as well. A feat that ignores Resistance in melee ignores it too.
- **Found on the way and fixed:** "mundane" was applied as a Resistance only. On the Immunities line it resolved and did nothing (only the word "non-magical" was read); on the Weaknesses line "mundane" and "magic" resolved and were dropped. Chapter 10 has one scope, "All mundane attacks", for all three, so the word now means the same on each line.
- **Not changed:** damage that is not a weapon's carries no weapon group, so a weapon-group defence never fires on a spell, Bleeding, Recurring Damage or the Apply Damage dialog. Resistance to "mundane" is as it was.
- **Published creatures:** none of the 294 creatures of Fiends & Fables Prime 0.50.6 has a weapon group on any line, or "mundane" or "magic" on its Immunities or Weaknesses line, so none changes (scanned with the new reader).
- **Live:** Foundry v14 build 367, world "Test", 27 December 2026, as Testing Dude (GM), with the changed files of this release over the installed 3.721.100 (Foundry went on reporting 3.721.100, having read the manifest before the files were copied). A creature built in the Codex module's Creature Builder with "sword, fire, cold" on its Resistances line and "hammer" on its Weaknesses line, natural armour 2, struck by a second creature: Short Sword, "6 Slashing → DR 2 → 4 → resistance to sword weapons halves → 2 = 2 taken"; Warhammer, "6 Bludgeoning → DR 1 → 5 → weakness to hammer weapons +50% → 7 = 7 taken"; Zokarrin (Axe group, slashing), "11 Slashing → DR 2 → 9 = 9 taken", no resistance. With "mundane" put on its Immunities line through the builder: Zokarrin, "9 Slashing → immune to non-magical attack forms — no damage = 0 taken". The test actors, tokens and cards were deleted afterwards and the released 3.721.100 files were put back on the machine. What this first pass left untested is in the second pass below.
- **To know:** the Codex module (0.23.0, not published) offers "One weapon group", and an Immunity or Weakness to all mundane attacks, only when the running core applies them.

## R-0171 — complete immunity to critical results

Codex 3.17, Chapter 10, prices "Complete immunity to critical results, including critical damage" (+12) above "Immunity to critical injuries and critical effects" (+8). The core had only the second (Graham's ruling of 10 September 2026: the bonus dice land, the injury is ignored). Graham, 27 December 2026, on the Codex builder's defences: "everything needs to work".

- **New:** the words "critical damage", "critical results" and "all critical results" on the Immunities line are the token `critical-damage` (`IMMUNITY_TOKENS.criticalDamage`), which also carries the narrower "critical". `attackOutcome` takes `criticalNone` and then returns no critical for a hit. Asked by the Strike, a spell attack, a Spiritual Weapon and a bomb (`immuneToCriticalResults`).
- On a Strike, a rule that raises a hit a step is not applied to such a target, and the card reads "immune to critical results — a hit is an ordinary hit: no bonus damage dice and no critical injury".
- **Not changed:** "critical", "critical hits", "critical injuries" and "criticals" are the narrower immunity, as before. A critical failure on a save and an affliction's critical are not attack criticals and are read as they were.

## R-0172 — a creature that cannot be Flat-Footed

Codex 3.17, Chapter 10: "Cannot be Flanked and cannot be Flat-Footed, bundled" (+5). The flanking half existed (a creature type's flag, or an ability's `cannotBeFlanked`). The other half was an immunity to the Flat-Footed condition, which only stopped the condition being laid.

- **Fixed:** on a Strike against a target immune to the Flat-Footed condition, a hidden, invisible or undetected attacker no longer gains the target's Dexterity and dodge as a bonus; Surprise Attack does not apply; a feat or effect that treats its target as Flat-Footed does not; and Sneak Attack, Ambush dice and every other rider that asks "was the target Flat-Footed" are told no.
- **Not changed:** a Gamesmaster who forces the condition onto an immune creature has it. Being hidden still gives the attacker everything else it gives (the miss chance it avoids, ambush "undetected" wording).
- **Who gains:** the Ooze type and anything with "flat-footed" on its Immunities line.

## Live, second pass (R-0170 to R-0172)

Foundry v14 build 367, world "Test", 27 December 2026, as Testing Dude (GM), the eleven changed files over the installed 3.721.100. A creature with "axe, critical damage, flat-footed" on its Immunities line and "mundane" on its Weaknesses line, beside a plain one:

- Zokarrin (Axe group): "8 Slashing → immune to axe weapons — no damage = 0 taken". Short Sword, not magical: "6 Slashing → weakness to mundane sources +50% → 9 = 9 taken".
- A Bite at Attack Value 7: an ordinary hit, 1d8 + 1, no injury, and the card says why. The same Bite at Attack Value 5 on the plain creature: a Minor critical, 2d8 + 1 and an injury roll.
- The attacker Hidden: "+1, is flat-footed to you (Hidden)" against the plain creature, nothing against the guarded one.
- NOT tested live: complete critical immunity against a spell attack, a Spiritual Weapon or a bomb; Surprise Attack or a "treat as Flat-Footed" feat against a creature that cannot be Flat-Footed; a Weakness to "magic"; a magical weapon against the mundane Immunity; a weapon of two groups; a second client.

## Checks

- `verify:names`, `verify:callers` and `verify:self` pass.
- `verify-fixes-3721-101` (48 checks) passes; `mutate-fixes-3721-101`: all 43 mutations caught.
- All 516 per-rule verify files pass, `verify-checks-read-source` included. Two older checks were updated to the new rules: `verify-defence-vocabulary` T1 (the immunity tokens are five, not four) and `verify-fixes-3721-57` W2 and W10 (whether the attacker was hidden is now read from `hiddenBy`).
- Mutation files: 306 of 511 run, every one that carries the version anchor or names a changed file, less `mutate-fixes-3685-3b`, which did not finish in ten minutes earlier the same day. 305 pass. `mutate-checks-read-source` was stopped at the five-minute limit and gave no result.
