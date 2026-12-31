import { loadGameData } from "./game-data.js";
import { normalizeKey } from "./text.js";

const data = await loadGameData("data/rarities.json");

/** Raretés dans l'ordre du jeu, de la plus commune à la plus rare. */
export const RARITIES = data.rarities;
export const RARITY_ORDER = RARITIES.map((rarity) => rarity.key);
export const RARITY_LABELS = Object.fromEntries(
  RARITIES.map((rarity) => [rarity.key, rarity.label]),
);
/** Catégories de la page Items qui ne sont pas des raretés (drops, Forge…). */
export const ITEM_CATEGORIES = data.item_categories;

const byKey = new Map(RARITIES.map((rarity) => [rarity.key, rarity]));
const byAlias = new Map(
  RARITIES.flatMap((rarity) =>
    rarity.aliases.map((alias) => [normalizeKey(alias), rarity]),
  ),
);

export const getRarity = (key) => byKey.get(key) || null;
/** Trouve une rareté depuis son nom écrit en français ou en anglais. */
export const findRarity = (name) => byAlias.get(normalizeKey(name)) || null;
