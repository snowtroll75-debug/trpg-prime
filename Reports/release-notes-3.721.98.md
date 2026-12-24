# TRG Prime 3.721.98 — four fixes from the table (R-0163 to R-0167)

24 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95. Asked for by Graham, 24 December 2026, and released at his instruction the same day ("Yes"). Cutting Words before a skill check: asked, and ruled "No".

## R-0163 — a creature that is down threatens nobody

"Dead or dying creatures still seem to be prompting for an attack of opportunity."

- **Found:** the turn start withholds a fallen creature's reaction, but one that falls mid-round keeps the reaction it was given. Dying and dead creatures are Flat-Footed, so the ordinary rule already refused them the attack, and what the table saw was the GM's "No Attack of Opportunity … nobody in reach can answer" card naming them on every move past; a Dying creature with Improved Combat Reflexes (which waives Flat-Footed once a round) was offered the attack itself.
- **Changed:** a creature that is Dead, Dying, Unconscious or Petrified is left out of those who threaten (`downReason`, `opportunity.mjs`): not offered, not listed as blocked. One that falls after an offer was posted cannot answer it.
- **Not changed:** Paralyzed (it "can't act except" as the GM allows); other reactions (defence offers, death guards); who provokes.
- **Live:** Foundry v14 build 367, world "Test", as Testing Dude (GM), the changed files over 3.721.97. An encounter of four test creatures in its second round. A living enemy walking out of two allies' reach: the card offered both their Attacks of Opportunity. A creature Dying 2, hostile to the mover, holding a reaction, beside it as it walked away: no card of any kind. A creature killed outright (massive damage, reaped from the encounter), beside a mover that walked away: no card. Read off the two fallen creatures before the walk: both Flat-Footed, the dead one no longer in the encounter, so under 3.721.97 neither was eligible and each was listed on the GM's "No Attack of Opportunity … nobody in reach can answer" card; with Improved Combat Reflexes, which waives Flat-Footed once a round, the Dying one would have been offered the attack. Not tested live: that feat on a Dying creature, Unconscious and Petrified, a card answered after its reactor fell.

## R-0164 — Kip Up removes Prone

"Kip Up use does not remove the prone condition."

- **Found:** Kip Up had no row in the table of conditions an action applies, so its card said the character stood and Prone stayed.
- **Changed:** Success and Failure ("You stand normally") remove Prone; a Fumble ("You freeze failing to move") does not.
- **Its AP is charged (R-0167).** Graham, asked whether Kip Up's AP should be charged automatically: "Yes". In an encounter a Failure spends 1 AP, the Stand action it becomes; with no AP left there is nothing to stand with, so Prone stays and the card says so. A Fumble wastes 1 AP, or nothing when none is left. Out of an encounter nothing is counted. The Stand action raises no reaction of its own in the system, so nothing is raised for a Failure.
- **Live, R-0167:** Foundry v14 build 367, world "Test", as Testing Dude (GM), a test character in an encounter on its own turn, Kip Up rolled with the dialogs skipped. Failure with 3 AP: 2 AP after, Prone removed, "Standing normally costs 1 AP (the Stand action)". Failure with 0 AP: Prone stays, "No AP left for the ordinary Stand: you stay Prone". Fumble with 3 AP: 2 AP after, Prone stays, "1 AP is wasted". Fumble with 0 AP: "No AP left to waste". Success twice: AP unchanged, Prone removed. The test character, its token, the encounter and the cards were deleted afterwards.
- **Live:** Same session. A test character, Prone, Kip Up rolled seven times with the dialogs skipped: Success twice (Prone removed), Failure twice (Prone removed, "You stand normally"), Fumble once (Prone stays, "You freeze"). Not tested live: from the sheet's skill chooser.

## R-0165 — Unyielding Tenacity is asked at the moment it answers

"Unyielding Tenacity should also prompt when the character first goes into dying that day."

