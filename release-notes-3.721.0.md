# TRG Prime 3.721.0: trained fists can deal their Versatile type by default

28 November 2026. Branch `fix/powerful-fists-default-bludgeoning`, on top of 3.720.1.

- **Install over 3.720.1,** then Inner Tempest 1.1.2, which needs this release.
- **No migration** in the core. Inner Tempest 1.1.2 brings existing characters into step itself.
- **Other companion modules:** none needs an update. Pillars of Faith 0.12.6 and Eldritch Arts 0.18.3 declare no trained fists and call none of the changed code.

## Changed: Powerful Fists deal bludgeoning by default

- **Asked for:** by Graham on 28 November 2026: "in reality most characters will always choose Bludgeoning as default damage. When a character has this ability, can you please make Bludgeoning the default and Subdual the versatile option."
- **Before:** a Disciple's Unarmed Strike asked "Subdual (normal)" or "Bludgeoning (Versatile)", with Subdual ticked.
- **Now, with Inner Tempest 1.1.2:** the same question reads "Bludgeoning (normal)" or "Subdual (Versatile)", with Bludgeoning ticked. Pressing Attack without touching it deals bludgeoning.
- **Still asked on every Strike,** each Strike of a Flurry of Blows included, so subdual is one click away.
- **Unchanged:**
  - the 1d6 die, the +1 total damage per 3 BAB, and what the blow counts as;
  - Fist of Rock: its fists are bludgeoning and nothing is asked;
  - metal bracers: the Strike is a gauntlet attack;
  - Tiger and Wolf Stance: the stance's type is the Strike's, without a question;
  - every rule that looks for "the Unarmed Strike". The fists item itself is not rewritten and is still the subdual natural attack.

## Fixed: the damage button on trained fists

- **Found while making the change.** The Unarmed Strike's own damage button (damage rolled without an attack) read the bare item. For a Disciple it rolled the right die and the right bonus, but dealt subdual and offered no choice.
- **Now** it asks the same question as the Strike, in the same order. Fist of Rock still wins there too.
- **A held blow landing** (Black Lotus) with no type recorded deals the default type.

## For module authors

- `flags.trg-prime.unarmedDamage.versatileDefault: true`, beside `versatile`. Only `true` counts, and only with a Versatile letter in the same row.
- The Strike's view of the fists carries `versatileDefault: true`; `strikeTypeChoices` puts the Versatile type first for such a view. The choices keep their sources, "normal" then "Versatile".
- A fist that already has a Versatile trait of its own keeps its own order.

## Testing

- `verify-fixes-3721-0`: 24 checks. `mutate-fixes-3721-0`: 25 mutations, all caught.
- All 416 per-rule verify files passed, with `verify-no-undefined-names` and `verify-rules-have-callers`. Four (`verify-prison`, `verify-runemage`, `verify-seers-vision`, `verify-spell-range`) failed in the sweep while a module run held the pack files open, and passed when run again alone.
- The eight other mutate files anchored on the changed code passed: `mutate-block3-core` (62), `mutate-block6-core` (49), `mutate-block7-core` (74), `mutate-unliving-mechanisms` (46), `mutate-attack-forms` (13), `mutate-ff30-block13` (9), `mutate-chapter6-gear-171-180` (84) and `mutate-release-links` (5).
- **Inner Tempest 1.1.2 against this release:** every verify file passed except `verify-block5`, which needs the sourcebook text and could not be run here. Every mutate file passed except `mutate-block5` (not run, the same reason) and the one known `mutate-block8` survivor (Root stacking).
- **Not run:** `verify-checks-read-source`, `verify-checks-can-fail`, the roughly 110 other mutate files that touch `attack-workflow.mjs`, and the Pillars of Faith and Eldritch Arts suites.
- **Live verification: passed,** 28 November 2026 (`live-testing-report-3.721.0.md`): the Strike's question and both answers, the damage button, Flurry of Blows asking on each Strike, the Brawler, and the start-up correction. No core defect. One module defect, fixed in Inner Tempest 1.1.3.
