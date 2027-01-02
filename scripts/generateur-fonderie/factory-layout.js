// Construit une usine jouable, avec les règles du jeu : un tapis par ingrédient, goulottes et
// monte-charges au mur, aiguillages, trieuses et ponts. Aucun accès à la page.

export const SIDES = ["north", "east", "south", "west"];
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const EAST = 1;
const opposite = (dir) => (dir + 2) % 4;

const PLACEMENTS = 24; // dispositions essayées pour une taille d'usine
const LAST_PLACEMENTS = 80; // et pour la dernière, quand il n'y a pas plus grand
const TRIAL_MOVES = 60; // après ces essais, une disposition où il manque trop de liaisons est abandonnée
const MAX_LEFT = 6;
const CLOSE = 2; // liaisons manquantes à partir desquelles on insiste
const RESTARTS = 3;
const INSIST = 4;
const SINK_ORDERS = 6; // ordres de desserte tirés au sort pour une liaison à plusieurs destinations
const PATIENCE = 4; // essais par liaison, sans progrès, avant d'abandonner une disposition
const TREE_SQUEEZE = 3;
const FIRST_LANE = 0.5;
const TREE_LANE = 2; // colonnes libres devant un arbre d'aiguillages
const MOVE_COST = 10;
const MAX_LOOPS = 12; // trajets refusés car ils repassent sur eux-mêmes
const TURN_COST = 8;
const SPREAD_COST = 20; // un objet rare attendu dans plusieurs colonnes
const BLOCKED_COST = 20; // une machine dont la sortie ne peut pas revenir
const MIN_COLUMN = 0.2; // part de la hauteur à remplir avant de passer à la colonne suivante
const COLUMN_COST = 0;
const BUS_DRAWS = 1000;
const BUS_PLACEMENTS = 8; // avec un tapis commun, tant qu'il y a une taille plus grande
const BUS_WORK = 15; // le tapis commun demande plus d'essais que des tapis séparés
const MAX_LAST = 2; // un objet rare a son dernier client sur le tapis commun jusqu'à ce nombre de clients
const UNEVEN = 2; // écart possible entre la part d'une machine et une part égale
const BEST_DRAWS = 16; // répartitions que se partagent les essais
const DRAW_TRIES = 20; // écartements essayés par répartition
const MAX_TRIES = 600;
const MIN_TREE = 6; // à partir de ce nombre de machines, un objet rare est partagé par un arbre
const SWAPS = 40; // échanges essayés par machine pour raccourcir les tapis
const ORDERS = 7; // ordres de pose des tapis essayés par disposition
const FREE_ORDERS = 40; // et quand les aiguillages relient presque tout
const KEPT = 3; // on garde la moins chère des premières réussies
const SHARE_MARGIN = 1.1;
const BRIDGE_COST = 6;
const APPROACH_COST = 2;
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
 * free : une machine par objet, partagée par des aiguillages, et des monte-charges communs ;
 * maxWork : cases explorées au plus par taille d'usine, pour borner le temps de calcul.
 * Renvoie null si aucune taille ne convient.
 */
export function createFactoryLayout(options) {
  const { belts, sizes, limits = NO_LIMITS, free = false, maxWork = Infinity } = options;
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
      // Un essai sur deux range les machines par étape, l'autre remplit l'usine au plus court.
      const spots = attempt % 2 ? placeMachines(model, size, random) : packMachines(model, size, random);
      if (!spots) continue;
      const grid = routeAll(model, spots, size, random, limits, free, work);
      if (!grid) continue;
      found += 1;
      if (!best || grid.cost < best.cost) best = grid;
    }
    // Un tapis commun n'est essayé que si des tapis séparés ne trouvent pas leur place.
    if (!best && model.hasBus) {
      const draws = drawBuses(model, size, createRandom(size));
      const busWork = { left: maxWork * BUS_WORK };
      const busTries = size === sizes.at(-1) ? LAST_PLACEMENTS : BUS_PLACEMENTS;
      for (let attempt = 0; attempt < busTries && !best && busWork.left > 0; attempt++)
        best = routeBus(model, draws, size, createRandom(size * 1000 + attempt), limits, busWork);
    }
    if (best) return describeLayout(best.model, best, belts);
  }
  return null;
}

/** Ce qui empêche le plan avant même de chercher la place : { kind, needed }, ou null. */
export function getLayoutBlocker(options) {
  return findBlocker(createModel(options), options);
}

const hasRoom = (model, size) => model.area * 1.5 <= size * size;

function findBlocker(model, { belts, sizes, limits = NO_LIMITS, free = false }) {
  const { nets, machines } = model;
  const chutes = nets.filter((net) => net.sources[0].chute).length;
  const lifts = free ? 1 : nets.flatMap((net) => net.sinks).filter((sink) => sink.lift).length;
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
    const planned = edges.reduce((sum, edge) => sum + edge.amount, 0);
    const fastest = edges.reduce((sum, edge) => sum + edge.amount * lines.get(edge.to).pace, 0);
    const isShared = goals.size > 1 || edges.length > 1;
    const needed = isShared ? fastest : planned;
    // Chaque aiguillage garantit au pire la moitié de ce qu'il reçoit. Si cette part suffit à chaque
    // client et au monte-charge, une seule machine les sert tous.
    const clients = edges.map((edge) => {
      const client = lines.get(edge.to);
      const count = client.delivered + client.used;
      return { count, amount: (edge.amount * (count > 1 ? client.pace : client.minPace)) / count };
    });
    const splits = clients.reduce((sum, { count }) => sum + count, 0);
    const required = Math.max(target?.amount || 0, ...clients.map(({ amount }) => amount)) * 2 ** splits;
    const isSplit = Boolean(target) && !node.byproduct && splits > 0 && required <= capacity + 1e-6;
    const used = isSplit ? 1 : edges.length ? ceil(needed / capacity) : 0;
    const delivered = target && !isSplit ? ceil(target.amount / capacity) : 0;
    const made = isSplit ? capacity : delivered * capacity + Math.min(used * capacity, fastest);
    // pace : vitesse possible par rapport au débit prévu ; minPace : celle qu'il faut au moins.
    const pace = made / node.amount;
    const minPace = isSplit ? required / node.amount
      : !edges.length ? 1
        : edges.length === 1 && !target && splits === 1 ? clients[0].amount / node.amount : pace;
    lines.set(node.item, { isShared, isSplit, goals, capacity, delivered, used, pace, minPace });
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

function createModel({ plan, columns, buildings, belts, chutePerMinute, free = false }) {
  const consumed = new Set(plan.edges.map((edge) => edge.from));
  const lines = free ? getFreeLines(plan) : getLines(plan, chutePerMinute);
  const shared = new Map(plan.nodes.filter((node) => node.kind === "shared").map((node) => [node.from, node]));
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
          sorted: Boolean(block.byproduct) && index >= delivered && (consumed.has(block.item) || shared.has(block.item)),
        };
        machines.push(machine);
        group.push(machine);
      }
      groups.set(block.item, group);
      list.push(...group);
    }
    if (list.length) machineColumns.push(list);
  }

  const added = {};
  const area = machines.reduce((sum, machine) => sum + machine.size ** 2 + machine.size, 0);
  if (free) {
    const nets = createFreeNets(plan, groups, shared);
    return { machines, machineColumns, nets, area, added, hasBus: nets.some((net) => net.sources[0].machine && net.sinks.length > 1), chutePerMinute, maxFlow: belts.at(-1).per_minute };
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
    const lift = { kind: "output", item: node.item, amount: target?.amount };
    if (target && !line.isSplit) {
      const makers = group.filter((machine) => machine.forLift);
      addNets(node.item, makers.map(toSource), [{ lift, amount: target.amount }], extra * makers.length);
    }
    const makers = group.filter((machine) => !machine.forLift);
    const rest = line.capacity - uses.reduce((sum, use) => sum + use.amount, 0);
    addNets(node.item, makers.map(toSource), line.isSplit ? [...uses, { lift, amount: Math.max(rest, target.amount) }] : uses);
    if (node.byproduct && makers.length)
      addNets(node.byproduct.item, makers.map((machine) => ({ machine, sorter: true })), [
        { lift: { kind: "output", ...node.byproduct, bonus: true }, amount: extra * makers.length },
      ]);
  }
  for (const { item, kind, machine, machines: count } of plan.nodes) {
    const { delivered, used } = lines.get(item);
    const name = kind === "raw" ? "input" : machine;
    if (delivered + used > count) added[name] = (added[name] || 0) + delivered + used - count;
  }
  return { machines, machineColumns, nets, area, added };
}

