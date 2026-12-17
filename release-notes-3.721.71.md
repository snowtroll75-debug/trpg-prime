# TRG Prime 3.721.71 — derived fields are not saved back (R-0133)

17 December 2026. No migration, no compendium changes.

Graham, 17 December 2026: "please fix the field, I cannot having it displaying the wrong value."

- Maximum HP is worked out from size, Constitution, class HP per level, level and Other every time a character is prepared, and that is the value every sheet, token bar and roll uses. The character sheet's read-only maximum-HP box was also being saved back whenever anything on the sheet was edited, so the character's stored data held a copy that went out of date as soon as the character changed (the ZZ SW Wizard: 150 stored, 130 actual).
- The box is now shown only, never saved. The same applies to a character's Conviction maximum, the Weight Allowance and Reach, which had the same fault. An NPC's Conviction maximum is still typed by the GM.
- Stale copies already stored are left as they are: nothing reads them.
