import {
  createTowerCard,
  getRarityKey,
  loadTowersData
} from "../shared/site.js";

const RARITY_ORDER = ["common", "uncommon", "rare", "epic", "legendary", "mythic", "secret", "limited"];
const RARITY_LABELS = {
  common: "Commune",
  uncommon: "Peu commune",
  rare: "Rare",
  epic: "Épique",
  legendary: "Légendaire",
  mythic: "Mythique",
  secret: "Secrète",
  limited: "Limitée"
};
const nameCollator = new Intl.Collator("fr", { sensitivity: "base" });

async function renderTowerCatalog() {
  const towerList = document.querySelector("[data-tower-list]");
  const emptyMessage = document.querySelector("[data-tower-empty]");
  const search = document.querySelector("[data-tower-search]");
  const sort = document.querySelector("[data-tower-sort]");
  if (!towerList || !emptyMessage || !search || !sort) {
    throw new Error("La page de l’encyclopédie des tours est incomplète.");
  }

  const rawTowers = await loadTowersData();
  const counts = new Map();
  const towers = rawTowers.map((tower) => {
    const rarityKey = getRarityKey(tower.rarity);
    counts.set(rarityKey, (counts.get(rarityKey) || 0) + 1);
    return {
      tower,
      rarityKey,
      rarityRank: RARITY_ORDER.indexOf(rarityKey),
      searchHaystack: `${tower.name} ${tower.rarity || ""}`.toLocaleLowerCase("fr")
    };
  });

  let activeRarity = "all";
  let lastIdsKey = "";

  const render = () => {
    const query = search.value.trim().toLocaleLowerCase("fr");
    const [sortBy, direction] = sort.value.split("-");
    const multiplier = direction === "desc" ? -1 : 1;

    const visible = towers.filter((entry) => {
      if (activeRarity !== "all" && entry.rarityKey !== activeRarity) return false;
      return !query || entry.searchHaystack.includes(query);
    });

    visible.sort((a, b) => {
      let cmp = 0;
      if (sortBy === "rarity") {
        cmp = a.rarityRank - b.rarityRank;
      } else if (sortBy === "name") {
        cmp = nameCollator.compare(a.tower.name, b.tower.name);
      } else {
        const aDps = Number.isFinite(a.tower.dps) && a.tower.dps > 0 ? a.tower.dps : null;
        const bDps = Number.isFinite(b.tower.dps) && b.tower.dps > 0 ? b.tower.dps : null;
        if (aDps === null && bDps === null) return nameCollator.compare(a.tower.name, b.tower.name);
        if (aDps === null) return 1;
        if (bDps === null) return -1;
        cmp = aDps - bDps;
      }
      return cmp === 0 ? nameCollator.compare(a.tower.name, b.tower.name) : cmp * multiplier;
    });

    const idsKey = visible.map((e) => e.tower.id).join(",");
    if (idsKey !== lastIdsKey) {
      lastIdsKey = idsKey;
      towerList.replaceChildren(...visible.map((e) => createTowerCard(e.tower)));
    }
    emptyMessage.hidden = visible.length > 0;
  };

  search.addEventListener("input", render);
  sort.addEventListener("change", render);
  render();
}

renderTowerCatalog().catch((error) => {
  console.error(error);
  const emptyMessage = document.querySelector("[data-tower-empty]");
  if (emptyMessage) {
    emptyMessage.textContent = "Impossible de charger les données des tours.";
    emptyMessage.hidden = false;
  }
});
