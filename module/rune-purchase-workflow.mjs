/**
 * The Buy Rune window (3.721.138, R-0216). What a rune costs and where it may
 * go is rune-purchase.mjs.
 */
import { contentPack } from "./content-packs.mjs";
import { spellEffectControls, spellIndex } from "./item-customize-workflow.mjs";
import { deductCurrency, packItemData } from "./items.mjs";
import { RUNE_KINDS, STORED_RUNE_FLAG, emptyRunestones, etchedStone, looseRune } from "./rune-purchase.mjs";
import { runesFor } from "./rune-catalogue.mjs";
import { formatSpellEffect } from "./rune-spell-effect.mjs";
import { roman } from "./runes.mjs";

const SYSTEM_ID = "trg-prime";
const RUNESTONE_ID = "trgRunestone0001";

function esc(text) {
  return String(text ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]));
}

const runeOptions = (kind) => runesFor(kind)
  .sort((a, b) => Number(b.potency) - Number(a.potency) || a.name.localeCompare(b.name))
  .map((r) => `<option value="${esc(r.key)}">${esc(r.name)}</option>`).join("");

const tierOptions = (rune) => rune.tiers.map((t) =>
  `<option value="${t.numeral}">${rune.tiers.length > 1 ? roman(t.numeral) : "—"}${rune.spell ? "" : ` (level ${t.level}, ${t.price} gp)`}</option>`).join("");

/** The rune's own choice: an energy per tier, an alignment, a creature kind, a spell. */
function parameterField(rune, tier, spells) {
  const spec = rune.parameter;
  if (!spec) return "";
  if (spec.spell) return spellEffectControls(rune, null, spells);
  if (spec.perTier) {
    return Array.from({ length: tier }, () => `<select class="trg-loose-choice"><option value="">${esc(spec.label)}…</option>${
      spec.choices.map((c) => `<option value="${c}">${c}</option>`).join("")}</select>`).join("");
  }
  return spec.choices.length
    ? `<select class="trg-loose-choice"><option value="">${esc(spec.label)}…</option>${spec.choices.map((c) => `<option value="${c}">${c}</option>`).join("")}</select>`
    : `<input type="text" class="trg-loose-choice" placeholder="${esc(spec.label)}">`;
}

function readEntry(root) {
  const spell = root.querySelector(".trg-rune-spell");
  const chosen = Array.from(root.querySelectorAll(".trg-loose-choice"), (el) => el.value.trim()).filter(Boolean);
  return {
    key: root.querySelector("[name=rune]").value,
    tier: Number(root.querySelector("[name=tier]").value),
    parameter: spell
      ? formatSpellEffect({ spell: spell.value, frequency: root.querySelector(".trg-rune-frequency").value })
      : [...new Set(chosen)].join(", ")
  };
}

/**
 * Buy a rune, or as a GM's or a find's gift add one for nothing.
 *
 * @param {Actor} actor
 * @param {string} [startKind] the kind of item the button sits beside
 * @returns {Promise<Item|null>} the stone it is on
 */
