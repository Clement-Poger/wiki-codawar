import { setIcons } from "../shared/icons.js";
import { resolveSiteAsset } from "../shared/site.js";
import {
  buildBigItemImageUrl,
  buildBugDetailUrl,
  fetchJsonSafe,
  formatDuration,
  formatSlugName,
  getInitials,
  normalizeKey,
} from "../shared/utils.js";
const DATA_URL = resolveSiteAsset("data/foundry-stats.json");
const BUGS_URL = resolveSiteAsset("data/bugs.json");
const WAVES_BUGS_URL = resolveSiteAsset("data/waves-bugs.json");
const WAVE_DETAIL_URL = resolveSiteAsset(
  "wiki/tower-defense/wave-detail/index.html",
);

const FARM_DIFFICULTIES = [
  { key: "any", label: "N'importe", urlParam: null },
  { key: "facile", label: "Facile", urlParam: "facile" },
  { key: "moyen", label: "Moyen", urlParam: "moyen" },
  { key: "difficile", label: "Difficile", urlParam: "difficile" },
  { key: "hardcore", label: "Hardcore", urlParam: "hardcore" },
];

const CONCRETE_FARM_DIFFICULTIES = FARM_DIFFICULTIES.filter(
  (diff) => diff.key !== "any",
);

const ALL_MOBS_DROP_IDS = new Set([
  "scrap",
  "core-dump",
  "affinity-debris",
]);

const BOSS_NAME_ALIASES = new Map([
  ["legacy-code", ["legacy-code", "legacy"]],
  ["spaghetti-code", ["spaghetti-code", "spaghetti"]],
  ["blue-screen", ["blue-screen"]],
  ["zero-day", ["zero-day"]],
  [
    "la-reine-du-backlog",
    [
      "backlog-queen",
      "reine-du-backlog",
      "la-reine-du-backlog",
      "reine",
      "queen",
    ],
  ],
  ["end-of-life", ["end-of-life"]],
]);

const nameCollator = new Intl.Collator("fr", { sensitivity: "base" });
const rateFormatter = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 2,
});

const MACHINE_META = {
  Goulotte: {
    label: "Goulotte",
    description: "Production autonome de limaille sans ingrédient requis.",
    accent: "#B8ABA2",
    rank: 1,
  },
  "Compilo-Fourneau": {
    label: "Compilo-Fourneau",
    description: "Fusionne la limaille en lingots pour les assemblages.",
    accent: "#FF5722",
    rank: 2,
  },
  Alambic: {
    label: "Alambic",
    description: "Transforme les débris d’affinité en alliages spécialisés.",
    accent: "#FFB300",
    rank: 3,
  },
  Raffinage: {
    label: "Raffinage",
    description: "Raffine les alliages d’affinité en versions supérieures.",
    accent: "#C77DFF",
    rank: 4,
  },
  "Banc de Test": {
    label: "Banc de Test",
    description: "Analyse les carottes de core dump pour générer des rapports.",
    accent: "#45D4C8",
    rank: 5,
  },
  Presse: {
    label: "Presse",
    description: "Comprime les noyaux de boss en éclats exploitables.",
    accent: "#FF6B6B",
    rank: 6,
  },
  Etabli: {
    label: "Établi",
    description: "Assemble composants, modules et gabarits avancés.",
    accent: "#FFA43C",
    rank: 7,
  },
};

const FOUNDRY_ITEM_CATALOG = {
  scrap: {
    name: "Limaille",
    file: "big_limaille_sprite.png",
    kind: "Ressource Forge",
  },
  ingot: {
    name: "Lingot",
    file: "big_lingot_sprite.png",
    kind: "Métal forgé",
  },
  "alloy-power": {
    name: "Alliage de braise",
    file: "big_alliage_de_braise_sprite.png",
    kind: "Alliage · Puissance",
  },
  "alloy-cadence": {
    name: "Alliage de foudre",
    file: "big_alliage_de_foudre_sprite.png",
    kind: "Alliage · Cadence",
  },
  "alloy-range": {
    name: "Alliage de verre",
    file: "big_alliage_de_verre_sprite.png",
    kind: "Alliage · Portée",
  },
  "alloy-critical": {
    name: "Alliage de cristal",
    file: "big_alliage_de_cristal_sprite.png",
    kind: "Alliage · Critique",
  },
  "alloy-control": {
    name: "Alliage de givre",
    file: "big_alliage_de_givre_sprite.png",
    kind: "Alliage · Contrôle",
  },
  "alloy-area": {
    name: "Alliage de soufre",
    file: "big_alliage_de_souffre_sprite.png",
    kind: "Alliage · Zone",
  },
  "refined-alloy-power": {
    name: "Alliage raffiné de braise",
    file: "big_alliage_raffine_de_braise_sprite.png",
    kind: "Alliage raffiné · Puissance",
  },
  "refined-alloy-cadence": {
    name: "Alliage raffiné de foudre",
    file: "big_alliage_raffine_de_foudre_sprite.png",
    kind: "Alliage raffiné · Cadence",
  },
  "refined-alloy-range": {
    name: "Alliage raffiné de verre",
    file: "big_alliage_raffine_de_verre_sprite.png",
    kind: "Alliage raffiné · Portée",
  },
  "refined-alloy-critical": {
    name: "Alliage raffiné de cristal",
    file: "big_alliage_raffine_de_cristal_sprite.png",
    kind: "Alliage raffiné · Critique",
  },
  "refined-alloy-control": {
    name: "Alliage raffiné de givre",
    file: "big_alliage_raffine_de_givre_sprite.png",
    kind: "Alliage raffiné · Contrôle",
  },
  "refined-alloy-area": {
    name: "Alliage raffiné de soufre",
    file: "big_alliage_raffine_de_souffre_sprite.png",
    kind: "Alliage raffiné · Zone",
  },
  report: {
    name: "Rapport d'autopsie",
    file: "big_rapport_d_autopsie_sprite.png",
    kind: "Analyse",
  },
  "shards-legacy-code": {
    name: "Éclats de Legacy Code",
    file: "big_eclats_de_legacy_code_sprite.png",
    kind: "Éclats de boss",
  },
  "shards-spaghetti-code": {
    name: "Éclats de Spaghetti Code",
    file: "big_eclats_de_spaguetti_code_sprite.png",
    kind: "Éclats de boss",
  },
  "shards-blue-screen": {
    name: "Éclats de Blue Screen",
    file: "big_eclats_de_blue_screen_sprite.png",
    kind: "Éclats de boss",
  },
  "shards-zero-day": {
    name: "Éclats de Zero Day",
    file: "big_eclats_de_zero-day_sprite.png",
    kind: "Éclats de boss",
  },
  "shards-backlog-queen": {
    name: "Éclats de Reine",
    file: "big_eclats_de_reine_sprite.png",
    kind: "Éclats de boss",
  },
  "shards-end-of-life": {
    name: "Éclats de End of Life",
    file: "big_eclats_de_end_of_life_sprite.png",
    kind: "Éclats de boss",
  },
  flux: {
    name: "Flux",
    file: "big_flux_sprite.png",
    kind: "Composant Forge",
  },
  rivet: {
    name: "Rivet",
    file: "big_rivet_sprite.png",
    kind: "Composant Forge",
  },
  "master-rivet": {
    name: "Rivet de maître",
    file: "big_rivet_de_maitre_sprite.png",
    kind: "Composant avancé",
  },
  patch: {
    name: "Correctif",
    file: "big_correctif_sprite.png",
    kind: "Module",
  },
  script: {
    name: "Script",
    file: "big_script_sprite.png",
    kind: "Module",
  },
  library: {
    name: "Bibliothèque",
    file: "big_bibliotheque_sprite.png",
    kind: "Module",
  },
  microservice: {
    name: "Microservice",
    file: "big_microservice_sprite.png",
    kind: "Module avancé",
  },
  "release-candidate": {
    name: "Release Candidate",
    file: "notsurebig_release_candidate_sprite.png",
    kind: "Module ultime",
  },
  "template-ricochet": {
    name: "Gabarit Ricochet",
    file: "big_gabarit_1_sprite.png",
    kind: "Gabarit",
  },
  "template-overcharge": {
    name: "Gabarit Surcharge",
    file: "big_gabarit_2_sprite.png",
    kind: "Gabarit",
  },
  "template-burn": {
    name: "Gabarit Brûlure",
    file: "big_gabarit_3_sprite.png",
    kind: "Gabarit",
  },
  "template-echo": {
    name: "Gabarit Écho",
    file: "big_gabarit_4_sprite.png",
    kind: "Gabarit",
  },
  "template-momentum": {
    name: "Gabarit Élan",
    file: "big_gabarit_5_sprite.png",
    kind: "Gabarit",
  },
  "template-freeze": {
    name: "Gabarit Gel",
    file: "big_gabarit_6_sprite.png",
    kind: "Gabarit",
  },
  "template-fracture": {
    name: "Gabarit Fracture",
    file: "big_gabarit_7_sprite.png",
    kind: "Gabarit",
  },
  "template-plunder": {
    name: "Gabarit Pillage",
    file: "big_gabarit_8_sprite.png",
    kind: "Gabarit",
  },
};