- **Found:** a Use button only. By the time it could be pressed the character was Dying and unconscious.
- **Changed:** the feat is a death guard (`featDeathGuardCarriers`), asked of the character's own player when damage would take it to 0 HP: a reaction, once a day by the feat's own counter (no counter with Incredible Tenacity, as its Use button), not against a blow that kills outright. Held, it leaves 1 HP, no Dying, Injured one higher, and the note on recurring damage and bleed. The Use button stays for the table.
- **Live:** Same session, out of an encounter. A test character at 30 HP with the feat (1 use) dealt 31: asked "would be reduced to 0 HP … Use Unyielding Tenacity (once per day) (a reaction) and stay at 1 HP, gaining Injured 1?"; Yes left it at 1 HP, not Dying, not Unconscious, Injured 1, the feat at 0 uses, with the card and the bleed note. Dealt 5 more the same day: not asked, "cannot answer this blow — no uses remain today", and it fell Dying as usual. Not tested live: in an encounter (the reaction spent, none left), "Not now", a player answering from another client, Incredible Tenacity, a blow that kills outright.

## R-0166 — Cutting Words is offered when an enemy attacks

"The spell Cutting Words should prompt a reaction in the same way that Stone Shield does."

- **This supersedes part of the ruling of 28 August 2026** ("It should be triggered only by the caster of the spell … the player with the spell would cast the spell and select an eligible target"). The cast from the sheet remains; the offer is added.
- **Changed:** two defence offers (`registerCuttingWordsOffers`). The creature attacked, if it has the spell, is asked before the roll. On a Strike, an ally of the creature attacked who has the spell is asked whether to protect it. Offered only when the spell can be cast today, the PP is there, the attacker is an enemy within the spell's range and carries no Cutting Words penalty already. Yes is the ordinary cast at the attacker.
- **Not offered:** before a skill check (the trigger's other half; nothing in the core asks before one); to an ally on a spell attack, a bomb or a spiritual weapon (the core asks allies on a Strike only).
- **To know:** when an ally answers, no other ally is asked about that attack (the first reaction taken ends the asking, as before).
- **Live:** Same session, out of an encounter, one GM client. A test caster with the spell and 10 PP, struck by an adjacent enemy: after the Strike's target list, "Reaction — ZZ98 Bard … Take a reaction before the attack is rolled? Cutting Words"; taken, the spell's own Warp and Casting Conditions questions and casting check followed, the enemy failed its Will save, "-2 circumstance penalty to their next attack roll", and the Strike that then rolled carried "Cutting Words (ZZ98 Bard) Circumstance -2"; 1 PP spent, nothing left waiting on the enemy. With 0 PP the offer's own check answered "needs 1 PP". The same enemy striking an ally beside it: the caster was asked "React to protect ZZ98 Ally before the attack is rolled?"; No reaction, and the Strike rolled with no penalty. Not tested live: a player answering from another client (the wait is 30 seconds from the question to the end of the cast, as for Stone Shield, and the cast has two questions of its own), in an encounter, out of range, a spell attack, a second caster.

## Checks

- `verify:names`, `verify:callers` and `verify:self` pass.
- `verify-fixes-3721-98` (45 checks) passes; `mutate-fixes-3721-98`: all 37 mutations caught.
- All 513 per-rule verify files pass on this version, `verify-checks-read-source` included; run again in full after R-0167 was added.
- After R-0167: the 104 mutation files that read `action-workflow.mjs` or `basic-action-conditions.mjs` were run again and all pass; no older anchor in those two files moved.
- Mutation files: 161 of 508 run on this version, all pass: every one that carries the version anchor and every one that reads a changed file (the two longest, `mutate-fixes-3685-3b` and `mutate-checks-read-source`, not run). A static count of every mutation anchor against the eight changed files found four older anchors moved by the first draft (`mutate-block9-core`, `mutate-ff30-codex`, `mutate-ea-block5c-core`, `mutate-fixes-3721-54`); the code was reshaped to keep them whole, and none is moved now.
- After the live session two lines were reshaped for that reason, with no change of behaviour intended and NOT re-run live: the order of two tests in the filter that leaves a down creature out, and Unyielding Tenacity's question, whose "gaining Injured 1" is now its own sentence ("You gain Injured 1.").
