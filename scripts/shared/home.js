import {
  loadBugsData,
  loadCanvasInventoryData,
  loadCanvasToolsData,
  loadPaletteData,
  loadTowersData
} from "./site.js";

async function fetchJsonSafe(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

function setBadgeText(key, text) {
  const el = document.querySelector(`[data-count="${key}"]`);
  if (el && text) {
    el.textContent = text;
  }
}

async function hydrateHomeGuideCounts() {
  const [
    towersRes,
    bugsRes,
    toolsRes,
    canvasInvRes,
    paletteRes,
    foundryData,
    runesData,
    chestsData
  ] = await Promise.all([
    loadTowersData().catch(() => null),
    loadBugsData().catch(() => null),
    loadCanvasToolsData().catch(() => null),
    loadCanvasInventoryData().catch(() => null),
    loadPaletteData().catch(() => null),
    fetchJsonSafe("./data/foundry-stats.json"),
    fetchJsonSafe("./data/RunesCodawars.json"),
    fetchJsonSafe("./data/chest-stats.json")
  ]);

  // 01. Tower-Defense
  const tdParts = [];
  if (Array.isArray(towersRes) && towersRes.length > 0) {
    tdParts.push(`${towersRes.length} tours`);
  }
  if (Array.isArray(bugsRes) && bugsRes.length > 0) {
    tdParts.push(`${bugsRes.length} bugs`);
  }
  if (tdParts.length > 0) {
    setBadgeText("td", tdParts.join(" · "));
  }

  // 02. Fonderie & Forge
  const fonderieParts = [];
  if (foundryData && typeof foundryData === "object") {
    const craftIds = new Set();
    if (foundryData.machines && typeof foundryData.machines === "object") {
      for (const recipes of Object.values(foundryData.machines)) {
        if (!recipes || typeof recipes !== "object") continue;
        for (const [key, recipe] of Object.entries(recipes)) {
          craftIds.add(recipe?.result?.item || key);
        }
      }
    }
    if (Array.isArray(foundryData.craftable_items)) {
      for (const id of foundryData.craftable_items) {
        if (id) craftIds.add(id);
      }
    }
    if (craftIds.size > 0) {
      fonderieParts.push(`${craftIds.size} crafts`);
    }
  }
  if (Array.isArray(runesData?.runes) && runesData.runes.length > 0) {
    fonderieParts.push(`${runesData.runes.length} runes`);
  }
  if (fonderieParts.length > 0) {
    setBadgeText("fonderie", fonderieParts.join(" · "));
  }

  // 03. Items & Coffres
  if (chestsData && typeof chestsData === "object") {
    const chestCount = Object.keys(chestsData).length;
    if (chestCount > 0) {
      setBadgeText("items", `${chestCount} coffres & drops`);
    }
  }

  // 04. Canvas
  const canvasParts = [];
  const canvasItemsCount =
    (Array.isArray(toolsRes) ? toolsRes.length : 0) +
    (Array.isArray(canvasInvRes) ? canvasInvRes.length : 0);
  if (canvasItemsCount > 0) {
    canvasParts.push(`${canvasItemsCount} outils & objets`);
  }
  if (Array.isArray(paletteRes) && paletteRes.length > 0) {
    canvasParts.push(`${paletteRes.length} couleurs`);
  }
  if (canvasParts.length > 0) {
    setBadgeText("canvas", canvasParts.join(" · "));
  }
}

hydrateHomeGuideCounts();