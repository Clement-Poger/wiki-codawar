// Page Coûts d'amélioration : niveaux, fusions et emplacements, avec les talents du profil.
import { $, coin, el, fillRows, fillStats, format, readNumber, showApp } from "../shared/guide.js";
import { loadPlayerData } from "../shared/player-data.js";
import { RARITIES, getRarity } from "../shared/rarities.js";
import {
  SLOT_LIMITS, getFusionPlan, getFusionPrice, getLevelPrice, getLevelsTotal, getSlotPrice, getSlotsTotal,
} from "../shared/td-costs.js";
import { RULES } from "../shared/tower-data.js";

const { levels, stars } = RULES;
const { bonuses } = loadPlayerData();
const MAX_TOWERS = 99;

const bits = (value) => `${format(value)} bits`;
const price = (value) => coin("bit", format(value));
const plural = (count, one, many) => `${format(count)} ${count > 1 ? many : one}`;

/** Champs numériques : limites et valeur de départ. */
const FIELDS = {
  "level-from": { min: levels.min, max: levels.max, value: levels.min },
  "level-to": { min: levels.min, max: levels.max, value: 10 },
  "level-count": { min: 1, max: MAX_TOWERS, value: 1 },
  "star-from": { min: stars.min, max: stars.max, value: stars.min },
  "star-to": { min: stars.min, max: stars.max, value: 1 },
  "slot-from": { min: SLOT_LIMITS.start, max: SLOT_LIMITS.max, value: SLOT_LIMITS.start },
  "slot-to": { min: SLOT_LIMITS.start, max: SLOT_LIMITS.max, value: SLOT_LIMITS.max },
};
/** Remises des talents, en %. */
const DISCOUNTS = {
  level: bonuses.towerUpgradeDiscountPct,
  star: bonuses.towerMergeDiscountPct,
  slot: bonuses.towerSlotPriceDiscountPct,
};

const read = (id) => readNumber($(id), FIELDS[id].min, FIELDS[id].max);
const readDiscount = (name) => ($(`${name}-talents`).checked ? Math.min(100, DISCOUNTS[name]) : 0);
/** L'objectif n'est jamais sous le point de départ. */
const readRange = (name) => {
  const from = read(`${name}-from`);
  return [from, Math.max(from, read(`${name}-to`))];
};

function renderLevels() {
  const [from, to] = readRange("level");
  const count = read("level-count");
  const discount = readDiscount("level");
  const total = getLevelsTotal(from, to, discount);
  fillStats("level-stats", [
    ["Prix total", bits(total * count), count > 1 ? `${bits(total)} par tour` : `Du niveau ${from} au niveau ${to}`],
    ["Prochain niveau", from < levels.max ? bits(getLevelPrice(from, discount)) : "Niveau maximum",
      from < levels.max ? `Du niveau ${from} au ${from + 1}` : null],
    ["Jusqu’au niveau maximum", bits(getLevelsTotal(from, levels.max, discount) * count),
      `Niveau ${levels.max}${count > 1 ? `, pour ${count} tours` : ""}`],
  ]);
  fillRows("level-rows", Array.from({ length: levels.max - levels.min }, (_, index) => {
    const level = levels.min + index;
    return [`${level} → ${level + 1}`, price(getLevelPrice(level, discount)),
      price(getLevelsTotal(levels.min, level + 1, discount))];
  }));
  [...$("level-rows").rows].forEach((row, index) =>
    row.classList.toggle("is-open", levels.min + index >= from && levels.min + index < to));
}

function renderStars() {
  const [from, to] = readRange("star");
  const copies = getRarity($("star-rarity").value).merge_copies;
  const discount = readDiscount("star");
  const plan = getFusionPlan(from, to, copies, discount);
  let direct = 0;
  for (let star = from + 1; star <= to; star++) direct += getFusionPrice(star, discount);
  fillStats("star-stats", [
    ["Prix total", bits(plan.price), `${plural(plan.fusions, "fusion", "fusions")}, copies comprises`],
    ["Tours à sacrifier", format(plan.towers), "Identiques et à 0 étoile"],
    ["Avec les copies déjà prêtes", bits(direct),
      `${copies - 1} ${copies > 2 ? "copies" : "copie"} au bon nombre d’étoiles pour chaque fusion`],
  ]);
  fillRows("star-rows", Array.from({ length: stars.max }, (_, index) => {
    const star = index + 1;
    const full = getFusionPlan(0, star, copies, discount);
    return [`${star} ★`, price(getFusionPrice(star, discount)), format(full.towers + 1), price(full.price)];
  }));
  [...$("star-rows").rows].forEach((row, index) => row.classList.toggle("is-open", index >= from && index < to));
}

function renderSlots() {
  const [from, to] = readRange("slot");
  const discount = readDiscount("slot");
  fillStats("slot-stats", [
    ["Prix total", bits(getSlotsTotal(from, to, discount)),
      to > from ? `Pour ${plural(to - from, "emplacement", "emplacements")}` : "Rien à acheter"],
    ["Prochain emplacement", from < SLOT_LIMITS.max ? bits(getSlotPrice(from + 1, discount)) : "Tous achetés",
      from < SLOT_LIMITS.max ? `Le numéro ${from + 1}` : null],
  ]);
  fillRows("slot-rows", Array.from({ length: SLOT_LIMITS.max - SLOT_LIMITS.start }, (_, index) => {
    const slot = SLOT_LIMITS.start + index + 1;
    return [`N° ${slot}`, price(getSlotPrice(slot, discount)), price(getSlotsTotal(SLOT_LIMITS.start, slot, discount))];
  }));
  [...$("slot-rows").rows].forEach((row, index) => {
    const slot = SLOT_LIMITS.start + index + 1;
    row.classList.toggle("is-open", slot > from && slot <= to);
  });
}

const RENDERERS = { level: renderLevels, star: renderStars, slot: renderSlots };
const renderFor = (id) => RENDERERS[id.split("-")[0]]();

$("star-rarity").replaceChildren(...RARITIES.filter((rarity) => rarity.merge_copies).map((rarity) =>
  el("option", { value: rarity.key }, `${rarity.label} (${rarity.merge_copies} tours)`)));
$("star-rarity").addEventListener("change", renderStars);

for (const [id, { min, max, value }] of Object.entries(FIELDS)) {
  const input = $(id);
  Object.assign(input, { min, max, value });
  input.addEventListener("input", () => renderFor(id));
  // Une fois la saisie finie, les champs montrent les valeurs vraiment utilisées.
  input.addEventListener("change", () => {
    const name = id.split("-")[0];
    if (id.endsWith("count")) input.value = read(id);
    else [$(`${name}-from`).value, $(`${name}-to`).value] = readRange(name);
    renderFor(id);
  });
}
for (const [name, discount] of Object.entries(DISCOUNTS)) {
  const input = $(`${name}-talents`);
  input.checked = discount > 0;
  input.disabled = !discount;
  $(`${name}-talents-note`).textContent = discount ? `(− ${format(discount)} %)` : "(aucune remise dans le profil)";
  input.addEventListener("change", RENDERERS[name]);
}

Object.values(RENDERERS).forEach((render) => render());
showApp();
