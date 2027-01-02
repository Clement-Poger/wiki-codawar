// Chances des lootbox achetées avec les bonus de « Mon profil » (poids dans chests.json).

const sum = (values) => values.reduce((total, value) => total + value, 0);

/** Les points de chance passent de la rareté la plus basse aux plus hautes, selon leur poids. */
function applyLuck({ weights, luck_rarities: top }, points) {
  const result = { ...weights };
  const lowest = Object.keys(weights)[0];
  const moved = Math.min(points, weights[lowest]);
  const topWeight = sum(top.map((rarity) => weights[rarity]));
  result[lowest] -= moved;
  for (const rarity of top) result[rarity] += (moved * weights[rarity]) / topWeight;
  return result;
}

export const getLuckPoints = (bonuses) => bonuses.lootboxEpicLuckPts + bonuses.allianceEpicLuckPts;

export const hasLootboxBonus = (bonuses) =>
  getLuckPoints(bonuses) > 0 ||
  ["lootboxConsolationPct", "chestUpgradeChancePts", "timeSkipChancePct"].some((key) => bonuses[key] > 0);

const scale = (entries, ratio) =>
  Object.fromEntries(Object.entries(entries).map(([name, rate]) => [name, rate * ratio]));

/** Renvoie une copie des taux de base, corrigée par les bonus. Les coffres gratuits ne changent pas. */
export function applyLootboxBonuses(stats, chests, bonuses) {
  const result = { ...stats };
  for (const { key, odds } of chests) {
    if (!odds || !stats[key]) continue;
    const weights = applyLuck(odds, getLuckPoints(bonuses));
    const baseTotal = sum(Object.values(odds.weights));
    const total = sum(Object.values(weights));
    const skipRatio = 1 + bonuses.timeSkipChancePct / 100;
    const skip = odds.time_skip_pct / 100;
    const keep = (1 - skip * skipRatio) / (1 - skip);
    const upgrade = stats[key]["Coffre supérieur"] ? bonuses.chestUpgradeChancePts : 0;

    result[key] = Object.fromEntries(Object.entries(stats[key]).map(([group, entries]) => {
      if (odds.weights[group])
        return [group, scale(entries, (keep * weights[group] * baseTotal) / (odds.weights[group] * total))];
      if (group === "Saut dans le temps") return [group, scale(entries, skipRatio)];
      if (group === "Coffre supérieur") return [group, { Global: entries.Global + upgrade }];
      if (group.startsWith("Lot de consolation")) {
        // Le talent augmente le minimum de bits, sans dépasser le maximum.
        const label = group.replace(/\((\d+) à (\d+)/, (_, min, max) =>
          `(${Math.min(max, Math.floor(min * (1 + bonuses.lootboxConsolationPct / 100)))} à ${max}`);
        return [label, { Global: Math.max(0, entries.Global - upgrade) }];
      }
      return [group, entries];
    }));
  }
  return result;
}

/** Bits d'un lot de consolation, lus dans son libellé : « (6 à 15 bits) » → [6, 15], sinon null. */
export const getConsolationRange = (label) =>
  label.match(/^Lot de consolation \((\d+) à (\d+)/)?.slice(1).map(Number) || null;

/** Bits de consolation reçus en moyenne par tirage. */
function getConsolationBits(groups) {
  for (const [label, { Global: rate }] of Object.entries(groups)) {
    const range = getConsolationRange(label);
    if (range) return ((rate / 100) * (range[0] + range[1])) / 2;
  }
  return 0;
}

/**
 * Renvoie une fonction (coffre, objet) → bits dépensés en moyenne pour obtenir l'objet, ou null.
 * Chaque tirage du coffre (items_per_box) donne un objet ou un lot de consolation.
 * Coût = (prix − bits de consolation) ÷ exemplaires par coffre. Un « Coffre supérieur » ouvre
 * gratuitement le coffre suivant (upgrades_to) : ses objets et ses bits comptent aussi.
 */
export function createCostFinder(stats, chests) {
  const byKey = new Map(chests.map((chest) => [chest.key, chest]));
  const getYield = (key, item) => {
    const groups = stats[key];
    const chest = byKey.get(key);
    const rates = Object.entries(groups)
      .filter(([group]) => group !== "Garantie")
      .map(([, entries]) => entries[item] || 0);
    const own = { count: (chest.items_per_box * sum(rates)) / 100, bits: chest.items_per_box * getConsolationBits(groups) };
    if (!chest.upgrades_to || !groups["Coffre supérieur"]) return own;
    const chance = groups["Coffre supérieur"].Global / 100;
    const next = getYield(chest.upgrades_to, item);
    return { count: own.count + chance * next.count, bits: own.bits + chance * next.bits };
  };
  return (key, item) => {
    const price = byKey.get(key)?.price_bits;
    if (!price) return null;
    const { count, bits } = getYield(key, item);
    return count > 0 ? (price - bits) / count : null;
  };
}
