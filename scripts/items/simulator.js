// Page Simulateur de coffres : ouvre des coffres fictifs avec les taux du jeu.
import { createChestOpener } from "../shared/chest-draws.js";
import { loadGameData } from "../shared/game-data.js";
import { $, assetUrl, el, fillRows, fillStats, format, showApp } from "../shared/guide.js";
import { applyLootboxBonuses, hasLootboxBonus } from "../shared/lootbox-odds.js";
import { loadPlayerData } from "../shared/player-data.js";
import { RARITY_ORDER, findRarity } from "../shared/rarities.js";
import { normalizeKey } from "../shared/utils.js";

const [baseStats, chestList, { chest_modes: modes }, ...itemLists] = await Promise.all(
  ["chest-stats", "chests", "item-catalog", "towers", "canvas-inventory", "canvas-tools", "inventory"]
    .map((name) => loadGameData(`data/${name}.json`)),
);
const { bonuses } = loadPlayerData();
const chests = chestList.filter(({ key }) => key in baseStats);
const MAX_TRIES = 20000;
const SHOWN_REWARDS = 6;
const BITS = "Lot de consolation";

const images = new Map(itemLists.flatMap((list) => Object.values(list)).flatMap((entry) =>
  [entry.name, ...(entry.aliases || [])].map((name) => [normalizeKey(name), entry.gif || entry.image])));
const getRank = (group) => RARITY_ORDER.indexOf(findRarity(group)?.key);
const getColor = (group) => (findRarity(group) ? `var(--color-rarity-${findRarity(group).key})` : "var(--accent)");
const plural = (count, one, many) => `${format(count)} ${count > 1 ? many : one}`;
const getChest = () => chests.find(({ key }) => key === $("sim-chest").value);

let opener;
let session;
let last;

function reset() {
  const hasBonus = $("sim-bonus").checked;
  opener = createChestOpener({
    stats: hasBonus ? applyLootboxBonuses(baseStats, chestList, bonuses) : baseStats,
    chests: chestList,
    modes,
    hasModes: $("sim-modes").checked,
    freeBitsPct: hasBonus ? bonuses.freeChestBitsPct : 0,
  });
  session = { opened: 0, upgraded: 0, bits: 0, items: new Map() };
  last = new Map();
  $("sim-message").textContent = "";
  render();
}

function add(items, { item = BITS, group = "", bits = 0, duplicate = false }) {
  const entry = items.get(item) || { item, group, count: 0, bits: 0, duplicates: 0 };
  entry.count += 1;
  entry.bits += bits;
  entry.duplicates += duplicate;
  items.set(item, entry);
}

function openOne() {
  const { key } = getChest();
  const result = opener.open(key);
  session.opened += 1;
  session.bits += result.bits;
  if (result.key !== key) session.upgraded += 1;
  for (const reward of result.rewards) {
    add(session.items, reward);
    add(last, reward);
  }
}

function openMany(count) {
  last = new Map();
  for (let index = 0; index < count; index++) openOne();
  $("sim-message").textContent = "";
  render();
}

function openUntil(target) {
  const owned = session.items.get(target)?.count || 0;
  last = new Map();
  let tries = 0;
  while (tries < MAX_TRIES && (session.items.get(target)?.count || 0) === owned) {
    openOne();
    tries += 1;
  }
  const { price_bits: price } = getChest();
  const cost = price ? `, pour ${format(tries * price)} bits` : "";
  $("sim-message").textContent = tries < MAX_TRIES || session.items.get(target)?.count > owned
    ? `${target} obtenu après ${plural(tries, "coffre", "coffres")}${cost}.`
    : `Toujours pas de ${target} après ${format(tries)} coffres.`;
  render();
}

/** Les plus rares d'abord, les lots de consolation à la fin. */
const sortRewards = (items) => [...items.values()].sort((a, b) =>
  (a.item === BITS) - (b.item === BITS) || getRank(b.group) - getRank(a.group) || b.count - a.count);

const createSprite = (item, size) =>
  el("img", {
    src: assetUrl(images.get(normalizeKey(item)) || "assets/img/Alliances/bit.svg"),
    alt: "", width: size, height: size, class: "guide-sprite",
  });

