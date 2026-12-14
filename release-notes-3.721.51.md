# TRG Prime 3.721.51 — the Arcanist keeps the Spellbook

14 December 2026. R-0112. Graham: "At the moment, Arcanist does not grant the character a spellbook (like a wizard or archmage) and instead has its own system built into the magic tab. This is very confusing, can we please address and fix it." His rulings the same day (Q1–Q4) follow. **One migration** (3.721.51; see below).

## The Arcanist feat grants the Spellbook (Q1)

"You gain a spellbook containing four arcane cantrips." Taking the Arcanist feat now hands over the core **Spellbook** gear item, the one the Wizard, Archmage, Archivist and Spellblade keep. The grant is derived from the feat's casting style (`archetypeGrantedGear`, `magic/archetype-spellbook.mjs`), so the feat pack is not edited. A Spellbook already held (a class's) is not granted twice.

The Arcanist's book is grown from that item: its four cantrips (**Add Cantrip**) and its levelled spells (**Add Spell**, one free addition per Minor, Major or Master Arcane Caster slot, as ruled on 29 October), with the counts beside them. Rows open the spell. An open Spellbook re-draws when a spell is written in, prepared or removed.

Removing the Arcanist feat removes the book it granted, unless a book-keeping class is also on the sheet; then the book stays, re-stamped as the class's. Removing the class leaves it with the Arcanist the same way (`bookKeeperAfter`, `grant-cleanup.mjs`).

## One Arcanist card on the Magic tab (Q2)

The Magic tab keeps one **Arcanist — Memorisation** card for the day: today's two cantrips (Prepare Cantrip, Clear Prepared) and the feat spell slots that memorise from the book (Arcane Knight, Minor, Major, Master), with **Open Spellbook**. The separate "Arcane Spell Slots" card no longer appears for an Arcanist; a slot of another tradition keeps its own card. The book-growing buttons are no longer on the Magic tab. Animist, Gleeman and Priest cards are unchanged.

## Existing Arcanists are migrated (Q3)

On first load as GM: an Arcanist with no Spellbook is given one from the gear pack; an Arcanist holding a Spellbook that nothing granted (added by hand) has it adopted as the Arcanist's. No spell is moved: the book's cantrips and spells already live on the character. World and unlinked token actors. Reported in the migration summary.

## A book class with Arcanist: one item, two sections (Q4)

A Wizard (or Archmage, Archivist, Spellblade) who takes Arcanist keeps one Spellbook item. It shows the **Class Spell Book** with its own slots, counts and Add to Book, and **Arcanist's Spell Book** under its own heading with its cantrips, levelled spells and counts.

## Also

- A derived grant counts as a declaration (`declaresGrants(system, fields, item)`), so an Arcanist feat granted by something else still owes its book.
- The slot warning "no spell in your spellbook fits" now points at the Spellbook's Add Spell.
- The Spellbook's "doesn't keep a growing spell book" note appears only when the owner has neither a book class nor the Arcanist feat.

Tests: `verify-fixes-3721-51`, `mutate-fixes-3721-51`.