export async function buyRune(actor, startKind = "weapon") {
  const document = await contentPack("gear")?.getDocument(RUNESTONE_ID);
  if (!document) {
    ui.notifications.error("The Runestone is missing from the gear compendium.");
    return null;
  }
  const stonePrice = Number(document.system?.price) || 0;
  const spells = await spellIndex();
  const empties = emptyRunestones(actor.items);
  const stones = `<option value="">A new Runestone (${stonePrice} gp)</option>`
    + empties.map((i) => `<option value="${i.id}">${esc(i.name)} already carried (empty)</option>`).join("");
  const costOf = (root) => {
    const rune = looseRune(root.querySelector("[name=kind]").value, readEntry(root), spells);
    return { rune, total: rune.price + (root.querySelector("[name=stone]").value ? 0 : stonePrice) };
  };
  const answer = (action) => (event, button) => {
    const root = button.form ?? button.closest("form");
    const { rune, total } = costOf(root);
    return { action, rune, total, kind: root.querySelector("[name=kind]").value, stoneId: root.querySelector("[name=stone]").value };
  };

  const waiting = foundry.applications.api.DialogV2.wait({
    window: { title: "Buy a Rune", icon: "fa-solid fa-gem" },
    classes: ["trg-prime", "trg-buy-rune"],
    position: { width: 460 },
    content: `<div class="trg-prime trg-check-dialog">
      <div class="form-group"><label>For</label><select name="kind">${Object.entries(RUNE_KINDS).map(([k, label]) =>
        `<option value="${k}"${k === startKind ? " selected" : ""}>${label}</option>`).join("")}</select></div>
      <div class="form-group"><label>Rune</label><select name="rune"></select></div>
      <div class="form-group"><label>Tier</label><select name="tier"></select></div>
      <div class="form-group trg-loose-parameter"></div>
      <div class="form-group"><label>Inscribed on</label><select name="stone">${stones}</select></div>
      <p class="hint trg-loose-effect"></p>
      <p><strong class="trg-loose-total"></strong></p>
      <p class="hint">Move it onto your item with Transfer Runes.</p>
    </div>`,
    buttons: [
      { action: "add", label: "Add (Free)", icon: "fa-solid fa-check", callback: answer("add") },
      { action: "buy", label: "Buy", icon: "fa-solid fa-coins", default: true, callback: answer("buy") },
      { action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark" }
    ],
    rejectClose: false
  });
  Hooks.once("renderDialogV2", (app) => {
    const root = app.element;
    if (!root.querySelector(".trg-loose-total")) return;
    const el = (name) => root.querySelector(`[name=${name}]`);
    const rune = () => runesFor(el("kind").value).find((r) => r.key === el("rune").value);
    const total = () => {
      const { rune: priced, total: gp } = costOf(root);
      const ready = !priced.problems.length;
      root.querySelector(".trg-loose-total").textContent = ready ? `${priced.text}: ${gp} gp, level ${priced.level}` : priced.problems[0];
      for (const b of root.querySelectorAll('[data-action="buy"], [data-action="add"]')) b.disabled = !ready;
    };
    const parameter = () => { root.querySelector(".trg-loose-parameter").innerHTML = parameterField(rune(), Number(el("tier").value), spells); total(); };
    const tiers = () => { el("tier").innerHTML = tierOptions(rune()); root.querySelector(".trg-loose-effect").textContent = rune().effect ?? ""; parameter(); };
    const runes = () => { el("rune").innerHTML = runeOptions(el("kind").value); tiers(); };
    el("kind").addEventListener("change", runes);
    el("rune").addEventListener("change", tiers);
    el("tier").addEventListener("change", parameter);
    el("stone").addEventListener("change", total);
    root.querySelector(".trg-loose-parameter").addEventListener("input", total);
    runes();
  });
  const result = await waiting;
  if (!result?.rune) return null;
  return deliverRune(actor, result, document);
}

/** Take the money, and put the rune on its stone. */
export async function deliverRune(actor, { action, rune, total, kind, stoneId = "" }, document) {
  if (rune.problems.length) {
    ui.notifications.warn(rune.problems[0]);
    return null;
  }
  // THE STONE CHOSEN MAY HAVE GONE, or been used, while the window was open.
  const own = stoneId ? emptyRunestones(actor.items).find((i) => i.id === stoneId) : null;
  if (stoneId && !own) {
    ui.notifications.warn("That runestone is no longer empty. Nothing was bought.");
    return null;
  }
  if (action === "buy") {
    const paid = deductCurrency(actor.system?.currency, total);
    if (!paid.success) {
      ui.notifications.warn(`Not enough currency to buy ${rune.text} — short by ${paid.shortfallGP} gp.`);
      return null;
    }
    await actor.update({ "system.currency": paid.purse });
  }
  // ONE STONE OF A STACK is inscribed; the rest stay a row of their own.
  const data = own ? own.toObject() : packItemData(document);
  const stack = own ? Math.floor(Number(own.system?.quantity ?? 1)) : 1;
  const etched = etchedStone(data.system, kind, rune);
  let stone = own;
  if (own && stack === 1) {
    await own.update({
      "system.runes": etched.runes, "system.price": etched.price, "system.itemLevel": etched.itemLevel,
      [`flags.${SYSTEM_ID}.${STORED_RUNE_FLAG}`]: etched.stored
    });
  } else {
    delete data._id;
    Object.assign(data.system, { quantity: 1, runes: etched.runes, price: etched.price, itemLevel: etched.itemLevel });
    data.flags = { ...data.flags, [SYSTEM_ID]: { ...data.flags?.[SYSTEM_ID], [STORED_RUNE_FLAG]: etched.stored } };
    [stone] = await actor.createEmbeddedDocuments("Item", [data]);
    if (own) await own.update({ "system.quantity": stack - 1 });
  }
  ui.notifications.info(`${rune.text} ${action === "buy" ? `bought for ${total} gp` : "added"}, on a runestone.`);
  return stone;
}
