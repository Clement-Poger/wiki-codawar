// Moteur du Générateur de fonderie : besoins, machines et temps. Aucun accès à la page.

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
    belts: factory.belts.map(({ level, per_minute }) => ({ level, perMinute: per_minute })),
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

const getOwned = (foundry, machine) => foundry?.machines?.[machine]?.count || 0;

/** Durée d'une fabrication : comme le jeu, le Graissage arrondit chaque cycle au pas entier. */
function getSeconds(way, foundry, rules) {
  const speed = 100 + (foundry?.speedLevel || 0) * rules.speedPercent;
  const steps = Math.max(1, Math.round(((way.steps / way.cycles) * 100) / speed));
  return steps * way.cycles * rules.stepSeconds;
}

/**
 * Calcule la chaîne de production.
 * targets : [{ item, amount }] en objets entiers ;
 * period : durée en secondes d'un débit (60 ou 3600), ou null pour une quantité unique ;
 * choices : { "alloy-*": "alloy-power" } ; wayChoices : { "alloy-power": "wild-patch" } ;
 * supplied : objets déjà en stock, non fabriqués ;
 * foundry : fonderie du joueur (voir player-data.js), ou null ; rules : voir createRules ;
 * limits : goulottes, monte-charges et niveau de convoyeur permis.
 */
export function createPlan({
  book,
  rules,
  targets,
  period = null,
  choices = {},
  wayChoices = {},
  supplied = new Set(),
  foundry = null,
  limits = { chutes: rules.chutes, lifts: rules.lifts, beltLevel: rules.belts[0].level },
}) {
  const isTarget = new Set(targets.map((target) => target.item));
  const recipeOf = (item) => {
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
      // Une ressource sort du stock par une ou plusieurs goulottes.
      const machines = period
        ? Math.max(1, ceil((amount * 60) / period / rules.chutePerMinute))
        : 1;
      nodes.push({ item, amount, kind: "raw", craftable: book.has(item), machines });
      continue;
    }
    const seconds = getSeconds(recipe, foundry, rules);
    const bonus = 1 + ((foundry?.yieldLevel || 0) * rules.yieldPercent) / 100;
    const output = recipe.output * (recipe.yieldOnByproduct ? 1 : bonus);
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
    const owned = getOwned(foundry, machine);
    const needed = group.reduce((sum, node) => sum + node.machines, 0);
    machines.push({
      machine,
      needed,
      owned,
      missing: period ? Math.max(0, needed - owned) : owned ? 0 : 1,
      workSeconds: group.reduce((sum, node) => sum + node.workSeconds, 0),
    });
  }
  const raws = nodes.filter((node) => node.kind === "raw");
  const outputs = targets.length + crafted.filter((node) => node.byproduct).length;
  const createPort = (kind, needed, limit) => ({
    kind,
    needed,
    limit,
    // En quantité unique, on peut régler une goulotte puis la suivante.
    missing: period ? Math.max(0, needed - limit) : 0,
  });
  return {
    nodes,
    edges,
    targets,
    machines,
    raws,
    ports: [
      createPort("input", raws.reduce((sum, node) => sum + node.machines, 0), limits.chutes),
      createPort("output", outputs, limits.lifts),
    ],
    belt: period ? getBelt(nodes, period, limits.beltLevel, rules) : null,
    minSeconds: period ? null : getMinSeconds(crafted, machines),
  };
}

/** Tapis le plus chargé du plan, et niveau de convoyeur qu'il demande (null si aucun ne suffit). */
function getBelt(nodes, period, owned, rules) {
  const perMinute = Math.max(
    ...nodes.map((node) => {
      const arriving = (node.ingredients || []).reduce((sum, entry) => sum + entry.amount, 0);
      const leaving = (node.produced ?? node.amount) + (node.byproduct?.amount || 0);
      return (Math.max(arriving, leaving) * 60) / period;
    }),
  );
  const fits = (belt) => perMinute <= belt.perMinute + EPSILON;
  return {
    perMinute,
    neededLevel: rules.belts.find(fits)?.level ?? null,
    owned,
    fits: fits(rules.belts.find((belt) => belt.level === owned)),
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
  const fits = (amount) => {
    const plan = createPlan({ ...options, targets: [{ ...targets[0], amount }] });
    return plan.belt.fits && [...plan.machines, ...plan.ports].every((entry) => entry.missing === 0);
  };
  let low = 0;
  let high = limit;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (fits(middle)) low = middle;
    else high = middle - 1;
  }
  return low;
}