/** « 2 en double, + 120 bits » pour un mode déjà débloqué. */
const describeDuplicates = ({ duplicates, bits }) =>
  duplicates > 0 && `${format(duplicates)} en double, + ${format(bits)} bits`;

const createReward = ({ item, group, count, bits, duplicates }) =>
  el("li", { class: "guide-card guide-tile", style: `--card: ${getColor(group)}` },
    el("span", { class: "guide-media" }, createSprite(item, 46)),
    el("div", {}, el("h3", {}, item),
      el("p", {}, [group || `${format(bits)} bits`, count > 1 && `× ${format(count)}`].filter(Boolean).join(" · ")),
      duplicates > 0 && el("p", {}, describeDuplicates({ duplicates, bits }))));

function render() {
  const chest = getChest();
  const { opened, upgraded, bits, items } = session;
  const spent = opened * (chest.price_bits || 0);
  const count = [...items.values()].reduce((total, entry) => total + (entry.item === BITS ? 0 : entry.count - entry.duplicates), 0);

  fillStats("sim-stats", [
    ["Coffres ouverts", format(opened), upgraded > 0 && `Dont ${format(upgraded)} ${upgraded > 1 ? "montés" : "monté"} au coffre supérieur`],
    ["Objets reçus", format(count)],
    chest.price_bits && ["Bits dépensés", format(spent), `${format(chest.price_bits)} par coffre`],
    ["Bits reçus", format(bits), chest.price_bits ? `Coût final : ${format(spent - bits)} bits` : "Offerts avec les coffres"],
    ...opener.getPity(chest.key).map(({ group, threshold, count: missed }) =>
      [`Garantie ${group}`, `${format(missed)} / ${format(threshold)}`,
        missed >= threshold ? "Assurée au prochain coffre" : "Coffres de suite sans cette rareté"]),
  ].filter(Boolean));

  const rewards = sortRewards(last);
  $("sim-last").replaceChildren(...rewards.slice(0, SHOWN_REWARDS).map(createReward));
  $("sim-last-section").hidden = rewards.length === 0;
  $("sim-more").hidden = rewards.length <= SHOWN_REWARDS;

  $("sim-results").hidden = opened === 0;
  fillRows("sim-rows", sortRewards(items).map((entry) => [
    el("span", { class: "guide-item" }, createSprite(entry.item, 28),
      el("span", {}, entry.item, entry.duplicates > 0 && el("small", {}, describeDuplicates(entry)))),
    entry.group || "Bits",
    format(entry.count),
    entry.count * 2 <= opened ? `1 tous les ${format(opened / entry.count)}` : `${format(entry.count / opened)} par coffre`,
  ]));
}

/** Objets du coffre choisi, les plus rares d'abord. */
function fillTargets() {
  const groups = Object.entries(baseStats[getChest().key])
    .filter(([group, entries]) => group !== "Garantie" && Object.keys(entries).length > 1)
    .sort(([a], [b]) => getRank(b) - getRank(a));
  $("sim-target").replaceChildren(...groups.map(([group, entries]) =>
    el("optgroup", { label: group }, ...Object.keys(entries).filter((name) => name !== "Global")
      .map((name) => el("option", { value: name }, name)))));
}

$("sim-chest").replaceChildren(...chests.map(({ key, label, price }) =>
  el("option", { value: key }, `${label} (${price.toLowerCase()})`)));
$("sim-bonus").disabled = !hasLootboxBonus(bonuses) && !bonuses.freeChestBitsPct;
$("sim-bonus").checked = !$("sim-bonus").disabled;

$("sim-chest").addEventListener("change", () => {
  fillTargets();
  reset();
});
for (const id of ["sim-bonus", "sim-modes"]) $(id).addEventListener("change", reset);
$("sim-reset").addEventListener("click", reset);
$("sim-until").addEventListener("click", () => openUntil($("sim-target").value));
for (const button of document.querySelectorAll("[data-open]"))
  button.addEventListener("click", () => openMany(Number(button.dataset.open)));

$("sim-duplicate").textContent = format(modes.duplicate_bits);
fillTargets();
reset();
showApp();