const MOB_DROP_CATALOG = {
  "stack-trace-curl": {
    name: "Copeau de stack trace",
    file: "big_copeau_de_stack_trace_sprite.png",
  },
  "thread-spool": {
    name: "Fil de thread",
    file: "big_fil_de_thread_sprite.png",
  },
  "shell-scale": {
    name: "Écaille de carapace",
    file: "big_ecaille_de_carapace_sprite.png",
  },
  "swarm-cluster": {
    name: "Grappe d'essaim",
    file: "big_grappe_d_essaim_sprite.png",
  },
  "forked-branch": {
    name: "Branche fourchue",
    file: "big_branche_fourchue_sprite.png",
  },
  "private-key": {
    name: "Clé privée",
    file: "big_cle_privee_sprite.png",
  },
  "zombie-residue": {
    name: "Résidu de zombie",
    file: "big_residu_de_zombie_sprite.png",
  },
  "uncertain-quark": {
    name: "Quark incertain",
    file: "big_quark_incertain_sprite.png",
  },
  "jammed-semaphore": {
    name: "Sémaphore grippé",
    file: "notsurebig_semaphore_grippe_sprite.png",
  },
  "wild-patch": {
    name: "Rustine sauvage",
    file: "notsurebig_rustine_sauvage_sprite.png",
  },
  "spam-bundle": {
    name: "Paquet de pourriel",
    file: "big_paquet_de_pourriel_sprite.png",
  },
  "null-pointer": {
    name: "Pointeur nul",
    file: "notsurebig_pointeur_null_sprite.png",
  },
  "rootkit-root": {
    name: "Racine root",
    file: "notsurebig_racine_root_sprite.png",
  },
  "core-legacy-code": {
    name: "Noyau de Legacy Code",
    file: "big_noyau_de_legacy_code_sprite.png",
  },
  "core-spaghetti-code": {
    name: "Noyau de Spaghetti Code",
    file: "big_noyau_de_spaguetti_code_sprite.png",
  },
  "core-blue-screen": {
    name: "Noyau de Blue Screen",
    file: "big_noyau_de_blue_screen_sprite.png",
  },
  "core-zero-day": {
    name: "Noyau de Zero Day",
    file: "big_noyau_de_zero_day_sprite.png",
  },
  "core-backlog-queen": {
    name: "Noyau de la Reine",
    file: "big_noyau_de_la_reine_sprite.png",
  },
  "core-end-of-life": {
    name: "Noyau de End of Life",
    file: "big_noyau_de_end_of_life_sprite.png",
  },
  "core-dump": {
    name: "Carotte de core dump",
    file: "big_carotte_de_core_dump_sprite.png",
  },
};

const AFFINITY_VARIANT_LABELS = {
  power: "Braise (Puissance)",
  cadence: "Foudre (Cadence)",
  range: "Verre (Portée)",
  critical: "Cristal (Critique)",
  control: "Givre (Contrôle)",
  area: "Soufre (Zone)",
};

const WILDCARD_INGREDIENT_LABELS = {
  "alloy-*": "Alliage au choix",
  "refined-alloy-*": "Alliage raffiné au choix",
  "shards-*": "Éclats de boss au choix",
};

const RARITY_ALIASES = new Map([
  ["common", "common"],
  ["commun", "common"],
  ["commune", "common"],
  ["uncommon", "uncommon"],
  ["peu commun", "uncommon"],
  ["peu commune", "uncommon"],
  ["rare", "rare"],
  ["epic", "epic"],
  ["epique", "epic"],
  ["legendary", "legendary"],
  ["legendaire", "legendary"],
  ["mythic", "mythic"],
  ["mythique", "mythic"],
  ["limited", "limited"],
  ["limite", "limited"],
  ["limitee", "limited"],
  ["secret", "secret"],
  ["secrete", "secret"],
]);

function getMachineInfo(machineKey) {
  return (
    MACHINE_META[machineKey] || {
      label: machineKey || "Fonderie",
      description: "Consultez les fabrications de cette machine.",
      accent: "#FF5722",
      rank: 99,
    }
  );
}

function formatRatePerMinute(quantity, seconds) {
  if (!seconds || seconds <= 0) return "—";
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
  if (!palette || typeof palette !== "object") return;
  const root = document.documentElement;
  for (const [token, entry] of Object.entries(palette)) {
    if (entry && typeof entry.hex === "string") {
      const cssVar = `--foundry-${token.replace(/_/g, "-")}`;
      root.style.setProperty(cssVar, entry.hex);
    }
  }
}

