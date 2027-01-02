// Tirages des coffres, au hasard, avec les taux de chest-stats.json et les coffres de chests.json.
import { getConsolationRange } from "./lootbox-odds.js";
import { RARITY_ORDER, findRarity } from "./rarities.js";

const UPGRADE = "Coffre supérieur";
const PITY = "Garantie";
/** Place d'une rareté dans l'ordre du jeu, ou -1 pour les Sauts dans le temps et les bits. */
const getRank = (group) => RARITY_ORDER.indexOf(findRarity(group)?.key);

/** Choisit une entrée [nom, poids] au hasard, selon les poids. */
function pick(entries, random) {
  let left = random() * entries.reduce((total, [, weight]) => total + weight, 0);
  return (entries.find(([, weight]) => (left -= weight) < 0) || entries.at(-1))[0];
}

/** Garanties d'un coffre : [{ group, rank, threshold }], de la plus basse à la plus rare. */
const getGuarantees = (groups) =>
  Object.entries(groups[PITY] || {})
    .map(([group, threshold]) => ({ group, rank: getRank(group), threshold }))
    .sort((a, b) => a.rank - b.rank);

/**
 * Ouvre des coffres en gardant le compteur des garanties, séparé pour chaque coffre.
 * open(coffre) renvoie { key, bits, rewards: [{ item, group } ou { bits }] }.
 * Un mode ne s'obtient qu'une fois : en double, il porte en plus { duplicate, bits }.
 */
export function createChestOpener({ stats, chests, modes, hasModes = false, freeBitsPct = 0, random = Math.random }) {
  const byKey = new Map(chests.map((chest) => [chest.key, chest]));
  const misses = new Map();
  const owned = new Set(hasModes ? modes.items : []);
  const getMisses = (key, group) => misses.get(`${key}/${group}`) || 0;

  function draw(groups, minRank) {
    const entries = Object.entries(groups)
      .filter(([group]) => group !== PITY && group !== UPGRADE && getRank(group) >= minRank)
      .map(([group, { Global: rate }]) => [group, rate]);
    const group = pick(entries, random);
    const range = getConsolationRange(group);
    if (range) return { bits: range[0] + Math.floor(random() * (range[1] - range[0] + 1)) };
    const item = pick(Object.entries(groups[group]).filter(([name]) => name !== "Global"), random);
    if (owned.has(item)) return { group, item, duplicate: true, bits: modes.duplicate_bits };
    if (modes.items.includes(item)) owned.add(item);
    return { group, item };
  }

  function open(key) {
    const chest = byKey.get(key);
    const groups = stats[key];
    // Le coffre supérieur remplace celui qui est ouvert, et peut monter encore.
    if (chest.upgrades_to && random() * 100 < (groups[UPGRADE]?.Global || 0)) return open(chest.upgrades_to);

    const guarantees = getGuarantees(groups);
    const due = guarantees.findLast(({ group, threshold }) => getMisses(key, group) >= threshold);
    const rewards = Array.from({ length: chest.items_per_box }, (_, index) =>
      draw(groups, due && index === 0 ? due.rank : -1));
    const best = Math.max(...rewards.map(({ group }) => (group ? getRank(group) : -1)));
    for (const { group, rank } of guarantees)
      misses.set(`${key}/${group}`, best >= rank ? 0 : getMisses(key, group) + 1);

    const bonus = Math.floor((chest.bonus_bits || 0) * (1 + freeBitsPct / 100));
    return { key, rewards, bits: bonus + rewards.reduce((total, { bits = 0 }) => total + bits, 0) };
  }

  return {
    open,
    getPity: (key) => getGuarantees(stats[key]).map(({ group, threshold }) =>
      ({ group, threshold, count: getMisses(key, group) })),
  };
}
