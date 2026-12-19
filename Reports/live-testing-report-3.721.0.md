# Live testing report: TRG Prime 3.721.0 with Inner Tempest 1.1.2

28 November 2026. Tested in Graham's "Test" world (Foundry 14.367) at localhost:30000, in Chrome as Testing Dude (GM), after Graham installed both releases. No players were connected. Every actor, token and chat card made for the test was deleted afterwards; the world is back to its 15 actors.

**Result:** the change works in play. One defect was found, in the module, with no effect seen in this run; it is fixed in Inner Tempest 1.1.3. One sentence of the 1.1.2 release notes was wrong and is corrected.

## What was tested, and what happened

**Installation**
- TRG Prime 3.721.0 and Inner Tempest 1.1.2 are active.
- The pack's Powerful Fists and Brawler both declare the default and carry the new *Automated* sentence.

**The Strike** (a new character with Powerful Fists from the pack and the core Unarmed Strike, against an NPC with 30 HP)
- **The question:** titled "Unarmed Strike — Versatile". It reads "Bludgeoning (normal)", ticked, then "Subdual (Versatile)".
- **Attack pressed without touching it:** a minor critical. The damage card reads "8 Bludgeoning damage (2d6)", the injury was rolled on the Bludgeoning table, and the target went from 30 to 22 HP.
- **Subdual chosen:** a hit. The card reads "4 Subdual damage (1d6)".
- **The die** is 1d6 in both.

**The damage button** (damage rolled without an attack)
- **With Powerful Fists:** the Damage dialog now opens with the same two choices in the same order. Rolled as it stood: "4 Bludgeoning damage (1d6)". Rolled with Subdual chosen: "2 Subdual damage (1d6)".
- **Without Powerful Fists** (a plain character with the Unarmed Strike): no type question, as before.

**Flurry of Blows**
- The target was asked once. The type was asked on each of the two Strikes, with Bludgeoning ticked both times. Both Strikes missed, so no Flurry damage was seen.

**The Brawler**
- A Brawler's damage button gives the same question in the same order.
- With `versatileDefault` set to `false` on the Brawler feat, the old order returns: "Subdual (normal)", "Bludgeoning (Versatile)".

**Characters who already had the ability** (copies made as 1.1.1 had them: no default, the old sentence; then the world reloaded)
- **Powerful Fists:** given the default and the new sentence at start-up.
- **Brawler:** given the default and the new sentence at start-up.
- **A copy set to `false` by hand:** not rewritten.

## Found

1. **The start-up correction read the prepared item, not the stored one (module).**
   - An owned ability inherits its pack entry's declarations when it is prepared (the core's Codex inheritance). So a Powerful Fists copy made under 1.1.1 already reads the default once the pack index is built, whatever its own copy holds.
   - The correction passed over any copy that already read the default. Shown in the world: for an old copy made after start-up, the installed function returned nothing to write, and the card kept its old sentence.
   - At start-up in this run the correction ran before the index was built, so both old copies were corrected. That order is not guaranteed.
   - Only the card's sentence was at stake: the Strike's behaviour is right either way, through the inheritance.
   - **Fixed in Inner Tempest 1.1.3:** the correction reads the stored copy.
2. **A wrong sentence in the 1.1.2 release notes.** They said a GM could give one character the old order by setting `versatileDefault` to `false` on their copy. That holds for the Brawler (a feat). For the Disciple's Powerful Fists (an ability) the pack's declaration is inherited over the copy: the hand-set copy still asked with Bludgeoning ticked. To opt one Disciple out, the copy must also set `flags.trg-prime.codexInherit` to `false`. Corrected in the 1.1.3 notes.

## Not tested

- A Flurry of Blows that hits, and Disciplined Flurry's third Strike.
- Fist of Rock, metal bracers, and Tiger or Wolf Stance beside Powerful Fists.
- A held blow landing (Black Lotus).
- The start-up correction of an unlinked token's own copy.
- A player's client.
- Inner Tempest 1.1.3 itself, which is not installed yet.
