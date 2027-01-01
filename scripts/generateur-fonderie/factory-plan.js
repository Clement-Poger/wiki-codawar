// Place les machines et les tapis sur la grille de l'usine. Aucun accès à la page.
//
// Chaque recette forme un bloc : un tapis d'arrivée, une rangée de machines, un tapis de
// sortie. Les blocs sont rangés en colonnes et reliés par des tapis dans les couloirs.

const MARGIN = 1;

/**
 * layers : résultat de createLayers ; sizeOf(bloc) : côté du bâtiment en cases.
 * Renvoie { width, height, buildings, cells, routes }.
 */
export function createFactoryPlan(layers, sizeOf) {
  // Sans décalage, deux tapis peuvent se disputer une ligne : on alterne alors les lignes.
  const candidates = [false, true].flatMap((aligned) => {
    const plan = place(layers, sizeOf, aligned, false) || place(layers, sizeOf, aligned, true);
    return plan ? [plan] : [];
  });
  const side = (plan) => Math.max(plan.width, plan.height);
  return candidates.sort(
    (a, b) => side(a) - side(b) || a.width * a.height - b.width * b.height,
  )[0];
}

function place({ columns, links, edges }, sizeOf, aligned, alternate) {
  const position = new Map();
  columns.forEach((column) =>
    column.forEach((block, index) => position.set(block.id, index)),
  );
  // Lignes d'arrivée et de sortie ; en mode alterné, arrivées impaires et sorties paires.
  const inRow = (block, port) => block.y + (alternate ? port * 2 + 1 : port);
  const outRow = (block, port) => block.y + (alternate ? port * 2 : port);

  const placed = new Map();
  let bottom = 0;
  columns.forEach((column, c) => {
    let cursor = MARGIN;
    for (const block of column) {
      const inputs = links
        .filter((link) => link.to === block.id)
        .sort((a, b) => position.get(a.from) - position.get(b.from));
      const outputs = links
        .filter((link) => link.from === block.id)
        .sort((a, b) => position.get(a.to) - position.get(b.to));
      const relay = block.kind === "relay";
      const size = relay ? 0 : sizeOf(block);
      const count = relay ? 0 : block.machines || 1;
      const ports = Math.max(inputs.length, outputs.length, 1);
      const header = (alternate ? ports * 2 : ports) - 1;
      const height = relay ? header + 1 : header + count * size;

      let y = cursor;
      if (aligned && c > 0 && inputs.length) {
        const rows = inputs.map((link) => {
          const source = placed.get(link.from);
          return outRow(source, source.outputs.indexOf(link));
        });
        y = Math.max(cursor, Math.min(...rows));
      }
      if (alternate && y % 2) y += 1;
      placed.set(block.id, { block, column: c, y, size, count, header, height, inputs, outputs, relay });
      cursor = y + height + (relay ? 0 : 1);
      bottom = Math.max(bottom, y + height);
    }
  });

  // Couloirs : chaque lien qui change de ligne a sa propre case en x.
  const lanes = new Map();
  const starts = [];
  const ends = [];
  let x = MARGIN;
  for (let c = 0; c < columns.length; c++) {
    const blocks = columns[c].map((block) => placed.get(block.id));
    const widest = Math.max(0, ...blocks.map((b) => b.size));
    starts[c] = x;
    // Les entrées n'ont pas de tapis d'arrivée, les sorties pas de tapis de départ.
    const hasInput = c > 0 ? 1 : 0;
    const hasOutput = c < columns.length - 1 ? 1 : 0;
    ends[c] = x + hasInput + widest + hasOutput - 1;
    x = ends[c] + 1;
    const bent = links
      .filter((link) => link.column === c)
      .map((link) => {
        const from = placed.get(link.from);
        const to = placed.get(link.to);
        return {
          link,
          from: outRow(from, from.outputs.indexOf(link)),
          to: inRow(to, to.inputs.indexOf(link)),
        };
      });
    bent.forEach((net) => lanes.set(net.link, net));
    const order = orderChannel(bent.filter((net) => net.from !== net.to));
    if (!order) return null;
    order.forEach((net, index) => {
      net.x = x + index;
    });
    x += c < columns.length - 1 ? Math.max(1, order.length) : 0;
  }

  const buildings = [];
  const tracks = new Map();
  const connect = (track, a, b) => {
    for (const [cell, key, dir] of [
      [a, "out", [b[0] - a[0], b[1] - a[1]]],
      [b, "in", [a[0] - b[0], a[1] - b[1]]],
    ]) {
      const id = `${cell[0]},${cell[1]}`;
      const name = track(cell);
      if (!tracks.has(id)) tracks.set(id, new Map());
      const cellTracks = tracks.get(id);
      if (!cellTracks.has(name))
        cellTracks.set(name, { x: cell[0], y: cell[1], track: name, in: [], out: [] });
      const list = cellTracks.get(name)[key];
      if (!list.some((d) => d[0] === dir[0] && d[1] === dir[1])) list.push(dir);
    }
  };

  // Les tapis d'un bloc sont partagés par tous les liens qui y passent.
  const shared = new Map();
  for (const [id, entry] of placed) {
    if (entry.relay) continue;
    const { block, size, count, header, y, inputs, outputs } = entry;
    const left = starts[entry.column];
    entry.machineX = left + (entry.column > 0 ? 1 : 0);
    entry.inX = inputs.length ? entry.machineX - 1 : null;
    entry.outX = outputs.length ? entry.machineX + size : null;
    for (let i = 0; i < count; i++)
      buildings.push({
        block,
        index: i,
        x: entry.machineX,
        y: y + header + i * size,
        size,
      });
    const lastRow = y + entry.height - 1;
    // Le tapis dessert chaque machine jusqu'à la première ligne de la dernière.
    entry.endRow = Math.max(y + header, lastRow - Math.max(0, size - 1));
    for (let row = y; row <= entry.endRow; row++) {
      if (entry.inX !== null) shared.set(`${entry.inX},${row}`, `in:${id}`);
      if (entry.outX !== null) shared.set(`${entry.outX},${row}`, `out:${id}`);
    }
  }

  const routes = edges.map((edge, index) => {
    const chain = links.filter((link) => link.edge === index);
    const source = placed.get(edge.from);
    const target = placed.get(edge.to);
    const cells = [];
    const go = (toX, toY) => {
      const [fromX, fromY] = cells.at(-1);
      const dx = Math.sign(toX - fromX);
      const dy = Math.sign(toY - fromY);
      const steps = Math.abs(toX - fromX) + Math.abs(toY - fromY);
      for (let i = 1; i <= steps; i++) cells.push([fromX + dx * i, fromY + dy * i]);
    };
    cells.push([source.outX, source.endRow]);
    for (const link of chain) {
      const net = lanes.get(link);
      go(cells.at(-1)[0], net.from);
      if (net.from !== net.to) {
        go(net.x, net.from);
        go(net.x, net.to);
      }
      const next = placed.get(link.to);
      go(next.relay ? starts[next.column] : next.inX, net.to);
    }
    go(target.inX, target.endRow);
    const track = ([cx, cy]) => shared.get(`${cx},${cy}`) || `net:${index}`;
    for (let i = 1; i < cells.length; i++) connect(track, cells[i - 1], cells[i]);
    return { item: edge.item, amount: edge.amount, from: edge.from, to: edge.to, cells };
  });

  const cells = [...tracks.values()].flatMap((list) => {
    const stacked = [...list.values()];
    return stacked.map((cell, level) => ({ ...cell, crossing: stacked.length > 1, level }));
  });
  return {
    width: ends.at(-1) + 1 + MARGIN,
    height: bottom + MARGIN,
    buildings,
    cells,
    routes,
  };
}

/**
 * Ordre des tapis dans un couloir : si l'un part de la ligne où un autre arrive, il doit
 * tourner avant lui. Renvoie null si deux tapis se bloquent mutuellement.
 */
function orderChannel(nets) {
  const remaining = new Set(nets);
  const order = [];
  while (remaining.size) {
    const next = [...remaining].find(
      (net) =>
        ![...remaining].some((other) => other !== net && other.from === net.to),
    );
    if (!next) return null;
    remaining.delete(next);
    order.push(next);
  }
  return order;
}
