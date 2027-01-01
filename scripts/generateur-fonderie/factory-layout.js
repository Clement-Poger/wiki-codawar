// Construit une usine jouable, avec les règles du jeu : un tapis par ingrédient, goulottes et
// monte-charges au mur, aiguillages, trieuses et ponts. Aucun accès à la page.

export const SIDES = ["north", "east", "south", "west"];
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const EAST = 1;
const opposite = (dir) => (dir + 2) % 4;

const PLACEMENTS = 24; // dispositions essayées pour une taille d'usine
const LAST_PLACEMENTS = 80; // et pour la dernière, quand il n'y a pas plus grand
const ORDERS = 7; // ordres de pose des tapis essayés par disposition
const KEPT = 3; // on garde la moins chère des premières réussies
const BRIDGE_COST = 6;
const MAX_BRIDGE = 4;
const MAX_ROUTES = 24; // trajets animés par liaison
const NO_LIMITS = { chutes: Infinity, lifts: Infinity, bridges: 1, sorter: 1 };

/** Tirage reproductible : un même plan donne toujours la même usine. */
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * plan : résultat de createPlan ; columns : colonnes de createLayers ;
 * buildings : « factory.buildings » ; belts : « factory.belts » ; sizes : côtés d'usine permis ;
 * limits : goulottes, monte-charges, ponts et trieuse permis ;
 * maxWork : cases explorées au plus par taille d'usine, pour borner le temps de calcul.
 * Renvoie null si aucune taille ne convient.
 */
export function createFactoryLayout(options) {
  const { belts, sizes, limits = NO_LIMITS, maxWork = Infinity } = options;
  const model = createModel(options);
  if (findBlocker(model, options)) return null;
  for (const size of sizes) {
    if (!hasRoom(model, size)) continue;
    const placements = size === sizes.at(-1) ? LAST_PLACEMENTS : PLACEMENTS;
    let best = null;
    let found = 0;
    const work = { left: maxWork };
    for (let attempt = 0; attempt < placements && found < KEPT && work.left > 0; attempt++) {
      const random = createRandom(size * 1000 + attempt);
      const spots = placeMachines(model, size, random);
      if (!spots) continue;
      const grid = routeAll(model, spots, size, random, limits.bridges, work);
      if (!grid) continue;
      found += 1;
      if (!best || grid.cost < best.cost) best = grid;
    }
    if (best) return describeLayout(model, best, belts);
  }
  return null;
}

/** Ce qui empêche le plan avant même de chercher la place : { kind, needed }, ou null. */
export function getLayoutBlocker(options) {
  return findBlocker(createModel(options), options);
}

const hasRoom = (model, size) => model.area * 1.5 <= size * size;

function findBlocker(model, { belts, sizes, limits = NO_LIMITS }) {
  const { nets, machines } = model;
  const chutes = nets.filter((net) => net.sources[0].chute).length;
  const lifts = nets.flatMap((net) => net.sinks).filter((sink) => sink.lift).length;
  const flow = Math.max(...nets.map((net) => net.flow));
  if (chutes > limits.chutes) return { kind: "chutes", needed: chutes };
  if (lifts > limits.lifts) return { kind: "lifts", needed: lifts };
  if (flow > belts.at(-1).per_minute + 1e-6) return { kind: "beltLevel", needed: flow };
  if (!limits.sorter && machines.some((machine) => machine.sorted)) return { kind: "sorter", needed: 1 };
  if (!hasRoom(model, sizes.at(-1))) return { kind: "place" };
  return null;
}

// --- Machines et liaisons ---

/**
 * Nombre de machines de chaque étape. Un monte-charge n'est jamais plein : il prendrait la part
 * des étapes suivantes. Un objet livré et réutilisé a donc des machines pour chaque usage, et
 * une étape partagée entre plusieurs objectifs suit ses clients à leur pleine vitesse.
 */
