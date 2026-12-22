import {
  createCanvasItemCard,
  createPaletteCard,
  getRarityKey,
  loadCanvasInventoryData,
  loadCanvasToolsData,
  loadPaletteData,
} from "../shared/site.js";

const rarityOrder = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "mythic",
  "secret",
  "limited",
];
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

renderPalette().catch((error) => {
  console.error(error);
  const emptyMessage = document.querySelector("[data-palette-empty]");
  if (emptyMessage) {
    emptyMessage.textContent =
      "Impossible de charger les données de la palette.";
    emptyMessage.hidden = false;
  }
});

async function renderCanvasCatalog(
  containerSelector,
  emptySelector,
  loadData,
  errorMessage,
) {
  const container = document.querySelector(containerSelector);
  const emptyMessage = document.querySelector(emptySelector);

  try {
    if (!container || !emptyMessage) {
      throw new Error("La page Canvas est incomplète.");
    }

    const items = [...(await loadData())].sort((first, second) => {
      const rarityDifference =
        rarityOrder.indexOf(getRarityKey(first.rarity)) -
        rarityOrder.indexOf(getRarityKey(second.rarity));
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
  "Impossible de charger les données des outils.",
);

renderCanvasCatalog(
  "[data-canvas-inventory]",
  "[data-inventory-empty]",
  loadCanvasInventoryData,
  "Impossible de charger les données de l’inventaire.",
);

// Copie le code hexadécimal au clic sur une couleur
const paletteContainer = document.querySelector("[data-palette]");

if (paletteContainer) {
  paletteContainer.addEventListener("click", async (event) => {
    const card = event.target.closest(".color-card");
    if (!card) return;

    // Récupère la couleur depuis la variable CSS --swatch (ex: #e63946) ou le texte de la carte
    const swatchColor = card.style.getPropertyValue("--swatch").trim();
    const textMatch = card.textContent.match(/#[\da-f]{6}/i);
    const hexColor = swatchColor || (textMatch ? textMatch[0] : "");

    if (!hexColor) return;

    try {
      await navigator.clipboard.writeText(hexColor);
    } catch {
      // Fallback si l'API clipboard est bloquée (ex: HTTP sans HTTPS)
      const tempInput = document.createElement("input");
      tempInput.value = hexColor;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand("copy");
      tempInput.remove();
    }

    // Retour visuel temporaire
    card.classList.add("is-copied");
    clearTimeout(card._copyTimeout);
    card._copyTimeout = setTimeout(() => {
      card.classList.remove("is-copied");
    }, 1000);
  });
}
