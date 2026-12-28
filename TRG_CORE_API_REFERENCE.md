# TRG Prime Core — Automation API Reference (3.697.0)

17 November 2026. The supported surface a sourcebook module uses to extend the core rules engine without patching it. Generated from `module/module-api.mjs`, `module/module-api-workflow.mjs` and the `Hooks.callAll` sites in the source, so it lists what exists rather than what was intended.

## Contract

- **Entry point.** `game.trgPrime.modules`, built by `buildModuleApi()` in the system's `init`.
- **When to register.** Inside `Hooks.on("trgPrime.registerContent", (api) => …)` at load time. Or call `game.trgPrime.modules.register*` from your own `init` or `setup`, as long as it is before `ready`.
- **The flush.** At `ready` the core flushes registrations into its live tables (languages, skill actions, `FEAT_AUTOMATION`, class-skill grants). Anything registered later needs `game.trgPrime.modules.flush()`.
- **Pack federation.** Declare `flags["trg-prime"].extends: "<logical pack>"` on a pack in your manifest, or call `registerPack(collectionId, logicalName)`. Every chooser and grant that reads, for example, `"feats"` then also reads your pack.
- **No dependency the other way.** The core never imports a module. A module that registers nothing is invisible; a failing registration is a console warning, not an error.
- **Stability.** Every function below is covered by the core harness (`verify-module-api*`, `verify-control-register-api` and the per-feature files) and by the companion modules' own suites, which `tools/regression-suite.mjs` runs against every core change.

## Registration functions

`register*` adds to a registry; the matching `registered*` reads it back (for tooling and tests).

