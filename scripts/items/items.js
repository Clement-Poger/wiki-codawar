const DEFAULT_CHEST_STATS_URL = "../../data/chest-stats.json";
const INVENTORY_URL = "../../data/inventory.json";
const TOWERS_URL = "../../data/towers.json";
const CANVAS_INVENTORY_URL = "../../data/canvas-inventory.json";
const CANVAS_TOOLS_URL = "../../data/canvas-tools.json";
const BUGS_URL = "../../data/bugs.json";
const FOUNDRY_STATS_URL = "../../data/foundry-stats.json";

const BIG_ITEM_IMAGE_BASE = "../../assets/img/Machine/Asset_items/Asset_big_item/";

// Liens vers Tower-Defense et vers la future page Fonderie
const BUG_DETAIL_URL = "../../wiki/tower-defense/bug-detail.html";
const BUGS_LIST_URL = "../../wiki/tower-defense/bugs.html";

// Passe à true dès que la page des crafts de la Fonderie sera créée
const FOUNDRY_CRAFT_PAGE_ENABLED = false;
const FOUNDRY_CRAFT_URL = "../../wiki/fonderie/crafts.html";

function buildBugDetailUrl(bugId) {
  if (!bugId) return BUGS_LIST_URL;
  return `${BUG_DETAIL_URL}?id=${encodeURIComponent(bugId)}`;
}

function buildFoundryCraftUrl(itemId) {
  if (!itemId) return FOUNDRY_CRAFT_URL;
  return `${FOUNDRY_CRAFT_URL}?item=${encodeURIComponent(itemId)}`;
}

function buildBigItemImageUrl(fileName) {
  if (!fileName) return "";
  return `${BIG_ITEM_IMAGE_BASE}${encodeURIComponent(fileName)}`;
}

// Sprites et noms français exacts des drops de mobs (bugs.json + carotte)
const MOB_DROP_CATALOG = {
  "stack-trace-curl": {
    name: "Copeau de stack trace",
    file: "big_copeau_de_stack_trace_sprite.png"
  },
  "thread-spool": {
    name: "Fil de thread",
    file: "big_fil_de_thread_sprite.png"
  },
  "shell-scale": {
    name: "Écaille de carapace",
    file: "big_ecaille_de_carapace_sprite.png"
  },
  "swarm-cluster": {
    name: "Grappe d'essaim",
    file: "big_grappe_d_essaim_sprite.png"
  },
  "forked-branch": {
    name: "Branche fourchue",
    file: "big_branche_fourchue_sprite.png"
  },
  "private-key": {
    name: "Clé privée",
    file: "big_cle_privee_sprite.png"
  },
  "zombie-residue": {
    name: "Résidu de zombie",
    file: "big_residu_de_zombie_sprite.png"
  },
  "uncertain-quark": {
    name: "Quark incertain",
    file: "big_quark_incertain_sprite.png"
  },
  "jammed-semaphore": {
    name: "Sémaphore grippé",
    file: "notsurebig_semaphore_grippe_sprite.png"
  },
  "wild-patch": {
    name: "Rustine sauvage",
    file: "notsurebig_rustine_sauvage_sprite.png"
  },
  "spam-bundle": {
    name: "Paquet de pourriel",
    file: "big_paquet_de_pourriel_sprite.png"
  },
  "null-pointer": {
    name: "Pointeur nul",
    file: "notsurebig_pointeur_null_sprite.png"
  },
  "rootkit-root": {
    name: "Racine root",
    file: "notsurebig_racine_root_sprite.png"
  },
  "core-legacy-code": {
    name: "Noyau de Legacy Code",
    file: "big_noyau_de_legacy_code_sprite.png"
  },
  "core-spaghetti-code": {
    name: "Noyau de Spaghetti Code",
    file: "big_noyau_de_spaguetti_code_sprite.png"
  },
  "core-blue-screen": {
    name: "Noyau de Blue Screen",
    file: "big_noyau_de_blue_screen_sprite.png"
  },
  "core-zero-day": {
    name: "Noyau de Zero Day",
    file: "big_noyau_de_zero_day_sprite.png"
  },
  "core-backlog-queen": {
    name: "Noyau de la Reine",
    file: "big_noyau_de_la_reine_sprite.png"
  },
  "core-end-of-life": {
    name: "Noyau de End of Life",
    file: "big_noyau_de_end_of_life_sprite.png"
  },
  "core-dump": {
    name: "Carotte de core dump",
    file: "big_carotte_de_core_dump_sprite.png"
  }
};

// Sprites et noms français exacts des items de la Forge (foundry-stats.json)
const FOUNDRY_ITEM_CATALOG = {
  "scrap": {
    name: "Limaille",
    file: "big_limaille_sprite.png",
    kind: "Ressource Forge"
  },
  "ingot": {
    name: "Lingot",
    file: "big_lingot_sprite.png",
    kind: "Métal forgé"
  },
  "alloy-power": {
    name: "Alliage de braise",
    file: "big_alliage_de_braise_sprite.png",
    kind: "Alliage · Puissance"
  },
  "alloy-cadence": {
    name: "Alliage de foudre",
    file: "big_alliage_de_foudre_sprite.png",
    kind: "Alliage · Cadence"
  },
  "alloy-range": {
    name: "Alliage de verre",
    file: "big_alliage_de_verre_sprite.png",
    kind: "Alliage · Portée"
  },
  "alloy-critical": {
    name: "Alliage de cristal",
    file: "big_alliage_de_cristal_sprite.png",
    kind: "Alliage · Critique"
  },
  "alloy-control": {
    name: "Alliage de givre",
    file: "big_alliage_de_givre_sprite.png",
    kind: "Alliage · Contrôle"
  },
  "alloy-area": {
    name: "Alliage de soufre",
    file: "big_alliage_de_souffre_sprite.png",
    kind: "Alliage · Zone"
  },
  "refined-alloy-power": {
    name: "Alliage raffiné de braise",
    file: "big_alliage_raffine_de_braise_sprite.png",
    kind: "Alliage raffiné · Puissance"
  },
  "refined-alloy-cadence": {
    name: "Alliage raffiné de foudre",
    file: "big_alliage_raffine_de_foudre_sprite.png",
    kind: "Alliage raffiné · Cadence"
  },
  "refined-alloy-range": {
    name: "Alliage raffiné de verre",
    file: "big_alliage_raffine_de_verre_sprite.png",
    kind: "Alliage raffiné · Portée"
  },
  "refined-alloy-critical": {
    name: "Alliage raffiné de cristal",
    file: "big_alliage_raffine_de_cristal_sprite.png",
    kind: "Alliage raffiné · Critique"
  },
  "refined-alloy-control": {
    name: "Alliage raffiné de givre",
    file: "big_alliage_raffine_de_givre_sprite.png",
    kind: "Alliage raffiné · Contrôle"
  },
  "refined-alloy-area": {
    name: "Alliage raffiné de soufre",
    file: "big_alliage_raffine_de_souffre_sprite.png",
    kind: "Alliage raffiné · Zone"
  },
  "report": {
    name: "Rapport d'autopsie",
    file: "big_rapport_d_autopsie_sprite.png",
    kind: "Analyse"
  },
  "shards-legacy-code": {
    name: "Éclats de Legacy Code",
    file: "big_eclats_de_legacy_code_sprite.png",
    kind: "Éclats de boss"
  },
  "shards-spaghetti-code": {
    name: "Éclats de Spaghetti Code",
    file: "big_eclats_de_spaguetti_code_sprite.png",
    kind: "Éclats de boss"
  },
  "shards-blue-screen": {
    name: "Éclats de Blue Screen",
    file: "big_eclats_de_blue_screen_sprite.png",
    kind: "Éclats de boss"
  },
  "shards-zero-day": {
    name: "Éclats de Zero Day",
    file: "big_eclats_de_zero-day_sprite.png",
    kind: "Éclats de boss"
  },
  "shards-backlog-queen": {
    name: "Éclats de Reine",
    file: "big_eclats_de_reine_sprite.png",
    kind: "Éclats de boss"
  },
  "shards-end-of-life": {
    name: "Éclats de End of Life",
    file: "big_eclats_de_end_of_life_sprite.png",
    kind: "Éclats de boss"
  },
  "flux": {
    name: "Flux",
    file: "big_flux_sprite.png",
    kind: "Composant Forge"
  },
  "rivet": {
    name: "Rivet",
    file: "big_rivet_sprite.png",
    kind: "Composant Forge"
  },
  "master-rivet": {
    name: "Rivet de maître",
    file: "big_rivet_de_maitre_sprite.png",
    kind: "Composant avancé"
  },
  "patch": {
    name: "Correctif",
    file: "big_correctif_sprite.png",
    kind: "Module"
  },
  "script": {
    name: "Script",
    file: "big_script_sprite.png",
    kind: "Module"
  },
  "library": {
    name: "Bibliothèque",
    file: "big_bibliotheque_sprite.png",
    kind: "Module"
  },
  "microservice": {
    name: "Microservice",
    file: "big_microservice_sprite.png",
    kind: "Module avancé"
  },
  "release-candidate": {
    name: "Release Candidate",
    file: "notsurebig_release_candidate_sprite.png",
    kind: "Module ultime"
  },
  "template-ricochet": {
    name: "Gabarit Ricochet",
    file: "big_gabarit_1_sprite.png",
    kind: "Gabarit"
  },
  "template-overcharge": {
    name: "Gabarit Surcharge",
    file: "big_gabarit_2_sprite.png",
    kind: "Gabarit"
  },
  "template-burn": {
    name: "Gabarit Brûlure",
    file: "big_gabarit_3_sprite.png",
    kind: "Gabarit"
  },
  "template-echo": {
    name: "Gabarit Écho",
    file: "big_gabarit_4_sprite.png",
    kind: "Gabarit"
  },
  "template-momentum": {
    name: "Gabarit Élan",
    file: "big_gabarit_5_sprite.png",
    kind: "Gabarit"
  },
  "template-freeze": {
    name: "Gabarit Gel",
    file: "big_gabarit_6_sprite.png",
    kind: "Gabarit"
  },
  "template-fracture": {
    name: "Gabarit Fracture",
    file: "big_gabarit_7_sprite.png",
    kind: "Gabarit"
  },
  "template-plunder": {
    name: "Gabarit Pillage",
    file: "big_gabarit_8_sprite.png",
    kind: "Gabarit"
  }
};

