// Butin laissé par un Bug détruit : chaque ressource a son propre tirage.
// Chances et quantités : data/bugs.json et data/td-rules.json.
import { DIFFICULTIES, RULES } from "./tower-data.js";

const { scrap_chance_pct: SCRAP_CHANCE, core_dump_chance_pct_per_value_quarter: CORE_DUMP_STEP } = RULES.loot;
const multipliers = new Map(DIFFICULTIES.map(({ mode, loot_multiplier: value }) => [mode, value]));

/** Tirages d'un Bug : { item, chance (en %), min, max, scales (multiplié par la difficulté) }. */
export function getBugLoot(bug) {
  const isBoss = bug.type === "Boss";
  const [min, max] = bug.scrap;
  return [
    { item: "scrap", chance: SCRAP_CHANCE, min, max, scales: true },
    { item: bug.drop, chance: bug.drop_chance_pct, min: 1, max: 1, scales: !isBoss },
    { item: "core-dump", chance: bug.valueQuarters * CORE_DUMP_STEP, min: 1, max: 1, scales: true },
  ];
}

/** Quantités possibles d'un tirage réussi, dans une difficulté. */
export function getLootRange(roll, mode) {
  const multiplier = roll.scales ? multipliers.get(mode) : 1;
  return [roll.min * multiplier, roll.max * multiplier];
}

/** Quantité moyenne par Bug détruit, tirages ratés compris. */
export function getAverageLoot(roll, mode) {
  const [min, max] = getLootRange(roll, mode);
  return ((min + max) / 2) * (roll.chance / 100);
}
