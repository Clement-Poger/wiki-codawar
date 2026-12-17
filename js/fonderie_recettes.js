const DEFAULT_FOUNDRY_DATA_URL = "../data/foundry-stats.json";
const nameCollator = new Intl.Collator("fr", { sensitivity: "base" });
const numberFormatter = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 3,
});

const MACHINE_LABELS = {
  "Compilo-Fourneau": "Compilo-Fourneau",
  Alambic: "Alambic",
  "Banc de Test": "Banc de Test",
  Presse: "Presse",
  Etabli: "Établi",
};

const VARIANT_LABELS = {
  power: "Puissance",
  cadence: "Cadence",
  range: "Portée",
  critical: "Critique",
  control: "Contrôle",
  area: "Zone",
};

const BOSS_LABELS = {
  "legacy-code": "Legacy Code",
  "spaghetti-code": "Spaghetti Code",
  "blue-screen": "Blue Screen",
  "zero-day": "Zero-Day",
  "backlog-queen": "Backlog Queen",
  "end-of-life": "End of Life",
};

const TEMPLATE_LABELS = {
  ricochet: "Ricochet",
  overcharge: "Surcharge",
  burn: "Brûlure",
  echo: "Écho",
  momentum: "Élan",
  freeze: "Gel",
  fracture: "Fracture",
  plunder: "Pillage",
};

const ITEM_LABELS = {
  scrap: "Ferraille",
  ingot: "Lingot",
  "affinity-debris": "Débris d’affinité",
  "core-dump": "Core Dump",
  report: "Rapport",
  flux: "Flux",
  rivet: "Rivet",
  "master-rivet": "Maître-Rivet",
  patch: "Patch",
  script: "Script",
  library: "Bibliothèque",
  microservice: "Microservice",
  "release-candidate": "Release Candidate",
  "alloy-*": "Alliage (au choix)",
  "refined-alloy-*": "Alliage raffiné (au choix)",
  "shards-*": "Éclats de boss (au choix)",
};

