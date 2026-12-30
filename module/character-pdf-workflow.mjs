/**
 * EXPORTING A CHARACTER TO A PDF (3.721.135, R-0213): reading the figures,
 * fetching the art, and the download. Where each goes: character-pdf.mjs.
 *
 * THE FIGURES ARE THE SHEET'S OWN. The totals, the Attacks card, the lists and
 * the languages come from what the actor sheet prepares for its own page, so
 * the paper and the screen cannot disagree.
 */
import { attributeBoxes, characterSheetPages, defenceBoxes, saveBoxes, skillBoxes } from "./character-pdf.mjs";
import { jpegSize, writePdf } from "./pdf-writer.mjs";
import { containerSpec, contentsOf, isContainer, placement } from "./containers.mjs";
import { convictionEnabled, convictionMax } from "./conviction.mjs";
import { encumbranceSpeedPenalty, encumbranceSpeedSteps, encumbranceSteps } from "./encumbrance.mjs";
import { carriedWeightOf } from "./items.mjs";
import { maxPPPerCast } from "./magic/casting.mjs";
import { isHighMagicCasterAtAll } from "./magic/high-magic.mjs";
import { spellAdderSources, withWondrousAdders } from "./magic/spell-adder.mjs";
import { wondrousBonusesForActor } from "./wondrous-effects.mjs";

const SYSTEM_ID = "trg-prime";
const ART = `systems/${SYSTEM_ID}/assets/character-sheet`;
const EXPORTED = Object.freeze(["character", "npc"]);
const CARRIED = Object.freeze(["weapon", "armour", "shield", "gear", "consumable", "ammunition"]);
const list = (v) => Array.from(v ?? []);
const round = (n) => Math.round((Number(n) || 0) * 100) / 100;
const byName = (a, b) => String(a.name).localeCompare(String(b.name));
const nameOf = (v) => String(typeof v === "string" ? v : v?.label ?? v?.name ?? "").trim();
const esc = (text) => foundry.utils.escapeHTML(String(text ?? ""));

/** Each name once, with how many. */
function counted(names) {
  const seen = new Map();
  for (const name of names.map((n) => String(n ?? "").trim()).filter(Boolean)) seen.set(name, (seen.get(name) ?? 0) + 1);
  return [...seen].map(([name, n]) => (n > 1 ? `${name} ×${n}` : name));
}

/** What is carried: loose things, then each container with what is in it beneath. */
function gearRows(items) {
  const all = list(items).filter((i) => CARRIED.includes(i.type) && !i.system?.natural && !i.system?.unarmed);
  const at = placement(all);
  const rows = [];
  const add = (item, depth) => {
    const n = Math.max(0, Number(item.system?.quantity ?? 1) || 0);
    const amount = containerSpec(item)?.amount;
    const name = `${"› ".repeat(depth)}${item.name}${n !== 1 ? ` ×${n}` : ""}${amount && !amount.uses ? ` (${amount.value} of ${amount.max} ${amount.label})` : ""}`;
    rows.push([name, String(round(carriedWeightOf(item)))]);
    for (const inside of contentsOf(item, at).sort(byName)) add(inside, depth + 1);
  };
  const loose = all.filter((i) => !at.has(i)).sort(byName);
  for (const item of loose.filter((i) => !isContainer(i))) add(item, 0);
  for (const item of loose.filter((i) => isContainer(i))) add(item, 0);
  return rows;
}

/** "2d12+9 S + 1d6 fire": the book's letter for a physical type, beside the dice it belongs to. */
function damageText(dice, type) {
  const said = /^(bludgeoning|piercing|slashing)$/i.test(String(type ?? "")) ? String(type)[0].toUpperCase() : String(type ?? "");
  const [own, ...rest] = String(dice ?? "").split(" + ");
  return [[own, said].filter(Boolean).join(" "), ...rest].filter(Boolean).join(" + ");
}

/** The player whose character this is, or who may use it. */
function playerOf(actor) {
  const players = list(game.users).filter((u) => !u.isGM);
  const own = players.filter((u) => u.character?.id === actor.id);
  return (own.length ? own : players.filter((u) => actor.testUserPermission(u, "OWNER"))).map((u) => u.name).join(", ");
}

/** Every spell owned, each once: a spellbook's too, which the Magic tab leaves to the book. */
function spellRows(items) {
  const rows = list(items).filter((i) => i.type === "spell").map((i) => {
    const pp = Number(i.system?.ppCost ?? 0) || 0;
    return i.system?.innate ? [`${i.name} (innate)`, "–", -1] : [i.name, String(pp), pp];
  });
  const once = new Map(rows.map((r) => [`${r[0]}|${r[1]}`, r]));
  return [...once.values()].sort((a, b) => a[2] - b[2] || a[0].localeCompare(b[0])).map(([name, pp]) => [name, pp]);
}

