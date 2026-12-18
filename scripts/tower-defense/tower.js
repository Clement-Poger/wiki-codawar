import {
  loadTowersData,
  resolveSiteAsset,
  showPageStatus,
  getRarityKey
} from "../shared/site.js";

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
  const desc = document.querySelector("[data-tower-desc]");
  const rarity = document.querySelector("[data-tower-rarity]");
  const dps = document.querySelector("[data-tower-dps]");
  const attackSpeed = document.querySelector("[data-tower-attack-speed]");
  const crit = document.querySelector("[data-tower-crit]");
  const range = document.querySelector("[data-tower-range]");
  const starInputs = [...document.querySelectorAll("[data-tower-star]")];
  const starIcons = [...document.querySelectorAll("[data-tower-star-icon]")];
  const starCount = document.querySelector("[data-star-count]");
  const levelInput = document.querySelector("[data-level-adjuster]");
  const levelOutput = document.querySelector("[data-level-output]");
  const configuration = document.querySelector("[data-tower-config]");
  const stats = document.querySelector("[data-tower-stats]");
  const statNote = document.querySelector("[data-tower-stat-note]");
  if (!image || !name || !desc || !rarity || !dps || !attackSpeed || !crit || !range
    || starInputs.length !== 5 || starIcons.length !== 5 || !starCount || !levelInput || !levelOutput || !configuration || !stats || !statNote) {
    throw new Error("Le modèle de fiche tour ne contient pas tous les champs attendus.");
  }

  const baseStats = {
    dps: Number(tower.dps).toLocaleString("fr-FR"),
    attackSpeed: `${Number(tower.sps).toLocaleString("fr-FR")} attaques/s`,
    crit: `${Number(tower.critic_percentage).toLocaleString("fr-FR")} %`,
    range: tower.portee === -1 ? "Toute la carte" : tower.portee || "Non renseignée"
  };
  const renderConfiguration = () => {
    const activeStars = starInputs.filter(input => input.checked).length;
    const level = Number(levelInput.value);
    const showBaseStats = activeStars === 0 && level === 1;
    starIcons.forEach((icon, index) => {
      icon.classList.toggle("text-gold", starInputs[index].checked);
      icon.classList.toggle("text-disabled", !starInputs[index].checked);
    });
    starCount.textContent = `${activeStars} / 5 ${activeStars === 1 ? "étoile active" : "étoiles actives"}`;
    levelOutput.textContent = String(level);
    configuration.textContent = `${activeStars} ${activeStars === 1 ? "étoile" : "étoiles"} · Niveau ${level}`;
    dps.textContent = showBaseStats ? baseStats.dps : "Non renseigné";
    attackSpeed.textContent = showBaseStats ? baseStats.attackSpeed : "Non renseignée";
    crit.textContent = showBaseStats ? baseStats.crit : "Non renseignée";
    range.textContent = showBaseStats ? baseStats.range : "Non renseignée";
    statNote.textContent = showBaseStats
      ? "Les valeurs affichées sont les statistiques de base. La progression par étoile et par niveau n’est pas encore renseignée."
      : "Les statistiques pour cette configuration ne sont pas encore renseignées.";
    stats.dataset.stars = String(activeStars);
    stats.dataset.level = String(level);
  };

  starInputs.forEach((input, selectedIndex) => input.addEventListener("change", () => {
    const activating = input.checked;
    starInputs.forEach((star, index) => {
      star.checked = activating ? index <= selectedIndex : index < selectedIndex;
    });
    renderConfiguration();
  }));
  levelInput.addEventListener("input", renderConfiguration);

  image.src = resolveSiteAsset(tower.gif);
  image.alt = `Illustration de la tour ${tower.name}`;
  name.textContent = tower.name;
  desc.textContent = tower.desc;
  rarity.textContent = tower.rarity || "Non renseignée";
  page.dataset.rarity = getRarityKey(tower.rarity);
  renderConfiguration();
  document.title = `${tower.name} — Codawar Wiki`;
  page.hidden = false;
}

renderTowerPage().catch(error => {
  console.error(error);
  showPageStatus("Impossible de charger la fiche de cette tour.");
});