| Function | Arguments | What it does |
|---|---|---|
| `registerPack` | `collectionId, logicalName, moduleId = null` | Declare that a module's compendium extends one of the system's logical packs, so every chooser and grant that reads "feats" also reads it. |
| `registerSourcebook` | `packageName, title, moduleId = null` | Name the sourcebook a module's content belongs to (3.628.0), for the pickers' Sourcebook menu. |
| `registerClass` | `name, spec = {}, moduleId = null` | @param {string} name The class item's name, as printed. |
| `registerArchetype` | `name, spec = {}, moduleId = null` | @param {string} name The archetype feat's name, as printed. |
| `registerArchetypeCasting` | `name, spec = {}, moduleId = null` | An archetype that prepares cantrips each day, as the core's Priest does (3.721.109): `{ tradition, dailyCantrips, printed }`, tradition a key or "any". Its Use runs `helpers.runArchetypeCasting`. |
| `registerFeatAccess` | `kind, ownerName, featNames, moduleId = null` | Open named feats to a race or a class that the feats' own tags do not name. |
| `registerFeatGate` | `trait, featNames, moduleId = null` | A trait that only some characters may take feats from. |
| `registerExclusiveFeats` | `group, featNames, moduleId = null` | Feats of which a character may own one. |
| `registerSkillSubstitution` | `featName, entries, moduleId = null` | "Use Perform instead of Religion for Perform Last Rites" — the same shape SKILL_SUBSTITUTION_FEATS holds: one entry or a list of `{ action, skill, modifier? }`, keyed by the feat's name. |
| `registerDegreeUpgrades` | `featName, entries, moduleId = null` | "Treat a Partial as a Success" — the Shadowborn Agility shape (`{ actionKey, from, to }`), keyed by the feat that grants it. |
| `registerSpellWarps` | `featName, entries, moduleId = null` | A warping option a feat grants (3.625.0). |
| `registerLightSources` | `entries, moduleId = null, coreKeys = []` | A light a module's content sheds, in the LIGHT_SOURCES shape, so the illumination ladder, the token's glow and the GM relay all read it as they read a torch. |
| `registerCreateRoute` | `raw, moduleId = null, { addSkill = null } = {}` | A ROAD TO CREATE THROUGH ANOTHER SKILL (3.673.0, C8). |
| `registerItemAutomation` | `name, spec, moduleId = null` | What a wondrous item's `{ kind: "use", automation }` ability runs (3.626.0): the same `{ hint, use(actor, item) }` shape as a feat automation, keyed by the name the item's data gives. |
| `registerPerilAutomation` | `name, spec, moduleId = null` | What a peril's Trigger, or a peril's routine action, runs in place of the generic save-and-apply (3.629.0): `trigger(peril, {spec, helpers})` and/or `use(peril, item, {spec, helpers})`, each returning card lines. |
| `registerFeatPickBonus` | `key, picks, moduleId = null` | Extra feat picks a module grants (3.630.0): `picks(actor)` returns `{ label, racial?, class?, general?, archetype? }` or null, and is asked every time the sheet draws its feat banner, so a world setting it reads takes ef |
| `registerItemReleasePath` | `key, path, moduleId = null` | A release path asked for every charged item and scroll (3.721.48); see `registerReleasePath`. |
| `registerCheckModifier` | `key, fn, moduleId = null` | A module adds modifiers to a check (3.721.47): `fn({ actor, type, subject, traits, label })`, traits being the roller's own action's. |
| `registerDamageRoute` | `key, route, moduleId = null` | A module answers for a blow, heal or Death critical meant for one of its tokens (3.721.46): `{ claims, damage, heal, death }`, asked before temporary HP. |
| `registerItemUseRefusal` | `key, refuse, moduleId = null` | A module refuses a consumable, an item activation or a goods use (3.721.46): `refuse(actor, item, { kind })` returns a reason. |
| `registerDamageShare` | `key, share, moduleId = null` | A module's share of incoming HP damage (3.630.0): `share(actor, amount, ctx)` is asked, after temporary HP and Sacrificing Shield and before the dying machinery, and returns `{ taken }` — the part it moved elsewhere. |
| `registerSpellCheckGate` | `key, gate, moduleId = null` | A module's answer to a casting before its check is rolled (3.672.0; Block 8's C5): `gate(ctx)` is awaited with `{ actor, spell, spellData, innate, itemCast, attack, rollsCheck }` and may return `{ modifiers, lines }` — r |
| `registerCastSurcharge` | `key, surcharge, moduleId = null` | EXTRA PP A CASTING MUST PAY (3.675.0; Eldritch Arts Block 1, C3). |
| `registerReleasePath` | `key, path, moduleId = null` | ANOTHER WAY TO READ A SCROLL (3.675.0, C6). |
| `registerCastRefusal` | `key, refuse, moduleId = null` | A CASTING REFUSED (3.678.0; Eldritch Arts Block 2, D7). |
| `registerCastTargetRefusal` | `key, refuse, moduleId = null` | A CASTING REFUSED FOR ITS TARGETS (3.721.25; Echoes of Steel's Armour Lock). |
| `registerDeferredTeleport` | `key, defers, moduleId = null` | A TELEPORT THAT HAPPENS LATER THAN THE CAST (3.685.1; Eldritch Arts 0.10.0's live test, finding 1). |
| `registerCastDegreeRemap` | `key, remap, moduleId = null` | THE CASTING'S DEGREE READ DIFFERENTLY (3.678.0, D7). |
| `registerResonanceSuppressor` | `key, suppress, moduleId = null` | NO RESONANCE EVENT HERE (3.678.0, D6). |
| `registerEffectSuppressor` | `key, suppressed, moduleId = null` | AN EFFECT SWITCHED OFF WHILE A MODULE SAYS SO (3.678.0, D14). |
| `registerHighMagicRules` | `moduleId` | WHOSE HIGH MAGIC RULES (3.678.0, D1b). |
| `registerRitualRules` | `key, spec, moduleId = null` | A RITUAL'S RULES FROM A SOURCEBOOK (3.679.0; Eldritch Arts Block 2b, D13). |
| `registerCastOption` | `key, spec, moduleId = null` | A CASTING OPTION A MODULE OFFERS (3.679.0; Eldritch Arts Block 2b). |
| `registerCastItemOption` | `key, spec, moduleId = null` | AN ITEM A MODULE OFFERS AT THE CAST (3.688.0; Eldritch Arts Block 9a, H19 — the audit's D3; Graham's Q186–Q192). |
| `registerDispelModifier` | `key, spec, moduleId = null` | A DISPEL MODIFIER (3.683.0; Eldritch Arts Block 5, D10, seam C9; Graham's Q63, Q67, Q84, Q85, Q88). |
| `registerCastCapModifier` | `key, raise, moduleId = null` | A RAISE OF THE PP CAP PER CAST (3.680.0; Eldritch Arts Block 3a, D5). |
| `registerSpecialistAccess` | `key, allows, moduleId = null` | A SPECIALIST SPELL OPENED TO A CHARACTER (3.680.0, Block 3a). |
| `registerFamiliarModifier` | `key, modify, moduleId = null` | A FAMILIAR'S MODIFIER (3.680.0, Block 3a, D8). |
| `registerPPGrant` | `name, spec = {}, moduleId = null` | A POWER POINT GRANT BY FEATURE NAME (3.680.0, Block 3a). |
| `registerCheckReaction` | `key, spec = {}, moduleId = null` | A CHECK REACTION (3.681.0, Block 3b). |
| `registerDamageReaction` | `key, offer, moduleId = null` | A DAMAGE REACTION (3.681.0, Block 3b). |
| `registerCastReaction` | `key, offer, moduleId = null` | A CAST REACTION (3.681.0, Block 3b). |
| `registerCriticalReaction` | `key, offer, moduleId = null` | A CRITICAL REACTION (3.681.0, Block 3b). |
| `registerInnateLevelBonus` | `key, bonus, moduleId = null` | AN INNATE LEVEL BONUS (3.682.0; Eldritch Arts Block 4, D9). |
| `registerCastPrelude` | `key, prelude, moduleId = null` | A CAST'S PRELUDE (3.682.0; Eldritch Arts Block 4). |
| `registerDyingRecoveryModifier` | `key, modify, moduleId = null` | A DYING RECOVERY MODIFIER (3.683.0; Eldritch Arts Block 5, C8). |
| `registerDyingCheckOffer` | `key, offer, moduleId = null` | A DYING CHECK OFFER (3.721.53; Dreams & Shadows Block 6, C2). |
| `registerSupersededFeats` | `featNames, moduleId = null` | A CORE FEAT SUPERSEDED BY A MODULE'S (3.721.54; Dreams & Shadows Block 7a, Q3). |
| `registerFumbleModifier` | `key, modify, moduleId = null` | A FUMBLE MODIFIER (3.684.0; Eldritch Arts Block 6, G5, the audit's D6). |
| `registerResonanceModifier` | `key, spec, moduleId = null` | A RESONANCE MODIFIER (3.684.0; Eldritch Arts Block 6, G5). |
| `registerChargedItemRule` | `key, spec, moduleId = null` | A CHARGED-ITEM RULE (3.684.0; Eldritch Arts Block 6, G6 — the audit's D12, its feat half). |
| `registerChargedKind` | `key, spec, moduleId = null` | A KIND OF CHARGED ITEM (3.690.0; Eldritch Arts Block 9c, H23 — the Orb). |
| `registerOneInvestedTraits` | `traits, moduleId = null` | ONE INVESTED ITEM PER TRAIT (3.690.0; Eldritch Arts Block 9c, H25). |
| `registerInvestCost` | `key, fn, moduleId = null` | AN ITEM'S INVESTMENT COST, AND A MODULE'S REFUSAL (3.693.0; Eldritch Arts Block 10, H27). |
| `registerPendingCastStep` | `key, step, moduleId = null` | A STEP BEFORE A PENDING CAST'S INTERRUPTION SETTLES (3.684.0; Eldritch Arts Block 6, G26, optional). |
| `registerUnconsciousOffer` | `key, spec, moduleId = null` | "WHEN YOU WOULD FALL UNCONSCIOUS" (3.684.0; Eldritch Arts Block 6, G7). |
| `registerFeatEligibility` | `featName, check, moduleId = null` | A FEAT'S ELIGIBILITY, WHERE THE PREREQUISITE LINE CANNOT SAY IT (3.684.0; Eldritch Arts Block 6, G9). |
| `registerExtraUses` | `featName, spec = {}, moduleId = null` | EXTRA DAILY USES, DECLARED (3.684.0; Eldritch Arts Block 6, G21). |
| `registerReactionStep` | `name, run, moduleId = null` | A REACTION'S OWN WORK, ON THE REACTOR'S CLIENT (3.681.0, Block 3b). |
| `registerWeaponTraitRule` | `trait, spec, moduleId = null` | A WEAPON TRAIT THAT CHANGES THE CATEGORY FOR A CLASS TYPE (3.675.0, C8). |
| `registerGripChangeRule` | `key, spec, moduleId = null` | A SOURCEBOOK'S OWN CHANGE OF GRIP (3.721.4, R-0057). `spec.label` names the module's action; Release then stops offering the grip change. |
| `registerBasicActions` | `actions, moduleId = null` | A SOURCEBOOK'S BASIC ACTIONS (3.721.5, D15): no skill; `checkType` "none" or "attack". `hiddenByDefault: true` (3.721.45) keeps an action off every character sheet until that character shows it with Choose actions. |
| `registerMetamagic` | `key, spec, moduleId = null` | A MODULE'S METAMAGIC (3.684.0; Eldritch Arts Block 6, G1 — the audit's D2, Appendix D's S-M1, S-M3, S-M4 and S-M11; Graham's Q93–Q96, Q126, as proposed). |
| `registerCastPPSource` | `key, spec, moduleId = null` | ANOTHER WAY TO PAY A CAST'S PP (3.684.0; Eldritch Arts Block 6, G2 — the rod draw generalised, Appendix A's S-8; Bloodmage's "Bleed in place of PP"). |
| `registerMetamagicPayment` | `key, spec, moduleId = null` | A METAMAGIC OPTION PAID IN AP (3.684.0; Eldritch Arts Block 6, G3 — Appendix D's S-M2, Appendix F's n7; Metamagic Adept: "by expending an additional AP instead of increasing PP cost … the DC to cast the spell is still in |
| `registerCastCostModifier` | `key, modify, moduleId = null` | PP OFF WHAT A CAST PAYS (3.684.0; Eldritch Arts Block 6, G4 — D5's discount half; Graham's Q93: "Payment only. |
| `registerLanguage` | `name, { rarity = "uncommon", speakers = "" } = {}, moduleId = null` |  |
| `registerTraits` | `names, moduleId = null` |  |
| `registerRacialPP` | `name, perLevel, moduleId = null` |  |
| `registerHeritageRaceGrant` | `featName, races, moduleId = null` |  |
| `registerRunes` | `runes, moduleId = null` |  |
| `registerCompanionKind` | `raw, moduleId = null` |  |
| `registerMaterial` | `key, spec, moduleId = null` |  |
| `registerInvestPrepare` | `key, fn, moduleId = null` |  |
| `registerInvestRefusal` | `key, fn, moduleId = null` |  |

Also on `game.trgPrime.modules`, defined in `module-api-workflow.mjs` because they push into live tables: `registerClassSkillGrant`, `registerDefenceOffer`, `registerFeatAutomation`, `registerPassiveAutomation`, `registerSkillActions`. Plus `flush()`, `registry` and `problems`.

## Helpers (`game.trgPrime.modules.helpers`)

The core's own workflows, handed to modules so they act through the same code paths as core content (damage, conditions, checks, casting, light, timers). The signatures are in the source (`module/module-api-workflow.mjs`, `buildModuleApi`).

`activeRunesOn`, `activeToken`, `addPendingModifier`, `addRecurringDamage`, `applyConditionTags`, `applyConditionTagsTo`, `applyTypedDamage`, `armHold`, `armMove`, `askReactor`, `basicSaveHit`, `basicSaveSeverity`, `castAsReaction`, `castInnateOnce`, `castRefusal`, `castSpell`, `chargedItemLevelOf`, `clearHeldSpells`, `companionsOf`, `conditionHeld`, `contentPack`, `contentPacksFor`, `controlledCreature`, `controlledOf`, `convictionState`, `countsAsUnarmed`, `createCompanionFor`, `createEffectsOn`, `createFamiliarFor`, `deductGold`, `describeDamage`, `distanceBetween`, `endSpellOf`, `familiarsOf`, `formatAppliedTags`, `goldOf`, `grantTempHP`, `grantTemporaryImmunity`, `healActor`, `heldSpellsIn`, `heldStrikeDue`, `holdSoulDrain`, `innateSaveDCFor`, `investRefusal`, `isDead`, `isFederated`, `isUnderwater`, `itemUsesMax`, `itemUsesRemaining`, `keepsSpellbook`, `landHeldStrike`, `learnSpellDC`, `learnSpellOutcome`, `learnSpellTerms`, `levelDC`, `lightCirclesOf`, `lightLevelAt`, `mapPenalty`, `markTurnTable`, `naturalHealingHP`, `metamagicCatalogue`, `moveLightCircles`, `movementThisTurn`, `placeLightCircles`, `placeStorm`, `reactionRefusal`, `readStoredSpell`, `recordControlled`, `recordTraitUsage`, `refreshTokenLight`, `regionContains`, `releaseControlled`, `releaseHeldSpell`, `releaseItemSpell`, `releaseSoulDrain`, `removeLightCircles`, `resolveAction`, `resolveBasicActionAtTotal`, `rodUseRefusal`, `rollAfflictionSave`, `rollCheck`, `rollCriticalInjury`, `rollExhaustionCheck`, `rollFalling`, `rollItemDepletion`, `rollResonanceEvent`, `rollWeaponAttack`, `rollWeaponDamage`, `runAreaEffect`, `runStrikeSeries`, `runeFrequencyAllows`, `runeMarkersOf`, `runeUseUpdates`, `runesFor`, `runesToField`, `setSpellSustainer`, `sheathedWeapons`, `spellCastable`, `spellDamagePerDieBonus`, `spellStoreHost`, `spendConviction`, `spendFromRod`, `spendReaction`, `startItemTimer`, `stopItemTimer`, `storeForeignSpell`, `teleportationArrives`, `teleportationFails`, `temporaryImmunityRefusal`, `traitCheck`, `traitGate`, `unarmedAbilityWeapon`

## Hooks the core fires

Listen with `Hooks.on(name, payload => …)`. Each is fired with `Hooks.callAll`, so it cannot be cancelled. Where a module needs to **change** an outcome, use the matching `register*Reaction` instead.

| Hook | Call sites |
|---|---|
| `trgPrimeActionAttempt` | 1 |
| `trgPrimeActionResolved` | 1 |
| `trgPrimeAmbushDealt` | 1 |
| `trgPrimeCheckResolved` | 1 |
| `trgPrimeCreatureSlain` | 1 |
| `trgPrimeCriticalInjury` | 1 |
| `trgPrimeDailyPreparation` | 1 |
| `trgPrimeDamageApplied` | 1 |
| `trgPrimeDeathGuardHeld` | 3 |
| `trgPrimeInitiativeRolled` | 1 |
| `trgPrimeOverheal` | 1 |
| `trgPrimeReleaseRolled` | 1 |
| `trgPrimeSecondaryDamage` | 1 |
| `trgPrimeSpellCast` | 1 |
| `trgPrimeSpellHealed` | 1 |
| `trgPrimeSpellHeld` | 1 |
| `trgPrimeSpellRiderLanded` | 1 |
| `trgPrimeSpellSettled` | 1 |
| `trgPrimeSpellSustained` | 2 |
| `trgPrimeStrikeResolved` | 1 |
| `trgPrimeStrikeRolled` | 1 |
| `trgPrimeTurnEnded` | 1 |
| `trgPrimeWeaponFumble` | 1 |

## Added in 3.721.93

A module's level rule (CP-1 and CP-2, R-0155):

- **`registerLevelRule(key, spec, moduleId)`** on `game.trgPrime.modules`. `spec` gives any of:
  - `xpPerLevel(actor)`: the XP a level costs this character. Asked whenever a character's level, or the XP for its next level, is derived. An answer that is not a number of at least 1,000 is passed over and the core's 10,000 stands.
  - `maxLevel()`: the campaign's highest level. An answer below 20 is passed over.
  - `extendProgression({ classItem, level, row, rows })`: the class table's row for a level past its last printed one, as an object of the columns that change (`bab`, `bdb`, `bsb`, `casterLevel`, `fortitude`, `reflex`, `will`, `pp`, `bonusFeats`), or null. The answer is laid over the last printed row; `system.progression.extended` is then true and `capped` false.
- A rule that throws never stops a character: the core's own figure is used.
- While the campaign maximum is above 20, Class Bonus continues past +6 for every actor (+7 at 25th, +8 at 30th, +1 every five levels).
- NPC levels are still their own stored field; only characters derive a level from XP.

## Added in 3.721.92

A seam for Codex Chapter 28 Chaos Results (CP-8, R-0154):

- **`registerChaosRules(key, { active })`**: `active()` is asked each time and must return `true` for the rules to apply; a module reads its own setting there. While any registered module is active: a `skill` or `save` check flagged Chaos resolves as a Success (through `auto: "success"`, so the Bonus Check value is the Success one and a rebuilt card keeps it); an attack's unmodified 1 whose Fumble Check shows an unmodified 1 is Chaos and no fumble. A caller whose check keeps its own Chaos rule passes `chaosSuccess: false` to `TRGCheck.roll`.
- **`trgPrimeAttackChaos`** (new hook): `{ attacker, weapon, trigger: "fumble-check", melee, thrown }`, fired in place of the fumble.
- **`trgPrimeStrikeResolved`** carries `unmodified`, the attack's unmodified die.
- **`trgPrimeCheckResolved`** carries `chaos`.

## Added in 3.721.59

Seams for Dreams & Shadows Block 8 (R-0120):

- **`flags.trg-prime.poisonCoatAPDown = { by, label }`** on an item or effect: coating a weapon with an injury poison costs `by` AP less, to a minimum of 1. The largest declaration is used.
- **A skill action's `guardedAutoFail: true`** (with `guardedAutoFailCite`): Pick Pocket's rule. Against a creature in combat, or one the player marks on guard, the attempt fails automatically with its AP spent.
- **`flags.trg-prime.guardedAttemptRaise = { actions: [actionKeys], dc, label }`** on an item or effect: for those actions, that automatic failure becomes a roll at DC + `dc`.

## Added in 3.721.58

Seams for Dreams & Shadows Block 7c (R-0119):

- **`flags.trg-prime.movementReactionsDenied = { moverUuid, mode: "all" | "first", label }`** on an effect of a reactor: the Attack of Opportunity offer, for movement's provokes only, lists it as unable to answer ("all"), or offers it and makes the taking spend the reaction to no effect ("first"; the effect is deleted). See combat/movement-denial.mjs.
- **Helper `avoidReactionsOnNextMove(actor, label)`**: the actor's next move provokes no reactions (`flags.trg-prime.nextMoveReactionsAvoided`).
- **`flags.trg-prime.notPrerequisite`** (who lent it) on a feat or ability: it is not counted for prerequisites, feat gates or exclusive groups.
- **`flags.trg-prime.restExtraHours = { per, extra, label }`** on an effect or item of anyone in a rest: every creature in it gains `extra` hours of benefit per `per` full hours.
- **Helpers `takePoisonDose(item)`** (one injury dose spent; `{ name, data }`) and **`deliverPoisonDose(attacker, dose, target, { label })`** (exposed as by a coated weapon).
- **`trgPrimeStrikeResolved`** adds `declaredPrecision` (labels) and `rangeBand`.

## Added in 3.721.57

Seams for Dreams & Shadows Block 7b (R-0118):

- **`registerStrikeRider(key, fn(ctx))`**: once a Strike's target, Sneak Attack and Death Mark are known. ctx `{ attacker, target, weapon, sneakAttack, deathMark, hidden, flatFooted, flatFootedBy, flanked, melee, ranged, thrown, agile, finesse, unarmed, weaponGroup, weaponTraits, deadly, keen, isReaction, roundKey, turnKey }`; answer `{ label, advantage, precisionDice, baseDamage, ignoreDR, keen, deadly, criticalResultUp, line, spend({ hits, missed, critical }) }`. See combat/strike-riders.mjs.
- **`registerCriticalReaction`'s `known` answer `injuryResult: n`**: the injury is read at n (the first answer holds).
- **`trgPrimeStrikeResolved`** adds `sneakAttack`, `deathMark`, `attackerHidden`, `riders`, `weaponGroup`.
- **`registerAfflictionModifier(key, fn(ctx))`**: ctx `{ target, item, source, delivery, initial, degree }`; answer `{ label, saveModifier, startingStageUp, damagePerDie }`. The copy carries `flags.trg-prime.afflictionSource = { uuid, delivery }`.
- **Sense Weakness:** declarations `senseWeaknessObservation: { one, two, label }` and `senseWeaknessSuccessUntil: "turnEnd"`; helpers `useSenseWeakness(actor, { target, free, observationAP, modifiers, label })`, `senseWeaknessTargets(actor)`, `senseWeaknessEffectData(args)`; hook `trgPrimeSenseWeakness { actor, target, token, degree, skill, observationAP, free, effectId }`. Its Flat-Footed is against the user's attacks only.
- **`swiftPursuitReach: { halfAt, fullAt, label, note }`** on an item or effect.

## Added in 3.721.56

The Wondrous Item Builder (R-0117). For a module authoring wondrous abilities:

- **An ability's `conditional`**: `{ when, auto, label, text }` makes it a tick-box on the rolls `when` matches (the conditionals.mjs scope), pre-ticked when `auto`, instead of a pooled bonus.
- **An ability's `defenceRows`**: rows for the per-attack DB channel (combat/defence-dc.mjs), e.g. `{ dc: "defence", value, type, when: { attackModes: ["ranged"] } }`.
- **`saves: [...]`** with `target: "system.combat.saves"`: a save bonus to the saves listed.
- **`requiresRace`**: the wearer's race must match.
- **`helpers.conditionHasTrait(id, trait)`**: whether a core condition carries a trait. "mental": Confused, Controlled, Dazed, Fixated, Fleeing, Frightened (Graham's ruling, 15 December 2026).
- **`usesPerDay`**: off until the item's Use turns it on for 1 minute.
- **An item's `flags.trg-prime.wondrous.noInvestment`**: works while worn, without investment.

## Added in 3.721.54

Dreams & Shadows Block 7a, the archetypes and their class feats (R-0115). Both opt-in.

- **`registerSupersededFeats(featNames, moduleId)`**: a module that ships its own revision of a core feat under the same name (Dreams & Shadows' Language Master) registers the name. The core's copy (an entry from a `trg-prime.*` pack) is hidden from the four feat pickers; the module's copy, prerequisites that name the feat, and its archetype trait are unchanged. Owned copies stay. `supersededCoreFeat(entry)` answers for one picker entry.
- **A weapon enhancement's `precision: n`**: `registerWeaponEnhancement`'s answer may carry a whole number of flat precision damage (Knife Fighter's "2 points of precision damage … with a knife"). Each Strike with that weapon adds it as a flat precision rider: none against a creature immune to precision, half against one that resists it, said on the card. `weaponEnhancementsFor(...).precision` lists the rows; `enhancementPrecisionRiders(enhancement)` gives them as riders. (`packets` still takes dice only.)
- **`registerNonCreatureTokens(key, claims, moduleId)`**: a module's token that is not a creature (Dreams & Shadows' Detached Shadow). `claims(tokenDocument)` answers true for it. Such a token moves freely (no Stride, AP, Speed, refused squares or opportunity attack), occupies nobody's path, makes no opportunity attack and never flanks; the module polices its own movement and costs. `nonCreatureToken(token)` answers for a document or placeable; a claim that throws counts as a creature.
- **An unconscious offer's `held: true`**: `registerUnconsciousOffer`'s `offer(ctx)` may answer `{ held: true, label, lines }`. The creature stays standing at the HP it has, 0 included, and neither falls unconscious nor gains Dying from this blow (Entity Control's "prevents you from gaining the dying condition"). Without `held`, a creature must still be above 0, as before.

## Added in 3.721.53

Dreams & Shadows Block 6, the racial feats (R-0114). Every seam is opt-in.

- **`registerDyingCheckOffer(key, offer, moduleId)`** (C2): `offer({ actor, degree })` is awaited after a Dying Check is rolled and after Deathless (not on a Critical or Heroic) and answers null or `{ label, question, accept() }`. The player is asked; on yes `accept()` returns `{ degree, hpFloor, line }` or null (the module pays its cost there). `degree` replaces the check's, `hpFloor` heals the creature up to that many HP once the check is applied (through `healActor`), `line` goes on the card. The first offer taken ends the asking.
- **A check reaction's `degree` answer** (C8): an after-answer `{ degree: "failure" | "partial" | … , label }` without `reroll` replaces the check's degree (the total is unchanged) and says so on the card.
- **A reroll answer's `modifiers`** (C9): with `reroll: true`, `modifiers` are added to the new roll only.
- **Declarations** (on effects or live abilities, read through `declarationCarriers`):
  - `fallHalving.factor` (C1): a fraction between 0 and 1 (Softwing Landing: 0.25); the smallest declared wins; default ½.
  - `studyTarget: { label, capacity, timeModifiers }` (C3): extra Studied Target capacity, and study-time modifiers by key (`round`, `minute`, `tenMinutes`, `hour`).
  - `shadowStanceCondition: { key: "hidden", label }` (C4): Shadow Stance gives Hidden instead of Concealed.
  - `flankWith: { label, names }` (C5): an ally whose name, creature type or traits contain one of the words (or its plural) counts as your flanking partner when no ally already flanks.
- **A granted spell's overrides** (C6): an item flag `grantedSpellOverrides: { "<spell>": { castAP, components: "none", addTraits } }` changes the copy the grant creates.
- **`helpers.naturalHealingHP(maxHP, hours)`** (C7): the HP that many hours of rest restore.

## Changed in 3.721.51

- No registration changed. A `GRANT_FIELDS` entry may carry `derive(item) → name`, a grant whose name comes from the item rather than its field (the Arcanist feat's Spellbook); `declaresGrants(system, fields, item)` counts it. A module whose feat keeps a book should rely on the core Spellbook item (`system.spellbookContainer`), not draw its own.

## Changed in 3.721.50

- **`flags.trg-prime.progressionOverride = { class, label, rows: [{ level, bab, bdb, fortitude, reflex, will, casterLevel, pp, bsb, bonusFeats }] }`** on a feat or live ability: the columns each row names replace the class's own (D7).
- **A conditional's `cost: { pp }`:** always asked, paid from the PP pool when ticked, not applied when unaffordable (D9). `applyConditionalSelections(rows, ids, { pp })` returns `paid` and `refused`.
- **`flags.trg-prime.proficiencyGrant = { label, weaponCategories, weaponNames, weaponGroups, armourCategories, otherTiers, shieldCategories }`** on a feat, live ability or enabled effect (D10).
- **`flags.trg-prime.damageAbility`** on a weapon: its damage uses that ability in place of Strength (D11).
- **`registerResonanceSuppressor`'s `suppress(ctx)`** now gets `{ actor, reason, trigger, pp, cast, highMagic }`; `trigger` is "chaos" for a Chaos result (E5).
- **`chooseFrom: "physical"`** on a bonus row: Strength, Dexterity or Constitution, chosen at the cast (D12).
- **`valueFrom: { ability, times }`** on a bonus row: the caster's ability total × times in place of `value` (D13).
- **`registerCastCostModifier`**: a positive `ppDelta` adds to what is paid (D14).
- **`registerFeatAutomation`**: an entry may declare `sourceClass`; same-named entries are kept side by side and picked by the item's class (D15). From 3.721.65 an entry may also declare `passive: true`: the sheet then shows that item the info control and its own hint instead of a Use button (R-0127).

## Changed in 3.721.49

- **`flags.trg-prime.classMagic`** (on a class) also takes `noHighMagic`, `perTradition: n`, `distinctFirstPicks`, `distinctCantrips` and `traditionPerSpell`. See release-notes-3.721.49.md for "your tradition" with `traditionPerSpell`.
- **`classSkills: "All"`** on a class item: every skill a class skill.
- **`flags.trg-prime.classSkillBonusAdjust = { value, min, exempt: [skill keys], label }`** on a feat or ability: the class's own class-skill bonus adjusted, on skills and specialist skills not exempted.
- **`flags.trg-prime.untrainedActions: "*"`:** every Trained-only skill action.
- **`flags.trg-prime.mindComponent = { label, traditions }`:** a spell of those traditions may use a Mind component for its verbal one; it then passes a "cannot use verbal components" restriction and costs no held breath, unless the caster is Fixated or raging.
- **`flags.trg-prime.precisionDice = { label, base, perRanks: { skill, from, every, max }, melee, ranged: "first" | "any" | false, oncePerRound }`:** precision dice on a Strike against a flanked or Flat-Footed target, beside (and stacking with) Sneak Attack.

## Changed in 3.721.48

- **`flags.trg-prime.surpriseRoundBonusAP = { value, label, notAttack }`** (or a bare number): bonus AP in the surprise round, added to what the round gives; a surprised creature acts with it alone. `notAttack: true` makes it a restricted point (`nonattack`) that pays for no Strike and no action with the Attack trait. On any declaration carrier (an owned item or an effect).
- **`registerItemReleasePath(key, path, moduleId)`**: as `registerReleasePath`, asked for every release from an item. `path({ kind, chargedKind, actor, spellPPCost, spellTradition, spellName, casterLevel, casterTradition, skillRanks, skillTotals, hasUseMagicDevice })` returns an option `{ key, label, skill, difficulty, dcAdjustment, available, reason }` or null.
- **`flags.trg-prime.flatFootedAfterStride = { feet, label }`**: the target is treated as Flat-Footed against the first melee Strike of a turn in which the attacker has Stridden at least `feet` (Stride pools only).
- **`strikeDamageRider`** may declare `flat: n` or `flatFrom: "dexterity+classBonus"` (ability keys and `classBonus`, summed) in place of `dice`; `precision: true`; `targetFlatFooted: true`. `oncePerRound` as before.
- **`trgPrimeStrikeResolved`** carries `targetFlatFooted` (the condition, flat-footed to this attacker, a surprise attack, or treated so).

## Changed in 3.721.47

- **`registerCheckModifier(key, fn, moduleId)`**: `fn({ actor, type, subject, traits, label })` returns a modifier `{ label, value, type }` (type defaults to circumstance), a list of them, or nothing; asked by every non-flat check before its dice. `traits` are the check's **`actionTraits`**: the roller's own action's (a skill action's; a spell's on every casting check), never what provoked a save. For Dreams & Shadows' Quiet Room.

## Changed in 3.721.46

- **`registerDamageRoute(key, route, moduleId)`**: a module answers for a blow, a heal or a Death critical meant for one of its tokens (Dreams & Shadows' dream forms, whose Dream HP are their own). `route` is `{ claims(actor, ctx), damage(actor, amount, ctx) → { newHP, case }, heal(actor, amount, ctx) → HP healed, death(actor, ctx) → { handled, line } }`; ctx carries `tokenUuid` (the token hit, worked out on the applying client and carried across the GM relay), and for damage `damageTypes`, `sourceName`, `sourceLevel`, `isCritical`, `nonlethal`. Asked after a declared reduction and before temporary HP; in `healActor` and Medicine's healing; and for a Death or Fatal critical before the target is zeroed and its save rolled. A claimed blow skips temporary HP, Sacrificing Shield, damage shares, Dying and Massive Damage. `applyDamageAndCheckDying` and `healActor` accept `tokenUuid`, and the `trgPrimeDamageApplied` hook now carries `tokenUuid` (the token hit) and `routed` (a route answered for it).
- **`registerItemUseRefusal(key, refuse, moduleId)`**: `refuse(actor, item, { kind })` returns a reason to refuse, or nothing; kind is `"consumable"`, `"activate"` (charged and wondrous items) or `"goods"`. Asked before anything is spent.
- **`shownWhen(actor)`** on an action given to `registerBasicActions` or `registerSkillActions`: while it answers false, the Actions tab and the skill chooser leave the action off. Not a player's choice, so not shown in Choose actions.
- **No rest benefit:** an effect with `flags["trg-prime"].restDenied` (a reason string, or `true` to use the effect's name) makes the creature's next rest recover nothing; the rest card says why and the effect is spent.

## Changed in 3.721.45

- `registerBasicActions` accepts `hiddenByDefault: true`. Such an action is off the Actions tab until the character shows it (Choose actions); the choice is kept in `flags["trg-prime"].shownActions`, apart from `hiddenActions` (the actions a character hid). It is display only: the action still runs from anywhere else it is offered. Echoes of Steel marks its firearm actions this way.

## Changed in 3.721.43

- **`warpMods.baseDiceBonus`** (the cast's warp mods, and `trgPrimeSpellSettled`'s `warpMods`): the base-damage dice Intensified Spell added to this cast. `effectiveBaseDamage(base, n)` (`module/magic/metamagic.mjs`) gives the grown base. The core's criticals use it; a module that rolls a spell's damage later can too (R-0104).
- **Empower Spell and Intensified Spell** are bought repeatedly. Empower is not offered on a spell with a damage warp (`hasDamageWarp`). Intensified no longer adds to `extraDamageDice`.

## Added in 3.721.42

- **`fallHalving: { label, unless? }`** (declaration, on any declaration carrier: an item or an applied effect). The falling roll halves the distance (rounded down) before the flat `fallReduction` feet come off; two halving rows still halve once. `unless` lists condition ids under which the row does nothing. Dreams & Shadows' Winged Descent and Cat's Landing (R-0101).
- **`aidReceivedBoost: { label, value }`** (declaration, on the recipient's effects). A skill Aid that is a Success or better gives that recipient its circumstance bonus raised by `value`; the largest boost wins. Dreams & Shadows' Fruga (R-0102).

## Changed in 3.721.33

- **`registerForcedMoveReaction(key, react, moduleId)`** (new). `react(ctx)` is awaited before a push that a check made moves its target: the Shove card's push button (the card now stores `checkTotal` and `actionKey` in its `forcedMovement` flag), and a Shove resolved at another check's total (`forceMoveAway(source, target, feet, { checkTotal, actionKey })`). `ctx` is `{ source, target, total, feet, actionKey }`. Answer `{ negate: true, label, line }` to stop the push (nothing moves; the card says who stopped it, and why), or null. The first negating answer ends the asking. A push no check made (a spell's, a critical's) is never asked. Echoes of Steel's Brace Against (R-0089).
- **`trgPrimeActionAttempt`**: the attempt now carries `heldChange`, `{ item, equip }` when the action draws (`equip: true`) or puts away (`false`) a held item from the sheet's equip box in combat, and null otherwise. Read-only; a handler may still set `apCost`. Echoes of Steel's Quick Sheath (R-0089).

## Changed in 3.721.32

A specific item (`flags.trg-prime.specificItem`, on a weapon, an armour or a shield) may print more than one innate spell. Its rune line (`system.runes`) is read for **every** `Spell Effect (<spell>, <frequency>)` it carries, in order, and a specific **shield**'s is read too; each is granted while the item is worn or held, at `specificItem.activationAP` where that is set. The frequencies are the rune's own: `1/day`, `3/day`, `At Will`, `Constant`, `Focus`. An item without the `specificItem` flag is read as before: a weapon or an armour, for the first Spell Effect only (R-0088).

## Changed in 3.721.31

`registerWeaponEnhancement`: a rule's `baseDice` are read **when the Strike hits**, as its `damage` and `packets` are, and no longer only as the Strike begins. A rule may therefore settle its dice at the attack roll (in a `registerCheckReaction` `before`, say, where a cost is paid) and answer with them when it is asked again. Its `traits`, `rangeMultiplier`, thrown-range answers and `engagedDisadvantage` are still read once, as the Strike begins: they shape the attack itself. A rule that answers the same each time is unaffected (R-0087).

## Added in 3.721.30

Two declarations a registered rune may make (`registerRunes`, `declares`):

- **`itemDR`**: what the rune adds to its own item's base DR. A number, one per tier (`[1, 2, 3]`), or `{ amount, categories }`, where `categories` lists, per tier, the item categories that tier may sit on (`[["light", "medium", "heavy"], ["medium", "heavy"], ["heavy"]]`). On armour it joins the armour's printed DR wherever that is read, so it scales and covers as the printed figure does. On a shield it joins the shield's DR for Shield Block; a shield that prints no DR gains one. On an item its tier does not allow, it adds nothing.
- **`thrownBash: { range, returns }`**: the shield may be thrown. Shield Bash then asks "melee or thrown". Thrown, the attack is met at range increments of `range` feet (−4 for each beyond the first, refused beyond the sixth) in place of reach, provokes as a ranged attack, and fumbles on the thrown weapons' table. `returns` (true unless false) only words the card: the shield is back in hand at the end of the turn.

## Changed in 3.721.29

`helpers.rollCheck(config)` with `type: "save"` for a creature the user at this client does not own is no longer rolled here. It goes through the core's `rollSaveFor`: the GM's client rolls it as the creature, with the creature's reactions and conviction asked there, and the helper returns `{ outcome: { total, margin, degree: { key, label, success } } }` — plain data, not the check. On the GM's client, for a creature the user owns, and for every skill or flat check, it returns the check as before. Read only `outcome.total`, `outcome.margin` and `outcome.degree` from a forced save and both answers serve. With no GM connected the save is rolled here, with a warning.

## Added in 3.721.28

For firearms (R-0082; Echoes of Steel Block 10b).

- **`registerWeaponRefusal(key, refuse)`**: `refuse({ actor, weapon, use })` — `use` is `"strike"` or `"reload"` — returns a reason (a string) or null. Called, not awaited, before anything is spent; it must not open a dialog. The first reason stops the Strike or the reload.
- **`registerReloadStep(key, step)`**: `step({ actor, weapon, rounds, capacity, held })` is awaited as a reload completes, its AP already spent. Answers null or `{ rounds, lines }`: `rounds` may only lower what goes in. A Load weapon is asked with `rounds: 1`; answering 0 leaves it unloaded.
- **Hook `trgPrimeAmmunitionSpent`**: `{ actor, weapon, ammunition, remaining }`, for every shot that spends a round, hit or miss, targeted or not. Not fired for a Strike whose round was already spent.
- **Hook `trgPrimeWeaponReloaded`**: `{ actor, weapon, rounds, capacity }`, after a reload that put at least one round in.
- **`registerFumbleTable(key, { label, applies, rows, rollTwice })`**: `applies(weaponSystem, { thrown, weapon, actor })`; `rows` are `{ min, max, effect, name, key, manual }` and must cover 1 to 100; `manual: true` rows are printed and not read; `rollTwice({ actor, weapon })` keeps the higher of two rolls. A row may carry `reads` — the wording the core's readers know for the same rule, read in place of the printed `effect`, which is still what is shown — and `allyRangeIncrements`, how many range increments a redirected attack looks for an ally within (6 without it). The row reaches the module through `trgPrimeWeaponFumble`.
- **A magazine with a Load:** a weapon with both `Magazine N` and `Load M` fires from its magazine and refills it for M AP, less an enhancement's `reloadReduction` on a full reload. `flags.trg-prime.partialReload = true` on the weapon offers half a reload.
- **`flags.trg-prime.loadedAmmunition`** on a weapon: the id of the ammunition stack it was loaded from. It fires from that stack unasked, whether or not the stack fits the weapon, and cannot fire if the stack is gone or empty.
- **`flags.trg-prime.noRecovery = true`** on an ammunition stack: its rounds are not offered back after a combat.
- **`rollWeaponAttack(actor, weapon, { presetAmmunition })`**: a Strike with a round already spent; the item given is the ammunition, and nothing is checked, chosen or spent again.
- **`rollWeaponAttack(actor, weapon, { halfDamage: true })`**: the Strike's main damage is halved if it hits, rounded up, after a glancing blow's own halving.
- **`registerWeaponEnhancement` answers** may carry `fumbleDc` (a raise is added to the printed DC, a cut stops at 4), `engagedDisadvantage: true` (the Strike is at disadvantage while the wielder is engaged) and `rendingVersusNonRigid` (2 or more: multiplies the combined Armour Rending against worn armour that is not rigid).

## Added in 3.721.27

- **A weapon's `system.group` may name several groups**, separated by "/" (Echoes of Steel's Iron Fang: "Polearm/Spear"). The weapon is in each, for every rule that asks. A module that asks the question itself should ask `weaponGroupsOf(group)`, `inWeaponGroup(group, wanted)` or `inAnyWeaponGroup(group, wanted)` from `module/weapon-groups.mjs` rather than compare the string.
- **A material's `weightPercent` is read for weapons** as it is for armour and shields.

## Added in 3.721.26

For gear a sourcebook prints (R-0079; Echoes of Steel's Chapter 6). No new register.

- **`registerMaterial` reads three more properties:** `armourDrByType` (`{ bludgeoning: 1 }`: armour of the material adds that DR against that damage type, in the pool the superior traits use); `shieldHpMultiplier` (multiplies a shield's HP and no other item's); `weaponArmourRending` (a whole number added to the weapon's Armour Rending on a Strike, after quality has scaled the weapon's own, as ammunition's is; a weapon with no AR has that much).
- **An armour item's own DR against a damage type:** `flags.trg-prime.drByType = { bludgeoning: 2 }` on the item, added by `effectiveArmourDR(item, damageType)` to what its material and superior traits give.
- **A shield's own Versatile bash:** `flags.trg-prime.bashVersatile = "slashing"` (or bludgeoning, piercing) on the item: Shield Bash offers that type beside the shield's own, as Spikes offers piercing.

## Added in 3.721.25

One opening for Echoes of Steel's Armour Lock, approved by Graham on 6 December 2026 (R-0078).

- **`registerCastTargetRefusal(key, refuse, moduleId)`**: `refuse(ctx)` is awaited once a cast's target set is final (after its own target picker) and before the warp chooser, the check and the PP, with `{ actor, spell, spellData, targets, innate, itemCast, ritual }`; `targets` is the Actors targeted. A reason (a string) stops the casting and is shown to the player. Not asked of an area spell, a spell being stored, or a drunk potion. `registerCastRefusal` is unchanged: it is still asked first, before the picker.

## Added in 3.721.24

Three openings for Echoes of Steel Block 9, approved by Graham on 6 December 2026 (R-0077).

- **`registerDefenceOffer(name, { forAlly: true, protects: true, reachFeet, rangedOnly })`.** A `forAlly` offer with `protects` is put to allies within `reachFeet` of the attacked creature before the attack is rolled; the ally who takes it does not become the target. `use(actor, item, attack)` receives `attack.protectedUuid`, `attack.ranged` and `attack.allyDistance`. `requires(actor, item, event)` receives the same three on `event`. `rangedOnly` offers are put only against ranged attacks. Each `forAlly` offer is now held to its own `reachFeet`.
- **A warp's `mods.terrainMultiplier`** raises a `difficultTerrain` row's multiplier (3 is the core's formidable terrain). It never lowers it.
- **A `conditionRelief` row's `oncePerMinute: "<key>"`**: the reduction is refused for a creature reduced under that key within the last 60 seconds of world time, and a card line says so. Only a reduction that happened is timed.

## Added in 3.721.22

No new registration function. Four openings for Echoes of Steel Block 8b, approved by Graham on 6 December 2026 (R-0075).

- **`flags.trg-prime.thrownReturns = { firstIncrementOnly, label }`** on a carrier: a thrown weapon returns after the Strike and is not spent. With `firstIncrementOnly: true`, only when the target stands in the first range increment.
- **`flags.trg-prime.strikesProvokeNothing = { kinds, label }`** on a carrier: a ranged Strike of that kind ("thrown", "missile", or "ranged" for both) made within an enemy's reach offers no attack of opportunity.
- **`registerCriticalReaction(key, { known })`**: `known(ctx)` is awaited on the attacking client once a Strike's critical is known, before its injury and damage, with `{ attacker, target, weapon, severity, melee, thrown, attackGroup, attackForm, isReaction }`. It answers `{ raise: n, voidDamage: true, line, label }` or null. Raises add, to Deadly at most; a Deadly is not raised. With `voidDamage` the Strike deals no damage and its injury is still rolled. `trgPrimeStrikeResolved` then carries `damageVoided: true`.
- **A conditional's `when.reaction`** (a boolean): true for a reaction's check only, false for any other. An attack's context carries `reaction: true` for an attack of opportunity and for a reaction feat's Strike.

## Added in 3.721.21

No new registration function. Two openings from Echoes of Steel 0.11.0's live test, ruled by Graham on 5 December 2026 (R-0074).

- **`registerCheckReaction(key, { after, lateDC: true })`.** The reaction is also asked when the GM sets a check's DC after the roll. `after(ctx)` then receives `ctx.late === true`, `ctx.check === null`, and `actor`, `type` ("save" or "skill"), `subject`, `label`, `degree`, `succeeded`, `failed`, `total`, `dc`, `token`. Only `{ line }` is read from the answer; `reroll`, `modifiers` and `miss` are not. Asked once per card.
- **`helpers.castInnateOnce(actor, spellData, { uninterrupted: true })`.** Damage to the sustainer asks no Spell Concentration check for this cast. The spell as cast carries `flags.trg-prime.sustainUninterrupted`; its active-spell entry carries `uninterrupted: true`.

## Added in 3.721.20

No new registration function. Five openings and two helpers, asked for by Graham on 5 December 2026 for Echoes of Steel's archetypes (R-0073: "approve all" of Block 8's S1 to S6). Each is read from a declaration carrier (an applied effect or an active ability):

- **`flags.trg-prime.surpriseRoundAP = n`** (or `{ value, label }`): a creature SURPRISED in a surprise round is not skipped and starts its turn there with `n` AP (never more than the turn gives). The largest declared holds; a creature that is not surprised is untouched. `combat/surprise.mjs`. (S1: Constable.)
- **`flags.trg-prime.intoMeleeCoverWaived = { kinds: ["thrown"], label }`**: the Standard cover a target gains from being fired at in melee is waived for the kinds listed: `"thrown"`, `"missile"` (ranged and not thrown) or `"ranged"` (both). Other cover, the stray shot and the range penalty are untouched. `combat/ranged.mjs`. (S2: Hurling Master.)
- **A weapon enhancement's `ctx.thrown`**: `fn(weapon, actor, ctx)` is given `thrown: true` on the attack roll and the damage roll of a thrown Strike, so a provider can answer for thrown Strikes only (a dagger thrown, not a dagger in the hand). (S2: Hurling Master's +1 attack and +1 damage.)
- **`flags.trg-prime.improvisedAsGroup = { group: "Brawling", label }`**: the bearer's improvised attacks are made as weapons of that group (so a weapon enhancement and anything else that reads a weapon's group reaches them) and lose the standard -4; an item's own heavier penalty keeps what it has beyond the -4. `goods.mjs`. (S3: Bruiser.)
- **`flags.trg-prime.opportunityOnEnteringReach = { label, weaponTrait: "reach" }`**: its bearer is offered an attack of opportunity when an enemy that began its move outside their reach enters it, whether or not the move provokes (a creature immune to movement's reactions is immune). With `weaponTrait`, only while a ready melee weapon carries the trait, and the Strike is made with it. Beside the ordinary provoke; one reaction either way. (S4: Longarm Disciple.)
- **`flags.trg-prime.opportunityAnswers = { actions: ["shoveAttack", "tripAttack"], strideOnly: true, weaponTrait: "reach", label }`**: the ordinary movement offer gains a button for each action: the reaction is spent on that basic action against the provoker, at no AP, instead of the Strike. Only the core's Shove and Trip may be named. `strideOnly`: only when the move was a Stride. (S4.)
- **`flags.trg-prime.rageRules.fatigueMultiplier = 2`**: the Fatigued value a rage's end lays is multiplied (Revoke Rage, the minute running out, the effect switched off); the largest declared holds. `combat/rage.mjs`. (S5: Furious Rager.)
- **Helpers `rageRefusal(actor)` and `beginRage(actor, { degree, confused })`**: why Invoke Rage would refuse (or ""), and a rage begun as a successful Invoke Rage begins it (the effect, the temporary HP, Confused when asked). Nothing is rolled or spent. (S5: Reactive Rage, Invoke Mindless Rage.)

Not needed (S6, Dervish): a feat carrying **`flags.trg-prime.classMagic = { tradition: "divinity" }`** already changes its class's home tradition and keeps the casting ability (3.680.0).

## Added in 3.721.18

No new opening. The GM moves freely, asked (R-0071): a drag or keyboard move by the GM that a rule refuses asks the GM "Move anyway?"; the answer moves the token as a GM placement. A module that refuses a move in its own `preMoveToken` or `preUpdateToken` hook may honour the same answer: `gmMoveOverridden(tokenDocument)` from `module/combat/gm-move.mjs` is true for the length of that move, and `gmMayBeAsked(user, method)` / `askGmToMoveAnyway(tokenDocument, destination, reason)` ask the GM the same way.

## Added in 3.721.17

No new opening. A repair to 3.721.16's D51 (R-0070): a declared mounted pool above a creature's own AP maximum now stands. At the turn start `syncSharedAP` records on each half `flags.trg-prime.mountedApAllowance = { combatId, round, value }` (how far the pool is above that half's maximum), and the actor's clamp allows it for that combat and round, as it allows Time Stop's `apOverflow`. Written by the core; a module need not set it.

## Added in 3.721.16

No new registration function. Eleven openings, asked for by Graham on 4 December 2026 for Echoes of Steel's feats of the core's archetypes (R-0069: "Go ahead" for D51 to D58, "Core change" for D59, "Yes to both" for D60 and D61):

- **`flags.trg-prime.mountedActionPoints = { pool, perCreature, label }`** on the rider or the mount: at the start of the pair's turn the shared pool is `pool` in place of the lower of the two; neither half spends more than `perCreature` of it in a round (the AP gate refuses, naming the label). Each half's spending is kept in `flags.trg-prime.mountedApSpent`; a refund gives it back. `combat/mounted-ap.mjs`. (D51: Ride Like the Wind.) A dragged move spends from the pool without the share being asked first.
- **`flags.trg-prime.armourAmendment = { reduction, label }`**: the worn armour's damage for reducing a critical is lowered by the fraction (the damage kept rounded down); the largest holds. `combat/armour-amendment.mjs`. (D52: Hardened by Experience.)
- **`flags.trg-prime.shieldBonus = { db, dr, label }`**: `db` joins each shield's own DB bonus where Shield Focus and Shield Ally do (lost with it); `dr` joins a shield's base DR for a Shield Block, before BDB scales it (a shield with no DR gains none). One per label. `combat/shield-bonus.mjs`. (D53: Bulwark Stance.)
- **`flags.trg-prime.forbiddenActions = { actions: ["stride", "tumble"], label }`**: those action keys are refused before anything is spent, and a dragged move with nothing armed (a Stride) or with a forbidden action armed is refused. `combat/forbidden-actions.mjs`. (D54: Ironwall Stance, Valor Stance.)
- **`flags.trg-prime.criticalResistanceAgainst = { value, attackModes: ["melee"], label }`** on the defender: Critical Resistance added where a Strike's outcome is decided, against Strikes of the named mode ("melee" or "ranged"; any when none is named). One per label. `combat/critical-resistance-against.mjs`. (D55: Iron Crossguard.)
- **Defence rows (`defenceDC`) may name `when.attackModes: ["ranged"]` or `["melee"]`**, told by the Strike (`defenceDCBonus`'s `attackMode`), and are scoped by it. **`when.anyAttacker: true`** lets a row be scoped by its attack kind alone ("against spell attacks"). (D56: Evasive Layering.)
- **A one-attack effect may declare `{ against: "melee" }`**: spent by a melee weapon Strike only; the Strike's event carries `melee`, and the relay passes it. (D57: Ironwall Stance's "+2 base DR against the first melee attack made against you each round", laid again each round by the module.)
- **`opportunityOnMovement` may add `targetUuids: [uuid]` and `awayOnly: true`**: read only for a move by one of those creatures, and only one that ends farther from the bearer than it began. `movementEndsFarther`. (D58: Knight's Challenge.)
- **`flags.trg-prime.shieldBlockFor = { allyUuid, allyName, label }`** on an effect of the blocker: the next Shield Block is the ally's (their damage asked; the ally and the shield take what is left), as part of the reaction that laid it (no second reaction); the effect is spent by the block. (D59: Shielded Interpose.)
- **`flags.trg-prime.rangedAbility = { label, attack: ["strength"], groups: ["bow"], notTraits: ["mechanical"] }`**: for a ranged Strike with a weapon of a named group and none of the excluded traits, the better of Dexterity and the declared abilities. `combat/melee-ability.mjs` `declaredRangedAbilities`. (D60: Strongbow.)
- **A check reaction's `{ miss: true }` answer to an attack may carry `redirect: tokenUuid`**: the hit misses the creature struck, and the same roll (its dice, at the same multiple attack penalty, already paid) is then resolved against the named creature, its own DB and Critical Resistance deciding the hit and the severity. A check reaction's `after` context now carries **`critical`** (the severity, or null). (D61: Legendary Defender.)

## Added in 3.721.15

No new registration function. One opening, asked for by Graham on 4 December 2026 ("Please do it") for Echoes of Steel's Flying Blade (R-0068):

- **`flags.trg-prime.thrownAsMelee = { label, requiresConviction: true }`** on a declaration carrier of the attacker: on a **thrown** Strike, the attack roll's, the damage roll's and the declared rending's conditionals scoped to melee attacks (`when.attackModes: ["melee"]`) also apply; ranged-scoped ones still do. With `requiresConviction`, only while the attacker has at least 1 Conviction point. An exclusion (`when.not.attackModes`) is read against the Strike's own mode. The check config and conditional context carry **`alsoAttackModes`**; `trgPrimeStrikeResolved` carries **`meleeBenefits`** (a melee Strike, or a thrown one that declares this) and **`thrownAsMelee`** (the label), for a module's own melee rules; the card names the rule. The core's own feats that test "melee" in code are unchanged. `combat/thrown-as-melee.mjs`: `declaredThrownAsMelee`, `alsoAttackModesFor`. (D50: Flying Blade.)

## Added in 3.721.14

No new registration function; two new helpers. Nine openings, asked for by Graham on 4 December 2026 ("All of them please") for Echoes of Steel's class feats (R-0067):

- **`flags.trg-prime.convictionPerRound = { extra, label }`** on a declaration carrier: so many more Conviction points a round (extras add, one per label). The spend record now counts (`{ combatId, round, count }`). `conviction.mjs`: `convictionPerRound`, `spentThisRound`, `convictionRoundSpent`. (D40: Tactical Fortune.)
- **`flags.trg-prime.opportunityOnMovement = { label, damageMode }`** on an applied effect: an attack of opportunity offered on **any** move the bearer's foe begins within its reach, provoking or not, on a card naming the rule. `damageMode` "none" (the hit deals no damage and no injury), "critical" (only a critical does) or "normal"; the most generous declared holds. `rollWeaponAttack`'s `opportunityRule`; `trgPrimeStrikeResolved` carries `opportunityRule` and `damageWithheld`. What the hit does instead is the module's. `combat/opportunity-rules.mjs`: `declaredMovementOpportunity`, `opportunityRuleWithholds`, `movementStartsInReach`. (D41: Hold the Line, Hampering Strike, Anchor the Advance.)
- **`flags.trg-prime.injuryRollBonus = [{ value, label, requires: ["raging"], minBab }]`** on the attacker's carriers: added to the injury roll of a critical it scores on another creature; the largest of one label holds. `combat/injury-roll-bonus.mjs`. (D42: Critical Rager.)
- **A critical reaction's `after` answer may carry `bleedBonus: n`** (the bleed this injury inflicts raised by n) **or `reroll: true`** (the injury roll made again, the second standing, before any lowering). Every `after` answer is now asked; the first lowering still holds. (D43: Arterial Wound; D44: Furious Resilience.)
- **`flags.trg-prime.rageRules = { revokeApReduction, fatigueSeconds, label }`**: Revoke Rage costs less when the rage ends (never below 0); the shortest declared fatigue duration replaces the hour. Helpers **`isRaging(actor)`** and **`endRage(actor, { fatigue })`**. `combat/rage.mjs`: `declaredRageRules`, `revokeRageApCost`; `rage-workflow.mjs`: `rageFatigueSeconds`. (D45: Raging Will, Raging Recovery.)
- **`flags.trg-prime.environmentalResistance = { label }`**: Chapter 12's environmental damage halved (rounded down). **`flags.trg-prime.exhaustionDC = { value, label }`**: the Exhaustion check's DC moved. `environment-declarations.mjs`. (D47: Primal Endurance.)
- **A weapon rule's answer may carry `thrownRangePenalty`** (the penalty per range increment for a thrown Strike, −4 to 0, the gentlest holding) **and `thrownDamageAbility: "dexterity"`** (a thrown Strike adds Dexterity to damage when it is higher; Rage and Weakened then leave it). `rangeIncrementPenalty`'s `penaltyPerIncrement`. (D48: Distance Thrower; D49: Finesse Thrower.)

## Added in 3.721.13

No new registration function. Two openings, asked for by Graham on 4 December 2026 ("Core changes") for Echoes of Steel's racial feats (R-0066):

- **`flags.trg-prime.oversizedGrip = { penalty, label }`** on a declaration carrier (applied effect or active ability) of the wielder: a weapon two sizes larger than the wielder can be held in two hands, and a weapon one size larger in one hand when the weapon carries **`flags.trg-prime.oversizedOneHand: true`** (otherwise it takes two, as normal, with no penalty; the 2-Handed trait always keeps two). Either costs `penalty` on the weapon's attack rolls and maneuvers ("<label> (two sizes larger)" or "(one size larger, one hand)"). Held in one hand, it is not two-handed for the ×1.5 Strength. Read through the item's own actor (`item.parent`). Helpers in `held-items.mjs`: `declaredOversizedGrip`, `oversizedGripState`, `oversizedGripAttackRow`, `oversizedOneHandSet`, `OVERSIZED_ONE_HAND_FLAG`. (D36: Titan's Grip.)
- **`flags.trg-prime.flatFootedReactions = { label }`** on a declaration carrier: the Flat-Footed block on Reactions is waived once the creature has started a turn in the running combat. The combat stamps each combatant **`flags.trg-prime.actedInCombat: true`** at the start of its first turn. Confused, Full Defence, a fumble and a declared no-Reactions effect still block. Helpers in `combat/reactions.mjs`: `declaredFlatFootedReactions`, `actorHasActedInCombat`, `flatFootedReactionsWaived`, `ACTED_IN_COMBAT_FLAG`. (D38: Regal Defence.)

## Added in 3.721.12

No new registration function. Six openings, asked for by Graham on 4 December 2026 for Echoes of Steel's racial feats (R-0065):

- **`flags.trg-prime.acpReduction = { amount, categories: ["medium", "heavy"], perPiece, label }`** on an applied effect or an ability (a feat declares it on its transferred effect): the armour check penalty is reduced by `amount` while armour of a named tier is worn (any armour when `categories` is empty), once off the total, or `amount` × each such penalised piece with `perPiece: true`. Read after Iron Walker and Armour Exemplar; never below 0; one label counts once. See `armour-check-reduction.mjs`. (D32: Armoured Grace.)
- **An ally aura may declare `whileConscious: true`** (nothing while its source is Unconscious, Dying or Dead) **and `mustSee: true`** (nothing to a Blinded creature, nor while the source is Invisible). The auras are redrawn when those statuses come and go. See `ally-aura-effects.mjs`. (D33: Beacon of Hope, Harmonious Aura.)
- **`rollWeaponAttack(actor, weapon, { charge: true })`**: the Strike is a Charge's. Charge sets it; `trgPrimeStrikeResolved` carries `charge`. (D34.)
- **`registerWeaponEnhancement`'s `fn(weapon, actor, ctx)`**: ctx is `{ charge }` where a Strike is rolled (`{}` elsewhere). An answer may add **`baseDice`** (extra dice of the weapon's own base damage, D34: Minoth Horns on a Charge), **`traits`** (the Strike gains them, as Lunge's Reach is granted; D35: Giant's Reach) and **`rangeMultiplier`** (a thrown attack's range increments; the largest answer holds; D35: Mighty Throw).
- **`flags.trg-prime.tradeoffWaivers` rows may carry `dc`**: the option's new per-unit price (absent: 0, as before; the cheapest declaration holds). **`flags.trg-prime.tradeoffOptions = [{ actions, key, label, dc, repeatable, effect }]`** adds a "raise the difficulty" option to the named actions for the character carrying it. See `difficulty-tradeoffs.mjs`. (D37: Imperial Grace, Noble Grace.)
- **A critical reaction's `before` answer may carry `advantage: true`**: an edge on the injury roll for the creature that scored the critical, as a Harmony Edge rune gives. (D39: Godly Bloodline.)

## Added in 3.721.11

No registration function. Three declarations, asked for by Graham on 4 December 2026 for Echoes of Steel's Warmage spells (R-0064):

- **`flags.trg-prime.damageReduction = { amount, label }`** on an applied effect: the next blow to reach the creature has its HP damage reduced by `amount` after its defences (DR, resistances, weaknesses, immunities) and before Delayed Respite, temporary HP and Sacrificing Shield. The effect is deleted by that blow. Not spent in stasis or by a redirected wound. A spell lays it with a `declare` row (`flags: { damageReduction: { amount, label } }`), which a bonus warp (`bonusValue`) grows. A critical injury and the attack's other effects are untouched. See `combat/damage-reduction.mjs`.
- **A live emanation row carrying `freezeMembership: true`**: the area's members are fixed at the cast and keep the row's effect wherever they go, as the `freezeMembership` warp does, with nothing to buy. See `magic/emanation.mjs` `membershipFrozen`.
- **`maxTimes` on a warp option** (a whole number of at least 1, or `"unlimited"`): how many times the chooser lets it be bought, over its own reckoning from the mods. Each purchase costs its PP. See `magic/spell-warp.mjs` `authoredMaxTimes`.

## Added in 3.721.10

One registration function, and two declarations, asked for by Graham on 4 December 2026 for Echoes of Steel's Warmage (R-0063):

| Function | Arguments | What it does |
|---|---|---|
| `registerStrikeSecondaryOffer` | `key, offer, moduleId = null` | Secondary damage offered once a Strike's blow has landed: `offer({ attacker, target, weapon, damageTaken, critical, melee, attackForm, damageType, damageCase })` is awaited on the attacking client after the main damage is applied and HP damage was taken (not in stasis, not on a flat replacement). It may ask the player. Answers `{ packets: [{ dice, type, label, mundane }], line }` or null; the packets join the Strike's own secondary damage (runes, riders) and are rolled, met against the target's defences, applied and told to `trgPrimeSecondaryDamage` as a rune's are. Magical unless `mundane: true`. See `combat/strike-secondary-offer.mjs`. |

- **`flags.trg-prime.repertoire.traitsAny = ["Alteration", "Invocation", "Warding"]`** on a class item (or the actor): the class's repertoire picks and swaps are limited to spells carrying any of those traits (a school is a trait). The pick's title names them. Spells from other sources are untouched. See `magic/repertoire.mjs` `repertoireTraitRule`.
- **`flags.trg-prime.classCasting = { class, label, armourAllowed: ["light", "medium"], defensiveDcAdd, defensiveNeedsFocus }`** on an ability or an applied effect: for a spell cast through that class (its repertoire picks, its specialist spells and, since 3.721.110, a spell added by hand of its tradition and schools; never innate or item casts), worn armour of the named tiers is not prohibited, and Defensive Casting costs `defensiveDcAdd` instead of +5 (with `defensiveNeedsFocus`, only with the casting focus in hand). Declarations join: tiers by union, the cheapest price. The card names what was excused and the price. See `magic/class-casting.mjs`.

## Added in 3.721.9

No registration function changed. Five openings, asked for by Graham on 4 December 2026 for Echoes of Steel's Bravo (R-0062):

- **`resolveAction(actor, action, { degreeShift, degreeShiftBy })`**: this one check's degree is moved by a named shift from `dice/degree-shift.mjs`. `"stepUp"` reads every degree one step higher (a Heroic stays). `degreeShiftBy` names the rule on the card. An unknown name is ignored.
- **`rollWeaponAttack(actor, weapon, { criticalRaise: { steps, deadlyInjuryModifier, label } })`**: the Strike's result is raised: a hit is a Minor critical, a Minor a Serious, a Serious a Deadly; a Deadly adds `deadlyInjuryModifier` to its injury roll. A miss is unchanged. See `combat/critical-raise.mjs`. (`criticalBoost.severityUp` is unchanged and still steps only the damage dice.)
- **A check reaction's `after` answer may carry `modifiers: [{ label, value, type }]`**: added to the check after the roll and the outcome rebuilt, as Conviction's die is. The first such answer ends the asking. For an attack, a save or a skill check.
- **`flags.trg-prime.flatFootedTargets = { targetUuids, label }`** on an effect on the ATTACKER: every Strike of theirs at a named creature treats it as flat-footed, as `treatAsFlatFooted` does for one Strike (the bonus, and everything that asks whether the target is flat-footed).
- **`flags.trg-prime.opportunityOnApproach = true`** on an effect: its bearer is offered an attack of opportunity when an enemy's provoking move brings it from outside 5 feet into a square adjacent to them. One offer a move from each reactor.

## Added in 3.713.0

| Function | Arguments | What it does |
|---|---|---|
| `registerWeaponEnhancement` | `key, fn, moduleId = null` | One weapon's temporary enhancement (Eldritch Arts 0.18.0, C-EA11-1): `fn(weapon, actor, ctx)` (ctx since 3.721.12) → `{ label, attack, attackType, damage, damageType, packets, reloadReduction }` or null. See `module/weapon-enhancements.mjs`. |
| `registerCraftingWorkModifier` | `key, fn, moduleId = null` | A Create project's time (C-EA11-2): `fn({ actor, featNames, project, ranks })` → `{ label, ranks, valueFactor }` or null. Time only; never the check, the DC or the cost. |

## Added in 3.697.0

No module-facing function changed. Additions inside the core that a module may rely on:

- **Markers** `longArm` and `innerFocus` (`magic/markers.mjs`), usable in any spell row `{kind: "marker", marker: …}`.
- **`familiarSpellAdders(familiars, {distanceTo})`** (`magic/spell-adder.mjs`): any familiar carrying an ability named Spell Battery is a +1 Spell Adder within 30 ft. A sourcebook familiar ability of that name is counted automatically.
- **`familiarSpeedEntries(abilityNames, movement)`** (`familiar-derive.mjs`): Fast Movement on any familiar, core or module.
