// Prix en bits du Tower-Defense : niveaux, fusions et emplacements (data/td-rules.json).
import { RULES } from "./tower-data.js";

const { level, fusion, slots } = RULES.costs;
export const SLOT_LIMITS = { start: slots.start, max: slots.max };

/** Le jeu arrondit le prix, puis retire la remise (en %, au dixième) et garde la partie entière. */
const applyDiscount = (price, discountPct) =>
  Math.floor((price * (1000 - Math.round(discountPct * 10))) / 1000);

/** Prix pour passer du niveau donné au suivant. */
export const getLevelPrice = (current, discountPct = 0) =>
  applyDiscount(Math.round(level.base + level.cubic * (current - 1) ** 3), discountPct);

/** Prix d'une fusion qui donne une tour à `stars` étoiles. */
export const getFusionPrice = (stars, discountPct = 0) => applyDiscount(fusion[stars - 1], discountPct);

/** Prix de l'emplacement numéro `slot`. */
export const getSlotPrice = (slot, discountPct = 0) =>
  applyDiscount(Math.round(slots.base * slots.growth ** (slot - slots.start - 1)), discountPct);

/** Somme des prix de `from` (exclu) à `to` (inclus). */
function sumSteps(from, to, getPrice) {
  let total = 0;
  for (let step = from + 1; step <= to; step++) total += getPrice(step);
  return total;
}

export const getLevelsTotal = (from, to, discountPct) =>
  sumSteps(from, to, (target) => getLevelPrice(target - 1, discountPct));

export const getSlotsTotal = (from, to, discountPct) =>
  sumSteps(from, to, (slot) => getSlotPrice(slot, discountPct));

/**
 * Fusion complète d'une tour : chaque étoile demande `copies` tours au même nombre
 * d'étoiles, donc les copies doivent elles aussi être fusionnées depuis 0 étoile.
 * Renvoie les tours à 0 étoile à ajouter, le nombre de fusions et leur prix.
 */
export function getFusionPlan(from, to, copies, discountPct = 0) {
  const build = (stars) => {
    if (!stars) return { towers: 1, fusions: 0, price: 0 };
    return addStar(build(stars - 1), stars);
  };
  const addStar = (base, stars) => {
    const copy = build(stars - 1);
    return {
      towers: base.towers + (copies - 1) * copy.towers,
      fusions: base.fusions + (copies - 1) * copy.fusions + 1,
      price: base.price + (copies - 1) * copy.price + getFusionPrice(stars, discountPct),
    };
  };
  let plan = { towers: 0, fusions: 0, price: 0 };
  for (let stars = from + 1; stars <= to; stars++) plan = addStar(plan, stars);
  return plan;
}