function resolveImageUrl(rawPath, basePath = "") {
  if (typeof rawPath !== "string") return "";
  const trimmed = rawPath.trim();
  if (!trimmed) return "";
  if (/^(https?:|data:|\/)/i.test(trimmed)) return trimmed;
  if (/^\.\.?\//.test(trimmed)) {
    return resolveSiteAsset(trimmed.replace(/^(\.{0,2}\/)+/, ""));
  }
  const prefix = typeof basePath === "string" ? basePath.trim() : "";
  if (!prefix) return trimmed;
  const resolvedPrefix = prefix.startsWith(".")
    ? resolveSiteAsset(prefix.replace(/^(\.{0,2}\/)+/, ""))
    : prefix;
  return resolvedPrefix.endsWith("/")
    ? `${resolvedPrefix}${trimmed}`
    : `${resolvedPrefix}/${trimmed}`;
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
      if (resolved) machineImages[machineKey] = resolved;
    }
  }

  if (images.items && typeof images.items === "object") {
    for (const [itemId, rawUrl] of Object.entries(images.items)) {
      const resolved = resolveImageUrl(rawUrl, basePath);
      if (resolved) itemImages[itemId] = resolved;
    }
  }

  return { basePath, machineImages, itemImages };
}

function buildImageCandidates(...urls) {
  const seen = new Set();
  const list = [];
  for (const url of urls) {
    if (typeof url === "string" && url.trim() && !seen.has(url)) {
      seen.add(url);
      list.push(url);
    }
  }
  return list;
}

function createProgressiveImage(candidates, alt, className, onAllFailed) {
  if (!candidates || candidates.length === 0) {
    onAllFailed();
    return null;
  }

  let index = 0;
  const img = document.createElement("img");
  img.className = className;
  img.alt = alt;
  img.loading = "lazy";
  img.decoding = "async";
  if (alt === "") {
    img.setAttribute("aria-hidden", "true");
  }

  img.addEventListener("error", () => {
    index += 1;
    if (index < candidates.length) {
      img.src = candidates[index];
    } else {
      onAllFailed();
    }
  });

  img.src = candidates[0];
  return img;
}

function createMediaElement(item) {
  const media = document.createElement("div");
  media.className = "item-media";

  const showFallback = () => {
    media.replaceChildren();
    const fallback = document.createElement("span");
    fallback.className = "item-media-fallback";
    fallback.setAttribute("aria-hidden", "true");
    fallback.textContent = getInitials(item.name);
    media.append(fallback);
  };

  const img = createProgressiveImage(
    item.imageCandidates,
    item.name,
    "item-media-img",
    showFallback,
  );
  if (img) media.append(img);

  return media;
}

function createThumbElement(imageCandidates, name) {
  const thumb = document.createElement("span");
  thumb.className = "item-ingredient-thumb";

  const showFallback = () => {
    thumb.replaceChildren();
    const text = document.createElement("span");
    text.textContent = getInitials(name);
    thumb.append(text);
  };

  const img = createProgressiveImage(imageCandidates, "", "", showFallback);
  if (img) thumb.append(img);

  return thumb;
}

function parseMobDropsLookup(bugsData, foundryData, imageConfig) {
  const mobDropsById = new Map();

  if (bugsData && typeof bugsData === "object") {
    const bugEntries = Array.isArray(bugsData)
      ? bugsData.map((bug) => [bug?.id || "", bug])
      : Object.entries(bugsData);

    for (const [entryKey, bug] of bugEntries) {
      if (!bug || !bug.drop) continue;

      const bugId = bug.id || entryKey;
      const rawDrops = Array.isArray(bug.drop) ? bug.drop : [bug.drop];
      const arrivalWave = Number.isFinite(Number(bug.arrival?.wave))
        ? Number(bug.arrival.wave)
        : Number.POSITIVE_INFINITY;
      const isSpawn = bug.arrival?.kind === "spawn";
      const visualRarity =
        RARITY_ALIASES.get(normalizeKey(bug["glint-color"])) || "mob-drop";

      for (const rawDrop of rawDrops) {
        const dropSlug =
          typeof rawDrop === "string"
            ? rawDrop.trim()
            : String(rawDrop?.id || rawDrop?.name || "").trim();
        if (!dropSlug) continue;

        const dropKey = normalizeKey(dropSlug);
        const catalogEntry =
          MOB_DROP_CATALOG[dropSlug] || MOB_DROP_CATALOG[dropKey] || null;

        if (!mobDropsById.has(dropKey)) {
          const defaultFile = `big_${dropSlug.replace(/-/g, "_")}_sprite.png`;
          const bigUrl = buildBigItemImageUrl(
            catalogEntry?.file || defaultFile,
          );
          const jsonUrl = imageConfig.itemImages[dropSlug] || "";

          mobDropsById.set(dropKey, {
            id: dropSlug,
            name: catalogEntry?.name || formatSlugName(dropSlug),
            visualRarity,
            imageCandidates: buildImageCandidates(bigUrl, jsonUrl),
            isMobDrop: true,
            primaryMob: null,
            mobSources: [],
          });
        }

        const entry = mobDropsById.get(dropKey);
        if (!entry.mobSources.some((src) => src.id === bugId)) {
          entry.mobSources.push({
            id: bugId,
            name: bug.name || formatSlugName(bugId),
            wave: arrivalWave,
            isSpawn,
            url: buildBugDetailUrl(bugId),
          });
        }
      }
    }
  }

  for (const item of mobDropsById.values()) {
    item.mobSources.sort((a, b) => {
      if (a.isSpawn !== b.isSpawn) return a.isSpawn ? 1 : -1;
      if (a.wave !== b.wave) return a.wave - b.wave;
      return nameCollator.compare(a.name, b.name);
    });
    item.primaryMob = item.mobSources[0] || {
      id: "",
      name: "Plusieurs mobs",
      url: BUGS_URL,
    };
  }

  if (
    !mobDropsById.has("core-dump") &&
    (foundryData?.images?.items?.["core-dump"] || MOB_DROP_CATALOG["core-dump"])
  ) {
    const entry = MOB_DROP_CATALOG["core-dump"];
    mobDropsById.set("core-dump", {
      id: "core-dump",
      name: entry.name,
      visualRarity: "uncommon",
      imageCandidates: buildImageCandidates(
        buildBigItemImageUrl(entry.file),
        imageConfig.itemImages["core-dump"] || "",
      ),
      isMobDrop: true,
      primaryMob: {
        id: "",
        name: "Plusieurs mobs",
        url: BUGS_URL,
      },
      mobSources: [],
    });
  }

  return mobDropsById;
}

