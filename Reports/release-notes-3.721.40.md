# TRG Prime 3.721.40 — the Skills tab in two columns, details on demand

10 December 2026. Contains 3.721.39. Built on branch `feat/skills-two-columns`.

## R-0100

**Asked by Graham:** show only Skill, Ranks, Class and Total all the time, keep the rest behind a button next to the skill name, and split the skills into two even columns.

- **Two columns, side by side.** The skills fill down then across (as ruled): the first half alphabetically on the left, the rest on the right. An odd count puts the extra skill on the left. They stay side by side at any sheet width; on a very narrow sheet a long name is shortened.
- **Only Skill, Ranks, Class and Total are shown.** Click the skill's name to roll it, as before.
- **The sliders button next to each name opens its details under the row**: Attribute, Racial, Item, Status, Other and the DC. For a skill you added yourself, its name and the delete button are there too. Press the button again to close it.
  - Changes save as you make them, as before, and an open panel stays open while you edit.
  - Several panels can be open at once.
  - **Add Skill** opens the new skill's details straight away, so you can name it.
- **Specialist Skills is unchanged**, as ruled.
- No migration; nothing stored changes.

## Testing

- 241 of 241 harnesses pass, including the new `verify-fixes-3721-40` (29 checks) and `mutate-fixes-3721-40` (23 of 23 caught).
- Live-tested in the Test world:
  - two even columns;
  - details open under the row and stay open while editing;
  - edits save whether a panel is open or closed, without losing hidden values;
  - Add Skill opens the new skill for naming;
  - rename, roll and delete work;
  - two columns hold down to a 520 px sheet.

Details in the repair log, R-0100.