const MACHINE_META = {
  "Goulotte": { label: "Goulotte", rank: 1 },
  "Compilo-Fourneau": { label: "Compilo-Fourneau", rank: 2 },
  "Alambic": { label: "Alambic", rank: 3 },
  "Raffinage": { label: "Raffinage", rank: 4 },
  "Banc de Test": { label: "Banc de Test", rank: 5 },
  "Presse": { label: "Presse", rank: 6 },
  "Etabli": { label: "Établi", rank: 7 }
};

const AFFINITY_VARIANT_LABELS = {
  power: "Braise (Puissance)",
  cadence: "Foudre (Cadence)",
  range: "Verre (Portée)",
  critical: "Cristal (Critique)",
  control: "Givre (Contrôle)",
  area: "Soufre (Zone)"
};

const WILDCARD_INGREDIENT_LABELS = {
  "alloy-*": "Alliage au choix",
  "refined-alloy-*": "Alliage raffiné au choix",
  "shards-*": "Éclats de boss au choix"
};

const nameCollator = new Intl.Collator("fr", { sensitivity: "base" });
const rateFormatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const durationFormatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

const CHEST_DEFINITIONS = [
  { key: "Petite lootbox", label: "Petite lootbox", temporary: false, accent: "var(--color-rarity-rare)" },
  { key: "Lootbox standard", label: "Lootbox standard", temporary: false, accent: "var(--color-rarity-epic)" },
  { key: "Grande lootbox", label: "Grande lootbox", temporary: false, accent: "var(--color-rarity-legendary)" },
  { key: "Lootbox ultime", label: "Lootbox ultime", temporary: false, accent: "var(--color-rarity-mythic)" },
  { key: "1h", label: "Coffre 1 h", temporary: true, accent: "var(--color-rarity-uncommon)" },
  { key: "quotidien", label: "Coffre journalier", temporary: true, accent: "var(--accent)" }
];

const RARITY_ORDER = [
  { key: "common", label: "Commun", group: "rarity", aliases: ["common", "commun", "commune"] },
  { key: "uncommon", label: "Peu commun", group: "rarity", aliases: ["uncommon", "peu commun", "peu commune"] },
  { key: "rare", label: "Rare", group: "rarity", aliases: ["rare"] },
  { key: "epic", label: "Épique", group: "rarity", aliases: ["epic", "epique"] },
  { key: "legendary", label: "Légendaire", group: "rarity", aliases: ["legendary", "legendaire"] },
  { key: "mythic", label: "Mythique", group: "rarity", aliases: ["mythic", "mythique"] },
  { key: "limited", label: "Limitée", group: "rarity", aliases: ["limited", "limite", "limitee"] },
  { key: "secret", label: "Secrète", group: "rarity", aliases: ["secret", "secrete"] },
  { key: "time-skip", label: "Saut dans le temps", group: "special", aliases: ["time-skip", "saut dans le temps"] },
  { key: "mob-drop", label: "Drops de mobs", group: "special", aliases: ["mob-drop", "drop de mobs", "drops de mobs"] },
  { key: "forge", label: "Crafts de la Forge", group: "special", aliases: ["forge", "fonderie", "craft forge", "crafts de la forge"] }
];

const RARITY_LOOKUP = new Map();
RARITY_ORDER.forEach((entry, rank) => {
  for (const alias of entry.aliases) {
    RARITY_LOOKUP.set(normalizeKey(alias), { ...entry, rank });
  }
});

const TIME_SKIP_ORDER = new Map([
  ["saut dans le temps (2h)", 1],
  ["saut dans le temps (2 h)", 1],
  ["saut dans le temps (6h)", 2],
  ["saut dans le temps (6 h)", 2],
  ["saut dans le temps (12h)", 3],
  ["saut dans le temps (12 h)", 3],
  ["saut dans le temps (1 jour)", 4]
]);

const ASSET_ALIASES = new Map([
  ["ci/cd pipeline", "ci/cd"],
  ["rm -rf", "rm-rf"],
  ["pixel scintillant", "pixel shiny"],
  ["pixel arc-en-ciel", "pixel rainbow"],
  ["auto (masque)", "auto masque"],
  ["texte", "lettre"],
  ["multi ouvertures", "multi-ouvertures"],
  ["saut dans le temps (2 h)", "saut dans le temps (2h)"],
  ["saut dans le temps (6 h)", "saut dans le temps (6h)"],
  ["saut dans le temps (12 h)", "saut dans le temps (12h)"]
]);

