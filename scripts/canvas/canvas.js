import {
  createCanvasItemCard,
  createPaletteCard,
  getRarityKey,
  loadCanvasInventoryData,
  loadCanvasToolsData,
  loadPaletteData
} from "../shared/site.js";

const rarityOrder = ["common", "uncommon", "rare", "epic", "legendary", "mythic", "secret", "limited"];
const nameCollator = new Intl.Collator("fr", { sensitivity: "base" });

async function renderPalette() {
  const palette = document.querySelector("[data-palette]");
  const emptyMessage = document.querySelector("[data-palette-empty]");

  if (!palette || !emptyMessage) {
    throw new Error("La page avec la palette est incomplète.");
  }

  const colors = await loadPaletteData();
  palette.replaceChildren(...colors.map(createPaletteCard));
  emptyMessage.hidden = colors.length > 0;
}

renderPalette().catch(error => {
  console.error(error);
  const emptyMessage = document.querySelector("[data-palette-empty]");
  if (emptyMessage) {
    emptyMessage.textContent = "Impossible de charger les données de la palette.";
    emptyMessage.hidden = false;
  }
});

async function renderCanvasCatalog(containerSelector, emptySelector, loadData, errorMessage) {
  const container = document.querySelector(containerSelector);
  const emptyMessage = document.querySelector(emptySelector);

  try {
    if (!container || !emptyMessage) {
      throw new Error("La page Canvas est incomplète.");
    }

    const items = [...await loadData()].sort((first, second) => {
      const rarityDifference = rarityOrder.indexOf(getRarityKey(first.rarity))
        - rarityOrder.indexOf(getRarityKey(second.rarity));
      return rarityDifference || nameCollator.compare(first.name, second.name);
    });
    container.replaceChildren(...items.map(createCanvasItemCard));
    emptyMessage.hidden = items.length > 0;
  } catch (error) {
    console.error(error);
    if (emptyMessage) {
      emptyMessage.textContent = errorMessage;
      emptyMessage.hidden = false;
    }
  }
}

renderCanvasCatalog(
  "[data-canvas-tools]",
  "[data-tools-empty]",
  loadCanvasToolsData,
  "Impossible de charger les données des outils."
);

renderCanvasCatalog(
  "[data-canvas-inventory]",
  "[data-inventory-empty]",
  loadCanvasInventoryData,
  "Impossible de charger les données de l’inventaire."
);
