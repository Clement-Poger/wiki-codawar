import { createTowerCard, loadTowersData } from "./shared/site.js";

async function renderFeaturedTowers() {
  const towerList = document.querySelector("[data-featured-towers]");
  const emptyMessage = document.querySelector("[data-towers-empty]");
  if (!towerList || !emptyMessage) {
    throw new Error("La section des tours mises en avant est incomplète.");
  }

  const towers = await loadTowersData();
  towerList.replaceChildren(...towers.slice(0, 3).map(createTowerCard));
  emptyMessage.hidden = towers.length > 0;
}

renderFeaturedTowers().catch(error => {
  console.error(error);
  const emptyMessage = document.querySelector("[data-towers-empty]");
  if (emptyMessage) {
    emptyMessage.textContent = "Impossible de charger les tours pour le moment.";
    emptyMessage.hidden = false;
  }
});
