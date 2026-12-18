/**
 * THE WONDROUS ITEM BUILDER'S SCREEN (3.721.56, R-0117; Graham's ruling 11:
 * "a proper screen, and a built item can be edited").
 *
 * One line per ability, each showing only what that kind of ability needs:
 * the saves to tick, the skill and its actions, the damage types, the spell.
 * The adjustments are never chosen; they are shown, in words, as they follow
 * from the line (`wondrous-build.mjs`), beside the line's level and price.
 * Building and editing are the same screen and the same function.
 */

import {
  BONUS_TYPES, BUILD_SAVES, BUILD_STATS, DB_ASPECTS, DEFAULT_TYPE, ENERGY_TYPES, MAX_VALUE,
  PHYSICAL_TYPES, SAVE_PART_TRAITS, TYPED_KINDS, builtWondrousFields, describeLine,
  lineAdjustments, normaliseLine, priceBuild
} from "./wondrous-build.mjs";
import { WONDROUS_ADJUSTMENTS } from "./wondrous.mjs";
import { SKILLS } from "./config.mjs";
import { SKILL_ACTIONS } from "./data/skill-actions.mjs";
import { deletionValue } from "./deletion.mjs";

const SYSTEM_ID = "trg-prime";

const KIND_LABELS = Object.freeze({
  stat: "Ability score bonus", skillBonus: "Skill bonus", saveBonus: "Saving throw bonus",
  dbBonus: "DB bonus", drBonus: "DR bonus", baseDR: "Base DR",
  energyResistance: "Energy resistance", physicalResistance: "Physical resistance",
  spell: "Spell", spellAdder: "Spell Adder"
});

/** Each adjustment in words, for the line's "how it is priced". */
const ADJUSTMENT_WORDS = Object.freeze({
  oneSave: "one save only", twoSaves: "two saves only", onePartOfSave: "one part of a save",
  somePartsOfSave: "several parts of a save", oneSkillAction: "one skill action",
  someSkillActions: "several skill actions", specificDBAspect: "one aspect of DB",
  situationalStat: "situational", extraEqualStat: "an extra equal stat",
  offTypeDB: "not a status bonus", offTypeDR: "not a status bonus", offTypeSave: "not a resistance bonus",
  offTypeSkill: "not a status bonus", limitedUse: "limited use", prerequisites: "restricted to some users"
});
const LEVELS = new Map(WONDROUS_ADJUSTMENTS.map((a) => [a.key, a.levels]));

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const cap = (s) => String(s ?? "").charAt(0).toUpperCase() + String(s ?? "").slice(1);
const skillLabel = (key) => SKILLS[key]?.label ?? cap(key);
const actionsFor = (skill) => SKILL_ACTIONS.filter((a) => (a.skills ?? []).includes(skill)).map((a) => ({ key: a.key, name: a.name }));
const actionName = (key) => SKILL_ACTIONS.find((a) => a.key === key)?.name ?? key;

/** The classes and races the world's compendiums hold, for a restriction. */
async function namesOfType(type) {
  const names = new Set();
  for (const pack of game.packs ?? []) {
    if (pack.documentName !== "Item") continue;
    try {
      const index = await pack.getIndex({ fields: ["type"] });
      for (const entry of index) if (entry.type === type) names.add(entry.name);
    } catch { /* an unreadable pack offers nothing */ }
  }
  for (const item of game.items ?? []) if (item.type === type) names.add(item.name);
  return [...names].sort((a, b) => a.localeCompare(b));
}

function checkboxes(cls, values, chosen, label = cap) {
  return values.map((v) => `<label class="trg-wb-check"><input type="checkbox" class="${cls}" value="${esc(v)}"${chosen.includes(v) ? " checked" : ""}> ${esc(label(v))}</label>`).join("");
}

