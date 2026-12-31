// Stats des tours (data/towers.json) et règles de progression (data/td-rules.json).
import { loadGameData } from "./game-data.js";

const [towers, rules] = await Promise.all([
  loadGameData("data/towers.json"),
  loadGameData("data/td-rules.json"),
]);

export const RULES = rules;
export const DIFFICULTIES = rules.difficulties;
export const TOTAL_WAVES = rules.total_waves;

const [starDamage, starDamageBase] = rules.growth.damage_per_star;
const levelGrowth = rules.growth.damage_per_level_pct / 100;
const starGrowth = rules.growth.speed_and_range_per_star_pct / 100;

export const levelDamageMult = (level) => 1 + levelGrowth * (level - 1);
export const starDamageMult = (stars) => (starDamage / starDamageBase) ** stars;
export const starSpeedRangeMult = (stars) => 1 + starGrowth * stars;

function buildSpec(tower) {
  const spec = {
    id: tower.id,
    offensive: null,
    support: null,
    specialty: tower.specialty || null,
  };
  if (tower.support) {
    spec.support = { ...tower.support, portee: tower.portee };
    return spec;
  }
  // Une tour saisie seulement avec dps et sps reste calculable.
  const cadence = tower.attack_speed ?? tower.sps;
  const degats = tower.damage ?? tower.dps / tower.sps;
  if (!(cadence > 0) || !(degats > 0)) return spec;
  spec.offensive = {
    degats,
    cadence,
    portee: tower.portee === -1 ? null : tower.portee,
    critique: tower.critic_percentage,
    degatsCritiques: tower.critic_damage ?? rules.default_critic_damage,
    projectiles: tower.projectiles ?? 1,
  };
  return spec;
}

const specs = new Map(
  Object.values(towers).map((tower) => [tower.id, buildSpec(tower)]),
);

export const getTowerSpec = (towerId) => specs.get(towerId) || null;

export const supportPowerBase = (support, level) =>
  support.power_base_pct + support.power_per_level_pct * (level - 1);

export const supportStarMult = (support, stars) =>
  (support.star_factor_base + support.star_factor_per_star * stars) /
  support.star_factor_base;

export const supportPower = (support, level, stars) =>
  Math.floor(
    (supportPowerBase(support, level) *
      (support.star_factor_base + support.star_factor_per_star * stars)) /
      support.star_factor_base,
  );

export function supportCrashRisk(support, level) {
  const start = support.crash_risk_level_1_pct * 10;
  const end = support.crash_risk_max_level_pct * 10;
  const steps = rules.levels.max - rules.levels.min;
  return Math.round(start - ((level - 1) * (start - end)) / steps) / 10;
}
