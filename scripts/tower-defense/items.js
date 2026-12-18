import {
  createCanvasItemCard,
  getRarityKey,
  loadCanvasToolsData
} from "../shared/site.js";

const rarityOrder = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "mythic",
  "secret",
  "limited"
];
const nameCollator = new Intl.Collator("fr", { sensitivity: "base" });

async function renderTools() {
  const container = document.querySelector("[data-canvas-tools]");
  const emptyMessage = document.querySelector("[data-tools-empty]");

  try {
    if (!container || !emptyMessage) {
      throw new Error("La page des items est incomplète.");
    }

    const tools = [...await loadCanvasToolsData()].sort((first, second) => {
      const rarityDifference =
        rarityOrder.indexOf(getRarityKey(first.rarity))
        - rarityOrder.indexOf(getRarityKey(second.rarity));
      return rarityDifference || nameCollator.compare(first.name, second.name);
    });

    container.replaceChildren(...tools.map(createCanvasItemCard));
    emptyMessage.hidden = tools.length > 0;
  } catch (error) {
    console.error(error);
    if (emptyMessage) {
      emptyMessage.textContent = "Impossible de charger les données des items.";
      emptyMessage.hidden = false;
    }
  }
}

renderTools();
