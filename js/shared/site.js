const siteRoot = new URL("../../", import.meta.url);
const towersDataFile = new URL("data/towers.json", siteRoot);

let towersDataPromise;

export async function loadTowersData() {
  towersDataPromise ??= fetch(towersDataFile).then(response => {
    if (!response.ok) {
      throw new Error(`Impossible de charger les données des tours : ${response.status}`);
    }

    return response.json();
  }).then(data => {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Le fichier towers.json doit contenir un objet de tours.");
    }

    const towers = Object.values(data);
    const isValidTower = tower =>
      tower && typeof tower === "object"
      && typeof tower.id === "string"
      && typeof tower.name === "string"
      && typeof tower.rarity === "string"
      && typeof tower.gif === "string"
      && typeof tower.dps === "number"
      && typeof tower.sps === "number"
      && typeof tower.critic_percentage === "number"
      && typeof tower.portee === "string";

    if (!towers.every(isValidTower)) {
      throw new Error("Une ou plusieurs fiches de tours sont incomplètes dans towers.json.");
    }

    return towers;
  });

  return towersDataPromise;
}

export function resolveSiteAsset(filePath) {
  return new URL(filePath.replace(/^\.\//, ""), siteRoot).href;
}

export function getTowerPageUrl(towerId) {
  const url = new URL("tower-defense/tower.html", siteRoot);
  url.searchParams.set("id", towerId);
  return url;
}

export function createTowerCard(tower) {
  const card = document.createElement("a");
  card.className = "tower-card";
  card.href = getTowerPageUrl(tower.id).href;
  card.setAttribute("aria-label", `Découvrir la tour ${tower.name}`);

  const art = document.createElement("div");
  art.className = "tower-card-art";
  const image = document.createElement("img");
  image.src = resolveSiteAsset(tower.gif);
  image.alt = `Illustration de la tour ${tower.name}`;
  image.loading = "lazy";
  art.appendChild(image);

  const content = document.createElement("div");
  content.className = "tower-card-content";
  const rarity = document.createElement("p");
  rarity.className = "tower-rarity";
  rarity.textContent = tower.rarity || "Rareté inconnue";
  const name = document.createElement("h3");
  name.textContent = tower.name;
  const stats = document.createElement("p");
  stats.className = "tower-card-stats";
  stats.textContent = `${Number(tower.dps).toLocaleString("fr-FR")} DPS · ${tower.portee || "Portée inconnue"}`;
  const action = document.createElement("span");
  action.className = "tower-card-action";
  action.textContent = "Consulter la fiche ↗";
  content.append(rarity, name, stats, action);
  card.append(art, content);
  return card;
}

export function showPageStatus(message) {
  const status = document.querySelector("[data-page-status]");
  const messageElement = document.querySelector("[data-page-message]");

  if (!status || !messageElement) {
    return;
  }

  messageElement.textContent = message;
  status.hidden = false;
}