function getLines(plan, chutePerMinute) {
  const lines = new Map();
  const ceil = (value) => Math.max(1, Math.ceil(value - 1e-6));
  const raws = new Set(plan.raws.map((node) => node.item));
  for (const node of plan.nodes) {
    const target = plan.targets.find((entry) => entry.item === node.item);
    const edges = plan.edges.filter((edge) => edge.from === node.item);
    const goals = new Set(target ? [node.item] : []);
    for (const edge of edges) for (const goal of lines.get(edge.to).goals) goals.add(goal);
    const capacity = node.kind === "raw" ? chutePerMinute : getCapacity(node, raws, chutePerMinute);
    const delivered = target ? ceil(target.amount / capacity) : 0;
    const planned = edges.reduce((sum, edge) => sum + edge.amount, 0);
    const fastest = edges.reduce((sum, edge) => sum + edge.amount * lines.get(edge.to).pace, 0);
    const isShared = goals.size > 1 || edges.length > 1;
    const needed = isShared ? fastest : planned;
    const used = edges.length ? ceil(needed / capacity) : 0;
    const made = delivered * capacity + Math.min(used * capacity, fastest);
    // pace : vitesse possible par rapport au débit prévu.
    lines.set(node.item, { isShared, goals, capacity, delivered, used, pace: made / node.amount });
  }
  return lines;
}

/** Objets par minute d'une machine, sans demander plus d'une ressource que n'en sort une goulotte. */
function getCapacity(node, raws, chutePerMinute) {
  const craftsPerMinute = Math.min(
    60 / node.seconds,
    ...node.ingredients
      .filter((entry) => raws.has(entry.item))
      .map((entry) => chutePerMinute / (entry.amount / node.crafts)),
  );
  return node.output * craftsPerMinute;
}

/** Une goulotte par tapis : on regroupe les machines tant que leur besoin tient dans son débit. */
function splitChutes(block, sinks, capacity) {
  const parts = [];
  for (const sink of [...sinks].sort((a, b) => b.amount - a.amount)) {
    let part = parts.find((entry) => entry.flow + sink.amount <= capacity + 1e-6);
    if (!part) {
      part = { sources: [{ chute: true, index: parts.length, block }], sinks: [], flow: 0 };
      parts.push(part);
    }
    part.sinks.push(sink);
    part.flow += sink.amount;
  }
  return parts;
}

function createModel({ plan, columns, buildings, belts, chutePerMinute }) {
  const consumed = new Set(plan.edges.map((edge) => edge.from));
  const lines = getLines(plan, chutePerMinute);
  const machines = [];
  const groups = new Map();
  const machineColumns = [];
  for (const column of columns) {
    const list = [];
    for (const block of column) {
      if (block.kind !== "craft") continue;
      const building = buildings[block.machine];
      const { delivered, used } = lines.get(block.item);
      const group = [];
      for (let index = 0; index < delivered + used; index++) {
        const machine = {
          id: machines.length,
          block,
          index,
          size: building.size,
          slots: building.inputs,
          outputRow: building.output_row,
          forLift: index < delivered,
          // Deux objets sortent de la machine : une trieuse les sépare si l'un sert ensuite.
          sorted: Boolean(block.byproduct) && index >= delivered && consumed.has(block.item),
        };
        machines.push(machine);
        group.push(machine);
      }
      groups.set(block.item, group);
      list.push(...group);
    }
    if (list.length) machineColumns.push(list);
  }

  const maxFlow = belts.at(-1).per_minute;
  const nets = [];
  const addNets = (item, sources, sinks, extra = 0) => {
    if (!sinks.length) return;
    for (const part of splitNet(sources, sinks, maxFlow))
      nets.push({ item, ...part, flow: part.flow + extra, id: nets.length });
  };
  for (const node of plan.nodes) {
    const line = lines.get(node.item);
    const uses = plan.edges
      .filter((edge) => edge.from === node.item)
      .flatMap((edge) => {
        const users = groups.get(edge.to);
        const amount = (edge.amount * (line.isShared ? lines.get(edge.to).pace : 1)) / users.length;
        return users.map((machine) => ({ machine, amount }));
      });
    if (node.kind === "raw") {
      const parts = splitChutes(node, uses, line.capacity);
      line.used = parts.length;
      for (const part of parts) nets.push({ item: node.item, ...part, id: nets.length });
      continue;
    }
    const toSource = (machine) => ({ machine, capacity: line.capacity });
    const group = groups.get(node.item);
    const extra = node.byproduct ? (node.byproduct.amount / node.amount) * line.capacity : 0;
    const target = plan.targets.find((entry) => entry.item === node.item);
    if (target) {
      const lift = { kind: "output", item: node.item, amount: target.amount };
      const makers = group.filter((machine) => machine.forLift);
      addNets(node.item, makers.map(toSource), [{ lift, amount: target.amount }], extra * makers.length);
    }
    const makers = group.filter((machine) => !machine.forLift);
    addNets(node.item, makers.map(toSource), uses);
    if (node.byproduct && makers.length)
      addNets(node.byproduct.item, makers.map((machine) => ({ machine, sorter: true })), [
        { lift: { kind: "output", ...node.byproduct, bonus: true }, amount: extra * makers.length },
      ]);
  }
  const area = machines.reduce((sum, machine) => sum + machine.size ** 2 + machine.size, 0);
  const added = {};
  for (const { item, kind, machine, machines: count } of plan.nodes) {
    const { delivered, used } = lines.get(item);
    const name = kind === "raw" ? "input" : machine;
    if (delivered + used > count) added[name] = (added[name] || 0) + delivered + used - count;
  }
  return { machines, machineColumns, nets, area, added };
}

