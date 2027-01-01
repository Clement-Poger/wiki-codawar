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