function parseCraftCatalog(foundryData, imageConfig) {
  const recipesByItemId = new Map();

  if (foundryData.machines && typeof foundryData.machines === "object") {
    for (const [machineKey, machineRecipes] of Object.entries(
      foundryData.machines,
    )) {
      if (!machineRecipes || typeof machineRecipes !== "object") continue;

      for (const [recipeKey, recipe] of Object.entries(machineRecipes)) {
        if (recipeKey === "image" || !recipe || typeof recipe !== "object") {
          continue;
        }
        const resultId = recipe.result?.item || recipeKey;
        if (!resultId) continue;

        const ingredients = Array.isArray(recipe.ingredients)
          ? recipe.ingredients
          : [];
        const ingredientCount = ingredients.reduce(
          (total, ing) => total + (Number(ing.quantity) || 0),
          0,
        );

        recipesByItemId.set(resultId, {
          machineKey,
          ingredients,
          ingredientCount,
          outputQuantity: Number(recipe.result?.quantity) || 1,
          timeSeconds: Number(recipe.time_seconds) || 0,
        });
      }
    }
  }

  const orderedIds = [];
  const seenIds = new Set();

  for (const id of recipesByItemId.keys()) {
    if (!seenIds.has(id)) {
      seenIds.add(id);
      orderedIds.push(id);
    }
  }

  if (Array.isArray(foundryData.craftable_items)) {
    for (const id of foundryData.craftable_items) {
      if (id && !seenIds.has(id)) {
        seenIds.add(id);
        orderedIds.push(id);
      }
    }
  }

  const crafts = [];
  const craftsById = new Map();

  orderedIds.forEach((itemId, index) => {
    const normalizedId = normalizeKey(itemId);
    const catalogEntry =
      FOUNDRY_ITEM_CATALOG[itemId] ||
      FOUNDRY_ITEM_CATALOG[normalizedId] ||
      null;
    const recipe = recipesByItemId.get(itemId) || null;
    const isRefinedAlloy = itemId.startsWith("refined-alloy-");
    const machineKey =
      recipe?.machineKey || (isRefinedAlloy ? "Raffinage" : "Fonderie");
    const machineInfo = getMachineInfo(machineKey);

    const jsonImage = imageConfig.itemImages[itemId] || "";
    const defaultFile = `big_${itemId.replace(/-/g, "_")}_sprite.png`;
    const bigImage = buildBigItemImageUrl(catalogEntry?.file || defaultFile);

    const item = {
      id: itemId,
      name: catalogEntry?.name || formatSlugName(itemId),
      kind: catalogEntry?.kind || "Craft Forge",
      order: index + 1,
      machineKey,
      machineLabel: machineInfo.label,
      machineRank: machineInfo.rank,
      imageCandidates: buildImageCandidates(jsonImage, bigImage),
      ingredients: recipe?.ingredients || [],
      ingredientCount: recipe?.ingredientCount ?? 0,
      outputQuantity: recipe?.outputQuantity || 1,
      timeSeconds: recipe?.timeSeconds || 0,
      hasRecipe: Boolean(recipe),
      visualRarity: "forge",
      isMobDrop: false,
      usedIn: [],
    };

    crafts.push(item);
    craftsById.set(normalizedId, item);
  });

  // Relie chaque craft aux autres crafts qui l'utilisent comme ingrédient
  for (const item of crafts) {
    if (!item.ingredients.length) continue;

    for (const ingredient of item.ingredients) {
      const targetIds =
        Array.isArray(ingredient.options) && ingredient.options.length > 0
          ? ingredient.options
          : [ingredient.item];

      for (const rawTargetId of targetIds) {
        const target = craftsById.get(normalizeKey(rawTargetId));
        if (!target || target === item) continue;
        if (!target.usedIn.some((entry) => entry.item.id === item.id)) {
          target.usedIn.push({
            item,
            quantity: Number(ingredient.quantity) || 1,
          });
        }
      }
    }
  }

  // Construit la liste des machines présentes dans l'ordre défini
  const machineMap = new Map();
  for (const item of crafts) {
    if (!machineMap.has(item.machineKey)) {
      const info = getMachineInfo(item.machineKey);
      machineMap.set(item.machineKey, {
        key: item.machineKey,
        label: info.label,
        description: info.description,
        accent: info.accent,
        rank: info.rank,
        count: 0,
      });
    }
    machineMap.get(item.machineKey).count += 1;
  }

  const machineSummaries = [...machineMap.values()].sort(
    (a, b) => a.rank - b.rank || nameCollator.compare(a.label, b.label),
  );

  return { crafts, craftsById, machineSummaries };
}

function buildSearchText(item, lookupById) {
  const ingredientTokens = item.ingredients.flatMap((ingredient) => {
    const tokens = [ingredient.item, ingredient.variant || ""];
    const target = lookupById.get(normalizeKey(ingredient.item));
    if (target) tokens.push(target.name);

    if (ingredient.item === "affinity-debris") {
      tokens.push(
        "debris d'affinite",
        AFFINITY_VARIANT_LABELS[ingredient.variant] || "",
      );
    }

    if (WILDCARD_INGREDIENT_LABELS[ingredient.item]) {
      tokens.push(WILDCARD_INGREDIENT_LABELS[ingredient.item]);
    }

    if (Array.isArray(ingredient.options)) {
      for (const optionId of ingredient.options) {
        const optTarget = lookupById.get(normalizeKey(optionId));
        tokens.push(optionId, optTarget?.name || formatSlugName(optionId));
      }
    }
    return tokens;
  });

  return normalizeKey(
    [
      item.id,
      item.name,
      item.kind,
      item.machineKey,
      item.machineLabel,
      item.timeSeconds > 0 ? formatDuration(item.timeSeconds, 3) : "",
      ...ingredientTokens,
    ].join(" "),
  );
}