/** The parts of a line its kind needs, and nothing else. */
function detailsHTML(line, ctx) {
  switch (line.kind) {
    case "stat":
      return `<div class="trg-wb-field"><span>Ability scores</span><div class="trg-wb-checks">${checkboxes("wb-stats", BUILD_STATS, line.stats ?? [])}</div>
        <p class="hint">Each extra score at the same bonus adds 2 levels.</p></div>
        <div class="trg-wb-field"><span>Only when (leave blank if always)</span><input type="text" class="wb-situational" value="${esc(line.situational ?? "")}" placeholder="for example, lifting and carrying"></div>`;
    case "skillBonus": {
      const actions = line.skill ? actionsFor(line.skill) : [];
      return `<div class="trg-wb-field"><span>Skill</span><select class="wb-skill"><option value="">—</option>${Object.keys(SKILLS).map((k) =>
        `<option value="${k}"${line.skill === k ? " selected" : ""}>${esc(skillLabel(k))}</option>`).join("")}</select>
        <p class="hint">A bonus to another skill is another ability.</p></div>
        ${actions.length ? `<div class="trg-wb-field"><span>Only these actions (none ticked: the whole skill)</span><div class="trg-wb-checks">${checkboxes("wb-actions", actions.map((a) => a.key), line.actions ?? [], actionName)}</div></div>` : ""}`;
    }
    case "saveBonus":
      return `<div class="trg-wb-field"><span>Saves</span><div class="trg-wb-checks">${checkboxes("wb-saves", BUILD_SAVES, line.saves ?? [])}</div></div>
        <div class="trg-wb-field"><span>Only against (none: every save of that kind)</span><div class="trg-wb-checks">${checkboxes("wb-parts", SAVE_PART_TRAITS, line.parts ?? [])}</div>
        <input type="text" class="wb-partnote" value="${esc(line.partNote ?? "")}" placeholder="or describe it (offered as a tick-box on the save)"></div>`;
    case "dbBonus":
      return `<div class="trg-wb-field"><span>Only against (none: all of DB)</span><div class="trg-wb-checks">${checkboxes("wb-aspects", Object.keys(DB_ASPECTS), line.aspects ?? [], (a) => cap(DB_ASPECTS[a].label))}</div></div>`;
    case "energyResistance":
    case "physicalResistance":
      return `<div class="trg-wb-field"><span>Damage types (Resistance (n) is n types)</span><div class="trg-wb-checks">${checkboxes("wb-types", line.kind === "energyResistance" ? ENERGY_TYPES : PHYSICAL_TYPES, line.types ?? [])}</div></div>`;
    case "spell":
      return `<div class="trg-wb-field"><span>Spell</span><select class="wb-spell"><option value="">—</option>${ctx.spells.map((s) =>
        `<option value="${esc(s.name)}" data-pp="${s.pp}"${line.spell === s.name ? " selected" : ""}>${esc(s.name)} (PP ${s.pp})</option>`).join("")}</select></div>
        <div class="trg-wb-field"><span>How often</span><select class="wb-frequency">${[["daily", "1/day"], ["thrice", "3/day (+1 level)"], ["atWill", "At will (+2)"], ["constant", "Constant (+4)"]].map(([k, l]) =>
        `<option value="${k}"${line.frequency === k ? " selected" : ""}>${l}</option>`).join("")}</select></div>`;
    default:
      return "";
  }
}