/** Everything the two pages say, from the actor and what its sheet prepares. */
function figuresOf(actor, context) {
  const s = actor.system;
  const id = s.identity ?? {};
  const combat = s.combat ?? {};
  const groups = context.itemGroups ?? {};
  const summary = context.identitySummary ?? {};
  const cls = [summary.class?.name ?? id.class, id.level].filter((v) => v !== "" && v !== undefined && v !== null).join(" ");
  const speeds = list(context.speeds);
  const load = [s.encumbrance?.value, s.encumbrance?.max];
  const dexterity = encumbranceSteps(...load);
  const slowed = encumbranceSpeedPenalty(encumbranceSpeedSteps(...load));
  const acp = Number(combat.acp?.total ?? 0);
  const casterLevel = Number(s.magic?.casterLevelValue ?? s.magic?.casterLevel ?? 0) || 0;
  const className = list(actor.items).find((i) => i.type === "class")?.name ?? "";
  const adders = withWondrousAdders(spellAdderSources(actor), wondrousBonusesForActor(list(actor.items), {
    className, tradition: s.magic?.tradition ?? "", highMagicCaster: isHighMagicCasterAtAll(actor)
  }).spellAdders ?? []).total;
  const specialties = Object.fromEntries(list(context.skillSpecialties).map((row) => [row.key, row.summary === "None" ? [] : String(row.summary).split(/,\s*/)]));
  const defences = [["", combat.resistances], ["Immune: ", combat.immunities], ["Weak: ", combat.weaknesses]];
  return {
    identity: {
      player: playerOf(actor), name: actor.name, xp: Number(id.xp?.value ?? 0).toLocaleString("en-GB"),
      race: summary.race?.name ?? id.race, heritage: summary.heritage?.name ?? id.heritage, size: context.sizeChoices?.[id.size] ?? id.size,
      height: id.height, weight: id.weight, hairEyes: "",
      classLevel: [cls, context.archetypes || id.archetype].filter(Boolean).join(", "),
      background: summary.background?.name ?? id.background,
      ethics: id.ethics ? context.ethicsChoices?.[id.ethics] ?? id.ethics : "", deity: id.deity, age: id.age, gender: id.gender
    },
    attributes: Object.fromEntries(Object.entries(s.attributes ?? {}).map(([key, a]) => [key, attributeBoxes(a)])),
    hp: { value: s.resources?.hp?.value, max: s.resources?.hp?.max },
    deathState: combat.deathState?.total ?? combat.deathState,
    speed: speeds.find((r) => r.key === "land")?.total ?? "",
    otherSpeeds: speeds.filter((r) => r.key !== "land" && r.total).map((r) => `${r.label} ${r.total}`).join(", "),
    initiative: combat.initiative?.total,
    conviction: convictionEnabled() ? { base: convictionMax(id.level), max: s.resources?.conviction?.max } : null,
    conditions: list(context.activeConditions).map((c) => (c.valued && c.value ? `${c.label} ${c.value}` : c.label)),
    defence: defenceBoxes(combat.defence, { bdb: combat.bdb?.total, shield: combat.shield?.db }),
    dr: context.totalDR,
    resistances: defences.filter(([, text]) => String(text ?? "").trim()).map(([label, text]) => `${label}${String(text).trim()}`),
    saves: Object.fromEntries(["fortitude", "reflex", "will"].map((key) => [key, saveBoxes(combat.saves?.[key])])),
    bonuses: { bab: combat.bab?.total, bdb: combat.bdb?.total, bsb: context.bsbValue },
    skills: list(context.skills).map((skill) => ({ label: skill.label, ...skillBoxes(skill, s.attributes?.[skill.ability]?.total) })),
    feats: counted([
      ...["racialFeats", "classFeats", "archetypeFeats", "generalFeats"].flatMap((key) => list(groups[key]).map((r) => r.name).sort()),
      ...["racialAbilities", "classAbilities", "otherFeatures"].flatMap((key) => list(groups[key]).map((r) => r.name).sort())
    ]),
    attacks: list(context.attackCards).map((a) => ({
      name: a.name, bonus: a.attack ?? "", damage: damageText(a.strikeDamage, a.damageType),
      fumble: String(a.system?.fumbleDC ?? ""),
      other: [a.range ? `Range ${a.range}` : "", String(a.system?.traits ?? "").replace(/^\s*[-–—]+\s*$/, "")].filter(Boolean).join("; ")
    })),
    languages: ["core", "chosen", "temporary"].flatMap((key) => list(context.languages?.[key]).map(nameOf)).filter(Boolean),
    specialties,
    specialists: list(context.specialistSkills).map((r) => `${r.label} ${Number(r.total) >= 0 ? "+" : "−"}${Math.abs(Number(r.total) || 0)}`),
    gear: gearRows(actor.items),
    wealth: { ...Object.fromEntries(["pp", "gp", "sp", "cp"].map((key) => [key, Number(s.currency?.[key] ?? 0)])), other: Number(s.currency?.mp) ? `${s.currency.mp} MP` : "" },
    load: {
      carried: round(load[0]), allowance: round(load[1]),
      penalty: dexterity ? `−${dexterity}${slowed ? `, −${slowed} ft` : ""}` : "0",
      acp: acp ? `−${Math.abs(acp)}` : "0",
      invested: `${context.investment?.used ?? 0} / ${context.investment?.max ?? 0}`,
      adders: adders ? `+${adders}` : "0"
    },
    magic: {
      pp: s.resources?.pp?.max ? s.resources.pp.value : "", ppMax: s.resources?.pp?.max || "",
      tradition: s.magic?.tradition ? context.traditionChoices?.[s.magic.tradition] ?? s.magic.tradition : "",
      casterLevel: casterLevel || "", maxPP: casterLevel ? maxPPPerCast(casterLevel) : ""
    },
    spells: spellRows(actor.items)
  };
}

