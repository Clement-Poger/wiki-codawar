// Page Alliances : calculateur de niveau, boosts, missions, boutique et règles.
import { allianceData as data, countOpen, getBonus, getPrice, getTotalXp, sumPrices } from "../shared/alliance-boosts.js";
import { $, coin, createFold, el, fillRules, fillStats, format, media, readNumber, showApp } from "../shared/guide.js";
import { loadPlayerData } from "../shared/player-data.js";

const { progress } = loadPlayerData();

const openBoosts = new Set();
const readLevel = (input) => readNumber(input, 1, data.level.max);

function renderCalculator() {
  const current = readLevel($("level-current"));
  const target = Math.max(current, readLevel($("level-target")));
  const xp = getTotalXp(target) - getTotalXp(current);
  const price = data.boosts.reduce(
    (sum, boost) => sum + sumPrices(boost, countOpen(boost, current), countOpen(boost, target)), 0);
  fillStats("level-stats", [
    ["Expérience à gagner", format(xp), `Du niveau ${current} au niveau ${target}`],
    ["Expérience totale", format(getTotalXp(target)), `Pour être niveau ${target}`],
    ["Boosts débloqués en chemin", `${format(price)} bits`, "Pour tous les acheter"],
  ]);
  $("boosts-title").textContent = `Boosts au niveau ${target}`;
  $("boosts").replaceChildren(...data.boosts.map((boost) => createBoost(boost, target)));
}

function createBoost(boost, allianceLevel) {
  const open = countOpen(boost, allianceLevel);
  const levels = boost.required_levels.length;
  const next = boost.required_levels[open];
  const card = createFold({
    image: boost.image,
    title: boost.name,
    text: boost.description,
    value: el("span", { class: "guide-fold-value" },
      el("b", {}, open ? getBonus(boost, open) : `Dès le niveau ${next}`), el("small", {}, `Niveau ${open} / ${levels}`)),
  },
  el("p", {}, next ? `Le niveau suivant s’ouvre quand l’alliance est niveau ${next}.` : "Tous les niveaux sont ouverts."),
  el("div", { class: "guide-table-wrap" },
    el("table", { class: "guide-table" },
      el("thead", {}, el("tr", {}, ...["Boost", "Alliance", "Bonus", "Prix"].map((name) => el("th", { scope: "col" }, name)))),
      el("tbody", {}, ...boost.required_levels.map((required, index) =>
        el("tr", { class: index < open ? "is-open" : null },
          el("th", { scope: "row" }, `Niv. ${index + 1}`), el("td", {}, `Niv. ${required}`),
          el("td", {}, getBonus(boost, index + 1)), el("td", {}, coin("bit", format(getPrice(boost, index + 1))))))))));
  // Changer de niveau redessine les cartes : celles déjà ouvertes le restent.
  card.open = openBoosts.has(boost.id);
  card.addEventListener("toggle", () => openBoosts[card.open ? "add" : "delete"](boost.id));
  return el("li", { class: open ? null : "is-locked" }, card);
}

// Le calcul part du niveau enregistré dans « Mon profil ».
$("level-current").value = progress.allianceLevel;
$("level-target").value = Math.min(data.level.max, Math.max(progress.allianceLevel + 1, readLevel($("level-target"))));

for (const id of ["level-current", "level-target"]) {
  $(id).max = data.level.max;
  $(id).addEventListener("input", renderCalculator);
  // Une fois la saisie finie, le champ montre le niveau vraiment utilisé.
  $(id).addEventListener("change", () => {
    const current = readLevel($("level-current"));
    $("level-current").value = current;
    $("level-target").value = Math.max(current, readLevel($("level-target")));
    renderCalculator();
  });
}
renderCalculator();

const createTile = (image, title, note, ...rows) =>
  el("li", { class: "guide-card guide-tile" }, media(image),
    el("div", {}, el("h3", {}, title), ...rows, note && el("p", {}, note)));

$("xp-sources").replaceChildren(...data.xp_sources.map(({ label, xp, note, image }) =>
  createTile(image, label, note, el("strong", { class: "guide-value" }, `+${format(xp)} XP`))));

$("missions").replaceChildren(...data.missions.map((mission) =>
  createTile(mission.image, mission.label, null,
    el("ul", { class: "guide-goals" }, ...data.difficulties.filter(({ id }) => mission[id]).map(({ id, label, rarity }) =>
      el("li", { style: `--card:var(--color-rarity-${rarity})` }, el("span", {}, label), el("b", {}, format(mission[id]))))))));

/* Boutique du jour : chaque emplacement tire un objet selon son poids. */
const { shop } = data;
const findRarity = (id) => shop.rarities.find((rarity) => rarity.id === id);
const totalWeight = shop.items.reduce((sum, item) => sum + findRarity(item.rarity).weight, 0);
const percent = (value) => `${format(value * 100)} %`;

const createShopCard = ({ name, image, rarity, tag, price, rows }) =>
  el("li", { class: "guide-card guide-shop-card", style: `--card:var(--color-rarity-${rarity})` },
    el("div", { class: "guide-shop-head" }, media(image),
      el("div", {}, el("small", {}, tag), el("h3", {}, name), coin("commit", `${format(price)} commits`))),
    el("dl", {}, ...rows.map(([label, value]) => el("div", {}, el("dt", {}, label), el("dd", {}, value)))));

function renderShop() {
  const slots = readNumber($("shop-slots"), 1, shop.max_slots);
  const { token } = shop;
  $("shop").replaceChildren(
    createShopCard({
      ...token, rarity: "epic", tag: "Toujours proposé",
      rows: [["Limite", `${token.weekly_limit} par semaine`], ["Présent aujourd’hui", "100 %"]],
    }),
    ...shop.items.map((item) => {
      const rarity = findRarity(item.rarity);
      const chance = rarity.weight / totalWeight;
      return createShopCard({
        ...item, tag: rarity.label, price: item.price ?? rarity.price,
        name: item.quantity ? `${item.name} ×${item.quantity}` : item.name,
        rows: [
          ["Stock par jour", format(rarity.stock)],
          ["Par emplacement", `≈ ${percent(chance)}`],
          ["Présent aujourd’hui", `≈ ${percent(1 - (1 - chance) ** slots)}`],
        ],
      });
    }));
}

$("shop-slots").max = shop.max_slots;
$("shop-slots").value = progress.allianceShopSlots;
$("shop-slots").addEventListener("input", renderShop);
$("shop-slots").addEventListener("change", () => {
  $("shop-slots").value = readNumber($("shop-slots"), 1, shop.max_slots);
});
renderShop();
fillRules("rules", data.rules);
showApp();