/** Sépare une liaison en groupes indépendants quand c'est possible : moins d'aiguillages. */
function splitNet(sources, sinks, maxFlow) {
  const total = sinks.reduce((sum, sink) => sum + sink.amount, 0);
  const whole = [{ sources, sinks, flow: total }];
  for (let count = Math.min(sources.length, sinks.length); count > 1; count--) {
    const parts = Array.from({ length: count }, (_, index) => {
      const own = sources.filter((__, at) => at % count === index);
      return { sources: own, sinks: [], flow: 0, limit: Math.min(maxFlow, own.reduce((sum, source) => sum + source.capacity, 0)) };
    });
    const fits = [...sinks]
      .sort((a, b) => b.amount - a.amount)
      .every((sink) => {
        const part = parts.reduce((best, entry) => (entry.limit - entry.flow > best.limit - best.flow + 1e-9 ? entry : best));
        part.sinks.push(sink);
        part.flow += sink.amount;
        return part.flow <= part.limit + 1e-6;
      });
    if (fits && parts.every((part) => part.sinks.length)) return parts;
  }
  return whole;
}

function placeMachines(model, size, random) {
  const pick = (min, max) => min + Math.floor(random() * (max - min + 1));
  const between = pick(0, size < 24 ? 2 : 3);
  const columns = [];
  for (const column of model.machineColumns) {
    let list = [];
    let height = 0;
    for (const machine of column) {
      // La trieuse sort vers le haut : il lui faut une ligne libre.
      const gap = (list.length ? between : 0) + (machine.sorted ? 1 : 0);
      if (height + gap + machine.size > size) {
        columns.push({ list, height });
        list = [];
        height = 0;
      }
      const offset = height + (list.length ? between : 0) + (machine.sorted ? 1 : 0);
      list.push({ machine, offset });
      height = offset + machine.size;
    }
    columns.push({ list, height });
  }
  const widthOf = ({ list }) => Math.max(...list.map(({ machine }) => machine.size + (machine.sorted ? 1 : 0)));
  const used = columns.reduce((sum, column) => sum + widthOf(column), 0);
  const room = size - used;
  const gaps = columns.length + 1;
  if (room < gaps) return null;
  const spacing = Array(gaps).fill(1);
  let left = Math.min(room - gaps, gaps * pick(1, size < 24 ? 4 : 7));
  while (left-- > 0) spacing[pick(0, gaps - 1)] += 1;

  const spots = [];
  let x = 0;
  columns.forEach((column, index) => {
    x += spacing[index];
    const top = pick(0, Math.min(size - column.height, 8));
    for (const { machine, offset } of column.list) spots[machine.id] = { x, y: top + offset };
    x += widthOf(column);
  });
  return spots;
}

// --- Tapis ---

function routeAll(model, spots, size, random, bridges, work) {
  const rank = (net) => (net.sources[0].chute ? 2 : net.sinks.some((sink) => sink.lift) ? 1 : 0) + random();
  let order = model.nets.map((net) => [rank(net), net]).sort((a, b) => a[0] - b[0]).map(([, net]) => net);
  for (let attempt = 0; attempt < ORDERS && work.left > 0; attempt++) {
    const grid = createGrid(model, spots, size);
    grid.work = work;
    grid.maxBridge = bridges ? MAX_BRIDGE : 0;
    const failed = order.find((net) => !routeNet(grid, net));
    if (!failed) return grid;
    order = [failed, ...order.filter((net) => net !== failed)];
  }
  return null;
}