/** The art and the fonts, fetched once. */
let kept = null;
async function assets() {
  const bytes = async (name) => {
    const response = await fetch(foundry.utils.getRoute(`${ART}/${name}`));
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    return new Uint8Array(await response.arrayBuffer());
  };
  const picture = async (name) => { const file = await bytes(name); return { bytes: file, ...jpegSize(file) }; };
  kept ??= (async () => {
    const [first, second, further, regular, bold, metrics] = await Promise.all([
      picture("page-1.jpg"), picture("page-2.jpg"), picture("page-more.jpg"), bytes("crimson-regular.ttf"), bytes("crimson-bold.ttf"), bytes("crimson.json")
    ]);
    const measured = JSON.parse(new TextDecoder().decode(metrics));
    return { art: { first, second, further }, fonts: { regular: { ...measured.regular, file: regular }, bold: { ...measured.bold, file: bold } } };
  })().catch((err) => { kept = null; throw err; });
  return kept;
}

/** A character's sheet as the bytes of a PDF. */
async function characterPdf(actor) {
  const Sheet = game.trgPrime.applications.TRGActorSheet;
  // A sheet of its own, never drawn: whatever the player has open is left alone.
  const context = await new Sheet({ document: actor })._prepareContext({});
  const { art, fonts } = await assets();
  return writePdf({ title: `${actor.name} – TRG Prime character sheet`, fonts, pages: characterSheetPages(figuresOf(actor, context), fonts, art) });
}

/** The one meant: the selected tokens', the only one there is, or the one picked from a list. */
async function chosenActor() {
  const mine = (actor) => EXPORTED.includes(actor?.type) && actor.isOwner;
  const selected = [...new Set(list(canvas?.tokens?.controlled).map((t) => t.actor).filter(mine))];
  if (selected.length === 1) return selected[0];
  const choices = (selected.length ? selected : list(game.actors).filter((a) => a.type === "character" && mine(a))).sort(byName);
  if (!choices.length) {
    ui.notifications.warn("There is no character here that you own.");
    return null;
  }
  if (choices.length === 1) return choices[0];
  const own = game.user.character?.uuid;
  const uuid = await foundry.applications.api.DialogV2.wait({
    window: { title: "Export Character Sheet", icon: "fa-solid fa-file-pdf" }, classes: ["trg-prime"], position: { width: 420 },
    content: `<div class="trg-prime trg-check-dialog"><label>Character <select name="actor">${choices.map((a) => `<option value="${a.uuid}" ${a.uuid === own ? "selected" : ""}>${esc(a.name)}</option>`).join("")}</select></label></div>`,
    buttons: [
      { action: "export", label: "Export to PDF", icon: "fa-solid fa-file-pdf", default: true, callback: (event, button) => button.form.elements.actor.value },
      { action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark" }
    ],
    rejectClose: false
  });
  return uuid && uuid !== "cancel" ? choices.find((a) => a.uuid === uuid) ?? null : null;
}

/**
 * The macro: make the PDF and download it.
 *
 * @param {Actor|null} [actor] left out, the selected token's or one from a list
 */
export async function exportCharacterSheet(actor = null) {
  const who = actor ?? await chosenActor();
  if (!who) return false;
  if (!EXPORTED.includes(who.type) || !who.isOwner) {
    ui.notifications.warn(`${who.name} cannot be exported to a character sheet by you.`);
    return false;
  }
  try {
    const bytes = await characterPdf(who);
    const file = who.name.replace(/[^\p{L}\p{N} ._-]+/gu, "").replace(/\s+/g, " ").trim() || "Character";
    foundry.utils.saveDataToFile(bytes, "application/pdf", `${file} - Character Sheet.pdf`);
    ui.notifications.info(`${who.name}'s character sheet has been downloaded.`);
    return true;
  } catch (err) {
    console.error("TRG Prime | exporting a character sheet", err);
    ui.notifications.error(`${who.name}'s character sheet could not be made. The console (F12) says why.`);
    return false;
  }
}