function createMachineBanner(machine, visibleCount, imageConfig) {
  const banner = document.createElement("header");
  banner.className = "recipe-machine-banner";
  banner.style.setProperty("--lobby-accent", machine.accent);

  const machineImage = imageConfig.machineImages[machine.key];
  if (machineImage) {
    const media = document.createElement("div");
    media.className = "recipe-machine-banner-media";

    const img = document.createElement("img");
    img.src = machineImage;
    img.alt = machine.label;
    img.className = "recipe-machine-banner-icon";
    img.loading = "lazy";
    img.decoding = "async";

    media.append(img);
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
  setIcons(resetButton);
  resetButton.addEventListener("click", onResetSearch);

  bar.append(resetButton, text);
  return bar;
}

function createCraftCard(item, onOpenModal) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "item-card";
  card.dataset.rarity = "forge";
  card.dataset.machine = item.machineKey;

  const top = document.createElement("div");
  top.className = "item-card-top";

  const badge = document.createElement("span");
  badge.className = "item-rarity-badge";
  badge.dataset.rarity = "forge";
  badge.textContent = item.machineLabel;

  const kind = document.createElement("span");
  kind.className = "item-card-kind";
  kind.textContent = item.kind;

  top.append(badge, kind);

  const showcase = document.createElement("div");
  showcase.className = "item-card-showcase";

  const title = document.createElement("h3");
  title.className = "item-card-title";
  title.textContent = item.name;

  showcase.append(createMediaElement(item), title);

  const dropsWrap = document.createElement("div");
  dropsWrap.className = "item-card-drops";

  const machineRow = document.createElement("div");
  machineRow.className = "item-drop-row is-forge-item";

  const machineLabel = document.createElement("span");
  machineLabel.textContent = "Machine";

  const machineValue = document.createElement("strong");
  machineValue.textContent = item.machineLabel;

  machineRow.append(machineLabel, machineValue);
  dropsWrap.append(machineRow);

  const timeRow = document.createElement("div");
  timeRow.className = "item-drop-row";

  const timeLabel = document.createElement("span");
  const timeValue = document.createElement("strong");

  if (item.timeSeconds > 0) {
    timeLabel.textContent =
      item.outputQuantity > 1
        ? `Production (×${item.outputQuantity})`
        : "Durée";
    timeValue.textContent = formatDuration(item.timeSeconds, 3);
  } else {
    timeLabel.textContent = "Recette";
    timeValue.textContent = "À venir";
  }

  timeRow.append(timeLabel, timeValue);
  dropsWrap.append(timeRow);

  const cta = document.createElement("span");
  cta.className = "item-card-cta";
  cta.textContent = "Voir le craft →";
  setIcons(cta);

  card.append(top, showcase, dropsWrap, cta);
  card.addEventListener("click", () => onOpenModal(item, { mode: "reset" }));

  return card;
}

function createTargetItemControl(
  targetItem,
  quantity,
  onNavigateToItem,
  compact = false,
) {
  const isMobLink = Boolean(targetItem.isMobDrop && targetItem.primaryMob);
  const control = document.createElement(isMobLink ? "a" : "button");

  if (isMobLink) {
    control.href = targetItem.primaryMob.url;
  } else {
    control.type = "button";
    control.addEventListener("click", () => onNavigateToItem(targetItem));
  }

  control.className = compact ? "item-ingredient-pill" : "item-ingredient-btn";
  control.dataset.rarity = targetItem.visualRarity || "forge";

  control.append(
    createThumbElement(targetItem.imageCandidates, targetItem.name),
  );

  const info = document.createElement("span");
  info.className = "item-ingredient-name";
  info.textContent = targetItem.name;
  control.append(info);

  if (quantity) {
    const qty = document.createElement("strong");
    qty.className = "item-ingredient-qty";
    qty.textContent = `×${quantity}`;
    control.append(qty);
  }

  if (!compact) {
    const arrow = document.createElement("span");
    arrow.className = "item-ingredient-arrow";
    arrow.textContent = isMobLink ? "Mob ↗" : "→";
    setIcons(arrow);
    control.append(arrow);
  }

  return control;
}