function createGrid(model, spots, size) {
  const grid = {
    size,
    spots,
    ground: Array(size * size).fill(null),
    deck: Array(size * size).fill(null),
    reserved: Array(size * size).fill(null),
    slots: new Map(),
    ports: new Map(),
    cost: 0,
  };
  const at = (x, y) => (x < 0 || y < 0 || x >= size || y >= size ? -1 : y * size + x);
  for (const machine of model.machines) {
    const { x, y } = spots[machine.id];
    for (let dx = 0; dx < machine.size; dx++)
      for (let dy = 0; dy < machine.size; dy++) grid.ground[at(x + dx, y + dy)] = { type: "building" };
    for (let row = 0; row < machine.slots; row++) grid.slots.set(at(x, y + row), machine);
    if (machine.sorted) grid.ground[at(x + machine.size, y + machine.outputRow)] = { type: "building" };
  }
  for (const machine of model.machines) {
    const { x, y } = spots[machine.id];
    if (machine.block.ingredients.length > 1)
      for (let row = 0; row < machine.slots; row++) {
        const cell = at(x - 1, y + row);
        if (cell >= 0) grid.reserved[cell] = { machine };
      }
  }
  for (const net of model.nets)
    for (const source of net.sources) {
      const start = getStart(grid, source);
      if (start && start.cell >= 0) grid.reserved[start.cell] = { net };
    }
  return grid;
}

/** Première case de tapis après une machine ou une trieuse, et sens d'arrivée. */
function getStart({ size, spots }, source) {
  if (source.chute) return null;
  const { machine, sorter } = source;
  const { x, y } = spots[machine.id];
  const row = y + machine.outputRow;
  const [cx, cy, dir] = sorter
    ? [x + machine.size, row - 1, 0]
    : [x + machine.size + (machine.sorted ? 1 : 0), row, EAST];
  return { cell: cx >= size || cy < 0 ? -1 : cy * size + cx, dir };
}

function neighbour(size, cell, dir) {
  const x = (cell % size) + STEP[dir][0];
  const y = Math.floor(cell / size) + STEP[dir][1];
  return x < 0 || y < 0 || x >= size || y >= size ? -1 : y * size + x;
}

const getPort = (size, cell, dir) => `${SIDES[dir]}:${dir % 2 ? Math.floor(cell / size) : cell % size}`;

function routeNet(grid, net) {
  const pending = new Set(net.sinks);
  const [first, ...others] = net.sources;
  const trunk = search(grid, net, getSourceStarts(grid, first), { pending });
  if (!trunk) return false;
  lay(grid, net, trunk, pending, first);

  // Toutes les sources rejoignent le tapis avant le premier aiguillage.
  let lastJoin = 0;
  const positions = new Map(trunk.cells.filter((entry) => !entry.deck).map((entry) => [entry.cell, trunk.cells.indexOf(entry)]));
  for (const source of others) {
    const path = search(grid, net, getSourceStarts(grid, source), {
      joins: (cell) => (positions.has(cell) ? Math.max(0, positions.get(cell)) * (net.sinks.length > 1 ? 0.6 : 0.01) : null),
    });
    if (!path) return false;
    lay(grid, net, path, pending, source);
    // Avant la jonction, le tapis ne porte que cette source : pas d'aiguillage ici.
    for (const { cell } of path.cells) positions.set(cell, -1);
    lastJoin = Math.max(lastJoin, positions.get(path.end.join));
  }
  while (pending.size) {
    const banned = new Set();
    let path = null;
    for (let tries = 0; tries < 6 && !path; tries++) {
      const starts = getBranchStarts(grid, net, (cell) => !positions.has(cell) || positions.get(cell) >= lastJoin)
        .filter((start) => !banned.has(start.key));
      const found = search(grid, net, starts, { pending });
      if (!found) return false;
      if (found.start.detour?.some((cell) => found.used.has(cell))) banned.add(found.start.key);
      else path = found;
    }
    if (!path) return false;
    makeSplitter(grid, net, path.start);
    lay(grid, net, path, pending);
  }
  return true;
}

