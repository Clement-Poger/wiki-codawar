const DEFAULT_FOUNDRY_DATA_URL = "../data/foundry-stats.json";
const nameCollator = new Intl.Collator("fr", { sensitivity: "base" });
const numberFormatter = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 3,
});
const rateFormatter = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 2,
});

const MACHINE_LABELS = {
  Goulotte: "Goulotte",
  "Compilo-Fourneau": "Compilo-Fourneau",
  Alambic: "Alambic",
  "Banc de Test": "Banc de Test",
  Presse: "Presse",
  Etabli: "Établi",
};

const MACHINE_DESCRIPTIONS = {
  Goulotte: "Production autonome de ferraille sans ingrédient requis.",
  "Compilo-Fourneau": "Fusionne la ferraille en lingots pour les assemblages.",
  Alambic: "Transforme les débris d’affinité en alliages spécialisés.",
  "Banc de Test": "Analyse les core dumps pour générer des rapports.",
  Presse: "Comprime les cœurs de boss en éclats exploitables.",
  Etabli: "Assemble composants, modules et modèles avancés.",
};

const MACHINE_ACCENTS = {
  Goulotte: "#B8ABA2",
  "Compilo-Fourneau": "#FF5722",
  Alambic: "#FFB300",
  "Banc de Test": "#45D4C8",
  Presse: "#FF6B6B",
  Etabli: "#FFA43C",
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

function formatRatePerMinute(quantity, seconds) {
  if (!seconds || seconds <= 0) {
    return "—";
  }
  return `${rateFormatter.format((60 / seconds) * quantity)} / min`;
}

function formatRecipeCount(count, total = count) {
  if (count !== total) {
    const label = total > 1 ? "recettes" : "recette";
    return `${count} / ${total} ${label}`;
  }
  return count > 1 ? `${count} recettes` : `${count} recette`;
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

function resolveImageUrl(rawPath, basePath = "") {
  if (typeof rawPath !== "string") {
    return "";
  }
  const trimmed = rawPath.trim();
  if (!trimmed) {
    return "";
  }
  if (/^(https?:|data:|\/|\.\.?\/)/i.test(trimmed)) {
    return trimmed;
  }
  const prefix = typeof basePath === "string" ? basePath.trim() : "";
  if (!prefix) {
    return trimmed;
  }
  return prefix.endsWith("/") ? `${prefix}${trimmed}` : `${prefix}/${trimmed}`;
}

function buildImageConfig(data) {
  const images =
    data.images && typeof data.images === "object" ? data.images : {};
  const basePath =
    typeof images.base_path === "string" ? images.base_path.trim() : "";
  const machineImages = {};
  const itemImages = {};

  if (images.machines && typeof images.machines === "object") {
    for (const [machineKey, rawUrl] of Object.entries(images.machines)) {
      const resolved = resolveImageUrl(rawUrl, basePath);
      if (resolved) {
        machineImages[machineKey] = resolved;
      }
    }
  }

  if (images.items && typeof images.items === "object") {
    for (const [itemId, rawUrl] of Object.entries(images.items)) {
      const resolved = resolveImageUrl(rawUrl, basePath);
      if (resolved) {
        itemImages[itemId] = resolved;
      }
    }
  }

  return { basePath, machineImages, itemImages };
}

function getItemImage(itemId, variant, imageConfig) {
  const { itemImages } = imageConfig;
  if (variant) {
    const variantKey = `${itemId}-${variant}`;
    if (itemImages[variantKey]) {
      return itemImages[variantKey];
    }
  }
  return itemImages[itemId] || "";
}

function normalizeRecipes(data) {
  const recipes = [];
  const machines = data.machines || {};
  const machineNames = Object.keys(machines);

  machineNames.forEach((machineKey, machineIndex) => {
    const machineRecipes = machines[machineKey] || {};
    Object.entries(machineRecipes)
      .filter(
        ([key, value]) => key !== "image" && value && typeof value === "object",
      )
      .forEach(([recipeId, recipe], recipeIndex) => {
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
      });
  });

  return recipes;
}

function buildMachineSummaries(data, recipes) {
  const machineKeys = Object.keys(data.machines || {});
  return machineKeys.map((machineKey, index) => {
    const machineRecipes = recipes.filter(
      (recipe) => recipe.machineKey === machineKey,
    );
    return {
      key: machineKey,
      indexLabel: String(index + 1).padStart(2, "0"),
      label: formatMachineName(machineKey),
      description:
        MACHINE_DESCRIPTIONS[machineKey] ||
        "Consultez les fabrications de cette machine.",
      accent: MACHINE_ACCENTS[machineKey] || "#FF5722",
      count: machineRecipes.length,
    };
  });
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

function createImageElement(src, alt, className) {
  const img = document.createElement("img");
  img.src = src;
  img.alt = alt;
  img.className = className;
  img.loading = "lazy";
  img.decoding = "async";
  if (alt === "") {
    img.setAttribute("aria-hidden", "true");
  }
  return img;
}

function createMachineBanner(machine, visibleCount, imageConfig) {
  const banner = document.createElement("header");
  banner.className = "recipe-machine-banner";
  banner.style.setProperty("--lobby-accent", machine.accent);

  const machineImage = imageConfig.machineImages[machine.key];
  if (machineImage) {
    const media = document.createElement("div");
    media.className = "recipe-machine-banner-media";
    media.append(
      createImageElement(
        machineImage,
        machine.label,
        "recipe-machine-banner-icon",
      ),
    );
    banner.append(media);
  }

  const info = document.createElement("div");
  info.className = "recipe-machine-banner-info";

  const eyebrow = document.createElement("p");
  eyebrow.className = "fonderie-lobby-card-eyebrow";
  eyebrow.textContent = formatRecipeCount(visibleCount, machine.count);

  const title = document.createElement("h3");
  title.className = "recipe-machine-banner-title";
  title.textContent = machine.label;

  const description = document.createElement("p");
  description.className = "recipe-machine-banner-description";
  description.textContent = machine.description;

  info.append(eyebrow, title, description);
  banner.append(info);

  return banner;
}

function createSearchBanner(query, count, onResetSearch) {
  const bar = document.createElement("div");
  bar.className = "recipe-search-bar-info";

  const text = document.createElement("p");
  text.className = "recipe-search-summary";
  const resultLabel =
    count > 1 ? `${count} recettes trouvées` : `${count} recette trouvée`;
  text.textContent = `${resultLabel} pour « ${query} »`;

  const resetButton = document.createElement("button");
  resetButton.type = "button";
  resetButton.className = "recipe-back-button";
  resetButton.textContent = "× Effacer la recherche";
  resetButton.addEventListener("click", onResetSearch);

  bar.append(resetButton, text);
  return bar;
}

function createRecipeCard(
  recipe,
  { craftableSet, recipeIds, imageConfig, onSelectItem },
) {
  const card = document.createElement("article");
  card.className = "recipe-card";
  card.dataset.machine = recipe.machineKey;
  card.style.setProperty(
    "--lobby-accent",
    MACHINE_ACCENTS[recipe.machineKey] || "#FF5722",
  );

  const header = document.createElement("header");
  header.className = "recipe-card-header";

  const topRow = document.createElement("div");
  topRow.className = "recipe-card-top";

  const eyebrow = document.createElement("p");
  eyebrow.className = "recipe-card-machine";

  const machineImage = imageConfig.machineImages[recipe.machineKey];
  if (machineImage) {
    eyebrow.append(
      createImageElement(machineImage, "", "recipe-card-machine-icon"),
    );
  }
  eyebrow.append(document.createTextNode(recipe.machineLabel));

  const outputBadge = document.createElement("span");
  outputBadge.className = "recipe-card-output";
  outputBadge.textContent = `×${recipe.result.quantity}`;
  outputBadge.title = `Quantité produite : ${recipe.result.quantity}`;

  topRow.append(eyebrow, outputBadge);

  const identity = document.createElement("div");
  identity.className = "recipe-card-identity";

  const recipeImage = getItemImage(recipe.result.item, null, imageConfig);
  if (recipeImage) {
    const media = document.createElement("div");
    media.className = "recipe-card-image-box";
    media.append(
      createImageElement(recipeImage, recipe.name, "recipe-card-image"),
    );
    identity.append(media);
  }

  const title = document.createElement("h4");
  title.className = "recipe-card-title";
  title.textContent = recipe.name;
  identity.append(title);

  header.append(topRow, identity);

  const stats = document.createElement("dl");
  stats.className = "recipe-card-stats";

  const statItems = [
    ["Temps", formatDuration(recipe.timeSeconds)],
    [
      "Cadence (base)",
      formatRatePerMinute(recipe.result.quantity, recipe.timeSeconds),
    ],
  ];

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
      row.append(qty);

      const ingredientImage = getItemImage(
        ingredient.item,
        ingredient.variant,
        imageConfig,
      );
      if (ingredientImage) {
        row.append(
          createImageElement(ingredientImage, "", "recipe-ingredient-icon"),
        );
      }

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
        row.append(button);
      } else {
        const nameSpan = document.createElement("span");
        nameSpan.className = "recipe-ingredient-name";
        nameSpan.textContent = labelText;
        row.append(nameSpan);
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
          const optionImage = getItemImage(optionId, null, imageConfig);
          if (optionImage) {
            optionItem.append(
              createImageElement(optionImage, "", "recipe-option-icon"),
            );
          }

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
            const optionSpan = document.createElement("span");
            optionSpan.textContent = optionLabel;
            optionItem.append(optionSpan);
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

  const imageConfig = buildImageConfig(data);
  const recipes = normalizeRecipes(data);
  const machineSummaries = buildMachineSummaries(data, recipes);
  const craftableSet = new Set(
    Array.isArray(data.craftable_items) ? data.craftable_items : [],
  );
  const recipeIds = new Set(recipes.map((recipe) => recipe.result.item));
  const searchIndex = new Map(
    recipes.map((recipe) => [recipe, buildSearchText(recipe)]),
  );

  const compareRecipes = (first, second) => {
    const [sortBy, direction] = sort.value.split("-");
    const multiplier = direction === "desc" ? -1 : 1;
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

  const onSelectItem = (queryText) => {
    search.value = queryText;
    search.focus();
    render();
  };

  const onResetSearch = () => {
    search.value = "";
    search.focus();
    render();
  };

  const render = () => {
    const rawQuery = search.value.trim();
    const query = rawQuery.toLocaleLowerCase("fr");
    const visibleRecipes =
      query.length > 0
        ? recipes.filter((recipe) => searchIndex.get(recipe).includes(query))
        : recipes;

    const cardContext = { craftableSet, recipeIds, imageConfig, onSelectItem };
    const content = [];

    if (query.length > 0) {
      content.push(
        createSearchBanner(rawQuery, visibleRecipes.length, onResetSearch),
      );
    }

    if (visibleRecipes.length > 0) {
      if (separationToggle.checked) {
        const sections = machineSummaries
          .map((machine) => {
            const machineRecipes = visibleRecipes
              .filter((recipe) => recipe.machineKey === machine.key)
              .sort(compareRecipes);

            if (machineRecipes.length === 0) {
              return null;
            }

            const section = document.createElement("section");
            section.className = "recipe-machine-section";
            section.dataset.machine = machine.key;

            const banner = createMachineBanner(
              machine,
              machineRecipes.length,
              imageConfig,
            );
            const grid = document.createElement("div");
            grid.className = "recipe-card-grid";
            grid.append(
              ...machineRecipes.map((recipe) =>
                createRecipeCard(recipe, cardContext),
              ),
            );

            section.append(banner, grid);
            return section;
          })
          .filter(Boolean);

        const sectionsWrap = document.createElement("div");
        sectionsWrap.className = "recipe-machine-sections";
        sectionsWrap.append(...sections);
        content.push(sectionsWrap);
      } else {
        const grid = document.createElement("div");
        grid.className = "recipe-card-grid";
        grid.append(
          ...visibleRecipes
            .slice()
            .sort(compareRecipes)
            .map((recipe) => createRecipeCard(recipe, cardContext)),
        );
        content.push(grid);
      }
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
