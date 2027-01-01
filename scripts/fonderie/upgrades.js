// Page « Blocs et améliorations » : coût des améliorations, prix des machines et des tapis.
import { loadGameData } from "../shared/game-data.js";
import { loadPlayerData } from "../shared/player-data.js";
import { $, assetUrl, createFold, el, format, media, readNumber, showApp } from "../shared/guide.js";
import { addCosts, costName, costSprite, createCosts, getCosts, getProfileLevel, toCosts, upgradesData as data } from "../shared/foundry-costs.js";

const { factory, machine_info: machineInfo } = await loadGameData("data/foundry-stats.json");
const { foundry } = loadPlayerData();
const upgradeName = (id) => data.upgrades.find((upgrade) => upgrade.id === id)?.name;

/** Ce que donne un niveau : « 16 × 16 cases », « 3 goulottes »… */
const describeLevel = (upgrade, level) =>
  upgrade.value_label.replaceAll("{value}",
    upgrade.level_values ? upgrade.level_values[level] : upgrade.first_value + upgrade.step_value * level);

/** De … à … : l'unité n'est écrite qu'une fois (« 2 → 16 goulottes »). */
function describeRange(upgrade, from, to) {
  const unit = upgrade.value_label.slice(upgrade.value_label.lastIndexOf("}") + 1);
  return `${describeLevel(upgrade, from).slice(0, -unit.length)} → ${describeLevel(upgrade, to)}`;
}

const state = new Map(data.upgrades.map((upgrade) =>
  [upgrade.id, { from: getProfileLevel(upgrade, foundry), to: upgrade.max_level }]));

function renderTotal() {
  const total = new Map();
  for (const upgrade of data.upgrades) {
    const { from, to } = state.get(upgrade.id);
    addCosts(total, upgrade, from, to);
  }
  $("total").replaceChildren(createCosts(toCosts(total)));
}

function createUpgrade(upgrade) {
  const entry = state.get(upgrade.id);
  const price = el("span", { class: "guide-price" });
  const show = () => {
    price.replaceChildren(createCosts(toCosts(addCosts(new Map(), upgrade, entry.from, entry.to)), 24));
    renderTotal();
  };
  const card = upgrade.max_level === 1
    ? createSingle(upgrade, entry, price, show)
    : createMulti(upgrade, entry, price, show);
  show();
  return el("li", {}, card);
}

/** Amélioration unique : la carte entière est une case à cocher. */
const createSingle = (upgrade, entry, price, show) =>
  el("label", { class: "guide-pick" },
    el("input", {
      type: "checkbox", class: "sr-only", checked: entry.to > entry.from,
      onchange: (event) => {
        entry.from = event.target.checked ? 0 : 1;
        show();
      },
    }),
    media(upgrade.image),
    el("span", { class: "guide-fold-text" }, el("strong", {}, upgrade.name), el("span", {}, upgrade.effect), price));

function createMulti(upgrade, entry, price, show) {
  const gain = el("b", {});
  const update = () => {
    gain.textContent = describeRange(upgrade, entry.from, entry.to);
    show();
  };
  const inputs = {};
  const createField = (label, key) => {
    const input = el("input", { type: "number", min: 0, max: upgrade.max_level, value: entry[key], inputmode: "numeric" });
    inputs[key] = input;
    input.addEventListener("input", () => {
      entry[key] = readNumber(input, 0, upgrade.max_level);
      update();
    });
    // Une fois la saisie finie, le niveau visé ne reste pas sous le niveau actuel.
    input.addEventListener("change", () => {
      entry.to = Math.max(entry.from, entry.to);
      for (const name of ["from", "to"]) inputs[name].value = entry[name];
      update();
    });
    return el("label", {}, label, input);
  };
  const card = createFold(
    { image: upgrade.image, title: upgrade.name, text: upgrade.effect, value: el("span", { class: "guide-fold-value" }, gain, price) },
    el("div", { class: "guide-fields" }, createField("Niveau actuel", "from"), createField("Niveau visé", "to")),
    createLevels(upgrade));
  update();
  return card;
}

const createLevels = (upgrade) =>
  el("div", { class: "guide-table-wrap" },
    el("table", { class: "guide-table" },
      el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Niveau"), el("th", { scope: "col" }, "Effet"),
        ...upgrade.costs.map(({ item }) => el("th", { scope: "col" }, costSprite(item, 24), el("span", { class: "sr-only" }, costName(item)))))),
      el("tbody", {}, ...Array.from({ length: upgrade.max_level }, (_, index) =>
        el("tr", {}, el("th", { scope: "row" }, String(index + 1)), el("td", {}, describeLevel(upgrade, index + 1)),
          ...getCosts(upgrade, index + 1).map(({ amount }) => el("td", {}, format(amount))))))));

const renderUpgrades = () => {
  $("upgrades-multi").replaceChildren(...data.upgrades.filter((upgrade) => upgrade.max_level > 1).map(createUpgrade));
  $("upgrades-single").replaceChildren(...data.upgrades.filter((upgrade) => upgrade.max_level === 1).map(createUpgrade));
};

document.querySelectorAll("[data-start]").forEach((button) =>
  button.addEventListener("click", () => {
    for (const upgrade of data.upgrades)
      state.set(upgrade.id, { from: button.dataset.start === "profile" ? getProfileLevel(upgrade, foundry) : 0, to: upgrade.max_level });
    document.querySelectorAll("[data-start]").forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
    renderUpgrades();
  }));

const createStageCard = (image, name, text, ...facts) =>
  el("li", { class: "guide-card guide-stage-card" },
    el("div", { class: "guide-stage" }, el("img", { src: image, alt: "", loading: "lazy" })),
    el("div", { class: "guide-stage-body" }, el("h3", {}, name), text && el("p", {}, text),
      el("dl", {}, ...facts.filter(Boolean).map(([label, value]) => el("div", {}, el("dt", {}, label), el("dd", {}, value))))));

const ingots = (amount) => el("span", { class: "guide-coin" }, costSprite("ingot", 24), `${format(amount)} lingots`);
const describeUnlock = (id) => (id ? upgradeName(id) : "Dès le départ");

function createBlock(block) {
  const building = factory.buildings[block.building];
  const info = machineInfo[block.building];
  const size = building?.size ?? block.size;
  return createStageCard(assetUrl(building?.preview ?? block.image), info?.label ?? block.name, info?.description ?? block.description,
    ["Prix", ingots(building?.ingot_price ?? block.ingot_price)],
    ["Taille", `${size} × ${size} case${size > 1 ? "s" : ""}`],
    ["Débloqué par", describeUnlock(block.unlocked_by)]);
}

renderUpgrades();
$("blocks").replaceChildren(...data.blocks.map(createBlock));
$("belts").replaceChildren(...data.belts.map(({ name, level, image, ingot_price: price, unlocked_by: unlock, note }) => {
  const belt = factory.belts.find((entry) => entry.level === level);
  return createStageCard(assetUrl(image), name, null,
    ["Débit", belt ? `${format(belt.per_minute)} objets/min` : "Comme le tapis"],
    ["Prix par case", price ? ingots(price) : "Gratuit"],
    note && ["À savoir", "S’ajoute au prix du tapis"],
    ["Débloqué par", describeUnlock(unlock)]);
}));
$("notes").replaceChildren(...data.notes.map((note) => el("li", {}, note)));
showApp();