function normalizeKey(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function formatSlugName(slug) {
  return String(slug ?? "")
    .replace(/[-_]+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatDuration(seconds) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value <= 0) return "";
  return `${durationFormatter.format(value)} s`;
}

function getMachineLabel(machineKey) {
  return MACHINE_META[machineKey]?.label || machineKey || "Fonderie";
}

function getMachineRank(machineKey) {
  return MACHINE_META[machineKey]?.rank ?? 99;
}

function formatBugArrival(arrival) {
  if (!arrival || typeof arrival !== "object") {
    return { label: "", wave: Number.POSITIVE_INFINITY, isSpawn: false };
  }

  const wave = Number.isFinite(Number(arrival.wave))
    ? Number(arrival.wave)
    : Number.POSITIVE_INFINITY;

  if (arrival.kind === "wave" && Number.isFinite(wave)) {
    return { label: `Vague ${wave}`, wave, isSpawn: false };
  }

  if (arrival.kind === "boss" && Number.isFinite(wave)) {
    return { label: `Boss · Vague ${wave}`, wave, isSpawn: false };
  }

  if (arrival.kind === "final" && Number.isFinite(wave)) {
    return { label: `Boss final · Vague ${wave}`, wave, isSpawn: false };
  }

  if (arrival.kind === "spawn") {
    return { label: "Invoqué", wave: Number.POSITIVE_INFINITY, isSpawn: true };
  }

  return { label: "", wave, isSpawn: false };
}

function resolveRarity(rawRarity, fallbackLabel = "") {
  const candidates = [rawRarity, fallbackLabel].filter(Boolean);
  for (const candidate of candidates) {
    const match = RARITY_LOOKUP.get(normalizeKey(candidate));
    if (match) return match;
  }

  return {
    key: "other",
    label: fallbackLabel || rawRarity || "Autre",
    group: "special",
    rank: RARITY_ORDER.length
  };
}

function resolveAssetPath(rawPath) {
  if (!rawPath) return "";
  if (/^(https?:|\/|\.\.\/)/.test(rawPath)) return rawPath;
  return `../${rawPath.replace(/^\.\//, "")}`;
}

function getInitials(name) {
  const words = String(name ?? "")
    .replace(/[()]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function formatRate(rate) {
  return `${rateFormatter.format(rate)} %`;
}

async function fetchJsonSafe(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

function buildMetadataCatalog(inventoryData, towersData, canvasInventoryData, canvasToolsData) {
  const index = new Map();
  const byId = new Map();
  const entries = [];

  const register = (entry) => {
    const key = normalizeKey(entry.name);
    if (!key) return;
    index.set(key, entry);
    if (entry.id) {
      byId.set(normalizeKey(entry.id), entry);
    }
    entries.push(entry);
  };

  if (towersData && typeof towersData === "object") {
    for (const tower of Object.values(towersData)) {
      if (!tower?.name) continue;
      const rarityMeta = resolveRarity(tower.rarity);
      register({
        id: tower.id || "",
        name: tower.name,
        rarity: rarityMeta.key,
        rarityLabel: rarityMeta.label,
        rarityRank: rarityMeta.rank,
        shopRarity: "",
        image: resolveAssetPath(tower.gif),
        fallback: "",
        kind: "Tour",
        price: "",
        desc: tower.desc || "",
        obtain: "Hors coffres",
        obtainNote: "Cette tour ne s'obtient pas dans les coffres ou lootboxes."
      });
    }
  }

  if (Array.isArray(canvasInventoryData)) {
    for (const entry of canvasInventoryData) {
      if (!entry?.name) continue;
      const rarityMeta = resolveRarity(entry.rarity, entry.rarityLabel);
      register({
        id: entry.id || "",
        name: entry.name,
        rarity: rarityMeta.key,
        rarityLabel: rarityMeta.label,
        rarityRank: rarityMeta.rank,
        shopRarity: "",
        image: resolveAssetPath(entry.image),
        fallback: entry.fallback || "",
        kind: "Canvas",
        price: entry.price || "",
        desc: entry.desc || "Objet utilisable sur le Canvas.",
        obtain: entry.obtain || "Hors coffres",
        obtainNote: entry.obtainNote || "Cet objet ne s'obtient pas dans les coffres ou lootboxes."
      });
    }
  }

  if (Array.isArray(canvasToolsData)) {
    for (const entry of canvasToolsData) {
      if (!entry?.name) continue;
      const rarityMeta = resolveRarity(entry.rarity, entry.rarityLabel);
      register({
        id: entry.id || "",
        name: entry.name,
        rarity: rarityMeta.key,
        rarityLabel: rarityMeta.label,
        rarityRank: rarityMeta.rank,
        shopRarity: "",
        image: resolveAssetPath(entry.image),
        fallback: entry.fallback || "",
        kind: "Outil Canvas",
        price: entry.price || "",
        desc: entry.desc || "Outil spécial utilisable sur le Canvas.",
        obtain: entry.obtain || "Hors coffres",
        obtainNote: entry.obtainNote || "Cet outil ne s'obtient pas dans les coffres ou lootboxes."
      });
    }
  }

  if (Array.isArray(inventoryData)) {
    for (const entry of inventoryData) {
      if (!entry?.name) continue;
      const rarityMeta = resolveRarity(entry.rarity, entry.rarityLabel);
      register({
        id: entry.id || "",
        name: entry.name,
        rarity: rarityMeta.key,
        rarityLabel: entry.rarityLabel || rarityMeta.label,
        rarityRank: rarityMeta.rank,
        shopRarity: entry.shopRarity || "",
        image: resolveAssetPath(entry.image),
        fallback: entry.fallback || "",
        kind: entry.kind || "Objet",
        price: entry.price || "",
        desc: entry.desc || "",
        obtain: entry.obtain || "Hors coffres",
        obtainNote: entry.obtainNote || "Cet objet ne s'obtient pas dans les coffres ou lootboxes."
      });
    }
  }

  return { index, byId, entries };
}

function lookupMetadata(itemName, metaIndex) {
  const key = normalizeKey(itemName);
  const direct = metaIndex.get(key);
  if (direct) return direct;

  const alias = ASSET_ALIASES.get(key);
  if (alias && metaIndex.has(alias)) {
    return metaIndex.get(alias);
  }

  return null;
}

function parseBugDrops(bugsData, foundryData, metadataCatalog, matchedMetaKeys) {
  const mobDropCategory = resolveRarity("mob-drop");
  const dropsMap = new Map();

  if (bugsData && typeof bugsData === "object") {
    const bugEntries = Array.isArray(bugsData)
      ? bugsData.map((bug) => [bug?.id || "", bug])
      : Object.entries(bugsData);

    for (const [entryKey, bug] of bugEntries) {
      if (!bug || !bug.drop) continue;

      const bugId = bug.id || entryKey;
      const rawDrops = Array.isArray(bug.drop) ? bug.drop : [bug.drop];
      const arrivalInfo = formatBugArrival(bug.arrival);
      const glintRarity = resolveRarity(bug["glint-color"], "Drop de mobs");
      const visualRarity = glintRarity.key === "other" ? "mob-drop" : glintRarity.key;
      const visualRarityLabel = glintRarity.key === "other" ? "Drop de mobs" : glintRarity.label;
      const visualRarityRank = glintRarity.rank;
      const bugType = bug.type || "Bug";

      for (const rawDrop of rawDrops) {
        const dropSlug = typeof rawDrop === "string"
          ? rawDrop.trim()
          : String(rawDrop?.id || rawDrop?.name || "").trim();
        if (!dropSlug) continue;

        const dropKey = normalizeKey(dropSlug);
        const catalogEntry = MOB_DROP_CATALOG[dropSlug] || MOB_DROP_CATALOG[dropKey] || null;
        const override =
          metadataCatalog.byId.get(dropKey) ||
          (catalogEntry ? lookupMetadata(catalogEntry.name, metadataCatalog.index) : null) ||
          lookupMetadata(formatSlugName(dropSlug), metadataCatalog.index);

        if (override) {
          matchedMetaKeys.add(normalizeKey(override.name));
          if (override.id) matchedMetaKeys.add(normalizeKey(override.id));
        }

        if (!dropsMap.has(dropKey)) {
          const defaultFile = `big_${dropSlug.replace(/-/g, "_")}_sprite.png`;
          const imagePath =
            override?.image ||
            buildBigItemImageUrl(catalogEntry?.file || defaultFile);

          dropsMap.set(dropKey, {
            id: dropSlug,
            name: override?.name || catalogEntry?.name || formatSlugName(dropSlug),
            rarity: mobDropCategory.key,
            rarityLabel: mobDropCategory.label,
            rarityRank: mobDropCategory.rank,
            visualRarity,
            visualRarityLabel,
            visualRarityRank,
            shopRarity: "",
            kind: bugType === "Boss" ? "Drop de boss" : "Drop de mob",
            price: "",
            desc: override?.desc || "",
            image: imagePath,
            fallback: override?.fallback || "",
            obtain: "Drop de mobs",
            obtainNote: "",
            isMobDrop: true,
            isForgeItem: false,
            forge: null,
            usedIn: [],
            minWave: arrivalInfo.wave,
            primaryMob: null,
            mobSources: [],
            drops: []
          });
        }

        const item = dropsMap.get(dropKey);
        if (arrivalInfo.wave < item.minWave) {
          item.minWave = arrivalInfo.wave;
        }

        const mobName = bug.name || formatSlugName(bugId);
        if (!item.mobSources.some((src) => src.id === bugId)) {
          item.mobSources.push({
            id: bugId,
            name: mobName,
            type: bugType,
            arrivalLabel: arrivalInfo.label,
            wave: arrivalInfo.wave,
            isSpawn: arrivalInfo.isSpawn,
            url: buildBugDetailUrl(bugId)
          });
        }
      }
    }
  }

  for (const item of dropsMap.values()) {
    // Mob principal en premier : jamais un spawn, puis la vague la plus basse
    item.mobSources.sort((a, b) => {
      if (a.isSpawn !== b.isSpawn) return a.isSpawn ? 1 : -1;
      if (a.wave !== b.wave) return a.wave - b.wave;
      return nameCollator.compare(a.name, b.name);
    });
    item.primaryMob = item.mobSources[0] || null;
  }

  // Carotte de core dump (utilisée par le Banc de Test, drop partagé par plusieurs mobs)
  if (foundryData?.images?.items && "core-dump" in foundryData.images.items && !dropsMap.has("core-dump")) {
    const coreDumpEntry = MOB_DROP_CATALOG["core-dump"];
    dropsMap.set("core-dump", {
      id: "core-dump",
      name: coreDumpEntry.name,
      rarity: mobDropCategory.key,
      rarityLabel: mobDropCategory.label,
      rarityRank: mobDropCategory.rank,
      visualRarity: "uncommon",
      visualRarityLabel: "Peu commun",
      visualRarityRank: resolveRarity("uncommon").rank,
      shopRarity: "",
      kind: "Drop partagé",
      price: "",
      desc: "Ressource obtenue sur plusieurs bugs et analysée au Banc de Test.",
      image: buildBigItemImageUrl(coreDumpEntry.file),
      fallback: "",
      obtain: "Plusieurs mobs",
      obtainNote: "",
      isMobDrop: true,
      isForgeItem: false,
      forge: null,
      usedIn: [],
      minWave: 1,
      primaryMob: {
        id: "",
        name: "Plusieurs mobs",
        type: "Bug",
        arrivalLabel: "",
        wave: Number.POSITIVE_INFINITY,
        isSpawn: false,
        url: BUGS_LIST_URL
      },
      mobSources: [],
      drops: []
    });
  }

  return [...dropsMap.values()];
}

function parseFoundryItems(foundryData, metadataCatalog, matchedMetaKeys) {
  if (!foundryData || typeof foundryData !== "object") return [];

  const forgeCategory = resolveRarity("forge");
  const recipesByItemId = new Map();
  const machineImages = foundryData.images?.machines || {};
  const itemImagesFromJson = foundryData.images?.items || {};

  if (foundryData.machines && typeof foundryData.machines === "object") {
    for (const [machineKey, recipes] of Object.entries(foundryData.machines)) {
      if (!recipes || typeof recipes !== "object") continue;
      for (const [recipeKey, recipe] of Object.entries(recipes)) {
        const resultId = recipe?.result?.item || recipeKey;
        if (!resultId) continue;

        recipesByItemId.set(resultId, {
          machineKey,
          machineLabel: getMachineLabel(machineKey),
          machineRank: getMachineRank(machineKey),
          machineImage: resolveAssetPath(machineImages[machineKey] || ""),
          ingredients: Array.isArray(recipe.ingredients) ? recipe.ingredients : [],
          outputQuantity: Number(recipe?.result?.quantity) || 1,
          timeSeconds: Number(recipe.time_seconds) || 0,
          steps: Number(recipe.steps) || 0,
          unlock: recipe.unlock || null
        });
      }
    }
  }

  // Inclut toutes les recettes de machines (y compris scrap / Goulotte) + craftable_items (y compris alliages raffinés)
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

  const items = [];
  let orderIndex = 0;

  for (const itemId of orderedIds) {
    orderIndex += 1;
    const normalizedId = normalizeKey(itemId);
    const catalogEntry = FOUNDRY_ITEM_CATALOG[itemId] || FOUNDRY_ITEM_CATALOG[normalizedId] || null;
    const override =
      metadataCatalog.byId.get(normalizedId) ||
      (catalogEntry ? lookupMetadata(catalogEntry.name, metadataCatalog.index) : null);

    if (override) {
      matchedMetaKeys.add(normalizeKey(override.name));
      if (override.id) matchedMetaKeys.add(normalizeKey(override.id));
    }

    const recipe = recipesByItemId.get(itemId) || null;
    const isRefinedAlloy = itemId.startsWith("refined-alloy-");
    const machineKey = recipe?.machineKey || (isRefinedAlloy ? "Raffinage" : "Fonderie");
    const machineLabel = getMachineLabel(machineKey);
    const machineRank = getMachineRank(machineKey);

    const jsonImage = itemImagesFromJson[itemId] ? resolveAssetPath(itemImagesFromJson[itemId]) : "";
    const defaultFile = `big_${itemId.replace(/-/g, "_")}_sprite.png`;
    const imagePath =
      override?.image ||
      jsonImage ||
      buildBigItemImageUrl(catalogEntry?.file || defaultFile);

    const displayName = override?.name || catalogEntry?.name || formatSlugName(itemId);
    const kind = override?.kind || catalogEntry?.kind || "Craft Forge";

    items.push({
      id: itemId,
      name: displayName,
      rarity: forgeCategory.key,
      rarityLabel: forgeCategory.label,
      rarityRank: forgeCategory.rank,
      visualRarity: "forge",
      visualRarityLabel: machineLabel,
      visualRarityRank: machineRank,
      shopRarity: "",
      kind,
      price: "",
      desc: override?.desc || "",
      image: imagePath,
      fallback: override?.fallback || "",
      obtain: `Forge · ${machineLabel}`,
      obtainNote: recipe
        ? `Fabriqué dans la machine ${machineLabel}.`
        : "Objet de la Fonderie (recette détaillée à venir).",
      isMobDrop: false,
      isForgeItem: true,
      forge: {
        order: orderIndex,
        machineKey,
        machineLabel,
        machineRank,
        machineImage: recipe?.machineImage || "",
        ingredients: recipe?.ingredients || [],
        outputQuantity: recipe?.outputQuantity || 1,
        timeSeconds: recipe?.timeSeconds || 0,
        steps: recipe?.steps || 0,
        unlock: recipe?.unlock || null,
        hasRecipe: Boolean(recipe),
        futureUrl: buildFoundryCraftUrl(itemId)
      },
      usedIn: [],
      minWave: Number.POSITIVE_INFINITY,
      primaryMob: null,
      mobSources: [],
      drops: []
    });
  }

  return items;
}

function linkFoundryUsage(items) {
  const byId = new Map();
  for (const item of items) {
    if (item.id) {
      byId.set(normalizeKey(item.id), item);
    }
  }

  for (const item of items) {
    if (!item.isForgeItem || !item.forge?.ingredients?.length) continue;

    for (const ingredient of item.forge.ingredients) {
      const targetIds = Array.isArray(ingredient.options) && ingredient.options.length > 0
        ? ingredient.options
        : [ingredient.item];

      for (const rawTargetId of targetIds) {
        const target = byId.get(normalizeKey(rawTargetId));
        if (!target || target === item) continue;
        if (!target.usedIn.some((entry) => entry.item.id === item.id)) {
          target.usedIn.push({
            item,
            quantity: Number(ingredient.quantity) || 1
          });
        }
      }
    }
  }

  return byId;
}

function parseCatalog(chestStats, metadataCatalog, bugsData, foundryData) {
  const chestList = CHEST_DEFINITIONS.filter((chest) => chest.key in chestStats);
  for (const key of Object.keys(chestStats)) {
    if (!chestList.some((chest) => chest.key === key)) {
      chestList.push({
        key,
        label: key,
        temporary: false,
        accent: "var(--accent)"
      });
    }
  }

  const chests = [];
  const itemsMap = new Map();
  const matchedMetaKeys = new Set();

  for (const chestDef of chestList) {
    const groups = chestStats[chestDef.key];
    if (!groups || typeof groups !== "object") continue;

    const guaranteesMap = groups.Garantie && typeof groups.Garantie === "object"
      ? groups.Garantie
      : {};

    const chestRarities = [];
    const chestExtras = [];
    const chestGuarantees = [];

    for (const [rarityName, count] of Object.entries(guaranteesMap)) {
      const parsedCount = Number(count);
      if (!Number.isFinite(parsedCount) || parsedCount <= 0) continue;
      const meta = resolveRarity(rarityName);
      chestGuarantees.push({
        key: meta.key,
        label: meta.label,
        rank: meta.rank,
        count: parsedCount
      });
    }
    chestGuarantees.sort((a, b) => a.rank - b.rank);

    for (const [groupName, entries] of Object.entries(groups)) {
      if (groupName === "Garantie" || !entries || typeof entries !== "object") {
        continue;
      }

      if (groupName === "Coffre supérieur" || groupName.startsWith("Lot de consolation")) {
        const extraRate = Number(entries.Global);
        if (Number.isFinite(extraRate) && extraRate > 0) {
          chestExtras.push({ label: groupName, rate: extraRate });
        }
        continue;
      }

      const rarityMeta = resolveRarity(groupName);
      const globalRate = Number(entries.Global);
      if (Number.isFinite(globalRate) && globalRate > 0) {
        chestRarities.push({
          key: rarityMeta.key,
          label: rarityMeta.label,
          rank: rarityMeta.rank,
          rate: globalRate
        });
      }

      const pity = Number(guaranteesMap[groupName]) || 0;

      for (const [itemName, rawRate] of Object.entries(entries)) {
        if (itemName === "Global") continue;
        const rate = Number(rawRate);
        if (!Number.isFinite(rate) || rate <= 0) continue;

        const id = normalizeKey(itemName);
        if (!itemsMap.has(id)) {
          const meta = lookupMetadata(itemName, metadataCatalog.index);
          if (meta) {
            matchedMetaKeys.add(normalizeKey(meta.name));
            if (meta.id) matchedMetaKeys.add(normalizeKey(meta.id));
          }
          matchedMetaKeys.add(id);

          itemsMap.set(id, {
            id: meta?.id || id,
            name: meta?.name || itemName,
            rarity: rarityMeta.key,
            rarityLabel: rarityMeta.label,
            rarityRank: rarityMeta.rank,
            visualRarity: rarityMeta.key,
            visualRarityLabel: meta?.shopRarity || rarityMeta.label,
            visualRarityRank: rarityMeta.rank,
            shopRarity: meta?.shopRarity || "",
            kind: meta?.kind || (rarityMeta.key === "time-skip" ? "Saut dans le temps" : "Objet"),
            price: meta?.price || "",
            desc: meta?.desc || "",
            image: meta?.image || "",
            fallback: meta?.fallback || "",
            obtain: "",
            obtainNote: "",
            isMobDrop: false,
            isForgeItem: false,
            forge: null,
            usedIn: [],
            minWave: Number.POSITIVE_INFINITY,
            primaryMob: null,
            mobSources: [],
            drops: []
          });
        }

        itemsMap.get(id).drops.push({
          chestKey: chestDef.key,
          chestLabel: chestDef.label,
          temporary: chestDef.temporary,
          rate,
          pity
        });
      }
    }

    chestRarities.sort((a, b) => a.rank - b.rank);

    chests.push({
      ...chestDef,
      rarities: chestRarities,
      extras: chestExtras,
      guarantees: chestGuarantees
    });
  }

  // Drops issus de bugs.json
  const mobDrops = parseBugDrops(bugsData, foundryData, metadataCatalog, matchedMetaKeys);
  for (const dropItem of mobDrops) {
    itemsMap.set(`mob-drop:${normalizeKey(dropItem.id)}`, dropItem);
  }

  // Crafts issus de foundry-stats.json
  const forgeItems = parseFoundryItems(foundryData, metadataCatalog, matchedMetaKeys);
  for (const forgeItem of forgeItems) {
    itemsMap.set(`forge:${normalizeKey(forgeItem.id)}`, forgeItem);
  }

  // Objets hors coffres (inventory.json, towers.json, canvas)
  for (const meta of metadataCatalog.entries) {
    const metaKey = normalizeKey(meta.name);
    const metaIdKey = meta.id ? normalizeKey(meta.id) : "";
    if (
      matchedMetaKeys.has(metaKey) ||
      (metaIdKey && matchedMetaKeys.has(metaIdKey)) ||
      itemsMap.has(metaKey)
    ) {
      continue;
    }

    itemsMap.set(metaKey, {
      id: meta.id || metaKey,
      name: meta.name,
      rarity: meta.rarity,
      rarityLabel: meta.rarityLabel,
      rarityRank: meta.rarityRank,
      visualRarity: meta.rarity,
      visualRarityLabel: meta.shopRarity || meta.rarityLabel,
      visualRarityRank: meta.rarityRank,
      shopRarity: meta.shopRarity || "",
      kind: meta.kind,
      price: meta.price || "",
      desc: meta.desc,
      image: meta.image,
      fallback: meta.fallback,
      obtain: meta.obtain || "Hors coffres",
      obtainNote: meta.obtainNote || "Cet objet ne s'obtient pas dans les coffres ou lootboxes.",
      isMobDrop: false,
      isForgeItem: false,
      forge: null,
      usedIn: [],
      minWave: Number.POSITIVE_INFINITY,
      primaryMob: null,
      mobSources: [],
      drops: []
    });
  }

  const items = [...itemsMap.values()];
  const itemsById = linkFoundryUsage(items);

  return { chests, items, itemsById };
}

function getActiveItemStats(item, activeChestKeys) {
  if (item.isMobDrop) {
    return {
      drops: [],
      bestRate: 0,
      bestDrops: [],
      isNonChest: true,
      isMobDrop: true,
      isForgeItem: false
    };
  }

  if (item.isForgeItem) {
    return {
      drops: [],
      bestRate: 0,
      bestDrops: [],
      isNonChest: true,
      isMobDrop: false,
      isForgeItem: true
    };
  }

  if (item.drops.length === 0) {
    return {
      drops: [],
      bestRate: 0,
      bestDrops: [],
      isNonChest: true,
      isMobDrop: false,
      isForgeItem: false
    };
  }

  const drops = item.drops.filter(
    (drop) => drop.rate > 0 && activeChestKeys.has(drop.chestKey)
  );
  if (drops.length === 0) return null;

  const bestRate = Math.max(...drops.map((drop) => drop.rate));
  const bestDrops = drops.filter((drop) => drop.rate === bestRate);
  return {
    drops,
    bestRate,
    bestDrops,
    isNonChest: false,
    isMobDrop: false,
    isForgeItem: false
  };
}

function createMediaElement(item) {
  const media = document.createElement("div");
  media.className = "item-media";

  const showFallback = () => {
    media.replaceChildren();
    const fallback = document.createElement("span");
    fallback.className = "item-media-fallback";
    fallback.setAttribute("aria-hidden", "true");
    fallback.textContent = item.fallback || getInitials(item.name);
    media.append(fallback);
  };

  if (item.image) {
    const img = document.createElement("img");
    img.className = "item-media-img";
    img.src = item.image;
    img.alt = item.name;
    img.loading = "lazy";
    img.decoding = "async";
    img.addEventListener("error", showFallback, { once: true });
    media.append(img);
  } else {
    showFallback();
  }

  return media;
}

function createThumbElement(imageSrc, name) {
  const thumb = document.createElement("span");
  thumb.className = "item-ingredient-thumb";

  const showFallback = () => {
    thumb.replaceChildren();
    const text = document.createElement("span");
    text.textContent = getInitials(name);
    thumb.append(text);
  };

  if (imageSrc) {
    const img = document.createElement("img");
    img.src = imageSrc;
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.addEventListener("error", showFallback, { once: true });
    thumb.append(img);
  } else {
    showFallback();
  }

  return thumb;
}

function createChestStatCard(chest, isSelected, onToggleSelect) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "chest-stat-card";
  card.style.setProperty("--chest-accent", chest.accent);
  card.setAttribute("aria-pressed", String(isSelected));
  if (isSelected) card.classList.add("is-selected");
  if (chest.temporary) card.classList.add("is-temporary");

  const header = document.createElement("div");
  header.className = "chest-stat-head";

  const tag = document.createElement("span");
  tag.className = "chest-stat-tag";
  tag.textContent = chest.temporary ? "Temporaire" : "Lootbox";

  const title = document.createElement("h3");
  title.className = "chest-stat-title";
  title.textContent = chest.label;

  header.append(tag, title);
  card.append(header);

  if (chest.rarities.length > 0) {
    const list = document.createElement("ul");
    list.className = "chest-stat-list";

    for (const entry of chest.rarities) {
      const li = document.createElement("li");
      li.className = "chest-stat-row";
      li.dataset.rarity = entry.key;

      const label = document.createElement("span");
      label.className = "chest-stat-label";
      label.textContent = entry.label;

      const value = document.createElement("strong");
      value.className = "chest-stat-value";
      value.textContent = formatRate(entry.rate);

      li.append(label, value);
      list.append(li);
    }

    card.append(list);
  }

  if (chest.extras.length > 0) {
    const extrasWrap = document.createElement("div");
    extrasWrap.className = "chest-stat-extras";

    for (const extra of chest.extras) {
      const row = document.createElement("div");
      row.className = "chest-stat-extra-row";

      const label = document.createElement("span");
      label.textContent = extra.label;

      const value = document.createElement("strong");
      value.textContent = formatRate(extra.rate);

      row.append(label, value);
      extrasWrap.append(row);
    }

    card.append(extrasWrap);
  }

  if (chest.guarantees.length > 0) {
    const pityWrap = document.createElement("div");
    pityWrap.className = "chest-stat-pity";

    const pityTitle = document.createElement("span");
    pityTitle.className = "chest-stat-pity-title";
    pityTitle.textContent = "Garanties";

    const pityList = document.createElement("div");
    pityList.className = "chest-stat-pity-list";

    for (const guarantee of chest.guarantees) {
      const badge = document.createElement("span");
      badge.className = "chest-pity-pill";
      badge.dataset.rarity = guarantee.key;
      badge.textContent = `${guarantee.label} : ${guarantee.count}`;
      pityList.append(badge);
    }

    pityWrap.append(pityTitle, pityList);
    card.append(pityWrap);
  }

  card.addEventListener("click", () => onToggleSelect(chest.key));
  return card;
}

function compareItemsWithinGroup(entryA, entryB, sortValue) {
  const { item: a, stats: statsA } = entryA;
  const { item: b, stats: statsB } = entryB;

  if (sortValue === "rate-desc") {
    if (statsB.bestRate !== statsA.bestRate) return statsB.bestRate - statsA.bestRate;
    return nameCollator.compare(a.name, b.name);
  }

  if (sortValue === "name-desc") {
    return nameCollator.compare(b.name, a.name);
  }

  if (sortValue === "name-asc") {
    return nameCollator.compare(a.name, b.name);
  }

  if (a.rarity === "time-skip" && b.rarity === "time-skip") {
    const orderA = TIME_SKIP_ORDER.get(a.id) ?? TIME_SKIP_ORDER.get(normalizeKey(a.name)) ?? 99;
    const orderB = TIME_SKIP_ORDER.get(b.id) ?? TIME_SKIP_ORDER.get(normalizeKey(b.name)) ?? 99;
    if (orderA !== orderB) return orderA - orderB;
  }

  if (a.isMobDrop && b.isMobDrop) {
    if (a.visualRarityRank !== b.visualRarityRank) {
      return sortValue === "rarity-desc"
        ? b.visualRarityRank - a.visualRarityRank
        : a.visualRarityRank - b.visualRarityRank;
    }
    if (a.minWave !== b.minWave) return a.minWave - b.minWave;
    return nameCollator.compare(a.name, b.name);
  }

  if (a.isForgeItem && b.isForgeItem) {
    if (a.forge.machineRank !== b.forge.machineRank) {
      return a.forge.machineRank - b.forge.machineRank;
    }
    if (a.forge.order !== b.forge.order) {
      return a.forge.order - b.forge.order;
    }
    return nameCollator.compare(a.name, b.name);
  }

  if (a.rarityRank !== b.rarityRank) {
    return sortValue === "rarity-desc"
      ? b.rarityRank - a.rarityRank
      : a.rarityRank - b.rarityRank;
  }

  if (statsB.bestRate !== statsA.bestRate) return statsB.bestRate - statsA.bestRate;
  return nameCollator.compare(a.name, b.name);
}

function getOriginGroup(item, stats) {
  if (!stats.isNonChest) {
    return { key: "origin-chests", label: "Coffres & Lootboxes", rank: 1, rarityAttr: "rare" };
  }
  if (stats.isMobDrop) {
    return { key: "origin-mobs", label: "Drops de mobs", rank: 2, rarityAttr: "mob-drop" };
  }
  if (stats.isForgeItem) {
    return {
      key: `origin-forge-${item.forge.machineKey}`,
      label: `Forge — ${item.forge.machineLabel}`,
      rank: 10 + item.forge.machineRank,
      rarityAttr: "forge"
    };
  }
  return { key: "origin-other", label: "Boutique & Hors coffres", rank: 90, rarityAttr: "other" };
}

function createItemCard(item, stats, selectedOrigin, onOpenModal) {
  const cardRarity = item.visualRarity || item.rarity;
  const isMobDropLink = Boolean(stats.isMobDrop && item.primaryMob);

  const card = document.createElement(isMobDropLink ? "a" : "button");
  if (isMobDropLink) {
    card.href = item.primaryMob.url;
  } else {
    card.type = "button";
  }
  card.className = "item-card";
  card.dataset.rarity = cardRarity;

  const top = document.createElement("div");
  top.className = "item-card-top";

  const badge = document.createElement("span");
  badge.className = "item-rarity-badge";
  badge.dataset.rarity = cardRarity;
  badge.textContent = item.visualRarityLabel || item.shopRarity || item.rarityLabel;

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

  if (isMobDropLink) {
    const mobRow = document.createElement("div");
    mobRow.className = "item-drop-row is-mob-drop";

    const label = document.createElement("span");
    label.textContent = item.mobSources.length > 1 ? "Mob principal" : "Mob";

    const value = document.createElement("strong");
    value.textContent = item.primaryMob.name;

    mobRow.append(label, value);
    dropsWrap.append(mobRow);

    if (item.primaryMob.arrivalLabel) {
      const waveRow = document.createElement("div");
      waveRow.className = "item-drop-row";

      const waveLabel = document.createElement("span");
      waveLabel.textContent = "Apparition";

      const waveValue = document.createElement("strong");
      waveValue.textContent = item.primaryMob.arrivalLabel;

      waveRow.append(waveLabel, waveValue);
      dropsWrap.append(waveRow);
    }
  } else if (stats.isForgeItem) {
    const machineRow = document.createElement("div");
    machineRow.className = "item-drop-row is-forge-item";

    const label = document.createElement("span");
    label.textContent = "Machine";

    const value = document.createElement("strong");
    value.textContent = item.forge.machineLabel;

    machineRow.append(label, value);
    dropsWrap.append(machineRow);

    if (item.forge.timeSeconds > 0) {
      const timeRow = document.createElement("div");
      timeRow.className = "item-drop-row";

      const timeLabel = document.createElement("span");
      timeLabel.textContent = item.forge.outputQuantity > 1
        ? `Production (×${item.forge.outputQuantity})`
        : "Durée";

      const timeValue = document.createElement("strong");
      timeValue.textContent = formatDuration(item.forge.timeSeconds);

      timeRow.append(timeLabel, timeValue);
      dropsWrap.append(timeRow);
    }
  } else if (stats.isNonChest) {
    const row = document.createElement("div");
    row.className = "item-drop-row is-non-chest";

    const label = document.createElement("span");
    label.textContent = item.price ? "Boutique" : "Obtention";

    const value = document.createElement("strong");
    value.textContent = item.price || item.obtain || "Hors coffres";

    row.append(label, value);
    dropsWrap.append(row);
  } else {
    const isSpecificChest =
      selectedOrigin !== "all" &&
      selectedOrigin !== "chests-all" &&
      selectedOrigin !== "none" &&
      selectedOrigin !== "mob-drop" &&
      selectedOrigin !== "forge-all" &&
      !selectedOrigin.startsWith("forge-machine:");

    const visibleDrops = isSpecificChest
      ? stats.drops.filter((drop) => drop.chestKey === selectedOrigin)
      : stats.drops;

    for (const drop of visibleDrops) {
      const row = document.createElement("div");
      row.className = "item-drop-row";
      if (drop.rate === stats.bestRate) {
        row.classList.add("is-best");
      }

      const chestName = document.createElement("span");
      chestName.textContent = drop.chestLabel;

      const rateValue = document.createElement("strong");
      rateValue.textContent = formatRate(drop.rate);

      row.append(chestName, rateValue);
      dropsWrap.append(row);
    }

    if (item.price) {
      const priceRow = document.createElement("div");
      priceRow.className = "item-drop-row";

      const label = document.createElement("span");
      label.textContent = "Boutique";

      const value = document.createElement("strong");
      value.textContent = item.price;

      priceRow.append(label, value);
      dropsWrap.append(priceRow);
    }
  }

  const cta = document.createElement("span");
  cta.className = "item-card-cta";
  if (isMobDropLink) {
    cta.textContent = item.primaryMob.id ? "Voir le mob →" : "Voir les mobs →";
  } else if (stats.isForgeItem) {
    cta.textContent = "Voir le craft →";
  } else {
    cta.textContent = "Voir le détail →";
  }

  card.append(top, showcase, dropsWrap, cta);

  if (!isMobDropLink) {
    card.addEventListener("click", () => onOpenModal(item, { pushHistory: false }));
  }

  return card;
}

function createTargetItemControl(targetItem, quantity, onNavigateToItem, compact = false) {
  const isMobLink = Boolean(targetItem.isMobDrop && targetItem.primaryMob);
  const control = document.createElement(isMobLink ? "a" : "button");

  if (isMobLink) {
    control.href = targetItem.primaryMob.url;
  } else {
    control.type = "button";
    control.addEventListener("click", () => onNavigateToItem(targetItem));
  }

  control.className = compact
    ? "item-ingredient-pill"
    : "item-ingredient-btn";
  control.dataset.rarity = targetItem.visualRarity || targetItem.rarity;

  control.append(createThumbElement(targetItem.image, targetItem.name));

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
    control.append(arrow);
  }

  return control;
}

function renderModalContent(
  modalBody,
  modalPanel,
  item,
  stats,
  { itemsById, history, onNavigateToItem, onNavigateBack }
) {
  const modalRarity = item.visualRarity || item.rarity;
  modalPanel.dataset.rarity = modalRarity;
  modalBody.replaceChildren();

  if (history.length > 0) {
    const previousItem = history[history.length - 1];
    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "item-modal-back";
    backBtn.textContent = `← Retour à ${previousItem.name}`;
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

  const rarityBadge = document.createElement("span");
  rarityBadge.className = "item-rarity-badge";
  rarityBadge.dataset.rarity = modalRarity;
  rarityBadge.textContent = item.visualRarityLabel || item.shopRarity || item.rarityLabel;

  const category = document.createElement("span");
  category.className = "item-modal-category";
  category.textContent = item.kind;

  badges.append(rarityBadge, category);
  titleWrap.append(title, badges);
  header.append(createMediaElement(item), titleWrap);
  modalBody.append(header);

  if (item.desc) {
    const desc = document.createElement("p");
    desc.className = "item-modal-desc";
    desc.textContent = item.desc;
    modalBody.append(desc);
  }

  if (stats.isForgeItem) {
    const forge = item.forge;

    if (forge.ingredients.length > 0) {
      const recipeTitle = document.createElement("h4");
      recipeTitle.className = "item-modal-section-title";
      recipeTitle.textContent = forge.outputQuantity > 1
        ? `Ingrédients (produit ×${forge.outputQuantity})`
        : "Ingrédients requis";
      modalBody.append(recipeTitle);

      const recipeList = document.createElement("div");
      recipeList.className = "item-recipe-list";

      for (const ingredient of forge.ingredients) {
        const qty = Number(ingredient.quantity) || 1;
        const hasOptions = Array.isArray(ingredient.options) && ingredient.options.length > 0;

        if (hasOptions) {
          const groupBox = document.createElement("div");
          groupBox.className = "item-ingredient-group";

          const groupHead = document.createElement("div");
          groupHead.className = "item-ingredient-group-head";

          const groupLabel = document.createElement("span");
          groupLabel.textContent =
            WILDCARD_INGREDIENT_LABELS[ingredient.item] || formatSlugName(ingredient.item);

          const groupQty = document.createElement("strong");
          groupQty.className = "item-ingredient-qty";
          groupQty.textContent = `×${qty}`;

          groupHead.append(groupLabel, groupQty);

          const optionsGrid = document.createElement("div");
          optionsGrid.className = "item-ingredient-options";

          for (const optionId of ingredient.options) {
            const targetItem = itemsById.get(normalizeKey(optionId));
            if (targetItem) {
              optionsGrid.append(
                createTargetItemControl(targetItem, null, onNavigateToItem, true)
              );
            }
          }

          groupBox.append(groupHead, optionsGrid);
          recipeList.append(groupBox);
          continue;
        }

        const targetItem = itemsById.get(normalizeKey(ingredient.item));
        if (targetItem) {
          recipeList.append(
            createTargetItemControl(targetItem, qty, onNavigateToItem, false)
          );
          continue;
        }

        // Ingrédient générique sans fiche dédiée (ex. Débris d'affinité)
        const staticRow = document.createElement("div");
        staticRow.className = "item-ingredient-static";

        const label = document.createElement("span");
        label.className = "item-ingredient-name";
        if (ingredient.item === "affinity-debris") {
          const variantLabel = AFFINITY_VARIANT_LABELS[ingredient.variant] || ingredient.variant || "";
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
        recipeList.append(staticRow);
      }

      modalBody.append(recipeList);
    } else {
      const note = document.createElement("p");
      note.className = "item-modal-note";
      note.textContent = forge.hasRecipe
        ? `Produit automatiquement par la machine ${forge.machineLabel} sans ingrédient.`
        : "Cet objet est fabricable à la Fonderie (détail de la recette à venir).";
      modalBody.append(note);
    }

    // Lien préparé vers la future page Fonderie
    const foundryActionWrap = document.createElement("div");
    foundryActionWrap.className = "item-foundry-action";

    if (FOUNDRY_CRAFT_PAGE_ENABLED) {
      const link = document.createElement("a");
      link.className = "item-foundry-link";
      link.href = forge.futureUrl;
      link.textContent = "Voir dans la Fonderie →";
      foundryActionWrap.append(link);
    } else {
      const pending = document.createElement("span");
      pending.className = "item-foundry-link is-pending";
      pending.dataset.futureHref = forge.futureUrl;
      pending.setAttribute("aria-disabled", "true");
      pending.textContent = "Page Fonderie · Bientôt disponible";
      foundryActionWrap.append(pending);
    }

    modalBody.append(foundryActionWrap);
  } else if (stats.isNonChest) {
    const note = document.createElement("p");
    note.className = "item-modal-note";
    note.textContent = item.obtainNote || "Cet objet ne s'obtient pas dans les coffres ou lootboxes.";
    modalBody.append(note);
  } else {
    const bestBox = document.createElement("div");
    bestBox.className = "item-best-box";

    const bestEyebrow = document.createElement("p");
    bestEyebrow.className = "item-best-eyebrow";
    bestEyebrow.textContent = stats.bestDrops.length > 1
      ? "Meilleurs coffres"
      : "Meilleur coffre";

    const bestValue = document.createElement("p");
    bestValue.className = "item-best-value";
    bestValue.textContent = `${stats.bestDrops.map((d) => d.chestLabel).join(" / ")} — ${formatRate(stats.bestRate)}`;

    const bestSub = document.createElement("p");
    bestSub.className = "item-best-sub";
    const chestCount = stats.drops.length;
    bestSub.textContent = chestCount > 1
      ? `Disponible dans ${chestCount} coffres affichés.`
      : "Disponible uniquement dans ce coffre.";

    bestBox.append(bestEyebrow, bestValue, bestSub);
    modalBody.append(bestBox);

    const sectionTitle = document.createElement("h4");
    sectionTitle.className = "item-modal-section-title";
    sectionTitle.textContent = "Taux d'obtention par coffre";
    modalBody.append(sectionTitle);

    const list = document.createElement("ul");
    list.className = "item-chest-bars";

    for (const drop of stats.drops) {
      const li = document.createElement("li");
      li.className = "item-chest-bar-row";
      if (drop.rate === stats.bestRate) {
        li.classList.add("is-best");
      }

      const head = document.createElement("div");
      head.className = "item-chest-bar-head";

      const name = document.createElement("span");
      name.className = "item-chest-name";
      name.textContent = drop.chestLabel;

      const rate = document.createElement("span");
      rate.className = "item-chest-rate";
      rate.textContent = formatRate(drop.rate);

      head.append(name, rate);

      const track = document.createElement("div");
      track.className = "item-chest-track";

      const fill = document.createElement("div");
      fill.className = "item-chest-fill";
      const widthPercent = stats.bestRate > 0
        ? Math.max(5, Math.round((drop.rate / stats.bestRate) * 100))
        : 0;
      fill.style.width = `${widthPercent}%`;
      track.append(fill);

      li.append(head, track);

      if (drop.pity > 0) {
        const pityNote = document.createElement("p");
        pityNote.className = "item-chest-pity";
        pityNote.textContent = `Garantie ${item.rarityLabel} tous les ${drop.pity} coffres.`;
        li.append(pityNote);
      }

      list.append(li);
    }

    modalBody.append(list);
  }

  // Section "Utilisé dans" si cet objet sert d'ingrédient à d'autres crafts
  if (item.usedIn && item.usedIn.length > 0) {
    const usedTitle = document.createElement("h4");
    usedTitle.className = "item-modal-section-title";
    usedTitle.textContent = "Utilisé dans";
    modalBody.append(usedTitle);

    const usedWrap = document.createElement("div");
    usedWrap.className = "item-ingredient-options item-used-in-list";

    for (const usage of item.usedIn) {
      usedWrap.append(
        createTargetItemControl(usage.item, null, onNavigateToItem, true)
      );
    }

    modalBody.append(usedWrap);
  }

  const metaGrid = document.createElement("dl");
  metaGrid.className = "item-meta-grid";

  const metaEntries = stats.isForgeItem
    ? [
        { label: "Origine", value: "Fonderie" },
        { label: "Machine", value: item.forge.machineLabel },
        { label: "Durée", value: item.forge.timeSeconds > 0 ? formatDuration(item.forge.timeSeconds) : "À venir" },
        { label: "Quantité produite", value: `×${item.forge.outputQuantity}` }
      ]
    : stats.isNonChest
      ? [
          { label: "Rareté", value: item.shopRarity || item.rarityLabel },
          { label: "Catégorie", value: item.kind },
          { label: item.price ? "Prix boutique" : "Obtention", value: item.price || item.obtain || "Hors coffres" },
          { label: "Coffres", value: "Aucun" }
        ]
      : [
          { label: "Rareté", value: item.shopRarity || item.rarityLabel },
          { label: "Catégorie", value: item.kind },
          { label: "Meilleur taux", value: formatRate(stats.bestRate) },
          item.price
            ? { label: "Prix boutique", value: item.price }
            : {
                label: "Coffres actifs",
                value: `${stats.drops.length} ${stats.drops.length > 1 ? "coffres" : "coffre"}`
              }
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

async function initItemsPage() {
  const listContainer = document.querySelector("[data-items-list]");
  if (!listContainer) return;

  const chestsContainer = document.querySelector("[data-chests-list]");
  const tempChestsToggle = document.querySelector("[data-items-temp-chests]");
  const metaEl = document.querySelector("[data-items-meta]");
  const emptyEl = document.querySelector("[data-items-empty]");
  const searchInput = document.querySelector("[data-items-search]");
  const raritySelect = document.querySelector("[data-items-rarity]");
  const chestSelect = document.querySelector("[data-items-chest]");
  const sortSelect = document.querySelector("[data-items-sort]");
  const modal = document.querySelector("[data-item-modal]");
  const modalPanel = document.querySelector("[data-item-modal-panel]");
  const modalBody = document.querySelector("[data-item-modal-body]");
  const modalClose = document.querySelector("[data-item-modal-close]");

  const dataUrl = DEFAULT_CHEST_STATS_URL;

  const [
    chestStats,
    inventoryData,
    towersData,
    canvasInvData,
    canvasToolsData,
    bugsData,
    foundryData
  ] = await Promise.all([
    fetchJsonSafe(dataUrl),
    fetchJsonSafe(INVENTORY_URL),
    fetchJsonSafe(TOWERS_URL),
    fetchJsonSafe(CANVAS_INVENTORY_URL),
    fetchJsonSafe(CANVAS_TOOLS_URL),
    fetchJsonSafe(BUGS_URL),
    fetchJsonSafe(FOUNDRY_STATS_URL)
  ]);

  if (!chestStats) {
    if (emptyEl) {
      emptyEl.textContent = "Impossible de charger les statistiques des coffres.";
      emptyEl.hidden = false;
    }
    return;
  }

  const metadataCatalog = buildMetadataCatalog(
    inventoryData,
    towersData,
    canvasInvData,
    canvasToolsData
  );
  const { chests: allChests, items: allItems, itemsById } = parseCatalog(
    chestStats,
    metadataCatalog,
    bugsData,
    foundryData
  );

  const hasMobDrops = allItems.some((item) => item.isMobDrop);
  const hasForgeItems = allItems.some((item) => item.isForgeItem);
  const hasNonChestItems = allItems.some(
    (item) => !item.isMobDrop && !item.isForgeItem && item.drops.length === 0
  );

  const forgeMachines = [...new Map(
    allItems
      .filter((item) => item.isForgeItem)
      .map((item) => [
        item.forge.machineKey,
        {
          key: item.forge.machineKey,
          label: item.forge.machineLabel,
          rank: item.forge.machineRank
        }
      ])
  ).values()].sort((a, b) => a.rank - b.rank);

  // Remplit le sélecteur Catégorie avec optgroups propres
  if (raritySelect) {
    const presentCategories = new Map();
    for (const item of allItems) {
      if (!presentCategories.has(item.rarity)) {
        const meta = resolveRarity(item.rarity, item.rarityLabel);
        presentCategories.set(item.rarity, {
          key: item.rarity,
          label: item.rarityLabel,
          group: meta.group,
          rank: item.rarityRank
        });
      }
    }

    const sorted = [...presentCategories.values()].sort((a, b) => a.rank - b.rank);
    const rarityEntries = sorted.filter((entry) => entry.group === "rarity");
    const specialEntries = sorted.filter((entry) => entry.group !== "rarity");

    if (rarityEntries.length > 0) {
      const rarityGroup = document.createElement("optgroup");
      rarityGroup.label = "Raretés";
      for (const entry of rarityEntries) {
        const option = document.createElement("option");
        option.value = entry.key;
        option.textContent = entry.label;
        rarityGroup.append(option);
      }
      raritySelect.append(rarityGroup);
    }

    if (specialEntries.length > 0) {
      const specialGroup = document.createElement("optgroup");
      specialGroup.label = "Catégories spéciales";
      for (const entry of specialEntries) {
        const option = document.createElement("option");
        option.value = entry.key;
        option.textContent = entry.label;
        specialGroup.append(option);
      }
      raritySelect.append(specialGroup);
    }
  }

  const getActiveChests = () => {
    const includeTemp = Boolean(tempChestsToggle?.checked);
    return allChests.filter((chest) => includeTemp || !chest.temporary);
  };

  // Remplit le sélecteur Origine avec optgroups (Coffres, Autres origines, Machines Forge)
  const syncOriginSelect = (activeChests) => {
    if (!chestSelect) return;
    const previousValue = chestSelect.value;
    chestSelect.replaceChildren();

    const defaultOption = document.createElement("option");
    defaultOption.value = "all";
    defaultOption.textContent = "Toutes les origines";
    chestSelect.append(defaultOption);

    const chestsGroup = document.createElement("optgroup");
    chestsGroup.label = "Coffres & Lootboxes";

    const allChestsOption = document.createElement("option");
    allChestsOption.value = "chests-all";
    allChestsOption.textContent = "Tous les coffres";
    chestsGroup.append(allChestsOption);

    for (const chest of activeChests) {
      const option = document.createElement("option");
      option.value = chest.key;
      option.textContent = chest.label;
      chestsGroup.append(option);
    }
    chestSelect.append(chestsGroup);

    if (hasMobDrops || hasForgeItems || hasNonChestItems) {
      const otherGroup = document.createElement("optgroup");
      otherGroup.label = "Autres origines";

      if (hasMobDrops) {
        const opt = document.createElement("option");
        opt.value = "mob-drop";
        opt.textContent = "Drops de mobs";
        otherGroup.append(opt);
      }

      if (hasForgeItems) {
        const opt = document.createElement("option");
        opt.value = "forge-all";
        opt.textContent = "Forge (toutes machines)";
        otherGroup.append(opt);
      }

      if (hasNonChestItems) {
        const opt = document.createElement("option");
        opt.value = "none";
        opt.textContent = "Boutique / Hors coffres";
        otherGroup.append(opt);
      }

      chestSelect.append(otherGroup);
    }

    if (forgeMachines.length > 0) {
      const machinesGroup = document.createElement("optgroup");
      machinesGroup.label = "Machines de la Forge";
      for (const machine of forgeMachines) {
        const opt = document.createElement("option");
        opt.value = `forge-machine:${machine.key}`;
        opt.textContent = machine.label;
        machinesGroup.append(opt);
      }
      chestSelect.append(machinesGroup);
    }

    const validValues = new Set(
      [...chestSelect.options].map((option) => option.value)
    );
    chestSelect.value = validValues.has(previousValue) ? previousValue : "all";
  };

  let currentModalItem = null;
  let modalHistory = [];

  const openModal = (item, { pushHistory = false } = {}) => {
    if (!modal || !modalPanel || !modalBody || !item) return;

    const activeChestKeys = new Set(getActiveChests().map((c) => c.key));
    const stats = getActiveItemStats(item, activeChestKeys);
    if (!stats) return;

    if (pushHistory && currentModalItem && currentModalItem !== item) {
      modalHistory.push(currentModalItem);
    } else if (!pushHistory) {
      modalHistory = [];
    }

    currentModalItem = item;

    renderModalContent(modalBody, modalPanel, item, stats, {
      itemsById,
      history: modalHistory,
      onNavigateToItem: (targetItem) => openModal(targetItem, { pushHistory: true }),
      onNavigateBack: () => {
        const previous = modalHistory.pop();
        if (!previous) return;
        currentModalItem = null;
        openModal(previous, { pushHistory: false });
      }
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

  const render = () => {
    const activeChests = getActiveChests();
    const activeChestKeys = new Set(activeChests.map((chest) => chest.key));
    const selectedOrigin = chestSelect?.value || "all";

    if (chestsContainer) {
      chestsContainer.replaceChildren();
      chestsContainer.classList.toggle("has-temp", activeChests.some((c) => c.temporary));

      const chestFragment = document.createDocumentFragment();
      for (const chest of activeChests) {
        const isSelected = selectedOrigin === chest.key;
        chestFragment.append(
          createChestStatCard(chest, isSelected, (chestKey) => {
            if (!chestSelect) return;
            chestSelect.value = chestSelect.value === chestKey ? "all" : chestKey;
            render();
          })
        );
      }
      chestsContainer.append(chestFragment);
    }

    const activeItems = [];
    for (const item of allItems) {
      const stats = getActiveItemStats(item, activeChestKeys);
      if (stats) activeItems.push({ item, stats });
    }

    if (metaEl) {
      metaEl.textContent = `${activeChests.length} coffres · ${activeItems.length} objets`;
      metaEl.hidden = false;
    }

    const query = normalizeKey(searchInput?.value || "");
    const selectedCategory = raritySelect?.value || "all";
    const sortValue = sortSelect?.value || "rarity-asc";

    const filtered = activeItems.filter(({ item, stats }) => {
      if (selectedCategory !== "all" && item.rarity !== selectedCategory) {
        return false;
      }

      if (selectedOrigin === "chests-all") {
        if (stats.isNonChest) return false;
      } else if (selectedOrigin === "mob-drop") {
        if (!stats.isMobDrop) return false;
      } else if (selectedOrigin === "forge-all") {
        if (!stats.isForgeItem) return false;
      } else if (selectedOrigin.startsWith("forge-machine:")) {
        const machineKey = selectedOrigin.slice("forge-machine:".length);
        if (!stats.isForgeItem || item.forge.machineKey !== machineKey) return false;
      } else if (selectedOrigin === "none") {
        if (!stats.isNonChest || stats.isMobDrop || stats.isForgeItem) return false;
      } else if (
        selectedOrigin !== "all" &&
        !stats.drops.some((drop) => drop.chestKey === selectedOrigin)
      ) {
        return false;
      }

      if (!query) return true;

      const haystack = normalizeKey([
        item.id,
        item.name,
        item.rarityLabel,
        item.visualRarityLabel,
        item.shopRarity,
        item.kind,
        item.price,
        item.desc,
        item.obtain,
        item.forge?.machineLabel || "",
        ...stats.drops.map((drop) => drop.chestLabel),
        ...item.mobSources.map((src) => `${src.name} ${src.type} ${src.arrivalLabel}`)
      ].join(" "));

      return haystack.includes(query);
    });

    listContainer.replaceChildren();

    if (filtered.length === 0) {
      if (emptyEl) emptyEl.hidden = false;
      return;
    }

    if (emptyEl) emptyEl.hidden = true;

    const isFlatSort =
      sortValue === "name-asc" ||
      sortValue === "name-desc" ||
      sortValue === "rate-desc";

    const fragment = document.createDocumentFragment();

    if (isFlatSort) {
      const sortedEntries = [...filtered].sort((a, b) =>
        compareItemsWithinGroup(a, b, sortValue)
      );

      const section = document.createElement("section");
      section.className = "items-category";

      const header = document.createElement("header");
      header.className = "items-category-header";

      const heading = document.createElement("div");
      heading.className = "items-category-heading";

      const title = document.createElement("h3");
      title.className = "items-category-title";
      title.textContent = sortValue === "rate-desc"
        ? "Classement par meilleur taux de drop"
        : sortValue === "name-desc"
          ? "Tous les objets (Z à A)"
          : "Tous les objets (A à Z)";

      heading.append(title);

      const count = document.createElement("span");
      count.className = "items-category-count";
      count.textContent = `${sortedEntries.length} ${sortedEntries.length > 1 ? "objets" : "objet"}`;

      header.append(heading, count);

      const grid = document.createElement("div");
      grid.className = "items-grid";
      for (const { item, stats } of sortedEntries) {
        grid.append(createItemCard(item, stats, selectedOrigin, openModal));
      }

      section.append(header, grid);
      fragment.append(section);
      listContainer.append(fragment);
      return;
    }

    const groupsMap = new Map();
    for (const entry of filtered) {
      const { item, stats } = entry;
      const groupInfo = sortValue === "origin-asc"
        ? getOriginGroup(item, stats)
        : {
            key: item.rarity,
            label: item.rarityLabel,
            rank: item.rarityRank,
            rarityAttr: item.rarity
          };

      if (!groupsMap.has(groupInfo.key)) {
        groupsMap.set(groupInfo.key, {
          ...groupInfo,
          entries: []
        });
      }
      groupsMap.get(groupInfo.key).entries.push(entry);
    }

    const groups = [...groupsMap.values()].sort((a, b) =>
      sortValue === "rarity-desc" ? b.rank - a.rank : a.rank - b.rank
    );

    for (const group of groups) {
      group.entries.sort((a, b) => compareItemsWithinGroup(a, b, sortValue));

      const section = document.createElement("section");
      section.className = "items-category";
      section.dataset.rarity = group.rarityAttr;

      const header = document.createElement("header");
      header.className = "items-category-header";

      const heading = document.createElement("div");
      heading.className = "items-category-heading";

      const title = document.createElement("h3");
      title.className = "items-category-title";
      title.textContent = group.label;

      heading.append(title);

      const count = document.createElement("span");
      count.className = "items-category-count";
      count.textContent = `${group.entries.length} ${group.entries.length > 1 ? "objets" : "objet"}`;

      header.append(heading, count);

      const grid = document.createElement("div");
      grid.className = "items-grid";

      for (const { item, stats } of group.entries) {
        grid.append(createItemCard(item, stats, selectedOrigin, openModal));
      }

      section.append(header, grid);
      fragment.append(section);
    }

    listContainer.append(fragment);
  };

  syncOriginSelect(getActiveChests());

  tempChestsToggle?.addEventListener("change", () => {
    syncOriginSelect(getActiveChests());
    render();
  });
  searchInput?.addEventListener("input", render);
  raritySelect?.addEventListener("change", render);
  chestSelect?.addEventListener("change", render);
  sortSelect?.addEventListener("change", render);

  render();

  // Ouvre automatiquement un item si l'URL contient ?item=<id>
  const requestedItemId = new URLSearchParams(window.location.search).get("item");
  if (requestedItemId) {
    const requestedItem = itemsById.get(normalizeKey(requestedItemId));
    if (requestedItem && !requestedItem.isMobDrop) {
      openModal(requestedItem, { pushHistory: false });
    }
  }
}

initItemsPage();