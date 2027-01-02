// Moteur du Générateur de fonderie : besoins et machines, par minute. Aucun accès à la page.

const EPSILON = 1e-9;
const ceil = (value) => Math.ceil(value - EPSILON);

/**
 * Recettes indexées par objet produit, depuis « machines » de foundry-stats.json.
 * ways : les façons de fabriquer l'objet, la première étant celle par défaut.
 */
export function createRecipeBook(machines) {
  const book = new Map();
  for (const [machine, recipes] of Object.entries(machines))
    for (const recipe of Object.values(recipes))
      book.set(recipe.result.item, {
        item: recipe.result.item,
        machine,
        output: recipe.result.quantity,
        yieldOnByproduct: Boolean(recipe.yield_on_byproduct),
        ways: [recipe, ...(recipe.variants || [])].map((way) => ({
          ingredients: way.ingredients,
          steps: way.steps,
          cycles: way.cycles || 1,
          byproduct: way.byproduct || null,
        })),
      });
  return book;
}

/** Objet qui identifie une façon de fabriquer (le débris utilisé). */
export const getWayKey = (way) => way.ingredients[0].item;

/** Règles chiffrées du jeu, lues dans foundry-stats.json. */
export function createRules({ meta, factory }) {
  const upgrade = (key) => factory.upgrades.find((field) => field.key === key);
  return {
    stepSeconds: meta.step_duration_seconds,
    speedPercent: upgrade("speedLevel").percent_per_level,
    yieldPercent: upgrade("yieldLevel").percent_per_level,
    chutes: upgrade("chutes").base,
    lifts: upgrade("lifts").base,
    chutePerMinute: factory.chute_per_minute,
    // Machine → amélioration qui la débloque. Les autres sont disponibles dès le départ.
    unlocks: new Map(factory.upgrades.filter((field) => field.machine).map((field) => [field.machine, field.key])),
  };
}

/** Ingrédients au choix (« alloy-* », « shards-* »…) et leurs options. */
export function getChoiceFamilies(book) {
  const families = new Map();
  for (const { ways } of book.values())
    for (const { ingredients } of ways)
      for (const { item, options } of ingredients)
        if (options) families.set(item, options);
  return families;
}

/** Durée d'une fabrication : comme le jeu, le Graissage arrondit chaque cycle au pas entier. */
function getSeconds(way, foundry, rules) {
  const speed = 100 + (foundry?.speedLevel || 0) * rules.speedPercent;
  const steps = Math.max(1, Math.round(((way.steps / way.cycles) * 100) / speed));
  return steps * way.cycles * rules.stepSeconds;
}

/**
 * Calcule la chaîne de production.
 * targets : [{ item, amount }] en objets par minute ;
 * choices : { "alloy-*": "alloy-power" } ; wayChoices : { "alloy-power": "wild-patch" } ;
 * supplied : objets déjà en stock, non fabriqués ;
 * free : peu importe le débit, une seule machine par objet, partagée entre tous ses usages ;
 * foundry : fonderie du joueur (voir player-data.js), ou null ; rules : voir createRules ;
 * limits : goulottes, monte-charges et machines débloquées (0 ou 1).
 */
export function createPlan({
  book,
  rules,
  targets,
  choices = {},
  wayChoices = {},
  supplied = new Set(),
  free = false,
  foundry = null,
  limits = { chutes: rules.chutes, lifts: rules.lifts },
}) {
  const isTarget = new Set(targets.map((target) => target.item));
  // Objet → objet dont la fabrication le donne en plus : inutile de lui dédier une machine.
  const madeWith = new Map();
  const recipeOf = (item) => {
    if (madeWith.has(item)) return { ways: [], ingredients: [{ item: madeWith.get(item), quantity: 1 }] };
    const recipe = supplied.has(item) && !isTarget.has(item) ? null : book.get(item);
    if (!recipe) return null;
    const way = recipe.ways.find((entry) => getWayKey(entry) === wayChoices[item]);
    return { ...recipe, ...(way || recipe.ways[0]) };
  };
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
  let order = [];
  let visited = new Set();
  const visit = (item) => {
    if (visited.has(item)) return;
    visited.add(item);
    const recipe = recipeOf(item);
    if (recipe) ingredientsOf(recipe).forEach((entry) => visit(entry.item));
    order.unshift(item);
  };
  targets.forEach((target) => visit(target.item));
  if (free) {
    for (const item of order) {
      const byproduct = recipeOf(item)?.byproduct?.item;
      if (byproduct && visited.has(byproduct) && recipeOf(byproduct)) madeWith.set(byproduct, item);
    }
    order = [];
    visited = new Set();
    targets.forEach((target) => visit(target.item));
  }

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
      // Une ressource sort du stock par une ou plusieurs goulottes.
      const machines = free ? 1 : Math.max(1, ceil(amount / rules.chutePerMinute));
      nodes.push({ item, amount, kind: "raw", craftable: book.has(item), machines });
      continue;
    }
    if (madeWith.has(item)) {
      const from = madeWith.get(item);
      need(from, amount);
      edges.push({ from, to: item, amount });
      nodes.push({ item, amount, kind: "shared", from, machines: 0 });
      continue;
    }
    const seconds = getSeconds(recipe, foundry, rules);
    const bonus = 1 + ((foundry?.yieldLevel || 0) * rules.yieldPercent) / 100;
    const output = recipe.output * (recipe.yieldOnByproduct ? 1 : bonus);
    const crafts = amount / output;
    const exactMachines = free ? 1 : (crafts * seconds) / 60;
    const machines = Math.max(1, ceil(exactMachines));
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
      exactMachines,
      machines,
      load: exactMachines / machines,
      wayKey: getWayKey(recipe),
      yieldOnByproduct: recipe.yieldOnByproduct,
      byproduct: recipe.byproduct && {
        item: recipe.byproduct.item,
        amount: crafts * recipe.byproduct.quantity * (recipe.yieldOnByproduct ? bonus : 1),
      },
    });
  }

  const crafted = nodes.filter((node) => node.kind === "craft");
  const machines = [];
  for (const machine of new Set(crafted.map((node) => node.machine))) {
    const group = crafted.filter((node) => node.machine === machine);
    const needed = group.reduce((sum, node) => sum + node.machines, 0);
    machines.push({
      machine,
      needed,
      locked: limits[rules.unlocks.get(machine)] === 0,
    });
  }
  const raws = nodes.filter((node) => node.kind === "raw");
  const outputs = targets.length + crafted.filter((node) => node.byproduct).length;
  const createPort = (kind, needed, limit) => ({
    kind,
    needed,
    limit,
    missing: Math.max(0, needed - limit),
  });
  return {
    nodes,
    edges,
    targets,
    machines,
    raws,
    ports: [
      createPort("input", raws.reduce((sum, node) => sum + node.machines, 0), limits.chutes),
      // Peu importe le débit : plusieurs objets sortent par le même monte-charge.
      createPort("output", free ? Math.min(outputs, limits.lifts) : outputs, limits.lifts),
    ],
  };
}
