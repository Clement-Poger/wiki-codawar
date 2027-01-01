// Calculs des boosts d'alliance, communs à la page Alliances et à « Mon profil ».
import { loadGameData } from "./game-data.js";
import { format } from "./guide.js";

export const allianceData = await loadGameData("data/alliances.json");

/** Expérience totale pour atteindre un niveau d'alliance. */
export const getTotalXp = (level) => (allianceData.level.xp_step * (level - 1) * level) / 2;

/** Prix déduit de la base et de la croissance de chaque boost. */
export const getPrice = (boost, level) => Math.round(boost.base_price * boost.growth ** level);

/** Prix des niveaux « from » + 1 à « to ». */
export function sumPrices(boost, from, to) {
  let total = 0;
  for (let level = from + 1; level <= to; level += 1) total += getPrice(boost, level);
  return total;
}

export const getBonus = (boost, level) =>
  level ? `+${format(boost.per_level * level)} ${boost.unit.replace("(s)", boost.per_level * level > 1 ? "s" : "")}` : "—";

/** Nombre de niveaux de boost ouverts à un niveau d'alliance. */
export const countOpen = (boost, allianceLevel) =>
  boost.required_levels.filter((required) => required <= allianceLevel).length;