/** One ability line. */
function lineHTML(raw, index, ctx) {
  const line = raw.kind ? normaliseLine(raw) : { kind: "", value: 1, restriction: { kind: "", value: "" }, usesPerDay: 0 };
  const showValue = line.kind && !["spell", "energyResistance", "physicalResistance"].includes(line.kind);
  const typed = TYPED_KINDS.includes(line.kind);
  // WHAT WAS CHOSEN, NOT THE TIDIED LINE (found live, 15 December): the
  // tidied line drops a restriction with no name yet, so choosing "A class"
  // redrew the line as "Anyone" before a class could be picked.
  const restriction = raw.restriction?.kind ? { kind: String(raw.restriction.kind), value: String(raw.restriction.value ?? "") } : (line.restriction ?? { kind: "", value: "" });
  const options = restriction.kind === "class" ? ctx.classes : restriction.kind === "race" ? ctx.races : null;
  return `<section class="trg-wb-line" data-index="${index}">
    <header class="trg-wb-line-head">
      <strong>Ability ${index + 1}</strong>
      <select class="wb-kind"><option value="">— choose —</option>${Object.entries(KIND_LABELS).map(([k, l]) =>
        `<option value="${k}"${line.kind === k ? " selected" : ""}>${l}</option>`).join("")}</select>
      ${showValue ? `<label class="trg-wb-inline">${line.kind === "baseDR" ? "DR" : "Bonus"} <input type="number" class="wb-value" min="1" max="${MAX_VALUE[line.kind] ?? 20}" value="${Math.max(1, Number(line.value) || 1)}"></label>` : ""}
      ${typed ? `<label class="trg-wb-inline">Type <select class="wb-type">${BONUS_TYPES.map((t) =>
        `<option value="${t}"${(line.bonusType ?? DEFAULT_TYPE[line.kind]) === t ? " selected" : ""}>${cap(t)}${t === DEFAULT_TYPE[line.kind] ? " (as printed)" : ""}</option>`).join("")}</select></label>` : ""}
      <span class="trg-wb-price">—</span>
      <button type="button" class="wb-remove icon-button" data-tooltip="Remove this ability"><i class="fa-solid fa-trash"></i></button>
    </header>
    ${line.kind ? `<div class="trg-wb-details">${detailsHTML(line, ctx)}</div>
    <div class="trg-wb-limits">
      <label class="trg-wb-inline">Who may use it <select class="wb-restrict-kind">${[["", "Anyone"], ["class", "A class"], ["race", "A race"], ["feat", "Holders of a feat"], ["trait", "Creatures with a trait"]].map(([k, l]) =>
        `<option value="${k}"${restriction.kind === k ? " selected" : ""}>${l}</option>`).join("")}</select></label>
      ${restriction.kind ? (options
        ? `<select class="wb-restrict-value"><option value="">—</option>${options.map((n) => `<option value="${esc(n)}"${restriction.value === n ? " selected" : ""}>${esc(n)}</option>`).join("")}</select>`
        : `<input type="text" class="wb-restrict-value" value="${esc(restriction.value)}" placeholder="${restriction.kind === "feat" ? "the feat's name" : "the trait"}">`) : ""}
      ${line.kind !== "spell" ? `<label class="trg-wb-inline">Uses per day <input type="number" class="wb-uses" min="0" value="${Number(line.usesPerDay) || 0}" data-tooltip="0: always on. Otherwise each Use turns it on for 1 minute."></label>` : ""}
    </div>
    <p class="trg-wb-how hint"></p>` : ""}
  </section>`;
}

/** A line, read back off the screen. */
function readLine(section) {
  const q = (sel) => section.querySelector(sel);
  const ticked = (cls) => Array.from(section.querySelectorAll(`.${cls}:checked`)).map((c) => c.value);
  const kind = q(".wb-kind")?.value ?? "";
  const line = {
    kind,
    value: Number(q(".wb-value")?.value ?? 1) || 0,
    bonusType: q(".wb-type")?.value ?? "",
    stats: ticked("wb-stats"), situational: q(".wb-situational")?.value ?? "",
    skill: q(".wb-skill")?.value ?? "", actions: ticked("wb-actions"),
    saves: ticked("wb-saves"), parts: ticked("wb-parts"), partNote: q(".wb-partnote")?.value ?? "",
    aspects: ticked("wb-aspects"), types: ticked("wb-types"),
    spell: q(".wb-spell")?.value ?? "", frequency: q(".wb-frequency")?.value ?? "daily",
    usesPerDay: Number(q(".wb-uses")?.value ?? 0) || 0,
    restriction: { kind: q(".wb-restrict-kind")?.value ?? "", value: q(".wb-restrict-value")?.value ?? "" }
  };
  if (kind === "spell") line.value = Number(q(".wb-spell")?.selectedOptions?.[0]?.dataset?.pp ?? 0) || 0;
  return line;
}

function readBuild(root) {
  return {
    name: root.querySelector(".wb-name")?.value?.trim() ?? "",
    slot: root.querySelector(".wb-slot")?.value?.trim() ?? "",
    weight: Number(root.querySelector(".wb-weight")?.value ?? 0) || 0,
    usage: root.querySelector(".wb-usage")?.value?.trim() ?? "",
    description: root.querySelector(".wb-description")?.value ?? "",
    noInvestment: Boolean(root.querySelector(".wb-noinvest")?.checked),
    carried: Boolean(root.querySelector(".wb-carried")?.checked),
    lines: Array.from(root.querySelectorAll(".trg-wb-line")).map(readLine).filter((l) => l.kind)
  };
}

/**
 * The builder. Resolves with the build (`{name, slot, weight, usage,
 * description, noInvestment, carried, lines}`) or null.
 */
