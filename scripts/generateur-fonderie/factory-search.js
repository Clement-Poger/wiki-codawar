// Cherche l'usine à montrer : la production demandée, sinon ce qui s'en approche le plus.
// Aucun accès à la page : ce module tourne dans un worker.
import { createPlan } from "./planner.js";
import { createLayers } from "./layers.js";
import { createFactoryLayout, getLayoutBlocker } from "./factory-layout.js";

const MAX_MACHINES = 400; // au-delà, aucune usine du jeu n'a la place
const EXTRA = [1.1, 1.2, 1.3]; // un débit un peu plus haut se range parfois mieux
const WORK = 4e6; // effort pour la quantité demandée (voir maxWork)
const QUICK_WORK = 1.2e6; // et pour chaque essai d'une autre quantité
export const MIN_AMOUNT = 0.1;

/** Quantité facile à lire : entière à partir de 1, au dixième en dessous. */
const roundDown = (value) =>
  value >= 1 ? Math.floor(value + 1e-9) : Math.max(MIN_AMOUNT, Math.floor(value * 10 + 1e-9) / 10);

const getLargest = (targets) => Math.max(...targets.map((target) => target.amount));

/** Mêmes proportions, la plus grande quantité valant `amount`. */
function scaleTargets(targets, amount) {
  const ratio = amount / getLargest(targets);
  return targets.map((target) => ({ ...target, amount: roundDown(target.amount * ratio) }));
}

/** Quantités plus petites que `amount`, de la plus basse à la plus haute. */
function getSmallerAmounts(amount) {
  const amounts = [];
  for (let step = 1; step < 10 && step / 10 < amount; step++) amounts.push(step / 10);
  // Au-delà de 50, un pas plus large évite des calculs pour un écart négligeable.
  for (let value = 1; value < amount; value += value < 50 ? 1 : value < 200 ? 5 : 10) amounts.push(value);
  return amounts;
}

/**
 * planOptions : options de createPlan (free : peu importe le débit) ; layoutOptions : options de createFactoryLayout, sans le plan ;
 * largest : { limits, sizes, belts } de la plus grande usine du jeu, ou null si c'est déjà elle.
 * Renvoie { layout, targets, kind, blocker }. kind vaut :
 * « exact », « more » (débit un peu plus haut), « less » (le maximum qui tient),
 * « larger » (ne tient que dans une usine plus grande), « partial » (seulement les premiers
 * objets) ou « none ».
 * blocker : ce qui empêche la production demandée, ou null.
 */
export function findFactory({ planOptions, layoutOptions, largest }) {
  const { targets } = planOptions;
  const own = findInside(planOptions, layoutOptions, WORK);
  if (own.kind === "exact" || own.kind === "more") return { ...own, blocker: null };
  const { blocker } = prepare(planOptions, layoutOptions, targets);
  if (own.layout) return { ...own, blocker };
  const bigger = largest && findInside(planOptions, { ...layoutOptions, ...largest }, WORK);
  if (bigger?.layout) return { ...bigger, kind: "larger", blocker };
  // Trop d'objets différents : on montre le plan des premiers.
  let partial = null;
  findLast(targets.length - 2, (index) => {
    const part = findInside({ ...planOptions, targets: targets.slice(0, index + 1) }, { ...layoutOptions, ...largest }, QUICK_WORK);
    if (part.layout) partial = { ...part, kind: "partial", blocker };
    return Boolean(part.layout);
  });
  return partial || { layout: null, targets, kind: "none", blocker };
}

function prepare(planOptions, layoutOptions, targets) {
  const plan = createPlan({ ...planOptions, targets });
  if (plan.machines.reduce((sum, entry) => sum + entry.needed, 0) > MAX_MACHINES) return { blocker: { kind: "place" } };
  const options = { ...layoutOptions, plan, columns: createLayers(plan).columns, free: Boolean(planOptions.free) };
  return { options, blocker: getLayoutBlocker(options) || null };
}

function findInside(planOptions, layoutOptions, work) {
  const { targets } = planOptions;
  const attempt = (wanted, maxWork = QUICK_WORK) => {
    const { options, blocker } = prepare(planOptions, layoutOptions, wanted);
    return blocker ? null : createFactoryLayout({ ...options, maxWork });
  };
  const exact = attempt(targets, work);
  if (exact) return { layout: exact, targets, kind: "exact" };
  // Sans débit demandé, il n'y a pas d'autre quantité à essayer.
  if (planOptions.free) return { layout: null, targets, kind: "none" };
  if (!prepare(planOptions, layoutOptions, targets).blocker)
    for (const factor of EXTRA) {
      const wanted = targets.map((target) => ({ ...target, amount: Math.ceil(target.amount * factor * 10 - 1e-6) / 10 }));
      const layout = attempt(wanted);
      if (layout) return { layout, targets: wanted, kind: "more" };
    }

  // D'abord les limites simples, rapides à vérifier, puis les vrais plans, du plus grand au plus petit.
  const amounts = getSmallerAmounts(getLargest(targets));
  const isPossible = (index) => !prepare(planOptions, layoutOptions, scaleTargets(targets, amounts[index])).blocker;
  let best = null;
  const isBuildable = (index) => {
    const wanted = scaleTargets(targets, amounts[index]);
    const layout = attempt(wanted);
    if (layout) best = { layout, targets: wanted, kind: "less" };
    return Boolean(layout);
  };
  const last = findLast(amounts.length - 1, isPossible);
  if (last >= 0 && !isBuildable(last)) findLast(last - 1, isBuildable);
  return best || { layout: null, targets, kind: "none" };
}

/** Plus grand indice accepté entre 0 et `high`, ou -1. */
function findLast(high, accepts) {
  let low = -1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (accepts(middle)) low = middle;
    else high = middle - 1;
  }
  return low;
}