const getFreeLines = (plan) =>
  new Map(plan.nodes.map((node) => [node.item, { delivered: 0, used: node.kind === "craft" ? 1 : 0 }]));

/** Peu importe le débit : une liaison par objet, que des aiguillages partagent entre tous ses usages. */
function createFreeNets(plan, groups, shared) {
  const nets = [];
  const add = (item, source, sinks) => nets.push({ id: nets.length, item, sources: [source], sinks, flow: 0 });
  const toLift = (item, bonus = false) => ({ lift: { kind: "output", item, bonus } });
  for (const node of plan.nodes) {
    const { item, kind, byproduct } = node;
    const machine = groups.get(kind === "shared" ? node.from : item)?.[0];
    const sinks = plan.edges
      .filter((edge) => edge.from === item && groups.has(edge.to))
      .map((edge) => ({ machine: groups.get(edge.to)[0] }));
    const isTarget = plan.targets.some((target) => target.item === item);
    // Un objet qui sort avec un autre ne doit jamais bloquer la machine : son surplus sort aussi.
    if (isTarget || kind === "shared" || shared.has(item)) sinks.push(toLift(item, !isTarget));
    add(item, kind === "raw" ? { chute: true, index: 0, block: node } : { machine, sorter: kind === "shared" }, sinks);
    if (machine?.sorted && byproduct && !shared.has(item)) add(byproduct.item, { machine, sorter: true }, [toLift(byproduct.item, true)]);
  }
  return nets;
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
        // Plusieurs clients ne se partagent jamais un tapis exactement selon leurs besoins.
        return part.flow * (part.sinks.length > 1 && sources.length > 1 ? SHARE_MARGIN : 1) <= part.limit + 1e-6;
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

/** Remplit des colonnes entières, puis échange des machines pour raccourcir les tapis. */
function packMachines(model, size, random) {
  const pick = (min, max) => min + Math.floor(random() * (max - min + 1));
  const between = pick(0, 2);
  const edge = pick(0, 2);
  const maxLane = pick(4, 8);
  const arrange = (order) => {
    const columns = [];
    let y = size;
    for (const machine of order) {
      const top = machine.sorted ? 1 : 0;
      if (y + top + machine.size > size - edge) {
        columns.push({ width: 0, list: [] });
        y = edge;
      }
      const column = columns.at(-1);
      column.width = Math.max(column.width, machine.size + top);
      column.list.push({ machine, y: y + top });
      y += top + machine.size + between;
    }
    // Les allées entre les colonnes se partagent toute la largeur libre.
    const free = size - columns.reduce((sum, column) => sum + column.width, 0);
    const lane = Math.min(maxLane, Math.floor((free - 2) / columns.length));
    if (lane < 2) return null;
    const spots = [];
    let x = Math.min(lane, free - lane * (columns.length - 1) - 1);
    for (const { width, list } of columns) {
      for (const { machine, y: row } of list) spots[machine.id] = { x, y: row };
      x += width + lane;
    }
    return spots;
  };
  let order = model.machineColumns.flat();
  let best = arrange(order);
  if (!best) return null;
  let length = getBeltLength(model, best, size);
  const rounds = order.length * SWAPS;
  for (let round = 0; round < rounds; round++) {
    const next = [...order];
    const from = pick(0, order.length - 1);
    const to = pick(0, order.length - 1);
    if (random() < 0.5) [next[from], next[to]] = [next[to], next[from]];
    else next.splice(to, 0, ...next.splice(from, 1));
    const spots = arrange(next);
    if (!spots) continue;
    const nextLength = getBeltLength(model, spots, size);
    // Au début, on accepte parfois un détour pour ne pas rester coincé.
    if (nextLength > length + 6 * (1 - round / rounds) * random()) continue;
    order = next;
    best = spots;
    length = nextLength;
  }
  return best;
}

/** Longueur de tapis estimée, à vol d'oiseau. */
function getBeltLength(model, spots, size) {
  const toWall = ({ x, y }) => Math.min(x, y, size - 1 - x, size - 1 - y);
  let total = 0;
  for (const { sources, sinks } of model.nets) {
    const ends = sinks.filter((sink) => sink.machine).map(({ machine }) => spots[machine.id]);
    const starts = sources.filter((source) => source.machine)
      .map(({ machine }) => ({ x: spots[machine.id].x + machine.size, y: spots[machine.id].y + machine.outputRow }));
    if (!starts.length) total += Math.min(...ends.map(toWall));
    if (ends.length < sinks.length) total += Math.min(...starts.map(toWall)) / 2;
    // Chaque arrivée se branche sur le point le plus proche déjà relié.
    const reached = starts.length ? starts : [ends[0]];
    for (const end of ends) {
      let nearest = Infinity;
      for (const point of reached) {
        const ahead = end.x - point.x;
        nearest = Math.min(nearest, Math.abs(ahead) + Math.abs(end.y - point.y) + (ahead < 0 ? 4 : 0));
      }
      total += nearest;
      reached.push(end);
    }
  }
  return total;
}

// --- Tapis ---

function routeAll(model, spots, size, random, limits, free, work) {
  const rank = (net) => (net.sources[0].chute ? 2 : net.sinks.some((sink) => sink.lift) ? 1 : 0) + random();
  let order = model.nets.map((net) => [rank(net), net]).sort((a, b) => a[0] - b[0]).map(([, net]) => net);
  for (let attempt = 0; attempt < (free ? FREE_ORDERS : ORDERS) && work.left > 0; attempt++) {
    const grid = createGrid(model, spots, size);
    grid.work = work;
    grid.maxLifts = limits.lifts;
    grid.sharesLifts = free;
    grid.maxBridge = limits.bridges ? MAX_BRIDGE : 0;
    const failed = order.find((net) => !routeNet(grid, net));
    if (!failed) return grid;
    order = [failed, ...order.filter((net) => net !== failed)];
  }
  return null;
}

function createGrid(model, spots, size) {
  const grid = {
    model,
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

/** Case voisine, ou -1 au bord. Les voisines sont calculées une fois par taille d'usine. */
const neighbours = new Map();
const neighbour = (size, cell, dir) => (neighbours.get(size) || listNeighbours(size))[cell * 4 + dir];

function listNeighbours(size) {
  const list = new Int16Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      STEP.forEach(([dx, dy], dir) => {
        const isOutside = x + dx < 0 || y + dy < 0 || x + dx >= size || y + dy >= size;
        list[(y * size + x) * 4 + dir] = isOutside ? -1 : (y + dy) * size + x + dx;
      });
  neighbours.set(size, list);
  return list;
}

const getPort = (size, cell, dir) => `${SIDES[dir]}:${dir % 2 ? Math.floor(cell / size) : cell % size}`;

/** liftFirst : sert la sortie avant les machines ; order : sert les destinations dans cet ordre. */
function routeNet(grid, net, sinks = net.sinks, { liftFirst = false, order = null } = {}) {
  const pending = new Set(sinks);
  const getNext = () => {
    if (order) return new Set([order.find((sink) => pending.has(sink))]);
    const first = grid.sharesLifts ? [...pending].filter((sink) => Boolean(sink.lift) === liftFirst) : [];
    return first.length ? new Set(first) : pending;
  };
  const [first, ...others] = net.sources;
  const trunk = search(grid, net, getSourceStarts(grid, first), { pending: getNext() });
  if (!trunk || !evict(grid, net, trunk)) return false;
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
    // Peu importe le débit : on dédouble la branche la moins divisée, pour des parts égales.
    const shares = grid.sharesLifts ? getShares(grid, net) : null;
    let depth = shares ? Math.min(...shares.values()) : 0;
    const deepest = shares ? Math.max(...shares.values()) : 0;
    let path = null;
    for (let tries = 0; tries < 6 && !path; tries++) {
      const starts = getBranchStarts(grid, net, (cell) =>
        shares ? shares.get(cell) <= depth : !positions.has(cell) || positions.get(cell) >= lastJoin)
        .filter((start) => !banned.has(start.key));
      const found = search(grid, net, starts, { pending: getNext() });
      if (!found && depth < deepest) {
        depth += 1;
        continue;
      }
      if (!found) return false;
      if (found.start.detour?.some((cell) => found.used.has(cell))) banned.add(found.start.key);
      else path = found;
    }
    if (!path || !evict(grid, net, path)) return false;
    makeSplitter(grid, net, path.start);
    lay(grid, net, path, pending);
  }
  if (grid.sharesLifts) markExits(grid, net);
  return true;
}

/** Cases après le dernier aiguillage de chaque branche, avec le nombre d'aiguillages traversés. */
function getShares(grid, net) {
  const { size, ground, deck } = grid;
  const shares = new Map();
  const own = (entry) => entry?.net === net;
  const roots = new Set((grid.trees?.get(net.id) || []).map((tree) => tree.cell));
  const follow = (start, depth) => {
    const segment = [];
    let onDeck = false;
    for (let cell = start; cell >= 0; ) {
      // On ne monte sur un pont que par sa rampe, qui n'a rien en dessous.
      onDeck = own(deck[cell]) && (onDeck || !ground[cell]);
      const entry = onDeck ? deck[cell] : ground[cell];
      if (!own(entry)) break;
      if (roots.has(cell)) break; // un arbre est déjà équilibré : il compte comme une destination
      if (entry.type === "splitter") {
        for (const exit of getExits(entry)) follow(neighbour(size, cell, exit), depth + 1);
        return;
      }
      if (!onDeck) segment.push(cell);
      cell = neighbour(size, cell, entry.facing);
    }
    for (const cell of segment) shares.set(cell, depth);
  };
  const [source] = net.sources;
  const [key] = [...grid.ports].find(([, port]) => port.kind === "chute" && port.net === net) || [];
  follow(source.chute ? getPortCell(size, key) : getStart(grid, source).cell, 0);
  return shares;
}

/** Repère les tapis qui ne mènent qu'à un monte-charge : d'autres objets peuvent les rejoindre. */
function markExits(grid, net) {
  const { size, ground } = grid;
  for (const [key, port] of grid.ports) {
    if (port.net !== net || port.kind !== "lift") continue;
    let cell = getPortCell(size, key);
    let entry = ground[cell];
    while (entry?.net === net && entry.type === "belt") {
      entry.toLift = true;
      if (entry.ins.length !== 1) break;
      const [dir] = entry.ins;
      cell = neighbour(size, cell, opposite(dir));
      if (cell < 0) break;
      // Un pont arrête la remontée : on ne rejoint que les tapis au sol.
      entry = ground[cell]?.facing === dir ? ground[cell] : null;
    }
  }
}

/** Case de l'usine devant une goulotte ou un monte-charge. */
function getPortCell(size, key) {
  const [side, offset] = key.split(":");
  const along = Number(offset);
  return { north: along, east: along * size + size - 1, south: (size - 1) * size + along, west: along * size }[side];
}

/** Un pont ne passe pas sur l'arrivée d'un autre pont : le jeu y ferait monter les objets. */
const canCross = (grid, net, cell, { ground, deck, sharesLifts } = grid) =>
  ground[cell]?.type === "belt" && (sharesLifts || ground[cell].net !== net) && !ground[cell].landing && (!deck[cell] || canMove(grid, net, deck[cell]));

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
    if (!after || after.net !== net || after.type !== "belt" || after.fixed) return;
    for (const side of [(dir + 1) % 4, (dir + 3) % 4]) {
      if (after.facing === side) continue;
      const first = neighbour(size, cell, side);
      const second = first >= 0 ? neighbour(size, first, dir) : -1;
      const isOpen = (at) => at >= 0 && !grid.reserved[at] && (isFree(grid, at) || Boolean(grid.history && getSquatters(grid, net, at)));
      if (!isOpen(first) || !isOpen(second)) continue;
      const exit = opposite(side);
      starts.push({ key: `${cell}:${side}`, split: cell, side, next, detour: [first, second], cell: neighbour(size, cell, exit), dir: exit, cost: 4 + getToll(grid, first) + getToll(grid, second) });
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
function search(grid, net, starts, { pending = new Set(), joins = null }, banned = new Set()) {
  const { size, ground, deck, reserved } = grid;
  const costs = new Float64Array(size * size * 4).fill(Infinity);
  const previous = Array(size * size * 4);
  const queue = createQueue();
  const lift = [...pending].find((sink) => sink.lift);
  const bus = [...pending].find((sink) => sink.bus);
  const busFrom = lift ? getBusExit(grid, net) : Infinity;
  const trees = new Map([...pending].filter((sink) => sink.tree !== undefined).map((sink) => [sink.tree, sink]));
  const isFull = lift && [...grid.ports.values()].filter((port) => port.kind === "lift").length >= grid.maxLifts;
  const canOpenLift = lift && (!isFull || Boolean(grid.history));
  // Les monte-charges sont comptés : mieux vaut rejoindre une sortie déjà posée.
  const liftCost = grid.history && isFull ? MOVE_COST : 0;
  const wanted = new Map([...pending].filter((sink) => sink.machine).map((sink) => [sink.machine, sink]));
  const canEnter = (cell) => {
    if (cell < 0 || (!isFree(grid, cell) && !(grid.history && getSquatters(grid, net, cell)))) return false;
    const hold = reserved[cell];
    return !hold || (hold.net ? hold.net === net : wanted.has(hold.machine));
  };
  const toll = (cell) => getToll(grid, cell);
  // Distance restante au moins égale à celle-ci : on explore d'abord vers la destination.
  const isAnywhere = lift || bus || joins;
  const targets = isAnywhere ? [] : [
    ...[...wanted.keys()].map((machine) => ({ x: grid.spots[machine.id].x - 1, top: grid.spots[machine.id].y, bottom: grid.spots[machine.id].y + machine.slots - 1 })),
    ...[...trees.keys()].map((cell) => ({ x: cell % size, top: Math.floor(cell / size) - 1, bottom: Math.floor(cell / size) + 1, near: 1 })),
  ];
  const getDistance = (cell) => {
    if (!targets.length) return 0;
    const x = cell % size;
    const y = (cell - x) / size;
    let nearest = Infinity;
    for (const { x: goalX, top, bottom, near = 0 } of targets)
      nearest = Math.min(nearest, Math.max(0, Math.abs(goalX - x) - near) + Math.max(0, top - y, y - bottom));
    return nearest;
  };
  const busBefore = bus ? bus.before(grid) : 0;
  const busAfter = bus ? bus.after(grid) : 0;
  let goal = null;
  const relax = (cell, dir, cost, from) => {
    const state = cell * 4 + dir;
    if (cost >= costs[state] || banned.has(state)) return;
    const total = cost + getDistance(cell);
    if (goal && total >= goal.cost) return;
    costs[state] = cost;
    previous[state] = from;
    queue.push(total, state);
  };
  for (const start of starts)
    if (canEnter(start.cell)) relax(start.cell, start.dir, (start.cost || 0) + toll(start.cell), { start });

  const isDone = new Uint8Array(size * size * 4);
  while (queue.size()) {
    const state = queue.pop();
    if (isDone[state]) continue;
    isDone[state] = 1;
    grid.work.left -= 1;
    const cost = costs[state];
    const cell = state >> 2;
    if (goal && cost + getDistance(cell) >= goal.cost) break;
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
        if (canOpenLift && !held && !grid.ports.has(port)) finish(facing, liftCost + (facing === EAST ? 1 : 3), { sink: lift, port, isFull });
        continue;
      }
      const machine = facing === EAST ? grid.slots.get(next) : null;
      if (machine && wanted.has(machine)) finish(facing, 0, { sink: wanted.get(machine) });
      if (facing !== opposite(EAST) && trees.has(next)) finish(facing, 0, { sink: trees.get(next), join: next });
      if (held) continue;
      const entry = ground[next];
      if (joins && entry?.net === net && entry.type === "belt" && entry.facing !== opposite(facing)) {
        const extra = joins(next);
        if (extra !== null) finish(facing, extra, { join: next });
      }
      if (lift && entry?.toLift && entry.net !== net && entry.facing !== opposite(facing)) finish(facing, 0, { sink: lift, join: next });
      // Rejoint le tapis commun juste avant les clients qu'il sert.
      if (bus && entry?.order < busBefore && entry.order > busAfter && entry.type === "belt" && entry.facing !== opposite(facing)) finish(facing, 0, { sink: bus, join: next });
      // Après son dernier client, un objet à livrer peut finir sur le tapis commun.
      if (entry?.order > busFrom && entry.type === "belt" && entry.facing !== opposite(facing)) finish(facing, 0, { sink: lift, join: next, rides: true });
      if (canEnter(next)) relax(next, facing, cost + 1 + toll(next) + (facing === dir ? 0 : 0.1) + (facing !== EAST && grid.approach?.has(next % size) ? APPROACH_COST : 0), { state, facing });
    }
    if (held) continue;
    // Pont : une rampe ici, puis on passe au-dessus des tapis d'en face.
    // Le jeu refuse une rampe qui tourne.
    const over = [];
    let next = neighbour(size, cell, dir);
    let tolls = 0;
    while (next >= 0 && over.length < grid.maxBridge && canCross(grid, net, next)) {
      over.push(next);
      if (deck[next]) tolls += toll(next);
      next = neighbour(size, next, dir);
    }
    if (over.length && canEnter(next)) relax(next, dir, cost + tolls + toll(next) + over.length + 1 + BRIDGE_COST, { state, facing: dir, over });
  }
  if (!goal) return null;

  // Remonte le chemin. S'il repasse sur lui-même, on cherche sans ce second passage.
  const cells = [{ cell: goal.state >> 2, dir: goal.state & 3, facing: goal.facing }];
  const used = new Set([goal.state >> 2]);
  let step = previous[goal.state];
  let later = goal.state;
  while (!step.start) {
    for (const cell of [...(step.over || []), step.state >> 2]) {
      if (used.has(cell)) return banned.size < MAX_LOOPS ? search(grid, net, starts, { pending, joins }, banned.add(later)) : null;
      used.add(cell);
    }
    for (const cell of [...(step.over || [])].reverse()) cells.unshift({ cell, dir: step.facing, facing: step.facing, deck: true });
    cells.unshift({ cell: step.state >> 2, dir: step.state & 3, facing: step.facing, deck: Boolean(step.over), isRamp: Boolean(step.over) });
    later = step.state;
    step = previous[step.state];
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
  const { sink, port, join, rides } = path.end;
  if (join !== undefined) grid.links?.push({ net, host: grid.ground[join].net, cell: join, facing: path.cells.at(-1).facing });
  if (rides) {
    grid.rides.add(net);
    grid.busFlow += getMachineFlow(net);
    grid.riding.add(net);
  }
  if (sink) pending.delete(sink);
  if (port) grid.ports.set(port, { kind: "lift", block: sink.lift, index: 0, net });
  if (join !== undefined) grid.ground[join].ins.push(path.cells.at(-1).facing);
  if (source?.chute) grid.ports.set(path.start.port, { kind: "chute", block: source.block, index: source.index, net });
  grid.cost += path.cost;
}

/** File de priorité : rend toujours la valeur de plus petit coût. */
function createQueue() {
  const keys = [];
  const values = [];
  return {
    size: () => keys.length,
    push(key, value) {
      let index = keys.length;
      keys.push(key);
      values.push(value);
      while (index) {
        const parent = (index - 1) >> 1;
        if (keys[parent] <= key) break;
        keys[index] = keys[parent];
        values[index] = values[parent];
        index = parent;
      }
      keys[index] = key;
      values[index] = value;
    },
    pop() {
      const top = values[0];
      const key = keys.pop();
      const value = values.pop();
      const length = keys.length;
      if (!length) return top;
      let index = 0;
      for (;;) {
        let child = index * 2 + 1;
        if (child >= length) break;
        if (child + 1 < length && keys[child + 1] < keys[child]) child += 1;
        if (key <= keys[child]) break;
        keys[index] = keys[child];
        values[index] = values[child];
        index = child;
      }
      keys[index] = key;
      values[index] = value;
      return top;
    },
  };
}

// --- Résultat ---

/** Ce que dessine la vue et ce que lit l’export : bâtiments, tapis, ports et trajets. */
function describeLayout(model, grid, belts) {
  const { size, spots } = grid;
  const flowOf = (net) => (grid.stops && net.id === 0 ? grid.busFlow : net.flow);
  const levelOf = (net) => (belts.find((belt) => belt.per_minute >= flowOf(net) - 1e-6) || belts.at(-1)).level;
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
  const routes = model.nets.flatMap((net) => traceRoutes(grid, net));
  /** Objets qui arrivent à un monte-charge : plusieurs tapis peuvent s'y rejoindre. */
  const getDelivered = (key) => {
    const { x, y } = place(getPortCell(size, key));
    const [dx, dy] = STEP[SIDES.indexOf(key.split(":")[0])];
    const arrivals = routes.filter(({ cells: path, leave }) =>
      path.at(-1)[0] === x && path.at(-1)[1] === y && leave[0] === dx && leave[1] === dy);
    return [...new Set(arrivals.map((route) => route.item).filter(Boolean))];
  };
  const ports = [...grid.ports].map(([key, { kind, block: own, index }]) => {
    const items = kind === "lift" ? getDelivered(key) : [];
    const block = items.length > 1 ? { kind: "output", item: null, items } : own;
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
    routes,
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
  // Sur une sortie commune, l'objet continue jusqu'au monte-charge.
  const own = (entry) => entry?.net === net || Boolean(entry?.toLift) || (grid.riding?.has(net) && entry?.order !== undefined);
  const clients = new Set((net.clients || []).map((machine) => machine.id));
  const follow = (cell, path, enter) => {
    if (routes.length >= MAX_ROUTES) return;
    const fromDeck = path.at(-1)?.[2] === 1;
    const onDeck = own(deck[cell]) && (fromDeck || !ground[cell]);
    const entry = onDeck ? deck[cell] : ground[cell];
    const cells = [...path, [cell % size, Math.floor(cell / size), onDeck ? 1 : 0]];
    for (const exit of getExits(entry)) {
      const next = neighbour(size, cell, exit);
      // Sur le tapis commun, seules les machines qui utilisent l'objet le prennent.
      if (entry.machine && exit === EAST && !clients.has(entry.machine.id)) continue;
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

// --- Tapis commun ---

/**
 * Un tapis mélangé longe les machines qui assemblent. Un aiguillage collé à chaque machine lui donne
 * ce qu'elle accepte et laisse passer le reste ; un monte-charge au bout évite tout blocage.
 * La première machine servie prend tout ce qu'elle peut : seuls les objets assez abondants pour tout
 * le monde y passent, et ceux qui n'ont qu'un client. Les autres gardent leur liaison, partagée à
 * parts égales.
 * Renvoie null si rien n'est assez abondant.
 */
function createBus(machines, nets, random, chutePerMinute) {
  const maker = (net) => net.sources[0].machine;
  const clientsOf = (net) => net.sinks.filter((sink) => sink.machine).map((sink) => sink.machine);
  const assemblers = new Set(nets.filter((net) => maker(net)).flatMap(clientsOf));
  if (!assemblers.size) return null;
  const order = getBusOrder(assemblers, nets.filter((net) => maker(net)), random);
  const { abundant, slowest } = splitByAbundance(machines, nets, order, chutePerMinute);

  // Le dernier client d'un objet rare ne prive personne : il est servi par le tapis commun, que
  // l'objet rejoint après les autres clients.
  const lastOf = new Map(nets
    .filter((net) => maker(net) && !abundant.has(net) && clientsOf(net).length && clientsOf(net).length <= MAX_LAST)
    .map((net) => [net, clientsOf(net).reduce((last, machine) => (order.indexOf(machine) > order.indexOf(last) ? machine : last))]));
  const directOf = (net) => (abundant.has(net) ? [] : clientsOf(net).filter((machine) => machine !== lastOf.get(net)));

  const arrivals = new Map(order.map((machine) =>
    [machine, nets.filter((net) => directOf(net).includes(machine)).length]));
  const riders = new Set([...[...abundant].flatMap(clientsOf), ...lastOf.values()]);
  if (!riders.size || [...riders].some((machine) => arrivals.get(machine) >= machine.slots)) return null;

  const flow = [...abundant, ...lastOf.keys()].reduce((sum, net) => sum + (60 / maker(net).block.seconds) * maker(net).block.output, 0);
  return {
    order,
    riders,
    arrivals,
    slowest,
    // Machines du tapis reliées entre elles : [fournisseur, client].
    links: nets.filter((net) => assemblers.has(maker(net))).flatMap((net) => clientsOf(net).map((client) => [maker(net), client])),
    suppliers: machines.filter((machine) => !assemblers.has(machine) && nets.some((net) => maker(net) === machine && clientsOf(net).length)),
    leaves: machines.filter((machine) => !assemblers.has(machine) && !nets.some((net) => maker(net) === machine && clientsOf(net).length)),
    scarce: nets.filter((net) => maker(net) && directOf(net).length)
      .map((net) => ({ id: nets.indexOf(net) + 1, clients: directOf(net) })),
    belt: { id: 0, isBus: true, item: null, sources: [], sinks: [], flow },
    nets: nets.map((net, index) => {
      if (!abundant.has(net) && !lastOf.has(net)) return { ...net, id: index + 1 };
      const direct = directOf(net);
      const clients = clientsOf(net).filter((machine) => !direct.includes(machine));
      const before = (grid) => Math.min(...clients.map((machine) => grid.stops.get(machine)));
      const after = (grid) => Math.max(-1, ...direct.map((machine) => grid.stops.get(machine) ?? -1));
      return { ...net, id: index + 1, clients, sinks: [{ bus: true, before, after }, ...(abundant.has(net) ? [] : net.sinks.filter((sink) => sink.lift || direct.includes(sink.machine)))] };
    }),
  };
}

/** Ordre le long du tapis, tiré au sort : chaque machine vient après celles qui la fournissent. */
function getBusOrder(assemblers, nets, random) {
  const left = new Set(assemblers);
  const order = [];
  while (left.size) {
    const ready = [...left].filter((machine) =>
      !nets.some((net) => left.has(net.sources[0].machine) && net.sinks.some((sink) => sink.machine === machine)));
    // Les machines qui en fournissent d'autres passent d'abord.
    const useful = ready.filter((machine) => nets.some((net) => net.sources[0].machine === machine && net.sinks.some((sink) => sink.machine)));
    // Des voisines qui partagent des ingrédients demandent moins de tapis.
    const last = order.at(-1);
    const inCommon = (machine) => (last ? nets.filter((net) => [last, machine].every((client) => net.sinks.some((sink) => sink.machine === client))).length : 0);
    const list = (useful.length && random() < 0.6 ? useful : ready).map((machine) => [inCommon(machine) + 0.9 * random(), machine]);
    const [, next] = list.sort((a, b) => b[0] - a[0])[0];
    left.delete(next);
    order.push(next);
  }
  return order;
}

/** Sépare les objets dont il reste toujours assez au bout du tapis de ceux qu'il faut partager. */
function splitByAbundance(machines, nets, order, chutePerMinute) {
  const first = machines.filter((machine) => !order.includes(machine));
  const needs = (machine) => nets
    .filter((net) => net.sinks.some((sink) => sink.machine === machine))
    .map((net) => ({ net, quantity: machine.block.ingredients.find((entry) => entry.item === net.item).amount / machine.block.crafts }));
  const abundant = new Set(nets.filter((net) => net.sources[0].machine && net.sinks.some((sink) => sink.machine)));
  for (;;) {
    // Les aiguillages ne font pas des parts égales : on suit le pire et le meilleur des cas.
    const supply = new Map();
    const most = new Map();
    let scarce = null;
    let slowest = Infinity;
    for (const machine of [...first, ...order]) {
      const wanted = needs(machine);
      const fastest = 60 / machine.block.seconds;
      const getRate = (made, unevenness) => Math.min(fastest, ...wanted.map(({ net, quantity }) => {
        if (net.sources[0].chute) return chutePerMinute / net.sinks.length / quantity;
        return Math.min(made.get(net), abundant.has(net) ? Infinity : (made.get(net) / net.sinks.length) * unevenness) / quantity;
      }));
      const rate = getRate(supply, 1 / UNEVEN);
      const highest = getRate(most, UNEVEN);
      for (const { net, quantity } of wanted) {
        if (!abundant.has(net)) continue;
        const rest = supply.get(net) - highest * quantity;
        // Moins d'un dixième restant : les suivants attendraient trop.
        if (rest < 0.1 * supply.get(net)) scarce ||= net;
        supply.set(net, rest);
      }
      slowest = Math.min(slowest, rate);
      for (const net of nets) {
        if (net.sources[0].machine !== machine) continue;
        supply.set(net, rate * machine.block.output);
        most.set(net, highest * machine.block.output);
      }
    }
    if (!scarce) return { abundant, slowest };
    abundant.delete(scarce);
  }
}

/** Place les machines le long du tapis commun, pose celui-ci puis relie tout le reste. */
function routeBus(model, draws, size, random, limits, work) {
  // Les essais se partagent les meilleures répartitions, avec d'autres écartements à chaque fois.
  const turn = Math.floor(random() * BEST_DRAWS);
  for (let tries = 0; tries < Math.min(draws.length * DRAW_TRIES, MAX_TRIES); tries++) {
    const bus = draws[(turn + Math.floor(tries / DRAW_TRIES)) % draws.length];
    const placed = placeBus(bus, size, random);
    const grid = placed && startBus(model, bus, placed, size, limits, work);
    if (!grid) continue;
    const rank = (net) => (net.sources[0].chute ? 1 : 0) - net.sinks.length + random();
    const order = bus.nets.map((net) => [rank(net), net]).sort((a, b) => a[0] - b[0]).map(([, net]) => net);
    return negotiate(grid, order, random) ? grid : null;
  }
  return null;
}

/** Répartitions tirées au sort, de la plus simple à relier à la plus compliquée. */
function drawBuses(model, size, random) {
  const draws = [];
  for (let draw = 0; draw < BUS_DRAWS; draw++) {
    const other = createBus(model.machines, model.nets, random, model.chutePerMinute);
    if (!other) continue;
    other.columns = splitColumns(other, size, random);
    other.cost = getBusCost(other);
    draws.push(other);
  }
  return draws.sort((a, b) => a.cost - b.cost);
}

/** Usine avec ses machines et son tapis commun, ou null si l'un d'eux ne tient pas. */
function startBus(model, bus, placed, size, limits, work) {
  const busModel = { ...model, nets: [bus.belt, ...bus.nets] };
  const grid = createGrid(busModel, placed.spots, size);
  Object.assign(grid, { work, maxLifts: limits.lifts, sharesLifts: true, maxBridge: limits.bridges ? MAX_BRIDGE : 0 });
  grid.busFlow = bus.belt.flow;
  grid.maxFlow = model.maxFlow;
  return layBus(grid, bus, placed.path) ? grid : null;
}

/**
 * Pose les liaisons ; celle qui ne passe pas déloge les tapis qui la gênent, reposés ensuite.
 * Quand il n'en manque presque plus, on repart plusieurs fois du meilleur état trouvé.
 */
function negotiate(grid, nets, random) {
  grid.history = new Float64Array(grid.size * grid.size);
  grid.evicted = new Set();
  let queue = [...nets];
  let best = null;
  let patience = nets.length * PATIENCE;
  let restarts = 0;
  for (let move = 0; queue.length && grid.work.left > 0; move++) {
    if (move === TRIAL_MOVES && best.queue.length > MAX_LEFT) return false;
    if (patience-- <= 0) {
      if (best.queue.length > CLOSE || restarts++ >= RESTARTS) return false;
      queue = restoreGrid(grid, best, random);
      patience = nets.length;
    }
    const net = queue.shift();
    if (!routeAnyOrder(grid, net, random, queue.length < INSIST)) queue.push(net);
    grid.evicted.delete(net);
    queue.push(...[...grid.evicted].filter((other) => !queue.includes(other)));
    grid.evicted.clear();
    if (best && queue.length >= best.queue.length) continue;
    best = { queue: [...queue], ...copyGrid(grid) };
    patience = nets.length * (restarts ? 1 : PATIENCE);
    restarts = Math.min(restarts, 1);
  }
  return !queue.length;
}

/** Un tapis peut se barrer la route ou ne pas laisser de place à un aiguillage : on change d'ordre. */
function routeAnyOrder(grid, net, random, insists) {
  const sinks = getTreeSinks(grid, net);
  const shuffle = () => ({ order: sinks.map((sink) => [random(), sink]).sort((a, b) => a[0] - b[0]).map(([, sink]) => sink) });
  const ways = [{}, { liftFirst: true }];
  if (insists && sinks.length > 2) ways.push(...Array.from({ length: SINK_ORDERS }, shuffle));
  const before = sinks.length > 1 ? { ...copyGrid(grid), evicted: new Set(grid.evicted) } : null;
  for (const [index, way] of ways.entries()) {
    if (routeNet(grid, net, sinks, way)) return true;
    removeNet(grid, net);
    if (!before) return false;
    // Un ordre qui échoue ne doit rien déranger, sauf le dernier, pour faire bouger les choses.
    if (index < ways.length - 1) Object.assign(grid, copyGrid(before), { evicted: new Set(before.evicted) });
  }
  return false;
}

const copyCells = (cells) => cells.map((entry) => entry && { ...entry, ...(entry.ins && { ins: [...entry.ins] }) });

const copyGrid = ({ ground, deck, ports, links, rides, riding, busFlow }) => ({
  ground: copyCells(ground),
  deck: copyCells(deck),
  ports: new Map(ports),
  links: [...links],
  rides: new Set(rides),
  riding: new Set(riding),
  busFlow,
});

/** Revient à un état gardé, avec d'autres endroits à éviter. Renvoie les liaisons qui manquent. */
function restoreGrid(grid, { queue, ...state }, random) {
  Object.assign(grid, copyGrid(state));
  grid.history = grid.history.map(() => random() * 2);
  return [...queue];
}

/** Retire les tapis d'une liaison, et ceux qui comptaient sur sa sortie. */
function removeNet(grid, net) {
  const { ground, deck, ports } = grid;
  for (const layer of [ground, deck])
    layer.forEach((entry, cell) => {
      if (entry?.net === net && !entry.fixed) layer[cell] = null;
    });
  for (const [key, port] of ports) if (port.net === net) ports.delete(key);
  const links = grid.links.filter((link) => link.net === net || link.host === net);
  grid.links = grid.links.filter((link) => !links.includes(link));
  for (const { net: guest, host, cell, facing } of links) {
    if (guest === net) {
      if (ground[cell]) ground[cell].ins = ground[cell].ins.filter((dir) => dir !== facing);
    } else {
      removeNet(grid, guest);
      grid.evicted.add(guest);
    }
  }
  if (grid.rides.has(net)) {
    grid.rides.delete(net);
    grid.riding.delete(net);
    grid.busFlow -= getMachineFlow(net);
  }
}

/** Vrai si ce tapis peut être délogé par une autre liaison. */
const canMove = (grid, net, entry) => Boolean(grid.history && entry.net && !entry.fixed && !entry.net.isBus && entry.net !== net);

/** Déloger un tapis coûte cher, et de plus en plus aux endroits disputés. */
const getToll = (grid, cell) => (grid.history && !isFree(grid, cell) ? MOVE_COST * (1 + grid.history[cell]) : 0);

/** Liaisons à déloger pour occuper une case ; null si la case est prise pour de bon. */
function getSquatters(grid, net, cell) {
  const nets = [];
  for (const entry of [grid.ground[cell], grid.deck[cell]]) {
    if (!entry) continue;
    if (!canMove(grid, net, entry)) return null;
    nets.push(entry.net);
  }
  return nets;
}

/** Libère les cases d'un trajet. Renvoie false s'il comptait sur un tapis qui vient de partir. */
function evict(grid, net, path) {
  if (!grid.history) return true;
  const detour = (path.start.detour || []).map((cell) => ({ cell }));
  for (const { cell, deck, isRamp } of [...path.cells, ...detour]) {
    // Un pont ne gêne que les autres ponts, sauf sa rampe, qui a besoin du sol.
    const squatters = deck && !isRamp ? [grid.deck[cell]?.net].filter(Boolean) : getSquatters(grid, net, cell) || [];
    for (const other of squatters) {
      grid.history[cell] += 1;
      removeNet(grid, other);
      grid.evicted.add(other);
    }
  }
  // Tous les monte-charges sont pris : on en reprend un, celui dont le départ dérange le moins.
  if (path.end.isFull) {
    const guests = (host) => grid.links.filter((link) => link.host === host).length + host.sinks.length;
    const owners = [...grid.ports.values()].filter((port) => port.kind === "lift" && canMove(grid, net, port)).map((port) => port.net);
    if (!owners.length) return false;
    const owner = owners.reduce((best, other) => (guests(other) + (other.lost || 0) < guests(best) + (best.lost || 0) ? other : best));
    owner.lost = (owner.lost || 0) + 1;
    removeNet(grid, owner);
    grid.evicted.add(owner);
  }
  return !grid.evicted.has(net) && (path.end.join === undefined || Boolean(grid.ground[path.end.join]));
}

/** Coupe l'ordre du tapis en colonnes ; « at » : distance au début de la colonne. */
function splitColumns(bus, size, random) {
  const limit = size - 2; // la première et la dernière ligne servent au tapis
  const getShortest = () => Math.floor(limit * (MIN_COLUMN + (1 - MIN_COLUMN) * random()));
  let shortest = 0;
  const columns = [];
  let height = Infinity;
  for (const machine of bus.order) {
    if (height + machine.size > limit || height > shortest) {
      columns.push([]);
      height = 0;
      shortest = getShortest();
    }
    columns.at(-1).push({ machine, at: height });
    height += machine.size + Math.max(0, bus.riders.has(machine) ? bus.arrivals.get(machine) + 2 - machine.size : 0);
  }
  // Une ligne libre sous chaque machine dont la production revient dans la même colonne.
  bus.blocked = 0;
  for (const column of columns) {
    const own = new Set(column.map(({ machine }) => machine));
    let shift = 0;
    let used = column.at(-1).at + column.at(-1).machine.size;
    for (const entry of column) {
      entry.at += shift;
      const returns = bus.links.some(([maker, client]) => maker === entry.machine && own.has(client));
      if (!returns) continue;
      if (used < limit) {
        shift += 1;
        used += 1;
      } else bus.blocked += 1;
    }
  }
  return columns;
}

/** Difficulté d'une répartition : largeur des arbres, objets rares dispersés, retours en arrière. */
function getBusCost({ columns, scarce, links, slowest, blocked }) {
  const columnOf = new Map(columns.flatMap((list, index) => list.map(({ machine }) => [machine, index])));
  let cost = blocked * BLOCKED_COST + columns.length * COLUMN_COST + 2 * Math.log10(1 / slowest);
  for (const { clients } of scarce) {
    const counts = columns.map((_, index) => clients.filter((machine) => columnOf.get(machine) === index).length).filter(Boolean);
    cost += SPREAD_COST * (counts.length - 1);
    for (const count of counts) if (count >= MIN_TREE) cost += Math.ceil(Math.log2(count));
  }
  // Un tapis qui revient vers sa propre colonne doit faire demi-tour entre deux machines.
  const turns = new Set(links.map(([maker, client]) => `${maker.id}:${columnOf.get(client) - columnOf.get(maker)}`));
  for (const turn of turns) if (!turn.endsWith(":1")) cost += TURN_COST;
  return cost;
}

/** Positions des machines et trajet du tapis : il descend une colonne, remonte la suivante, etc. */
function placeBus(bus, size, random) {
  const pick = (min, max) => min + Math.floor(random() * (max - min + 1));
  const { columns } = bus;

  // Le reste : les fournisseurs à gauche, puis ce qui ne sert à rien d'autre, à gauche ou à droite.
  const stack = (list, between) => {
    const stacks = [];
    let y = Infinity;
    for (const machine of list) {
      const top = machine.sorted ? 1 : 0;
      if (y + top + machine.size > size) {
        stacks.push([]);
        y = 0;
      }
      stacks.at(-1).push({ machine, y: y + top });
      y += top + machine.size + between;
    }
    return stacks;
  };
  const shuffle = (list) => list.map((entry) => [random(), entry]).sort((a, b) => a[0] - b[0]).map(([, entry]) => entry);
  const between = pick(0, 1);
  // Une trieuse élargit la colonne : ces machines vont ensemble, à gauche.
  const leaves = shuffle(bus.leaves).sort((a, b) => b.sorted - a.sorted);
  const leftLeaves = leaves.splice(0, pick(0, leaves.length));
  const left = stack(shuffle([...bus.suppliers, ...leftLeaves]), between);
  const right = stack(leaves, between);
  const widthOf = (list) => Math.max(...list.map(({ machine }) => machine.size + (machine.sorted ? 1 : 0)));
  // Arbres d'aiguillages : un par objet rare que plusieurs machines de la colonne se partagent.
  const trees = columns.map((list) => bus.scarce
    .map(({ id, clients }) => ({ id, clients: list.map(({ machine }) => machine).filter((machine) => clients.includes(machine)) }))
    .filter(({ clients }) => clients.length >= MIN_TREE)
    .map((tree) => ({ ...tree, depth: Math.ceil(Math.log2(tree.clients.length)) })));
  // Un arbre peut déborder dans la partie vide de la colonne précédente.
  // Contre le mur, une goulotte donne directement dans la machine.
  const all = [...left.map((list, index) => [list, index ? 2 : 1]), ...columns.map((list, index) => [list, 4 + Math.floor(random() ** TREE_SQUEEZE * (1 + trees[index].reduce((sum, { depth }) => sum + depth, trees[index].length ? TREE_LANE : 0)))]), ...right.map((list) => [list, 2])];
  let spare = size - 1 - all.reduce((sum, [list, lane]) => sum + widthOf(list) + lane, 0);
  if (spare < 0) return null;
  const lanes = all.map(([, lane]) => lane);
  // La place libre sert surtout devant les premières machines, où arrivent le plus de tapis.
  while (spare-- > 0) {
    const draw = random();
    lanes[draw < FIRST_LANE ? left.length : draw < 0.8 ? left.length + pick(0, columns.length - 1) : pick(0, lanes.length - 1)] += 1;
  }

  const spots = [];
  const path = [];
  let x = 0;
  all.forEach(([list, lane], index) => {
    x += lanes[index];
    const column = index - left.length;
    if (column < 0 || column >= columns.length) for (const { machine, y } of list) spots[machine.id] = { x, y };
    else {
      const down = column % 2 === 0;
      const stops = list.flatMap(({ machine, at }) => {
        const y = down ? 1 + at : size - 1 - at - machine.size;
        spots[machine.id] = { x, y };
        if (!bus.riders.has(machine)) return [];
        // Les autres entrées restent libres pour ce qui arrive par ailleurs.
        const row = bus.arrivals.get(machine) ? (down ? 0 : machine.size - 1) : Math.floor((machine.size - 1) / 2 + (down ? 0 : 0.5));
        return { machine, x: x - 1, y: y + row };
      });
      path.push({ down, lane: x - 2, stops, trees: trees[column] });
    }
    x += widthOf(list);
  });
  return x < size ? { spots, path } : null;
}

/** Pose le tapis commun : des aiguillages contre les machines, puis un monte-charge au bout. */
function layBus(grid, bus, path) {
  const { size, ground, reserved } = grid;
  grid.stops = new Map();
  grid.trees = new Map();
  grid.links = [];
  grid.rides = new Set();
  grid.riding = new Set(bus.nets.filter((net) => net.clients));
  // Les deux colonnes devant le tapis commun servent d'élan aux ponts qui l'enjambent.
  grid.approach = new Set(path.flatMap(({ lane }) => [lane - 1, lane - 2]));
  const points = []; // cases traversées, dans l'ordre
  const go = (x, y) => {
    const last = points.at(-1);
    if (!last) return points.push({ x, y });
    while (points.at(-1).x !== x || points.at(-1).y !== y) {
      const { x: fromX, y: fromY } = points.at(-1);
      points.push(fromX === x ? { x, y: fromY + Math.sign(y - fromY) } : { x: fromX + Math.sign(x - fromX), y: fromY });
    }
  };
  path.forEach(({ down, lane, stops }, index) => {
    const forward = down ? 1 : -1;
    const edge = down ? 0 : size - 1;
    if (!index) go(lane, edge);
    for (const stop of stops) {
      go(lane, stop.y - forward);
      go(stop.x, stop.y - forward);
      go(stop.x, stop.y);
      points.at(-1).machine = stop.machine;
      go(lane, stop.y);
    }
    const next = path[index + 1];
    if (!next) return;
    go(lane, size - 1 - edge);
    go(next.lane, size - 1 - edge);
  });

  for (const machine of bus.riders)
    if (!bus.arrivals.get(machine))
      reserved.forEach((hold, cell) => hold?.machine === machine && (reserved[cell] = null));
  const dirOf = (from, to) => STEP.findIndex(([dx, dy]) => from.x + dx === to.x && from.y + dy === to.y);
  const tail = points.pop();
  for (let index = 0; index < points.length; index++) {
    const { x, y, machine } = points[index];
    const cell = y * size + x;
    if (x < 0 || y < 0 || x >= size || y >= size || ground[cell] || reserved[cell]?.net) return false;
    const ins = index ? [dirOf(points[index - 1], points[index])] : [];
    const facing = machine ? ins[0] : dirOf(points[index], points[index + 1] || tail);
    ground[cell] = { net: bus.belt, type: machine ? "splitter" : "belt", facing, ins, order: index, machine };
    if (machine) grid.stops.set(machine, index);
  }
  for (const { lane, trees } of path) {
    let column = lane - 2; // la case d'avant le tapis commun sert de rampe
    for (const tree of trees) {
      if (!layTree(grid, tree, column - tree.depth + 1, lane)) return false;
      column -= tree.depth;
    }
  }
  const lift = { lift: { kind: "output", item: null, bonus: true } };
  const end = search(grid, bus.belt, [{ cell: tail.y * size + tail.x, dir: dirOf(points.at(-1), tail) }], { pending: new Set([lift]) });
  if (!end) return false;
  lay(grid, bus.belt, end, new Set());
  markExits(grid, bus.belt);
  return true;
}

/** Objets par minute qui sortent de la machine d'une liaison, à pleine vitesse. */
const getMachineFlow = ({ sources: [{ machine: { block } }] }) => (60 / block.seconds) * block.output;

/** Rang du tapis commun après lequel plus aucune machine ne prend l'objet, ou Infinity. */
function getBusExit(grid, net) {
  const isUsable = grid.stops && net.sources[0]?.machine && !grid.riding.has(net) && grid.busFlow + getMachineFlow(net) <= grid.maxFlow;
  return isUsable ? Math.max(-1, ...net.sinks.map(({ machine }) => grid.stops.get(machine) ?? -1)) : Infinity;
}

/** Destinations d'une liaison : l'entrée d'un arbre remplace les machines qu'il relie déjà. */
function getTreeSinks(grid, net) {
  const trees = grid.trees.get(net.id) || [];
  const done = new Set(trees.flatMap((tree) => tree.clients));
  return [...trees.map((tree) => ({ tree: tree.cell })), ...net.sinks.filter((sink) => !done.has(sink.machine))];
}

/**
 * Partage un objet à parts égales entre les machines d'une colonne : chaque aiguillage coupe le
 * groupe en deux, puis un pont enjambe le tapis commun. left : première colonne de l'arbre ;
 * lane : colonne du tapis commun. Renvoie false si la place manque.
 */
function layTree(grid, { id, clients }, left, lane) {
  const { size, ground, deck, reserved, spots } = grid;
  const net = grid.model.nets.find((entry) => entry.id === id);
  const at = (x, y) => y * size + x;
  const leaves = [];
  for (const machine of clients) {
    const { x, y } = spots[machine.id];
    const rows = Array.from({ length: machine.slots }, (_, index) => y + index)
      .filter((row) => !ground[at(x - 1, row)] && (!ground[at(lane, row)] || canCross(grid, net, at(lane, row))));
    if (!rows.length) return false;
    leaves.push({ x, row: rows[Math.floor((rows.length - 1) / 2)] });
  }
  leaves.sort((a, b) => a.row - b.row);

  const put = (x, y, facing, dir, type = "belt", landing = false) => {
    if (x < 0 || y < 0 || y >= size) return false;
    const cell = at(x, y);
    const hold = reserved[cell];
    if (ground[cell] || deck[cell] || (hold?.net && hold.net !== net)) return false;
    ground[cell] = { net, type, facing, ins: [dir], landing, fixed: true };
    return true;
  };
  const reach = ({ x, row }, from) => {
    const isCrossed = Boolean(ground[at(lane, row)]);
    for (let column = from; column < x; column++) {
      if (isCrossed && (column === lane - 1 || column === lane)) {
        if (deck[at(column, row)] || (column === lane - 1 && ground[at(column, row)])) return false;
        deck[at(column, row)] = { net, type: "belt", facing: EAST, ins: [EAST], fixed: true };
      } else if (!put(column, row, EAST, EAST, "belt", isCrossed && column === lane + 1)) return false;
    }
    return true;
  };
  const split = (list, column) => {
    const half = Math.ceil(list.length / 2);
    const parts = [list.slice(0, half), list.slice(half)];
    const middle = (part) => (part.length === 1 ? part[0].row : getMiddle(part));
    const row = getMiddle(list);
    if (!put(column, row, EAST, EAST, "splitter")) return null;
    for (const [index, part] of parts.entries()) {
      const dir = index ? 2 : 0;
      const goal = middle(part);
      for (let y = row + STEP[dir][1]; y !== goal; y += STEP[dir][1]) if (!put(column, y, dir, dir)) return null;
      if (!put(column, goal, EAST, dir)) return null;
      const isDone = part.length === 1 ? reach(part[0], column + 1) : split(part, column + 1) !== null;
      if (!isDone) return null;
    }
    return at(column, row);
  };
  const cell = split(leaves, left);
  if (cell === null) return false;
  // L'entrée est posée d'avance : elle reste accessible, et les autres tapis l'enjambent.
  if (!put((cell % size) - 1, Math.floor(cell / size), EAST, EAST)) return false;
  ground[cell - 1].ins = [];
  const trees = grid.trees.get(id) || [];
  grid.trees.set(id, [...trees, { cell: cell - 1, clients }]);
  return true;
}

/** Ligne de l'aiguillage d'un groupe : entre ses deux moitiés. */
function getMiddle(list) {
  const half = Math.ceil(list.length / 2);
  return Math.floor((list[half - 1].row + list[half].row) / 2);
}