/** Un pont ne passe pas sur l'arrivée d'un autre pont : le jeu y ferait monter les objets. */
const canCross = ({ ground, deck }, net, cell) =>
  ground[cell]?.type === "belt" && ground[cell].net !== net && !ground[cell].landing && !deck[cell];

const isFree = (grid, cell) => cell >= 0 && !grid.ground[cell] && !grid.deck[cell];

function getSourceStarts(grid, source) {
  const { size } = grid;
  if (!source.chute) return [getStart(grid, source)];
  const starts = [];
  for (let side = 0; side < 4; side++)
    for (let offset = 0; offset < size; offset++) {
      const port = `${SIDES[side]}:${offset}`;
      if (grid.ports.has(port)) continue;
      const cell = [offset, offset * size + size - 1, (size - 1) * size + offset, offset * size][side];
      // Les goulottes de gauche suivent le sens de lecture du plan.
      starts.push({ cell, dir: opposite(side), port, cost: side === 3 ? 0 : 3 });
    }
  return starts;
}

/** Endroits où le tapis déjà posé peut se dédoubler avec un aiguillage. */
function getBranchStarts(grid, net, allowed) {
  const starts = [];
  const { size, ground, deck } = grid;
  ground.forEach((entry, cell) => {
    if (!entry || entry.net !== net || entry.type !== "belt" || entry.ins.length !== 1 || deck[cell] || !allowed(cell)) return;
    const dir = entry.ins[0];
    if (entry.facing !== dir) {
      const exit = opposite(entry.facing);
      starts.push({ key: `${cell}:turn`, split: cell, cell: neighbour(size, cell, exit), dir: exit, cost: 2 });
      return;
    }
    // Tout droit : l'aiguillage sort sur les côtés, l'ancien tapis reprend après un détour.
    const next = neighbour(size, cell, dir);
    const after = next >= 0 ? ground[next] : null;
    if (!after || after.net !== net || after.type !== "belt") return;
    for (const side of [(dir + 1) % 4, (dir + 3) % 4]) {
      if (after.facing === side) continue;
      const first = neighbour(size, cell, side);
      const second = first >= 0 ? neighbour(size, first, dir) : -1;
      if (!isFree(grid, first) || !isFree(grid, second) || grid.reserved[first] || grid.reserved[second]) continue;
      const exit = opposite(side);
      starts.push({ key: `${cell}:${side}`, split: cell, side, next, detour: [first, second], cell: neighbour(size, cell, exit), dir: exit, cost: 4 });
    }
  });
  return starts;
}

function makeSplitter(grid, net, { split, side, next, detour }) {
  const entry = grid.ground[split];
  const dir = entry.ins[0];
  grid.ground[split] = { net, type: "splitter", facing: dir, ins: entry.ins };
  if (!detour) return;
  grid.ground[detour[0]] = { net, type: "belt", facing: dir, ins: [side] };
  grid.ground[detour[1]] = { net, type: "belt", facing: opposite(side), ins: [dir] };
  const after = grid.ground[next];
  after.ins = after.ins.filter((value) => value !== dir).concat(opposite(side));
}