export async function openWondrousBuilder({ build = null, title = "Build a Wondrous Item", submitLabel = "Build" } = {}) {
  const { spellChoices } = await import("./magic-item-builder-workflow.mjs");
  const ctx = { spells: await spellChoices(), classes: await namesOfType("class"), races: await namesOfType("race") };
  const start = build ?? { name: "Wondrous Item", lines: [{ kind: "" }] };
  const { DialogV2 } = foundry.applications.api;

  Hooks.once("renderDialogV2", (dialog) => {
    const root = dialog.element;
    const list = root.querySelector(".trg-wb-lines");
    if (!list) return;
    const refresh = () => {
      const sections = Array.from(list.querySelectorAll(".trg-wb-line"));
      const lines = sections.map(readLine);
      const priced = priceBuild(lines.filter((l) => l.kind));
      let taken = 0;
      sections.forEach((section, i) => {
        section.querySelector(".trg-wb-line-head strong").textContent = `Ability ${i + 1}`;
        const cell = section.querySelector(".trg-wb-price");
        const how = section.querySelector(".trg-wb-how");
        if (!lines[i].kind) { cell.textContent = "—"; return; }
        const p = priced.lines[taken++];
        cell.textContent = p.price ? `Level ${p.level} · ${p.price.toLocaleString()} gp` : "not priced";
        cell.classList.toggle("problem", !p.price);
        if (how) {
          const adj = lineAdjustments(lines[i]).map((k) => `${ADJUSTMENT_WORDS[k] ?? k} (${LEVELS.get(k) > 0 ? "+" : ""}${LEVELS.get(k)})`);
          how.innerHTML = esc([
            p.base ? `Table level ${p.base}${p.surcharge ? `, +${p.surcharge} for how often` : ""}${adj.length ? `; ${adj.join(", ")}` : ""}.` : "",
            ...(p.problems ?? []).map((t) => `⚠ ${cap(t)}.`)
          ].filter(Boolean).join(" "));
        }
      });
      root.querySelector(".trg-wb-level").textContent = priced.lines.length ? String(priced.level) : "—";
      root.querySelector(".trg-wb-total").textContent = `${priced.price.toLocaleString()} gp`;
      root.querySelector(".trg-wb-problems").innerHTML = priced.problems
        .map((t) => `<p class="hint"><i class="fa-solid fa-triangle-exclamation"></i> ${esc(t)}</p>`).join("");
      const submit = root.querySelector('button[data-action="submit"]');
      if (submit) submit.disabled = !priced.buildable;
    };
    const rerender = (section) => {
      const line = readLine(section);
      if (section.querySelector(".wb-kind").value !== section.dataset.kind) {
        // A NEW KIND STARTS CLEAN, at its own printed type.
        Object.assign(line, { bonusType: "", stats: [], actions: [], saves: [], parts: [], aspects: [], types: [], spell: "" });
      }
      const fresh = document.createElement("div");
      fresh.innerHTML = lineHTML(line, Number(section.dataset.index), ctx);
      const next = fresh.firstElementChild;
      next.dataset.kind = line.kind;
      section.replaceWith(next);
      refresh();
    };
    list.querySelectorAll(".trg-wb-line").forEach((s) => { s.dataset.kind = s.querySelector(".wb-kind").value; });
    root.addEventListener("change", (event) => {
      const section = event.target.closest(".trg-wb-line");
      // What a line offers depends on its kind, its skill and its restriction.
      if (section && event.target.matches(".wb-kind, .wb-skill, .wb-restrict-kind")) return rerender(section);
      refresh();
    });
    root.addEventListener("input", () => refresh());
    root.addEventListener("click", (event) => {
      if (event.target.closest(".wb-add")) {
        event.preventDefault();
        const holder = document.createElement("div");
        holder.innerHTML = lineHTML({ kind: "" }, list.children.length, ctx);
        holder.firstElementChild.dataset.kind = "";
        list.append(holder.firstElementChild);
        refresh();
      } else if (event.target.closest(".wb-remove")) {
        event.preventDefault();
        event.target.closest(".trg-wb-line")?.remove();
        Array.from(list.children).forEach((s, i) => { s.dataset.index = String(i); });
        refresh();
      }
    });
    refresh();
  });

  const result = await DialogV2.wait({
    window: { title, icon: "fa-solid fa-gem", resizable: true },
    classes: ["trg-prime", "trg-builder", "trg-wondrous-builder"],
    position: { width: 760, height: 760 },
    content: `<div class="trg-prime trg-builder-body trg-wb">
      <div class="trg-wb-item">
        <label class="trg-wb-field wide"><span>Name</span><input type="text" class="wb-name" value="${esc(start.name ?? "Wondrous Item")}"></label>
        <label class="trg-wb-field"><span>Slot</span><input type="text" class="wb-slot" value="${esc(start.slot ?? "")}" placeholder="waist, neck, ring…"></label>
        <label class="trg-wb-field"><span>Weight</span><input type="number" class="wb-weight" min="0" step="0.1" value="${Number(start.weight) || 0}"></label>
        <label class="trg-wb-field wide"><span>Usage</span><input type="text" class="wb-usage" value="${esc(start.usage ?? "")}" placeholder="for example, worn around the neck"></label>
        <label class="trg-wb-check wide"><input type="checkbox" class="wb-noinvest"${start.noInvestment ? " checked" : ""}> Works without investment (still has to be worn)</label>
        <label class="trg-wb-check wide"><input type="checkbox" class="wb-carried"${start.carried ? " checked" : ""}> Carried, not worn: works without being worn or held (a book, a stone in a pouch)</label>
        <label class="trg-wb-field wide"><span>Description</span><textarea class="wb-description" rows="3">${esc(start.description ?? "")}</textarea></label>
      </div>
      <p class="hint">Each ability is priced from the Wondrous Item Cost Table. What you choose for it decides its adjustments; they are shown under it. The item's price is the sum, and its level the highest table price not above that.</p>
      <div class="trg-wb-lines">${(start.lines?.length ? start.lines : [{ kind: "" }]).map((l, i) => lineHTML(l, i, ctx)).join("")}</div>
      <button type="button" class="wb-add gold-button small-button"><i class="fa-solid fa-plus"></i> Add an ability</button>
      <div class="trg-customise-summary">
        <div><span>Level</span> <strong class="trg-wb-level">—</strong></div>
        <div><span>Price</span> <strong class="trg-wb-total">0 gp</strong></div>
      </div>
      <div class="trg-wb-problems"></div>
    </div>`,
    buttons: [
      { action: "submit", label: submitLabel, icon: "fa-solid fa-hammer", default: true,
        callback: (event, button, dialog) => readBuild(dialog?.element ?? button.form) },
      { action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark" }
    ],
    rejectClose: false
  });
  if (!result || result === "cancel") return null;
  if (!priceBuild(result.lines).buildable) {
    ui.notifications.warn("The item cannot be built as it stands — see the warnings in the builder.");
    return null;
  }
  return result;
}

/** The item fields a build produces, with skill actions named as printed. */
export function wondrousFieldsFor(build) {
  return builtWondrousFields(build, actionName);
}

/** The lines in words, for a chat card. */
export function wondrousLinesInWords(build) {
  const priced = priceBuild(build.lines ?? []);
  return priced.lines.map((p) => `${describeLine(p.line, actionName)} — level ${p.level}, ${p.price.toLocaleString()} gp`);
}

/**
 * EDIT A BUILT ITEM (ruling 11): the same screen, opened on what it was built
 * from; the item's price, level, description and abilities are replaced.
 */
export async function editWondrousItem(item) {
  const build = item?.flags?.[SYSTEM_ID]?.wondrous?.build;
  if (!build) {
    ui.notifications.warn(`${item?.name ?? "This item"} was built before 3.721.56, which did not keep the build. Build it again to edit it.`);
    return null;
  }
  const edited = await openWondrousBuilder({ build, title: `Edit ${item.name}`, submitLabel: "Save" });
  if (!edited) return null;
  const fields = wondrousFieldsFor(edited);
  await item.update({
    name: fields.name,
    "system.price": fields.system.price,
    "system.itemLevel": fields.system.itemLevel,
    "system.slot": fields.system.slot,
    "system.weight": fields.system.weight,
    "system.description": fields.system.description,
    "system.traits": fields.system.traits,
    // The abilities are replaced whole, and with them any limited uses
    // counted against the old ones' places in the list.
    [`flags.${SYSTEM_ID}.wondrous`]: fields.wondrous,
    [`flags.${SYSTEM_ID}.wondrousUses`]: deletionValue()
  });
  ui.notifications.info(`${fields.name}: level ${fields.priced.level}, ${fields.priced.price.toLocaleString()} gp.`);
  return item;
}
