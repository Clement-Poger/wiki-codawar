// Moteur du Générateur de fonderie : besoins, machines et temps. Aucun accès à la page.

const EPSILON = 1e-9;
const ceil = (value) => Math.ceil(value - EPSILON);

/** Recettes indexées par objet produit, depuis « machines » de foundry-stats.json. */
export function createRecipeBook(machines) {
  const book = new Map();
  for (const [machine, recipes] of Object.entries(machines))
    for (const recipe of Object.values(recipes))
      book.set(recipe.result.item, {
        item: recipe.result.item,
        machine,
        output: recipe.result.quantity,
        seconds: recipe.time_seconds,
        ingredients: recipe.ingredients,
      });
  return book;
}

/** Ingrédients au choix (« alloy-* », « shards-* »…) et leurs options. */
export function getChoiceFamilies(book) {
  const families = new Map();
  for (const { ingredients } of book.values())
    for (const { item, options } of ingredients)
      if (options) families.set(item, options);
  return families;
}

/** Bonus réels d'une machine selon la fonderie du joueur. */
function getMachineBonus(foundry, machine) {
  const own = foundry?.machines?.[machine];
  return {
    speed: 1 + ((foundry?.speedPct || 0) + (own?.speedPct || 0)) / 100,
    yield: 1 + (foundry?.yieldPct || 0) / 100,
    owned: own?.count || 0,
  };
}

/**
 * Calcule la chaîne de production.
 * targets : [{ item, amount }] en objets entiers ;
 * period : durée en secondes d'un débit (60 ou 3600), ou null pour une quantité unique ;
 * choices : { "alloy-*": "alloy-power" } ; supplied : objets déjà en stock, non fabriqués ;
 * foundry : fonderie du joueur (voir player-data.js), ou null.
 */
export function createPlan({
  book,
  targets,
  period = null,
  choices = {},
  supplied = new Set(),
  foundry = null,
}) {
  const isTarget = new Set(targets.map((target) => target.item));
  const recipeOf = (item) =>
    supplied.has(item) && !isTarget.has(item) ? null : book.get(item) || null;
  const ingredientsOf = (recipe) =>
    recipe.ingredients.map(({ item, quantity, options }) => ({
      item: options
        ? options.includes(choices[item])
          ? choices[item]
          : options[0]
        : item,
      quantity,
      family: options ? item : null,
    }));

  // Ordre : un objet vient toujours après tous ceux qui le consomment.
  const order = [];
  const visited = new Set();
  const visit = (item) => {
    if (visited.has(item)) return;
    visited.add(item);
    const recipe = recipeOf(item);
    if (recipe) ingredientsOf(recipe).forEach((entry) => visit(entry.item));
    order.unshift(item);
  };
  targets.forEach((target) => visit(target.item));

  const demand = new Map();
  const need = (item, amount) =>
    demand.set(item, (demand.get(item) || 0) + amount);
  targets.forEach((target) => need(target.item, target.amount));

  const nodes = [];
  const edges = [];
  for (const item of order) {
    const amount = demand.get(item);
    const recipe = recipeOf(item);
    if (!recipe) {
      nodes.push({ item, amount, kind: "raw", craftable: book.has(item) });
      continue;
    }
    const bonus = getMachineBonus(foundry, recipe.machine);
    const seconds = recipe.seconds / bonus.speed;
    const output = recipe.output * bonus.yield;
    // Un débit est une moyenne ; une quantité unique demande des fabrications entières.
    const crafts = period ? amount / output : ceil(amount / output);
    const produced = crafts * output;
    const exactMachines = period ? (crafts * seconds) / period : 1;
    const machines = period ? Math.max(1, ceil(exactMachines)) : 1;
    const ingredients = ingredientsOf(recipe).map((entry) => ({
      ...entry,
      amount: entry.quantity * crafts,
    }));
    for (const entry of ingredients) {
      need(entry.item, entry.amount);
      edges.push({ from: entry.item, to: item, amount: entry.amount });
    }
    nodes.push({
      item,
      amount,
      kind: "craft",
      machine: recipe.machine,
      ingredients,
      crafts,
      seconds,
      output,
      produced,
      surplus: produced - amount > 1e-6 ? produced - amount : 0,
      exactMachines,
      machines,
      load: exactMachines / machines,
      workSeconds: crafts * seconds,
    });
  }

  const crafted = nodes.filter((node) => node.kind === "craft");
  const machines = [];
  for (const machine of new Set(crafted.map((node) => node.machine))) {
    const group = crafted.filter((node) => node.machine === machine);
    const { owned } = getMachineBonus(foundry, machine);
    const needed = group.reduce((sum, node) => sum + node.machines, 0);
    machines.push({
      machine,
      needed,
      owned,
      missing: period ? Math.max(0, needed - owned) : owned ? 0 : 1,
      workSeconds: group.reduce((sum, node) => sum + node.workSeconds, 0),
    });
  }
  return {
    nodes,
    edges,
    targets,
    machines,
    raws: nodes.filter((node) => node.kind === "raw"),
    minSeconds: period ? null : getMinSeconds(crafted, machines),
  };
}

/**
 * Durée minimale d'une quantité unique, avec les machines possédées (une au moins) :
 * soit le type de machine le plus chargé, soit la plus longue suite d'étapes.
 */
function getMinSeconds(crafted, machines) {
  const available = new Map(
    machines.map(({ machine, owned }) => [machine, Math.max(1, owned)]),
  );
  const busiest = Math.max(
    0,
    ...machines.map(
      ({ machine, workSeconds }) => workSeconds / available.get(machine),
    ),
  );
  const byItem = new Map(crafted.map((node) => [node.item, node]));
  // Temps avant d'obtenir `quantity` exemplaires en partant de zéro.
  const readyAfter = (item, quantity) => {
    const node = byItem.get(item);
    if (!node) return 0;
    const crafts = ceil(quantity / node.output);
    const rounds = Math.ceil(crafts / available.get(node.machine));
    const wait = Math.max(
      0,
      ...node.ingredients.map((entry) => readyAfter(entry.item, entry.quantity)),
    );
    return wait + rounds * node.seconds;
  };
  return Math.max(busiest, ...crafted.map((node) => readyAfter(node.item, 1)));
}

/** La fonderie est renseignée dès qu'une machine est déclarée. */
export const hasFoundry = (foundry) =>
  Object.values(foundry?.machines || {}).some((machine) => machine.count > 0);

/** Plus grande quantité entière d'un seul objet que la fonderie du joueur peut tenir. */
export function getMaxAmount(options, limit = 99999) {
  const { targets, foundry, period } = options;
  if (!period || targets.length !== 1 || !hasFoundry(foundry)) return null;
  const fits = (amount) =>
    createPlan({
      ...options,
      targets: [{ ...targets[0], amount }],
    }).machines.every((machine) => machine.missing === 0);
  let low = 0;
  let high = limit;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (fits(middle)) low = middle;
    else high = middle - 1;
  }
  return low;
}