/** Plus court chemin vers une destination (pending) ou vers le tapis de la liaison (joins). */
function search(grid, net, starts, { pending = new Set(), joins = null }) {
  const { size, ground, deck, reserved } = grid;
  const costs = new Float64Array(size * size * 4).fill(Infinity);
  const previous = new Map();
  const queue = createQueue();
  const lift = [...pending].find((sink) => sink.lift);
  const wanted = new Map([...pending].filter((sink) => sink.machine).map((sink) => [sink.machine, sink]));
  const canEnter = (cell) => {
    if (!isFree(grid, cell)) return false;
    const hold = reserved[cell];
    return !hold || (hold.net ? hold.net === net : wanted.has(hold.machine));
  };
  const relax = (cell, dir, cost, from) => {
    const state = cell * 4 + dir;
    if (cost >= costs[state]) return;
    costs[state] = cost;
    previous.set(state, from);
    queue.push(cost, state);
  };
  for (const start of starts)
    if (canEnter(start.cell)) relax(start.cell, start.dir, start.cost || 0, { start });

  let goal = null;
  while (queue.size()) {
    const [cost, state] = queue.pop();
    grid.work.left -= 1;
    if (goal && cost >= goal.cost) break;
    if (cost > costs[state]) continue;
    const cell = state >> 2;
    const dir = state & 3;
    const finish = (facing, extra, end) => {
      if (!goal || cost + extra < goal.cost) goal = { cost: cost + extra, state, facing, end };
    };
    const held = reserved[cell]?.machine;
    for (let facing = 0; facing < 4; facing++) {
      if (facing === opposite(dir)) continue;
      const next = neighbour(size, cell, facing);
      if (next < 0) {
        const port = getPort(size, cell, facing);
        if (lift && !held && !grid.ports.has(port)) finish(facing, facing === EAST ? 1 : 3, { sink: lift, port });
        continue;
      }
      const machine = facing === EAST ? grid.slots.get(next) : null;
      if (machine && wanted.has(machine)) finish(facing, 0, { sink: wanted.get(machine) });
      if (held) continue;
      const entry = ground[next];
      if (joins && entry?.net === net && entry.type === "belt" && entry.facing !== opposite(facing)) {
        const extra = joins(next);
        if (extra !== null) finish(facing, extra, { join: next });
      }
      if (canEnter(next)) relax(next, facing, cost + 1 + (facing === dir ? 0 : 0.1), { state, facing });
    }
    if (held) continue;
    // Pont : une rampe ici, puis on passe au-dessus des tapis d'en face.
    const over = [];
    let next = neighbour(size, cell, dir);
    while (next >= 0 && over.length < grid.maxBridge && canCross(grid, net, next)) {
      over.push(next);
      next = neighbour(size, next, dir);
    }
    if (over.length && canEnter(next)) relax(next, dir, cost + over.length + 1 + BRIDGE_COST, { state, facing: dir, over });
  }
  if (!goal) return null;

  // Remonte le chemin ; une case déjà traversée dans un autre sens le rend impossible.
  const cells = [{ cell: goal.state >> 2, dir: goal.state & 3, facing: goal.facing }];
  const used = new Set([goal.state >> 2]);
  let step = previous.get(goal.state);
  while (!step.start) {
    for (const cell of [...(step.over || []), step.state >> 2]) {
      if (used.has(cell)) return null;
      used.add(cell);
    }
    for (const cell of [...(step.over || [])].reverse()) cells.unshift({ cell, dir: step.facing, facing: step.facing, deck: true });
    cells.unshift({ cell: step.state >> 2, dir: step.state & 3, facing: step.facing, deck: Boolean(step.over) });
    step = previous.get(step.state);
  }
  return { cells, used, start: step.start, end: goal.end, cost: goal.cost };
}

function lay(grid, net, path, pending, source) {
  let landing = false;
  for (const { cell, dir, facing, deck } of path.cells) {
    if (deck) grid.deck[cell] = { net, type: "belt", facing, ins: [dir] };
    else grid.ground[cell] = { net, type: "belt", facing, ins: [dir], landing };
    landing = Boolean(deck);
  }
  const { sink, port, join } = path.end;
  if (sink) pending.delete(sink);
  if (port) grid.ports.set(port, { kind: "lift", block: sink.lift, index: 0, net });
  if (join !== undefined) grid.ground[join].ins.push(path.cells.at(-1).facing);
  if (source?.chute) grid.ports.set(path.start.port, { kind: "chute", block: source.block, index: source.index, net });
  grid.cost += path.cost;
}

function createQueue() {
  const heap = [];
  return {
    size: () => heap.length,
    push(cost, value) {
      let index = heap.length;
      heap.push([cost, value]);
      while (index) {
        const parent = (index - 1) >> 1;
        if (heap[parent][0] <= heap[index][0]) break;
        [heap[parent], heap[index]] = [heap[index], heap[parent]];
        index = parent;
      }
    },
    pop() {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let index = 0;
        for (;;) {
          let child = index * 2 + 1;
          if (child >= heap.length) break;
          if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child += 1;
          if (heap[index][0] <= heap[child][0]) break;
          [heap[child], heap[index]] = [heap[index], heap[child]];
          index = child;
        }
      }
      return top;
    },
  };
}

// --- Résultat ---

