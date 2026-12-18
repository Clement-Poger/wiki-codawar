import {
  createTowerCard,
  getRarityKey,
  loadTowersData
} from "../shared/site.js";

const rarityOrder = ["common", "uncommon", "rare", "epic", "legendary", "mythic", "secret", "limited"];
const nameCollator = new Intl.Collator("fr", { sensitivity: "base" });

async function renderTowerCatalog() {
  const towerList = document.querySelector("[data-tower-list]");
  const emptyMessage = document.querySelector("[data-tower-empty]");
  const search = document.querySelector("[data-tower-search]");
  const sort = document.querySelector("[data-tower-sort]");
  if (!towerList || !emptyMessage || !search || !sort) {
    throw new Error("La page de l’encyclopédie des tours est incomplète.");
  }

  const towers = await loadTowersData();
  const render = () => {
    const query = search.value.trim().toLocaleLowerCase("fr");
    const [sortBy, direction] = sort.value.split("-");
    const multiplier = direction === "desc" ? -1 : 1;
    const visibleTowers = towers.filter(tower =>
      `${tower.name} ${tower.rarity || ""}`.toLocaleLowerCase("fr").includes(query)
    );

    visibleTowers.sort((first, second) => {
      let comparison;
      if (sortBy === "rarity") {
        comparison = rarityOrder.indexOf(getRarityKey(first.rarity))
          - rarityOrder.indexOf(getRarityKey(second.rarity));
      } else if (sortBy === "name") {
        comparison = nameCollator.compare(first.name, second.name);
      } else {
        comparison = first.dps - second.dps;
      }

      return comparison === 0
        ? nameCollator.compare(first.name, second.name)
        : comparison * multiplier;
    });

    towerList.replaceChildren(...visibleTowers.map(createTowerCard));
    emptyMessage.hidden = visibleTowers.length > 0;
  };

  search.addEventListener("input", render);
  sort.addEventListener("change", render);
  render();
}

renderTowerCatalog().catch(error => {
  console.error(error);
  const emptyMessage = document.querySelector("[data-tower-empty]");
  if (emptyMessage) {
    emptyMessage.textContent = "Impossible de charger les données des tours.";
    emptyMessage.hidden = false;
  }
});
