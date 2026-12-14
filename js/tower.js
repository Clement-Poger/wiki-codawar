import {
  loadTowersData,
  resolveSiteAsset,
  showPageStatus
} from "./shared/site.js";

async function renderTowerPage() {
  const page = document.querySelector("[data-tower-page]");
  if (!page) {
    throw new Error("Le modèle de fiche tour est introuvable.");
  }

  const towerId = new URLSearchParams(window.location.search).get("id");
  if (!towerId) {
    showPageStatus("Aucune tour n’a été sélectionnée.");
    return;
  }

  const towers = await loadTowersData();
  const tower = towers.find(item => item.id === towerId);
  if (!tower) {
    showPageStatus("Cette tour est introuvable.");
    return;
  }

  const image = document.querySelector("[data-tower-image]");
  const name = document.querySelector("[data-tower-name]");
  const rarity = document.querySelector("[data-tower-rarity]");
  const dps = document.querySelector("[data-tower-dps]");
  const attackSpeed = document.querySelector("[data-tower-attack-speed]");
  const crit = document.querySelector("[data-tower-crit]");
  const range = document.querySelector("[data-tower-range]");
  if (!image || !name || !rarity || !dps || !attackSpeed || !crit || !range) {
    throw new Error("Le modèle de fiche tour ne contient pas tous les champs attendus.");
  }

  image.src = resolveSiteAsset(tower.gif);
  image.alt = `Illustration de la tour ${tower.name}`;
  name.textContent = tower.name;
  rarity.textContent = tower.rarity || "Non renseignée";
  dps.textContent = Number(tower.dps).toLocaleString("fr-FR");
  attackSpeed.textContent = `${Number(tower.sps).toLocaleString("fr-FR")} attaques/s`;
  crit.textContent = `${Number(tower.critic_percentage).toLocaleString("fr-FR")} %`;
  range.textContent = tower.portee || "Non renseignée";
  document.title = `${tower.name} — Codawar Wiki`;
  page.hidden = false;
}

renderTowerPage().catch(error => {
  console.error(error);
  showPageStatus("Impossible de charger la fiche de cette tour.");
});
