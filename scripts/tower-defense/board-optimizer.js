// Calcul du meilleur placement des tours. Aucun accès à la page ici : l'affichage est dans board.js.

const SAMPLES_PER_TILE = 10;
const RUNS = 12;
const STEPS = 25000;

const isResonance = (augment) => augment.kind === "resonance";

/** Points régulièrement espacés le long du chemin, pour mesurer la longueur couverte. */
export function samplePath(points) {
  const samples = [];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const n = Math.round(Math.hypot(bx - ax, by - ay) * SAMPLES_PER_TILE);
    for (let k = 0; k < n; k++)
      samples.push([
        ax + ((bx - ax) * (k + 0.5)) / n,
        ay + ((by - ay) * (k + 0.5)) / n,
      ]);
  }
  return samples;
}

/**
 * Prépare le calcul du score d'un board (tableau : index de tour par emplacement, -1 = vide).
 * Score = somme des DPS × longueur de chemin couverte, soit les dégâts relatifs
 * infligés à un Bug qui traverse toute la carte.
 */
export function createEvaluator({ towers, map, stack, statsOf }) {
  const distances = map.slots.map(([x, y]) =>
    map.slots.map(([a, b]) => Math.hypot(a - x, b - y)),
  );

  // Longueur couverte depuis chaque emplacement ; portée null = toute la carte.
  const coverByRange = new Map();
  const coverOf = (range) => {
    if (!coverByRange.has(range))
      coverByRange.set(
        range,
        map.slots.map(
          ([x, y]) =>
            (range === null
              ? map.samples.length
              : map.samples.filter(
                  ([px, py]) => Math.hypot(px - x, py - y) <= range,
                ).length) / SAMPLES_PER_TILE,
        ),
      );
    return coverByRange.get(range);
  };

  // Les résonances profitent à toutes les tours posées. Deux boards de même total
  // par résonance ont les mêmes stats : on ne les calcule qu'une fois.
  const resonances = towers.map((tower) =>
    tower.resolved.filter((a) => isResonance(a) && a.spec.stat),
  );
  const types = [...new Set(resonances.flat().map((a) => a.id))];
  const contexts = new Map();
  const contextOf = (board) => {
    const totals = types.map(() => 0);
    if (types.length)
      for (const tower of board)
        if (tower >= 0)
          for (const { id, value } of resonances[tower])
            totals[types.indexOf(id)] += value;
    const key = totals.join();
    let context = contexts.get(key);
    if (!context) {
      context = {
        resonances: board.flatMap((tower) => resonances[tower] ?? []),
        stats: [],
        cover: [],
      };
      contexts.set(key, context);
    }
    for (const tower of board) {
      if (tower < 0 || context.stats[tower]) continue;
      const stats = statsOf(towers[tower], context.resonances);
      context.stats[tower] = stats;
      context.cover[tower] = coverOf(stats.portee);
    }
    return context;
  };

  // Plusieurs auras du même type s'ajoutent ou, sans cumul, seule la meilleure compte.
  const combine = (a, b) => (stack ? a + b : Math.max(a, b));

  // Appelée des centaines de milliers de fois : boucles simples, peu d'allocations.
  return function evaluate(board) {
    const { stats, cover } = contextOf(board);
    const supportSlots = [];
    for (let slot = 0; slot < board.length; slot++)
      if (stats[board[slot]]?.role === "support") supportSlots.push(slot);
    const parts = new Array(board.length).fill(0);
    let total = 0;

    for (let slot = 0; slot < board.length; slot++) {
      const tower = board[slot];
      const own = stats[tower];
      if (own?.role !== "dps") continue;
      let power = 0;
      let speed = 0;
      for (const from of supportSlots) {
        const aura = stats[board[from]];
        if (distances[from][slot] > aura.portee) continue;
        if (aura.supportType === "power")
          power = combine(power, aura.bonusPuissance / 100);
        // Hypothèse : le risque de plantage réduit d'autant le gain de cadence.
        else
          speed = combine(
            speed,
            (1 + aura.bonusCadence / 100) * (1 - aura.risquePlantage / 100) - 1,
          );
      }
      // La Surcharge part à intervalle fixe : la cadence ne l'accélère pas.
      const fixed = own.dpsSurchargeExact;
      const dps =
        ((own.dpsMoyenExact - fixed) * (1 + speed) + fixed) * (1 + power);
      parts[slot] = dps * cover[tower][slot];
      total += parts[slot];
    }
    return { board, total, parts, stats, cover };
  };
}

/**
 * Cherche le meilleur board.
 * free : emplacements à remplir ; pins : { emplacement: index de tour } imposés ;
 * max : nombre de tours posées au maximum ; statsOf(tour, résonances) : stats d'une tour.
 */
export function optimizeBoard({
  towers,
  map,
  free,
  pins,
  stack,
  max,
  statsOf,
}) {
  const evaluate = createEvaluator({ towers, map, stack, statsOf });
  const pinned = new Set(Object.values(pins));
  const pool = towers.map((_, i) => i).filter((i) => !pinned.has(i));
  const initial = map.slots.map((_, s) => pins[s] ?? -1);
  const countPlaced = (board) => {
    let count = 0;
    for (const tower of board) if (tower >= 0) count += 1;
    return count;
  };

  let best = evaluate(initial);
  if (pool.length && free.length && pinned.size < max) {
    const swap = (board, a, b) => {
      const next = board.slice();
      [next[a], next[b]] = [next[b], next[a]];
      return next;
    };
    // Pose une tour ; si elle est déjà sur le board, elle échange sa place.
    const place = (board, slot, tower) => {
      const next = board.slice();
      const from = next.indexOf(tower);
      if (from >= 0) next[from] = next[slot];
      next[slot] = tower;
      return countPlaced(next) > max ? null : next;
    };

    // Recuit simulé, à graine fixe pour un résultat reproductible.
    let seed = 7;
    const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
    const strongest = Math.max(
      1,
      ...pool.map((i) => statsOf(towers[i]).dpsMoyenExact),
    );
    for (let run = 0; run < RUNS; run++) {
      let current = evaluate(initial);
      const heat = best.total * 0.05 || strongest;
      for (let step = 0; step < STEPS; step++) {
        const slot = free[random(free.length)];
        const next = random(2)
          ? swap(current.board, slot, free[random(free.length)])
          : place(current.board, slot, pool[random(pool.length)]);
        if (!next) continue;
        const result = evaluate(next);
        const temperature = heat * (1 - step / STEPS) ** 3 + 1e-9;
        const loss = current.total - result.total;
        if (loss <= 0 || random(1e6) / 1e6 < Math.exp(-loss / temperature)) {
          current = result;
          if (current.total > best.total) best = current;
        }
      }
    }

    // Finition : applique tout échange ou remplacement qui améliore encore le score.
    for (let improved = true; improved; ) {
      improved = false;
      const { board } = best;
      const neighbours = free.flatMap((slot) => [
        ...free.map((other) => swap(board, slot, other)),
        ...pool.map((tower) => place(board, slot, tower)),
      ]);
      for (const next of neighbours) {
        const result = next && evaluate(next);
        if (result && result.total > best.total * (1 + 1e-12)) {
          best = result;
          improved = true;
        }
      }
    }
  }

  // Apport d'une tour de soutien : score perdu si on la retire.
  const supportGains = best.board.map((tower, slot) => {
    if (tower < 0 || best.stats[tower].role !== "support") return null;
    const without = evaluate(best.board.with(slot, -1)).total;
    return without > 0 ? best.total / without - 1 : 0;
  });
  return { ...best, supportGains };
}
