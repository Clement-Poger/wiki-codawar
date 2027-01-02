// Range la chaîne en colonnes, des ressources vers les objectifs. Sert au schéma et au plan.

export const OUTPUT_PREFIX = "output:";

/**
 * Renvoie { columns, links } : chaque colonne liste ses blocs de haut en bas.
 * Un lien qui saute des colonnes passe par des blocs « relais » (kind: "relay").
 */
export function createLayers(plan) {
  const blocks = new Map(plan.nodes.map((node) => [node.item, { id: node.item, ...node }]));
  const edges = plan.edges.map((edge) => ({ ...edge, item: edge.from }));
  for (const { item, amount } of plan.targets) {
    const id = OUTPUT_PREFIX + item;
    blocks.set(id, { id, item, amount, kind: "output" });
    edges.push({ from: item, to: id, amount, item });
  }
  const shared = new Set(plan.nodes.filter((node) => node.kind === "shared").map((node) => node.from));
  for (const { item: from, byproduct } of plan.nodes) {
    if (!byproduct || shared.has(from)) continue;
    const id = `${OUTPUT_PREFIX}bonus:${from}`;
    blocks.set(id, { id, ...byproduct, kind: "output", bonus: true });
    edges.push({ from, to: id, ...byproduct });
  }

  // Rang = plus longue distance jusqu'à une sortie ; les nœuds sont déjà triés.
  const rank = new Map();
  for (const block of [...blocks.values()].filter((b) => b.kind === "output"))
    rank.set(block.id, 0);
  for (const node of plan.nodes)
    rank.set(
      node.item,
      Math.max(
        ...edges.filter((e) => e.from === node.item).map((e) => rank.get(e.to)),
      ) + 1,
    );
  const last = Math.max(...rank.values());
  const columns = Array.from({ length: last + 1 }, () => []);
  for (const block of blocks.values())
    columns[last - rank.get(block.id)].push(block);

  const links = [];
  edges.forEach((edge, index) => {
    const start = last - rank.get(edge.from);
    const end = last - rank.get(edge.to);
    let from = edge.from;
    for (let column = start + 1; column <= end; column++) {
      let to = edge.to;
      if (column < end) {
        to = `relay:${index}:${column}`;
        columns[column].push({ id: to, item: edge.item, kind: "relay" });
      }
      links.push({ from, to, column: column - 1, edge: index, item: edge.item, amount: edge.amount });
      from = to;
    }
  });

  return { columns: sortColumns(columns, links), links, edges };
}

/** Réduit les croisements en rapprochant chaque bloc de ses voisins. */
function sortColumns(columns, links) {
  const countCrossings = (state) => {
    let total = 0;
    for (let c = 0; c < state.length - 1; c++) {
      const left = new Map(state[c].map((b, i) => [b.id, i]));
      const right = new Map(state[c + 1].map((b, i) => [b.id, i]));
      const pairs = links
        .filter((link) => link.column === c)
        .map((link) => [left.get(link.from), right.get(link.to)]);
      for (let i = 0; i < pairs.length; i++)
        for (let j = 0; j < i; j++)
          if ((pairs[i][0] - pairs[j][0]) * (pairs[i][1] - pairs[j][1]) < 0)
            total += 1;
    }
    return total;
  };
  let state = columns.map((column) => column.slice());
  let best = state;
  let bestCrossings = countCrossings(state);
  for (let pass = 0; pass < 12 && bestCrossings > 0; pass++) {
    const forward = pass % 2 === 0;
    state = state.map((column) => column.slice());
    const indexes = state.map((_, i) => i);
    for (const c of forward ? indexes : indexes.reverse()) {
      const neighbours = state[forward ? c - 1 : c + 1];
      if (!neighbours) continue;
      const position = new Map(neighbours.map((b, i) => [b.id, i]));
      const weight = new Map(
        state[c].map((block, i) => {
          const near = links
            .filter((link) =>
              forward
                ? link.column === c - 1 && link.to === block.id
                : link.column === c && link.from === block.id,
            )
            .map((link) => position.get(forward ? link.from : link.to));
          return [
            block.id,
            near.length ? near.reduce((a, b) => a + b, 0) / near.length : i,
          ];
        }),
      );
      state[c].sort((a, b) => weight.get(a.id) - weight.get(b.id));
    }
    const crossings = countCrossings(state);
    if (crossings < bestCrossings) {
      best = state;
      bestCrossings = crossings;
    }
  }
  return best;
}