function formatSlug(slug) {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatMachineName(machine) {
  return MACHINE_LABELS[machine] || machine;
}

function formatItemLabel(itemId, variant = null) {
  if (itemId === "affinity-debris" && variant) {
    const variantLabel = VARIANT_LABELS[variant] || formatSlug(variant);
    return `Débris d’affinité (${variantLabel})`;
  }
  if (ITEM_LABELS[itemId]) {
    return ITEM_LABELS[itemId];
  }
  if (itemId.startsWith("refined-alloy-")) {
    const key = itemId.slice("refined-alloy-".length);
    return `Alliage raffiné (${VARIANT_LABELS[key] || formatSlug(key)})`;
  }
  if (itemId.startsWith("alloy-")) {
    const key = itemId.slice("alloy-".length);
    return `Alliage (${VARIANT_LABELS[key] || formatSlug(key)})`;
  }
  if (itemId.startsWith("shards-")) {
    const key = itemId.slice("shards-".length);
    return `Éclats — ${BOSS_LABELS[key] || formatSlug(key)}`;
  }
  if (itemId.startsWith("core-")) {
    const key = itemId.slice("core-".length);
    return `Cœur — ${BOSS_LABELS[key] || formatSlug(key)}`;
  }
  if (itemId.startsWith("template-")) {
    const key = itemId.slice("template-".length);
    return `Modèle — ${TEMPLATE_LABELS[key] || formatSlug(key)}`;
  }
  return formatSlug(itemId);
}

function formatDuration(seconds) {
  return `${numberFormatter.format(seconds)} s`;
}

function applyFoundryPalette(palette) {
  if (!palette || typeof palette !== "object") {
    return;
  }
  const root = document.documentElement;
  for (const [token, entry] of Object.entries(palette)) {
    if (entry && typeof entry.hex === "string") {
      const cssVar = `--foundry-${token.replace(/_/g, "-")}`;
      root.style.setProperty(cssVar, entry.hex);
    }
  }
}

async function loadFoundryData(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Erreur HTTP ${response.status} lors du chargement de ${url}`,
    );
  }
  return response.json();
}

function normalizeRecipes(data) {
  const recipes = [];
  const machines = data.machines || {};
  const machineNames = Object.keys(machines);

  machineNames.forEach((machineKey, machineIndex) => {
    const machineRecipes = machines[machineKey] || {};
    Object.entries(machineRecipes).forEach(
      ([recipeId, recipe], recipeIndex) => {
        const resultItem = recipe.result?.item || recipeId;
        const resultQuantity = recipe.result?.quantity ?? 1;
        const ingredients = Array.isArray(recipe.ingredients)
          ? recipe.ingredients
          : [];
        const ingredientCount = ingredients.reduce(
          (total, ingredient) => total + (ingredient.quantity || 0),
          0,
        );

        recipes.push({
          id: recipeId,
          name: formatItemLabel(resultItem),
          machineKey,
          machineLabel: formatMachineName(machineKey),
          machineIndex,
          recipeIndex,
          ingredients,
          ingredientCount,
          result: {
            item: resultItem,
            quantity: resultQuantity,
          },
          timeSeconds: recipe.time_seconds ?? 0,
        });
      },
    );
  });

  return recipes;
}

function buildSearchText(recipe) {
  const ingredientTokens = recipe.ingredients.flatMap((ingredient) => {
    const tokens = [
      ingredient.item,
      ingredient.variant || "",
      formatItemLabel(ingredient.item, ingredient.variant),
    ];
    if (Array.isArray(ingredient.options)) {
      ingredient.options.forEach((option) => {
        tokens.push(option, formatItemLabel(option));
      });
    }
    return tokens;
  });

  return [
    recipe.id,
    recipe.name,
    recipe.result.item,
    recipe.machineKey,
    recipe.machineLabel,
    formatDuration(recipe.timeSeconds),
    ...ingredientTokens,
  ]
    .join(" ")
    .toLocaleLowerCase("fr");
}

function createRecipeCard(recipe, { craftableSet, recipeIds, onSelectItem }) {
  const card = document.createElement("article");
  card.className = "recipe-card";
  card.dataset.machine = recipe.machineKey;

  const header = document.createElement("header");
  header.className = "recipe-card-header";

  const titleWrap = document.createElement("div");
  const eyebrow = document.createElement("p");
  eyebrow.className = "recipe-card-machine";
  eyebrow.textContent = recipe.machineLabel;

  const title = document.createElement("h4");
  title.className = "recipe-card-title";
  title.textContent = recipe.name;

  titleWrap.append(eyebrow, title);

  const outputBadge = document.createElement("span");
  outputBadge.className = "recipe-card-output";
  outputBadge.textContent = `×${recipe.result.quantity}`;
  outputBadge.title = `Quantité produite : ${recipe.result.quantity}`;

  header.append(titleWrap, outputBadge);

  const stats = document.createElement("dl");
  stats.className = "recipe-card-stats";

  const statItems = [["Temps", formatDuration(recipe.timeSeconds)]];

  for (const [label, value] of statItems) {
    const item = document.createElement("div");
    item.className = "recipe-stat";
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = value;
    item.append(dt, dd);
    stats.append(item);
  }

  const ingredientsSection = document.createElement("div");
  ingredientsSection.className = "recipe-ingredients";

  const ingredientsTitle = document.createElement("p");
  ingredientsTitle.className = "recipe-ingredients-title";
  ingredientsTitle.textContent = "Ingrédients";
  ingredientsSection.append(ingredientsTitle);

  if (recipe.ingredients.length === 0) {
    const emptyIngredient = document.createElement("p");
    emptyIngredient.className = "recipe-ingredients-none";
    emptyIngredient.textContent = "Aucun ingrédient (production autonome)";
    ingredientsSection.append(emptyIngredient);
  } else {
    const list = document.createElement("ul");
    list.className = "recipe-ingredients-list";

    for (const ingredient of recipe.ingredients) {
      const li = document.createElement("li");
      li.className = "recipe-ingredient-item";

      const row = document.createElement("div");
      row.className = "recipe-ingredient-row";

      const qty = document.createElement("span");
      qty.className = "recipe-ingredient-qty";
      qty.textContent = `${ingredient.quantity}×`;

      const labelText = formatItemLabel(ingredient.item, ingredient.variant);
      const isCraftable =
        recipeIds.has(ingredient.item) || craftableSet.has(ingredient.item);

      if (recipeIds.has(ingredient.item)) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "recipe-ingredient-link";
        button.textContent = labelText;
        button.title = `Filtrer sur la recette : ${labelText}`;
        button.addEventListener("click", () => onSelectItem(labelText));
        row.append(qty, button);
      } else {
        const nameSpan = document.createElement("span");
        nameSpan.className = "recipe-ingredient-name";
        nameSpan.textContent = labelText;
        row.append(qty, nameSpan);
      }

      if (isCraftable) {
        const tag = document.createElement("span");
        tag.className = "recipe-craftable-tag";
        tag.textContent = "Craft";
        row.append(tag);
      }

      li.append(row);

      if (Array.isArray(ingredient.options) && ingredient.options.length > 0) {
        const details = document.createElement("details");
        details.className = "recipe-options";

        const summary = document.createElement("summary");
        summary.textContent = `Voir les ${ingredient.options.length} variantes acceptées`;

        const optionsList = document.createElement("ul");
        optionsList.className = "recipe-options-list";

        for (const optionId of ingredient.options) {
          const optionItem = document.createElement("li");
          const optionLabel = formatItemLabel(optionId);
          if (recipeIds.has(optionId)) {
            const optionButton = document.createElement("button");
            optionButton.type = "button";
            optionButton.className = "recipe-option-link";
            optionButton.textContent = optionLabel;
            optionButton.addEventListener("click", () =>
              onSelectItem(optionLabel),
            );
            optionItem.append(optionButton);
          } else {
            optionItem.textContent = optionLabel;
          }
          optionsList.append(optionItem);
        }

        details.append(summary, optionsList);
        li.append(details);
      }

      list.append(li);
    }

    ingredientsSection.append(list);
  }

  card.append(header, stats, ingredientsSection);
  return card;
}

async function renderRecipeCatalog() {
  const recipeList = document.querySelector("[data-recipe-list]");
  const emptyMessage = document.querySelector("[data-recipe-empty]");
  const search = document.querySelector("[data-recipe-search]");
  const sort = document.querySelector("[data-recipe-sort]");
  const separationToggle = document.querySelector("[data-recipe-separation]");
  const metaNote = document.querySelector("[data-recipe-meta]");

  if (!recipeList || !emptyMessage || !search || !sort || !separationToggle) {
    throw new Error("La page des recettes de la Fonderie est incomplète.");
  }

  const dataUrl = recipeList.dataset.recipeSource || DEFAULT_FOUNDRY_DATA_URL;
  const data = await loadFoundryData(dataUrl);
  applyFoundryPalette(data.palette);

  if (metaNote && data.meta?.note) {
    metaNote.textContent = data.meta.note;
    metaNote.hidden = false;
  }

  const recipes = normalizeRecipes(data);
  const craftableSet = new Set(
    Array.isArray(data.craftable_items) ? data.craftable_items : [],
  );
  const recipeIds = new Set(recipes.map((recipe) => recipe.result.item));
  const searchIndex = new Map(
    recipes.map((recipe) => [recipe, buildSearchText(recipe)]),
  );

  const onSelectItem = (queryText) => {
    search.value = queryText;
    search.focus();
    render();
  };

  const render = () => {
    const query = search.value.trim().toLocaleLowerCase("fr");
    const [sortBy, direction] = sort.value.split("-");
    const multiplier = direction === "desc" ? -1 : 1;

    const visibleRecipes = recipes.filter((recipe) =>
      searchIndex.get(recipe).includes(query),
    );

    const compareRecipes = (first, second) => {
      let comparison = 0;
      if (sortBy === "machine") {
        comparison =
          first.machineIndex - second.machineIndex ||
          first.recipeIndex - second.recipeIndex;
      } else if (sortBy === "name") {
        comparison = nameCollator.compare(first.name, second.name);
      } else if (sortBy === "time") {
        comparison = first.timeSeconds - second.timeSeconds;
      } else if (sortBy === "ingredients") {
        comparison = first.ingredientCount - second.ingredientCount;
      }

      return comparison === 0
        ? nameCollator.compare(first.name, second.name)
        : comparison * multiplier;
    };

    const cardContext = { craftableSet, recipeIds, onSelectItem };
    let content;

    if (separationToggle.checked) {
      const machines = [...new Set(recipes.map((recipe) => recipe.machineKey))];
      content = machines
        .map((machineKey) => {
          const machineRecipes = visibleRecipes
            .filter((recipe) => recipe.machineKey === machineKey)
            .sort(compareRecipes);

          if (machineRecipes.length === 0) {
            return null;
          }

          const category = document.createElement("section");
          category.className = "bug-category recipe-category";

          const heading = document.createElement("h3");
          heading.className = "bug-category-title recipe-category-title";
          heading.textContent = `${formatMachineName(machineKey)} (${machineRecipes.length})`;

          const grid = document.createElement("div");
          grid.className = "tower-grid grid-auto";
          grid.append(
            ...machineRecipes.map((recipe) =>
              createRecipeCard(recipe, cardContext),
            ),
          );

          category.append(heading, grid);
          return category;
        })
        .filter(Boolean);

      recipeList.classList.add("bug-categories");
    } else {
      const grid = document.createElement("div");
      grid.className = "tower-grid grid-auto";
      grid.append(
        ...visibleRecipes
          .sort(compareRecipes)
          .map((recipe) => createRecipeCard(recipe, cardContext)),
      );
      content = [grid];
      recipeList.classList.remove("bug-categories");
    }

    recipeList.replaceChildren(...content);
    emptyMessage.hidden = visibleRecipes.length > 0;
  };

  search.addEventListener("input", render);
  sort.addEventListener("change", render);
  separationToggle.addEventListener("change", render);
  render();
}

renderRecipeCatalog().catch((error) => {
  console.error(error);
  const emptyMessage = document.querySelector("[data-recipe-empty]");
  if (emptyMessage) {
    emptyMessage.textContent =
      "Impossible de charger les données des recettes.";
    emptyMessage.hidden = false;
  }
});
