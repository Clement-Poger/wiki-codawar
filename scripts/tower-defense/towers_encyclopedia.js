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

function buildRarityBar(container, counts, activeRarity, onSelect) {
  const frag = document.createDocumentFragment();
  const allBtn = document.createElement("button");
  allBtn.type = "button";
  allBtn.dataset.rarity = "all";
  allBtn.style.setProperty("--step", "var(--accent)");
  allBtn.textContent = "Toutes";
  allBtn.classList.add("is-reached");
  if (activeRarity === "all") allBtn.setAttribute("aria-current", "true");
  frag.append(allBtn);

  let reached = true;
  for (const key of RARITY_ORDER) {
    const count = counts.get(key) || 0;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.rarity = key;
    btn.style.setProperty("--step", `var(--color-rarity-${key})`);
    btn.textContent = RARITY_LABELS[key] || key;
    btn.disabled = count === 0;
    if (count > 0 && reached) btn.classList.add("is-reached");
    if (activeRarity === key) btn.setAttribute("aria-current", "true");
    frag.append(btn);
  }

  container.replaceChildren(frag);
  container.hidden = false;
  container.onclick = (e) => {
    const btn = e.target.closest("button[data-rarity]");
    if (!btn || btn.disabled) return;
    onSelect(btn.dataset.rarity);
  };
}

async function renderTowerCatalog() {
  const towerList = document.querySelector("[data-tower-list]");
  const emptyMessage = document.querySelector("[data-tower-empty]");
  const search = document.querySelector("[data-tower-search]");
  const sort = document.querySelector("[data-tower-sort]");
  const rarityBar = document.querySelector("[data-tower-rarity-bar]");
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
      if (sortBy === "rarity") cmp = a.rarityRank - b.rarityRank;
      else if (sortBy === "name") cmp = nameCollator.compare(a.tower.name, b.tower.name);
      else cmp = a.tower.dps - b.tower.dps;
      return cmp === 0 ? nameCollator.compare(a.tower.name, b.tower.name) : cmp * multiplier;
    });

    const idsKey = visible.map((e) => e.tower.id).join(",");
    if (idsKey !== lastIdsKey) {
      lastIdsKey = idsKey;
      towerList.replaceChildren(...visible.map((e) => createTowerCard(e.tower)));
    }
    emptyMessage.hidden = visible.length > 0;

    if (rarityBar) {
      buildRarityBar(rarityBar, counts, activeRarity, (nextRarity) => {
        activeRarity = nextRarity;
        render();
        towerList.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    }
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
