import { createTowerCard, loadTowersData } from "./shared/site.js";

async function renderTowerCatalog() {
  const towerList = document.querySelector("[data-tower-list]");
  const emptyMessage = document.querySelector("[data-tower-empty]");
  const search = document.querySelector("[data-tower-search]");
  if (!towerList || !emptyMessage || !search) {
    throw new Error("La page de l’encyclopédie des tours est incomplète.");
  }

  const towers = await loadTowersData();
  const render = () => {
    const query = search.value.trim().toLocaleLowerCase("fr");
    const filteredTowers = towers.filter(tower =>
      `${tower.name} ${tower.rarity || ""}`.toLocaleLowerCase("fr").includes(query)
    );
    towerList.replaceChildren(...filteredTowers.map(createTowerCard));
    emptyMessage.hidden = filteredTowers.length > 0;
  };

  search.addEventListener("input", render);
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