/** Ce que dessine la vue et ce que lit l’export : bâtiments, tapis, ports et trajets. */
function describeLayout(model, grid, belts) {
  const { size, spots } = grid;
  const levelOf = (net) => (belts.find((belt) => belt.per_minute >= net.flow - 1e-6) || belts.at(-1)).level;
  const place = (cell) => ({ x: cell % size, y: Math.floor(cell / size) });
  const cells = [];
  const addCells = (entries, isDeck) =>
    entries.forEach((entry, cell) => {
      if (!entry?.net) return;
      cells.push({
        ...place(cell),
        type: entry.type,
        facing: SIDES[entry.facing],
        beltLevel: levelOf(entry.net),
        track: `net:${entry.net.id}`,
        in: entry.ins.map((dir) => STEP[opposite(dir)]),
        out: getExits(entry).map((dir) => STEP[dir]),
        crossing: isDeck,
        level: isDeck ? 1 : 0,
      });
    });
  addCells(grid.ground, false);
  addCells(grid.deck, true);

  const buildings = model.machines.map(({ id, block, index, size: side }) => ({ block, index, ...spots[id], size: side }));
  const ports = [...grid.ports].map(([key, { kind, block, index }]) => {
    const [side, offset] = key.split(":");
    const along = Number(offset);
    const [x, y] = { west: [-1, along], east: [size, along], north: [along, -1], south: [along, size] }[side];
    buildings.push({ block, index, x, y, size: 1, mirror: side === "north" || side === "south" });
    return { kind, side, offset: along, resource: kind === "chute" ? block.item : null };
  });
  for (const machine of model.machines.filter((entry) => entry.sorted)) {
    const { x, y } = spots[machine.id];
    cells.push({
      x: x + machine.size,
      y: y + machine.outputRow,
      type: "sorter",
      facing: "east",
      filter: machine.block.byproduct.item,
      beltLevel: 1,
      track: `sorter:${machine.id}`,
      in: [STEP[3]],
      out: [STEP[1], STEP[0]],
      crossing: false,
      level: 0,
    });
  }

  return {
    width: size,
    height: size,
    gridSize: size,
    buildings,
    cells,
    ports,
    routes: model.nets.flatMap((net) => traceRoutes(grid, net)),
    bridges: grid.deck.filter(Boolean).length,
    splitters: grid.ground.filter((entry) => entry?.type === "splitter").length,
    added: model.added,
    perMinute: Math.max(...model.nets.map((net) => net.flow)),
  };
}

/** Suit les tapis d'une liaison, de chaque source jusqu'à chaque destination. */
function traceRoutes(grid, net) {
  const { size, ground, deck } = grid;
  const starts = [];
  for (const source of net.sources) {
    if (!source.chute) starts.push(getStart(grid, source));
  }
  for (const [key, port] of grid.ports)
    if (port.net === net && port.kind === "chute") {
      const [side, offset] = key.split(":");
      const along = Number(offset);
      const index = SIDES.indexOf(side);
      starts.push({
        cell: [along, along * size + size - 1, (size - 1) * size + along, along * size][index],
        dir: opposite(index),
      });
    }
  const routes = [];
  const own = (entry) => entry?.net === net;
  const follow = (cell, path, enter) => {
    if (routes.length >= MAX_ROUTES) return;
    const fromDeck = path.at(-1)?.[2] === 1;
    const onDeck = own(deck[cell]) && (fromDeck || !own(ground[cell]));
    const entry = onDeck ? deck[cell] : ground[cell];
    const cells = [...path, [cell % size, Math.floor(cell / size), onDeck ? 1 : 0]];
    for (const exit of getExits(entry)) {
      const next = neighbour(size, cell, exit);
      if (next >= 0 && (own(ground[next]) || own(deck[next]))) follow(next, cells, enter);
      else
        routes.push({
          item: net.item, to: net.id, amount: net.flow,
          cells, track: `net:${net.id}`, enter, leave: STEP[exit],
        });
    }
  };
  for (const { cell, dir } of starts) follow(cell, [], STEP[opposite(dir)]);
  return routes;
}

/** Un aiguillage sort sur ses deux côtés, un tapis droit devant lui. */
const getExits = ({ type, facing }) =>
  type === "splitter" ? [(facing + 3) % 4, (facing + 1) % 4] : [facing];