function normalizeSlug(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildBugLabelLookup(wavesBugsData) {
  const bySlug = new Map();
  const labels = wavesBugsData?.meta?.bugLabels;
  if (labels && typeof labels === "object") {
    for (const [bugKey, label] of Object.entries(labels)) {
      bySlug.set(normalizeSlug(bugKey), bugKey);
      bySlug.set(normalizeSlug(label), bugKey);
    }
  }
  return bySlug;
}

function resolveWaveBugKey(source, bugsMap, bugLabelLookup) {
  const candidates = [
    source.id,
    normalizeSlug(source.id),
    normalizeSlug(source.id).replace(/^bug-/, ""),
    normalizeSlug(source.name),
    normalizeSlug(source.name).replace(/^bug-/, ""),
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (candidate in bugsMap) return candidate;
    const mapped = bugLabelLookup.get(candidate);
    if (mapped && mapped in bugsMap) return mapped;
  }
  return null;
}

function getBugCountInWave(waveRecord, mobSources, bugLabelLookup) {
  let count = 0;
  const bugsMap = waveRecord.bugs || {};
  const bossSlugs = Array.isArray(waveRecord.bossNames)
    ? waveRecord.bossNames.map((name) => normalizeSlug(name))
    : [];

  for (const source of mobSources) {
    const slugId = normalizeSlug(source.id);
    const strippedId = slugId.replace(/^(boss|bug)-/, "");
    const slugName = normalizeSlug(source.name);

    // 1. Bugs standards présents dans record.bugs
    const waveBugKey = resolveWaveBugKey(source, bugsMap, bugLabelLookup);
    if (waveBugKey && Number.isFinite(bugsMap[waveBugKey]) && bugsMap[waveBugKey] > 0) {
      count += bugsMap[waveBugKey];
    }

    // 2. Bugs invoqués pris en compte dans waves-bugs.json
    if (
      (strippedId === "fork-fragment" || slugName === "fragment") &&
      waveRecord.fragments > 0
    ) {
      count += waveRecord.fragments;
    }
    if (waveBugKey === "classic" && waveRecord.legacyCodeClassics > 0) {
      count += waveRecord.legacyCodeClassics;
    }
    if (
      (strippedId === "spam-larva" || strippedId === "larve-spam") &&
      waveRecord.spamLarvaeMax > 0
    ) {
      count += waveRecord.spamLarvaeMax;
    }

    // 3. Boss présents dans record.bossNames
    for (const bossSlug of bossSlugs) {
      const aliases = BOSS_NAME_ALIASES.get(bossSlug) || [];
      if (
        bossSlug === slugName ||
        bossSlug === slugId ||
        bossSlug === strippedId ||
        aliases.includes(slugId) ||
        aliases.includes(strippedId)
      ) {
        count += 1;
      }
    }
  }

  return count;
}

function getTotalBugsInWave(waveRecord) {
  if (
    Number.isFinite(waveRecord?.totalInGameCounter) &&
    waveRecord.totalInGameCounter > 0
  ) {
    return Number(waveRecord.totalInGameCounter);
  }
  if (
    Number.isFinite(waveRecord?.totalIncoming) &&
    waveRecord.totalIncoming > 0
  ) {
    return Number(waveRecord.totalIncoming);
  }
  return 0;
}

function isAllMobsDropItem(target) {
  if (!target) return false;
  const id = typeof target === "string" ? target : target.id;
  const normalizedId = normalizeKey(id);
  if (ALL_MOBS_DROP_IDS.has(normalizedId)) return true;
  return Boolean(
    typeof target === "object" &&
      target.isMobDrop &&
      (!Array.isArray(target.mobSources) || target.mobSources.length === 0),
  );
}

function findBestFarmWave(
  wavesBugsData,
  bugLabelLookup,
  difficultyKey,
  mobSources,
  { allMobs = false } = {},
) {
  if (!allMobs && (!Array.isArray(mobSources) || mobSources.length === 0)) {
    return null;
  }

  const difficultiesToScan =
    difficultyKey === "any"
      ? CONCRETE_FARM_DIFFICULTIES.map((diff) => diff.key)
      : [difficultyKey];

  let best = null;
  for (const diffKey of difficultiesToScan) {
    const modeWaves = wavesBugsData?.modes?.[diffKey]?.waves;
    if (!Array.isArray(modeWaves)) continue;

    for (const waveRecord of modeWaves) {
      const count = allMobs
        ? getTotalBugsInWave(waveRecord)
        : getBugCountInWave(waveRecord, mobSources, bugLabelLookup);
      const wave = Number(waveRecord.wave);

      if (
        count > 0 &&
        (!best ||
          count > best.count ||
          (count === best.count && wave < best.wave))
      ) {
        best = {
          wave,
          count,
          difficulty: diffKey,
        };
      }
    }
  }
  return best;
}

function createFarmControl(targetItem, farmContext, onDifficultyChange) {
  const allMobs = isAllMobsDropItem(targetItem);
  const hasMobSources =
    Array.isArray(targetItem?.mobSources) && targetItem.mobSources.length > 0;

  if (!farmContext?.wavesBugsData || (!allMobs && !hasMobSources)) {
    return null;
  }

  const bar = document.createElement("div");
  bar.className = "item-farm-bar";

  const select = document.createElement("select");
  select.className = "item-farm-select";
  select.setAttribute(
    "aria-label",
    `Difficulté pour farmer ${targetItem.name}`,
  );

  for (const diff of FARM_DIFFICULTIES) {
    const option = document.createElement("option");
    option.value = diff.key;
    option.textContent = diff.label;
    select.append(option);
  }
  select.value = farmContext.getDifficulty();

  const link = document.createElement("a");
  link.className = "item-farm-btn";

  const update = (diffKey = select.value) => {
    select.value = diffKey;
    const selectedEntry = FARM_DIFFICULTIES.find((d) => d.key === diffKey);
    const selectedLabel = selectedEntry?.label || diffKey;
    const best = findBestFarmWave(
      farmContext.wavesBugsData,
      farmContext.bugLabelLookup,
      diffKey,
      targetItem.mobSources || [],
      { allMobs },
    );

    if (!best) {
      link.removeAttribute("href");
      link.setAttribute("aria-disabled", "true");
      link.classList.add("is-unavailable");
      link.textContent =
        diffKey === "any"
          ? "Aucune vague trouvée"
          : `Absent en ${selectedLabel}`;
      return;
    }

    const bestDiffEntry = CONCRETE_FARM_DIFFICULTIES.find(
      (d) => d.key === best.difficulty,
    );
    const bestDiffLabel = bestDiffEntry?.label || best.difficulty;

    const url = new URL(WAVE_DETAIL_URL, window.location.href);
    url.searchParams.set(
      "difficulty",
      bestDiffEntry?.urlParam || best.difficulty,
    );
    url.searchParams.set("wave", String(best.wave));

    link.href = url.toString();
    link.removeAttribute("aria-disabled");
    link.classList.remove("is-unavailable");

    const countLabel = allMobs ? `×${best.count} mobs` : `×${best.count}`;
    link.textContent =
      diffKey === "any"
        ? `Farmer · ${bestDiffLabel} · Vague ${best.wave} (${countLabel}) →`
        : `Farmer · Vague ${best.wave} (${countLabel}) →`;
    setIcons(link);
  };

  select.addEventListener("change", () => {
    const nextDiff = select.value;
    farmContext.setDifficulty(nextDiff);
    update(nextDiff);
    if (typeof onDifficultyChange === "function") {
      onDifficultyChange(nextDiff, update);
    }
  });

  bar.append(select, link);
  update(farmContext.getDifficulty());

  return { bar, update };
}

function renderModalContent(
  modalBody,
  modalPanel,
  item,
  { lookupById, history, onNavigateToItem, onNavigateBack, farmContext },
) {
  modalPanel.dataset.rarity = "forge";
  modalBody.replaceChildren();

  if (history.length > 0) {
    const previousItem = history[history.length - 1];
    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "item-modal-back";
    backBtn.textContent = `← Retour à ${previousItem.name}`;
    setIcons(backBtn);
    backBtn.addEventListener("click", onNavigateBack);
    modalBody.append(backBtn);
  }

  const header = document.createElement("header");
  header.className = "item-modal-header";

  const titleWrap = document.createElement("div");
  titleWrap.className = "item-modal-title-wrap";

  const title = document.createElement("h3");
  title.id = "item-modal-title";
  title.className = "item-modal-title";
  title.textContent = item.name;

  const badges = document.createElement("div");
  badges.className = "item-modal-badges";

  const machineBadge = document.createElement("span");
  machineBadge.className = "item-rarity-badge";
  machineBadge.dataset.rarity = "forge";
  machineBadge.textContent = item.machineLabel;

  const category = document.createElement("span");
  category.className = "item-modal-category";
  category.textContent = item.kind;

  badges.append(machineBadge, category);
  titleWrap.append(title, badges);
  header.append(createMediaElement(item), titleWrap);
  modalBody.append(header);

  if (item.ingredients.length > 0) {
    const recipeTitle = document.createElement("h4");
    recipeTitle.className = "item-modal-section-title";
    recipeTitle.textContent =
      item.outputQuantity > 1
        ? `Ingrédients (produit ×${item.outputQuantity})`
        : "Ingrédients requis";
    modalBody.append(recipeTitle);

    const recipeList = document.createElement("div");
    recipeList.className = "item-recipe-list";

    const farmUpdaters = [];
    const syncFarmControls = (nextDiff, sourceUpdate) => {
      for (const updateFarm of farmUpdaters) {
        if (updateFarm !== sourceUpdate) {
          updateFarm(nextDiff);
        }
      }
    };

    for (const ingredient of item.ingredients) {
      const qty = Number(ingredient.quantity) || 1;
      const hasOptions =
        Array.isArray(ingredient.options) && ingredient.options.length > 0;

      if (hasOptions) {
        const groupBox = document.createElement("div");
        groupBox.className = "item-ingredient-group";

        const groupHead = document.createElement("div");
        groupHead.className = "item-ingredient-group-head";

        const groupLabel = document.createElement("span");
        groupLabel.textContent =
          WILDCARD_INGREDIENT_LABELS[ingredient.item] ||
          formatSlugName(ingredient.item);

        const groupQty = document.createElement("strong");
        groupQty.className = "item-ingredient-qty";
        groupQty.textContent = `×${qty}`;

        groupHead.append(groupLabel, groupQty);

        const optionsGrid = document.createElement("div");
        optionsGrid.className = "item-ingredient-options";

        for (const optionId of ingredient.options) {
          const targetItem = lookupById.get(normalizeKey(optionId));
          if (targetItem) {
            optionsGrid.append(
              createTargetItemControl(targetItem, null, onNavigateToItem, true),
            );
          }
        }

        groupBox.append(groupHead, optionsGrid);
        recipeList.append(groupBox);
        continue;
      }

      const targetItem = lookupById.get(normalizeKey(ingredient.item));
      if (targetItem) {
        const control = createTargetItemControl(
          targetItem,
          qty,
          onNavigateToItem,
          false,
        );
        const farmControl =
          (targetItem.isMobDrop || isAllMobsDropItem(targetItem)) && farmContext
            ? createFarmControl(targetItem, farmContext, syncFarmControls)
            : null;

        if (farmControl) {
          farmUpdaters.push(farmControl.update);
          const wrap = document.createElement("div");
          wrap.className = "item-ingredient-farm-wrap";
          wrap.append(control, farmControl.bar);
          recipeList.append(wrap);
        } else {
          recipeList.append(control);
        }
        continue;
      }

      const staticRow = document.createElement("div");
      staticRow.className = "item-ingredient-static";

      const label = document.createElement("span");
      label.className = "item-ingredient-name";
      if (ingredient.item === "affinity-debris") {
        const variantLabel =
          AFFINITY_VARIANT_LABELS[ingredient.variant] ||
          ingredient.variant ||
          "";
        label.textContent = variantLabel
          ? `Débris d'affinité · ${variantLabel}`
          : "Débris d'affinité";
      } else {
        label.textContent = formatSlugName(ingredient.item);
      }

      const qtyEl = document.createElement("strong");
      qtyEl.className = "item-ingredient-qty";
      qtyEl.textContent = `×${qty}`;

      staticRow.append(label, qtyEl);

      const staticFarmControl =
        isAllMobsDropItem(ingredient.item) && farmContext
          ? createFarmControl(
              {
                id: ingredient.item,
                name: label.textContent,
                mobSources: [],
              },
              farmContext,
              syncFarmControls,
            )
          : null;

      if (staticFarmControl) {
        farmUpdaters.push(staticFarmControl.update);
        const wrap = document.createElement("div");
        wrap.className = "item-ingredient-farm-wrap";
        wrap.append(staticRow, staticFarmControl.bar);
        recipeList.append(wrap);
      } else {
        recipeList.append(staticRow);
      }
    }

    modalBody.append(recipeList);
  } else {
    const note = document.createElement("p");
    note.className = "item-modal-note";
    note.textContent = item.hasRecipe
      ? `Produit automatiquement par la machine ${item.machineLabel} sans ingrédient.`
      : "Cet objet est fabricable à la Fonderie (détail de la recette à venir).";
    modalBody.append(note);

    if (isAllMobsDropItem(item) && farmContext) {
      const farmControl = createFarmControl(item, farmContext);
      if (farmControl) {
        const farmTitle = document.createElement("h4");
        farmTitle.className = "item-modal-section-title";
        farmTitle.textContent = "Où farmer (tous les mobs)";
        const farmWrap = document.createElement("div");
        farmWrap.className = "item-recipe-list item-farm-standalone";
        farmWrap.append(farmControl.bar);
        modalBody.append(farmTitle, farmWrap);
      }
    }
  }

  if (item.usedIn.length > 0) {
    const usedTitle = document.createElement("h4");
    usedTitle.className = "item-modal-section-title";
    usedTitle.textContent = "Utilisé dans";
    modalBody.append(usedTitle);

    const usedWrap = document.createElement("div");
    usedWrap.className = "item-ingredient-options item-used-in-list";

    for (const usage of item.usedIn) {
      usedWrap.append(
        createTargetItemControl(usage.item, null, onNavigateToItem, true),
      );
    }

    modalBody.append(usedWrap);
  }

  const metaGrid = document.createElement("dl");
  metaGrid.className = "item-meta-grid";

  const metaEntries = [
    { label: "Machine", value: item.machineLabel },
    {
      label: "Durée",
      value:
        item.timeSeconds > 0 ? formatDuration(item.timeSeconds, 3) : "À venir",
    },
    {
      label: "Quantité produite",
      value: item.hasRecipe ? `×${item.outputQuantity}` : "À venir",
    },
    {
      label: "Cadence (base)",
      value: item.hasRecipe
        ? formatRatePerMinute(item.outputQuantity, item.timeSeconds)
        : "—",
    },
  ];

  for (const entry of metaEntries) {
    const wrap = document.createElement("div");
    wrap.className = "item-meta-item";

    const dt = document.createElement("dt");
    dt.textContent = entry.label;

    const dd = document.createElement("dd");
    dd.textContent = entry.value;

    wrap.append(dt, dd);
    metaGrid.append(wrap);
  }

  modalBody.append(metaGrid);
  modalPanel.scrollTop = 0;
}

async function renderRecipeCatalog() {
  const recipeList = document.querySelector("[data-recipe-list]");
  const emptyMessage = document.querySelector("[data-recipe-empty]");
  const search = document.querySelector("[data-recipe-search]");
  const sort = document.querySelector("[data-recipe-sort]");
  const separationToggle = document.querySelector("[data-recipe-separation]");
  const metaNote = document.querySelector("[data-recipe-meta]");
  const modal = document.querySelector("[data-item-modal]");
  const modalPanel = document.querySelector("[data-item-modal-panel]");
  const modalBody = document.querySelector("[data-item-modal-body]");
  const modalClose = document.querySelector("[data-item-modal-close]");
  const machineBar = document.querySelector("[data-machine-bar]");

  if (!recipeList || !emptyMessage || !search || !sort || !separationToggle) {
    throw new Error("La page des recettes de la Fonderie est incomplète.");
  }

  const dataUrl = resolveSiteAsset(recipeList.dataset.recipeSource || DATA_URL);
  const [foundryData, bugsData, wavesBugsData] = await Promise.all([
    fetchJsonSafe(dataUrl),
    fetchJsonSafe(BUGS_URL),
    fetchJsonSafe(WAVES_BUGS_URL).catch(() => null),
  ]);

  if (!foundryData) {
    throw new Error(`Impossible de charger ${dataUrl}`);
  }

  applyFoundryPalette(foundryData.palette);

  const imageConfig = buildImageConfig(foundryData);
  const { crafts, craftsById, machineSummaries } = parseCraftCatalog(
    foundryData,
    imageConfig,
  );
  const mobDropsById = parseMobDropsLookup(bugsData, foundryData, imageConfig);

  // Table unifiée uniquement pour résoudre les ingrédients cliquables dans la modale
  const lookupById = new Map([...mobDropsById, ...craftsById]);

  if (metaNote) {
    metaNote.textContent =
      foundryData.meta?.note ||
      `${machineSummaries.length} machines · ${crafts.length} crafts`;
    metaNote.hidden = false;
  }

  const searchIndex = new Map(
    crafts.map((item) => [item, buildSearchText(item, lookupById)]),
  );

  let currentModalItem = null;
  let modalHistory = [];
  let selectedFarmDifficulty = "any";

  const farmContext = {
    wavesBugsData,
    bugLabelLookup: buildBugLabelLookup(wavesBugsData),
    getDifficulty: () => selectedFarmDifficulty,
    setDifficulty: (diff) => {
      selectedFarmDifficulty = diff;
    },
  };

  const openModal = (item, { mode = "reset" } = {}) => {
    if (!modal || !modalPanel || !modalBody || !item) return;

    if (mode === "push" && currentModalItem && currentModalItem !== item) {
      modalHistory.push(currentModalItem);
    } else if (mode === "reset") {
      modalHistory = [];
    }

    currentModalItem = item;

    renderModalContent(modalBody, modalPanel, item, {
      lookupById,
      history: modalHistory,
      farmContext,
      onNavigateToItem: (targetItem) => openModal(targetItem, { mode: "push" }),
      onNavigateBack: () => {
        const previous = modalHistory.pop();
        if (!previous) return;
        openModal(previous, { mode: "pop" });
      },
    });

    if (!modal.open) {
      if (typeof modal.showModal === "function") {
        modal.showModal();
      } else {
        modal.setAttribute("open", "");
      }
    }
  };

  const closeModal = () => {
    currentModalItem = null;
    modalHistory = [];
    if (!modal) return;
    if (typeof modal.close === "function" && modal.open) {
      modal.close();
    } else {
      modal.removeAttribute("open");
    }
  };

  modalClose?.addEventListener("click", closeModal);
  modal?.addEventListener("cancel", () => {
    currentModalItem = null;
    modalHistory = [];
  });
  modal?.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });

  const compareCrafts = (first, second) => {
    const [sortBy, direction] = sort.value.split("-");
    const multiplier = direction === "desc" ? -1 : 1;
    let comparison = 0;

    if (sortBy === "machine") {
      comparison =
        first.machineRank - second.machineRank || first.order - second.order;
    } else if (sortBy === "name") {
      comparison = nameCollator.compare(first.name, second.name);
    } else if (sortBy === "time") {
      const a = first.hasRecipe
        ? first.timeSeconds
        : direction === "desc"
          ? -Infinity
          : Infinity;
      const b = second.hasRecipe
        ? second.timeSeconds
        : direction === "desc"
          ? -Infinity
          : Infinity;
      comparison = a - b;
    } else if (sortBy === "ingredients") {
      const a = first.hasRecipe
        ? first.ingredientCount
        : direction === "desc"
          ? -Infinity
          : Infinity;
      const b = second.hasRecipe
        ? second.ingredientCount
        : direction === "desc"
          ? -Infinity
          : Infinity;
      comparison = a - b;
    }

    return comparison === 0
      ? nameCollator.compare(first.name, second.name)
      : comparison * multiplier;
  };

  const onResetSearch = () => {
    search.value = "";
    search.focus();
    render();
  };

  const machineButtons = [];
  let activeMachineBtn = null;

  if (machineBar) {
    machineBar.replaceChildren();
    for (const machine of machineSummaries) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = machine.label;
      btn.style.setProperty("--step", machine.accent);
      btn.addEventListener("click", () => {
        if (!separationToggle.checked) return;
        const section = recipeList.querySelector(
          `.recipe-machine-section[data-machine="${machine.key}"]`,
        );
        section?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      machineBar.append(btn);
      machineButtons.push([machine.key, btn]);
    }
  }

  const updateMachineBar = () => {
    if (!machineBar) return;

    const isSeparated = separationToggle.checked;
    machineBar.hidden = !isSeparated;
    if (!isSeparated) {
      activeMachineBtn = null;
      return;
    }

    let active = null;
    let activeTop = -Infinity;

    for (const [key, btn] of machineButtons) {
      const section = recipeList.querySelector(
        `.recipe-machine-section[data-machine="${key}"]`,
      );
      const top = section?.getBoundingClientRect().top ?? Infinity;
      const reached = top < window.innerHeight * 0.4;

      btn.disabled = !section;
      btn.classList.toggle("is-reached", reached);

      if (reached && top > activeTop) {
        active = btn;
        activeTop = top;
      }
    }

    machineButtons.forEach(([, btn]) =>
      btn.toggleAttribute("aria-current", btn === active),
    );

    if (active && active !== activeMachineBtn) {
      machineBar.scrollTo({
        left:
          active.offsetLeft - (machineBar.clientWidth - active.offsetWidth) / 2,
        behavior: "smooth",
      });
    }
    activeMachineBtn = active;
  };

  const render = () => {
    const rawQuery = search.value.trim();
    const query = normalizeKey(rawQuery);
    const visibleCrafts =
      query.length > 0
        ? crafts.filter((item) => searchIndex.get(item).includes(query))
        : crafts;

    const content = [];

    if (query.length > 0) {
      content.push(
        createSearchBanner(rawQuery, visibleCrafts.length, onResetSearch),
      );
    }

    if (visibleCrafts.length > 0) {
      if (separationToggle.checked) {
        const sections = machineSummaries
          .map((machine) => {
            const machineCrafts = visibleCrafts
              .filter((item) => item.machineKey === machine.key)
              .sort(compareCrafts);

            if (machineCrafts.length === 0) return null;

            const section = document.createElement("section");
            section.className = "recipe-machine-section";
            section.dataset.machine = machine.key;

            const banner = createMachineBanner(
              machine,
              machineCrafts.length,
              imageConfig,
            );
            const grid = document.createElement("div");
            grid.className = "items-grid";
            grid.append(
              ...machineCrafts.map((item) => createCraftCard(item, openModal)),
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
        grid.className = "items-grid";
        grid.append(
          ...visibleCrafts
            .slice()
            .sort(compareCrafts)
            .map((item) => createCraftCard(item, openModal)),
        );
        content.push(grid);
      }
    }

    recipeList.replaceChildren(...content);
    emptyMessage.hidden = visibleCrafts.length > 0;
    updateMachineBar();
  };

  search.addEventListener("input", render);
  sort.addEventListener("change", render);
  separationToggle.addEventListener("change", render);
  window.addEventListener("scroll", updateMachineBar, { passive: true });
  window.addEventListener("resize", updateMachineBar);
  render();

  // Ouvre automatiquement la modale si l'URL contient ?item=<id>
  const requestedItemId = new URLSearchParams(window.location.search).get(
    "item",
  );
  if (requestedItemId) {
    const requestedKey = normalizeKey(requestedItemId);
    const requestedItem =
      craftsById.get(requestedKey) ||
      crafts.find((item) => normalizeKey(item.name) === requestedKey);
    if (requestedItem) {
      openModal(requestedItem, { mode: "reset" });
    }
  }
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