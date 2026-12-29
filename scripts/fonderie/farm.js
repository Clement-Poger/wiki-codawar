import { setIcons } from "../shared/icons.js";
import { resolveSiteAsset } from "../shared/site.js";
import {
  buildBigItemImageUrl,
  buildBugDetailUrl,
  fetchJsonSafe,
  formatSlugName,
  getInitials,
  normalizeKey,
} from "../shared/utils.js";

const FOUNDRY_URL = resolveSiteAsset("data/foundry-stats.json");
const BUGS_URL = resolveSiteAsset("data/bugs.json");
const WAVES_BUGS_URL = resolveSiteAsset("data/waves-bugs.json");
const WAVE_DETAIL_URL = resolveSiteAsset(
  "wiki/tower-defense/wave-detail/index.html",
);
const CRAFTS_URL = resolveSiteAsset("wiki/fonderie/crafts/index.html");

const FARM_DIFFICULTIES = [
  { key: "any", label: "N'importe", urlParam: null, rank: 0 },
  { key: "facile", label: "Facile", urlParam: "facile", rank: 1 },
  { key: "moyen", label: "Moyen", urlParam: "moyen", rank: 2 },
  { key: "difficile", label: "Difficile", urlParam: "difficile", rank: 3 },
  { key: "hardcore", label: "Hardcore", urlParam: "hardcore", rank: 4 },
];

const CONCRETE_DIFFICULTIES = FARM_DIFFICULTIES.filter((d) => d.key !== "any");
const CONCRETE_DIFF_KEYS = CONCRETE_DIFFICULTIES.map((d) => d.key);
const DIFFICULTY_BY_KEY = new Map(FARM_DIFFICULTIES.map((d) => [d.key, d]));

const ALL_MOBS_DROP_IDS = new Set(["scrap", "core-dump", "affinity-debris"]);

const RARITY_COLOR_MAP = new Map([
  ["common", "var(--color-rarity-common, #b4b4bc)"],
  ["commun", "var(--color-rarity-common, #b4b4bc)"],
  ["uncommon", "var(--color-rarity-uncommon, #6fd16f)"],
  ["peu commun", "var(--color-rarity-uncommon, #6fd16f)"],
  ["rare", "var(--color-rarity-rare, #5aa9ff)"],
  ["epic", "var(--color-rarity-epic, #c77dff)"],
  ["epique", "var(--color-rarity-epic, #c77dff)"],
  ["legendary", "var(--color-rarity-legendary, #ffa43c)"],
  ["legendaire", "var(--color-rarity-legendary, #ffa43c)"],
  ["mythic", "var(--color-rarity-mythic, #ff6b6b)"],
  ["mythique", "var(--color-rarity-mythic, #ff6b6b)"],
  ["limited", "var(--color-rarity-limited, #45d4c8)"],
  ["secret", "var(--color-rarity-secret, #9fb3c0)"],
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

const MOB_DROP_CATALOG = {
  scrap: {
    name: "Limaille",
    file: "big_limaille_sprite.png",
    category: "all",
  },
  "core-dump": {
    name: "Carotte de core dump",
    file: "big_carotte_de_core_dump_sprite.png",
    category: "all",
  },
  "affinity-debris": {
    name: "Débris d'affinité",
    file: "big_debris_affinite_sprite.png",
    category: "all",
  },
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
    category: "boss",
  },
  "core-spaghetti-code": {
    name: "Noyau de Spaghetti Code",
    file: "big_noyau_de_spaguetti_code_sprite.png",
    category: "boss",
  },
  "core-blue-screen": {
    name: "Noyau de Blue Screen",
    file: "big_noyau_de_blue_screen_sprite.png",
    category: "boss",
  },
  "core-zero-day": {
    name: "Noyau de Zero Day",
    file: "big_noyau_de_zero_day_sprite.png",
    category: "boss",
  },
  "core-backlog-queen": {
    name: "Noyau de la Reine",
    file: "big_noyau_de_la_reine_sprite.png",
    category: "boss",
  },
  "core-end-of-life": {
    name: "Noyau de End of Life",
    file: "big_noyau_de_end_of_life_sprite.png",
    category: "boss",
  },
};

const CRAFT_NAME_CATALOG = {
  scrap: "Limaille",
  ingot: "Lingot",
  "alloy-power": "Alliage de braise",
  "alloy-cadence": "Alliage de foudre",
  "alloy-range": "Alliage de verre",
  "alloy-critical": "Alliage de cristal",
  "alloy-control": "Alliage de givre",
  "alloy-area": "Alliage de soufre",
  "refined-alloy-power": "Alliage raffiné de braise",
  "refined-alloy-cadence": "Alliage raffiné de foudre",
  "refined-alloy-range": "Alliage raffiné de verre",
  "refined-alloy-critical": "Alliage raffiné de cristal",
  "refined-alloy-control": "Alliage raffiné de givre",
  "refined-alloy-area": "Alliage raffiné de soufre",
  report: "Rapport d'autopsie",
  "shards-legacy-code": "Éclats de Legacy Code",
  "shards-spaghetti-code": "Éclats de Spaghetti Code",
  "shards-blue-screen": "Éclats de Blue Screen",
  "shards-zero-day": "Éclats de Zero Day",
  "shards-backlog-queen": "Éclats de Reine",
  "shards-end-of-life": "Éclats de End of Life",
  flux: "Flux",
  rivet: "Rivet",
  "master-rivet": "Rivet de maître",
  patch: "Correctif",
  script: "Script",
  library: "Bibliothèque",
  microservice: "Microservice",
  "release-candidate": "Release Candidate",
  "template-ricochet": "Gabarit Ricochet",
  "template-overcharge": "Gabarit Surcharge",
  "template-burn": "Gabarit Brûlure",
  "template-echo": "Gabarit Écho",
  "template-momentum": "Gabarit Élan",
  "template-freeze": "Gabarit Gel",
  "template-fracture": "Gabarit Fracture",
  "template-plunder": "Gabarit Pillage",
};

const nameCollator = new Intl.Collator("fr", { sensitivity: "base" });

function normalizeSlug(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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
  if (!prefix) return resolveSiteAsset(trimmed);
  const resolvedPrefix = prefix.startsWith(".")
    ? resolveSiteAsset(prefix.replace(/^(\.{0,2}\/)+/, ""))
    : prefix;
  return resolvedPrefix.endsWith("/")
    ? `${resolvedPrefix}${trimmed}`
    : `${resolvedPrefix}/${trimmed}`;
}

function resolveBugAccentColor(bug, isBoss) {
  const raw = typeof bug?.["glint-color"] === "string" ? bug["glint-color"].trim() : "";
  if (raw) {
    if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(raw) || raw.startsWith("rgb")) {
      return raw;
    }
    const mapped = RARITY_COLOR_MAP.get(normalizeKey(raw));
    if (mapped) return mapped;
  }
  return isBoss
    ? "var(--color-rarity-mythic, #ff6b6b)"
    : "var(--color-rarity-uncommon, #6fd16f)";
}

function buildItemImagesMap(foundryData) {
  const images =
    foundryData?.images && typeof foundryData.images === "object"
      ? foundryData.images
      : {};
  const basePath =
    typeof images.base_path === "string" ? images.base_path.trim() : "";
  const itemImages = {};

  if (images.items && typeof images.items === "object") {
    for (const [itemId, rawUrl] of Object.entries(images.items)) {
      const resolved = resolveImageUrl(rawUrl, basePath);
      if (resolved) itemImages[itemId] = resolved;
    }
  }
  return itemImages;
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
  if (className) img.className = className;
  img.alt = alt;
  img.loading = "lazy";
  img.decoding = "async";
  if (alt === "") img.setAttribute("aria-hidden", "true");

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

function createSpriteBox(candidates, name, className = "farm-drop-sprite") {
  const box = document.createElement("span");
  box.className = className;

  const showFallback = () => {
    box.replaceChildren();
    box.textContent = getInitials(name);
  };

  const img = createProgressiveImage(candidates, "", "", showFallback);
  if (img) box.append(img);
  return box;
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

function getDropCountInWave(waveRecord, drop, bugLabelLookup) {
  if (drop.allMobs) {
    return getTotalBugsInWave(waveRecord);
  }

  let count = 0;
  const bugsMap = waveRecord.bugs || {};
  const bossSlugs = Array.isArray(waveRecord.bossNames)
    ? waveRecord.bossNames.map((name) => normalizeSlug(name))
    : [];

  const matchedBosses = new Set();

  for (const source of drop.mobSources) {
    const slugId = normalizeSlug(source.id);
    const strippedId = slugId.replace(/^(boss|bug)-/, "");
    const slugName = normalizeSlug(source.name);

    const waveBugKey = resolveWaveBugKey(source, bugsMap, bugLabelLookup);
    if (
      waveBugKey &&
      Number.isFinite(bugsMap[waveBugKey]) &&
      bugsMap[waveBugKey] > 0
    ) {
      count += bugsMap[waveBugKey];
    }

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

    for (const bossSlug of bossSlugs) {
      if (matchedBosses.has(bossSlug)) continue;
      const aliases = BOSS_NAME_ALIASES.get(bossSlug) || [];
      if (
        bossSlug === slugName ||
        bossSlug === slugId ||
        bossSlug === strippedId ||
        aliases.includes(slugId) ||
        aliases.includes(strippedId)
      ) {
        matchedBosses.add(bossSlug);
        count += 1;
      }
    }
  }

  if (count === 0 && drop.category === "boss") {
    const coreSlug = normalizeSlug(drop.id).replace(/^core-/, "");
    for (const bossSlug of bossSlugs) {
      if (matchedBosses.has(bossSlug)) continue;
      const aliases = BOSS_NAME_ALIASES.get(bossSlug) || [];
      if (bossSlug === coreSlug || aliases.includes(coreSlug)) {
        matchedBosses.add(bossSlug);
        count += 1;
      }
    }
  }

  return count;
}

function buildDropsCatalog(bugsData, foundryData) {
  const itemImages = buildItemImagesMap(foundryData);
  const dropsById = new Map();

  // 1. Drops globaux (tous les mobs)
  const globalOrder = ["scrap", "core-dump", "affinity-debris"];
  for (const id of globalOrder) {
    const meta = MOB_DROP_CATALOG[id];
    dropsById.set(id, {
      id,
      name: meta.name,
      category: "all",
      allMobs: true,
      imageCandidates: buildImageCandidates(
        itemImages[id] || "",
        meta.file ? buildBigItemImageUrl(meta.file) : "",
      ),
      mobSources: [],
      sourceSummary: "Tous les mobs",
      minWaveHint: 1,
    });
  }

  // 2. Drops issus de bugs.json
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

      const bugImageCandidates = buildImageCandidates(
        resolveImageUrl(bug.gif || ""),
        resolveImageUrl(bug.image || ""),
        resolveImageUrl(bug.sprite || ""),
        resolveImageUrl(bug.icon || ""),
      );

      for (const rawDrop of rawDrops) {
        const dropSlug =
          typeof rawDrop === "string"
            ? rawDrop.trim()
            : String(rawDrop?.id || rawDrop?.name || "").trim();
        if (!dropSlug) continue;

        const dropKey = normalizeKey(dropSlug);
        if (ALL_MOBS_DROP_IDS.has(dropKey)) continue;

        const catalogEntry =
          MOB_DROP_CATALOG[dropSlug] || MOB_DROP_CATALOG[dropKey] || null;
        const isBossDrop =
          catalogEntry?.category === "boss" ||
          dropKey.startsWith("core-") ||
          Boolean(bug.isBoss) ||
          normalizeKey(bug.category || "") === "boss";

        if (!dropsById.has(dropKey)) {
          const defaultFile = `big_${dropSlug.replace(/-/g, "_")}_sprite.png`;
          dropsById.set(dropKey, {
            id: dropSlug,
            name: catalogEntry?.name || formatSlugName(dropSlug),
            category: isBossDrop ? "boss" : "mob",
            allMobs: false,
            imageCandidates: buildImageCandidates(
              buildBigItemImageUrl(catalogEntry?.file || defaultFile),
              itemImages[dropSlug] || "",
            ),
            mobSources: [],
            sourceSummary: "",
            minWaveHint: arrivalWave,
          });
        }

        const entry = dropsById.get(dropKey);
        if (isBossDrop) entry.category = "boss";
        if (arrivalWave < entry.minWaveHint) entry.minWaveHint = arrivalWave;

        if (!entry.mobSources.some((src) => src.id === bugId)) {
          entry.mobSources.push({
            id: bugId,
            name: bug.name || formatSlugName(bugId),
            wave: arrivalWave,
            isSpawn,
            url: buildBugDetailUrl(bugId),
            imageCandidates: bugImageCandidates,
            accentColor: resolveBugAccentColor(bug, isBossDrop),
          });
        }
      }
    }
  }

  for (const drop of dropsById.values()) {
    if (drop.allMobs) continue;
    drop.mobSources.sort((a, b) => {
      if (a.isSpawn !== b.isSpawn) return a.isSpawn ? 1 : -1;
      if (a.wave !== b.wave) return a.wave - b.wave;
      return nameCollator.compare(a.name, b.name);
    });
    drop.sourceSummary =
      drop.mobSources.length > 0
        ? drop.mobSources.map((s) => s.name).join(", ")
        : "Mob / Boss";
  }

  const categoryRank = { all: 1, mob: 2, boss: 3 };
  const dropsList = [...dropsById.values()].sort(
    (a, b) =>
      categoryRank[a.category] - categoryRank[b.category] ||
      (a.minWaveHint || 999) - (b.minWaveHint || 999) ||
      nameCollator.compare(a.name, b.name),
  );

  for (const drop of dropsList) {
    drop.searchText = normalizeKey(
      [
        drop.id,
        drop.name,
        drop.sourceSummary,
        drop.category === "boss"
          ? "boss noyau"
          : drop.category === "all"
            ? "tous les mobs commun"
            : "mob bug",
      ].join(" "),
    );
  }

  return { dropsList, dropsById };
}

function buildRecipePresets(foundryData, dropsById) {
  const recipesById = new Map();
  if (foundryData?.machines && typeof foundryData.machines === "object") {
    for (const [machineKey, machineRecipes] of Object.entries(
      foundryData.machines,
    )) {
      if (!machineRecipes || typeof machineRecipes !== "object") continue;
      for (const [recipeKey, recipe] of Object.entries(machineRecipes)) {
        if (recipeKey === "image" || !recipe || typeof recipe !== "object") {
          continue;
        }
        const id = recipe.result?.item || recipeKey;
        if (!id) continue;
        recipesById.set(normalizeKey(id), {
          id,
          name: CRAFT_NAME_CATALOG[id] || formatSlugName(id),
          machineKey,
          ingredients: Array.isArray(recipe.ingredients)
            ? recipe.ingredients
            : [],
        });
      }
    }
  }

  const resolveBaseDrops = (recipeId, visited = new Set()) => {
    const key = normalizeKey(recipeId);
    const result = new Set();
    let hasWildcardShards = false;

    if (visited.has(key)) return { drops: result, hasWildcardShards };
    visited.add(key);

    if (key === "alloy-*" || key === "refined-alloy-*") {
      if (dropsById.has("affinity-debris")) result.add("affinity-debris");
      return { drops: result, hasWildcardShards };
    }
    if (key === "shards-*") {
      hasWildcardShards = true;
      return { drops: result, hasWildcardShards };
    }

    if (dropsById.has(key) && (!recipesById.has(key) || key === "scrap")) {
      result.add(key);
      return { drops: result, hasWildcardShards };
    }

    const recipe = recipesById.get(key);
    if (!recipe || recipe.ingredients.length === 0) {
      if (dropsById.has(key)) result.add(key);
      return { drops: result, hasWildcardShards };
    }

    for (const ing of recipe.ingredients) {
      const sub = resolveBaseDrops(ing.item, new Set(visited));
      for (const d of sub.drops) result.add(d);
      if (sub.hasWildcardShards) hasWildcardShards = true;
    }

    return { drops: result, hasWildcardShards };
  };

  const presets = [];
  for (const recipe of recipesById.values()) {
    if (recipe.ingredients.length === 0) continue;
    const { drops, hasWildcardShards } = resolveBaseDrops(recipe.id);
    if (drops.size > 0) {
      presets.push({
        id: recipe.id,
        name: recipe.name,
        machineKey: recipe.machineKey,
        dropIds: [...drops],
        hasWildcardShards,
      });
    }
  }

  presets.sort((a, b) => nameCollator.compare(a.name, b.name));
  return presets;
}

function getGlobalMaxWave(wavesBugsData) {
  let maxWave = 51;
  for (const diff of CONCRETE_DIFFICULTIES) {
    const waves = wavesBugsData?.modes?.[diff.key]?.waves;
    if (!Array.isArray(waves)) continue;
    for (const w of waves) {
      const n = Number(w.wave);
      if (Number.isFinite(n) && n > maxWave) maxWave = n;
    }
  }
  return maxWave;
}

function findEarliestAppearance(wavesBugsData, bugLabelLookup, drop, diffKeys) {
  let earliest = null;
  for (const dk of diffKeys) {
    const waves = wavesBugsData?.modes?.[dk]?.waves;
    if (!Array.isArray(waves)) continue;
    for (const waveRecord of waves) {
      const count = getDropCountInWave(waveRecord, drop, bugLabelLookup);
      const wave = Number(waveRecord.wave);
      if (count > 0) {
        const diffRank = DIFFICULTY_BY_KEY.get(dk)?.rank ?? 99;
        if (
          !earliest ||
          wave < earliest.wave ||
          (wave === earliest.wave && diffRank < earliest.diffRank)
        ) {
          earliest = { wave, difficulty: dk, count, diffRank };
        }
        break;
      }
    }
  }
  return earliest;
}

function buildWaveDetailUrl(difficultyKey, wave) {
  const diffEntry = DIFFICULTY_BY_KEY.get(difficultyKey);
  const url = new URL(WAVE_DETAIL_URL, window.location.href);
  url.searchParams.set("difficulty", diffEntry?.urlParam || difficultyKey);
  url.searchParams.set("wave", String(wave));
  return url.toString();
}

function formatDifficultiesLabel(diffKeys) {
  if (diffKeys.length === 0) return "Aucune difficulté";
  if (diffKeys.length === CONCRETE_DIFF_KEYS.length) return "Toutes difficultés";
  return diffKeys
    .map((k) => DIFFICULTY_BY_KEY.get(k)?.label || k)
    .join(", ");
}

function evaluateWaves({
  wavesBugsData,
  bugLabelLookup,
  selectedDrops,
  difficultyKeys,
  maxWave,
  sortMode,
}) {
  const maxPerDrop = new Map(selectedDrops.map((d) => [d.id, 0]));
  const rawEntries = [];

  for (const dk of difficultyKeys) {
    const modeWaves = wavesBugsData?.modes?.[dk]?.waves;
    if (!Array.isArray(modeWaves)) continue;

    for (const waveRecord of modeWaves) {
      const wave = Number(waveRecord.wave);
      if (!Number.isFinite(wave) || wave > maxWave) continue;

      const breakdown = [];
      let matchedCount = 0;
      let totalTargetMobs = 0;

      for (const drop of selectedDrops) {
        const count = getDropCountInWave(waveRecord, drop, bugLabelLookup);
        breakdown.push({ drop, count });
        if (count > 0) {
          matchedCount += 1;
          totalTargetMobs += count;
          if (count > maxPerDrop.get(drop.id)) {
            maxPerDrop.set(drop.id, count);
          }
        }
      }

      if (matchedCount === 0) continue;

      rawEntries.push({
        difficulty: dk,
        diffLabel: DIFFICULTY_BY_KEY.get(dk)?.label || dk,
        diffRank: DIFFICULTY_BY_KEY.get(dk)?.rank ?? 99,
        wave,
        waveRecord,
        totalWaveBugs: getTotalBugsInWave(waveRecord),
        bossNames: Array.isArray(waveRecord.bossNames)
          ? waveRecord.bossNames
          : [],
        breakdown,
        matchedCount,
        totalTargetMobs,
      });
    }
  }

  const dropCount = selectedDrops.length;
  for (const entry of rawEntries) {
    let ratioSum = 0;
    for (const b of entry.breakdown) {
      const cap = maxPerDrop.get(b.drop.id) || 0;
      b.maxInScope = cap;
      b.ratio = cap > 0 ? b.count / cap : 0;
      ratioSum += b.ratio;
    }
    entry.balancedScore = dropCount > 0 ? ratioSum / dropCount : 0;
  }

  rawEntries.sort((a, b) => {
    if (b.matchedCount !== a.matchedCount) {
      return b.matchedCount - a.matchedCount;
    }

    if (sortMode === "total") {
      if (b.totalTargetMobs !== a.totalTargetMobs) {
        return b.totalTargetMobs - a.totalTargetMobs;
      }
      if (b.balancedScore !== a.balancedScore) {
        return b.balancedScore - a.balancedScore;
      }
      if (a.wave !== b.wave) return a.wave - b.wave;
      return a.diffRank - b.diffRank;
    }

    if (sortMode === "lowest-wave") {
      if (a.wave !== b.wave) return a.wave - b.wave;
      if (Math.abs(b.balancedScore - a.balancedScore) > 1e-6) {
        return b.balancedScore - a.balancedScore;
      }
      if (b.totalTargetMobs !== a.totalTargetMobs) {
        return b.totalTargetMobs - a.totalTargetMobs;
      }
      return a.diffRank - b.diffRank;
    }

    if (Math.abs(b.balancedScore - a.balancedScore) > 1e-6) {
      return b.balancedScore - a.balancedScore;
    }
    if (b.totalTargetMobs !== a.totalTargetMobs) {
      return b.totalTargetMobs - a.totalTargetMobs;
    }
    if (a.wave !== b.wave) return a.wave - b.wave;
    return a.diffRank - b.diffRank;
  });

  const farmableDrops = selectedDrops.filter(
    (d) => (maxPerDrop.get(d.id) || 0) > 0,
  );
  const combinedPlan = [];
  if (
    rawEntries.length > 0 &&
    rawEntries[0].matchedCount < farmableDrops.length
  ) {
    const remaining = new Set(farmableDrops.map((d) => d.id));
    while (remaining.size > 0 && combinedPlan.length < 4) {
      let bestStep = null;
      let bestGain = 0;
      let bestScore = -1;

      for (const candidate of rawEntries) {
        let gain = 0;
        let score = 0;
        for (const b of candidate.breakdown) {
          if (remaining.has(b.drop.id) && b.count > 0) {
            gain += 1;
            score += b.ratio;
          }
        }
        if (
          gain > bestGain ||
          (gain === bestGain && gain > 0 && score > bestScore)
        ) {
          bestGain = gain;
          bestScore = score;
          bestStep = candidate;
        }
      }

      if (!bestStep || bestGain === 0) break;

      const addedDrops = bestStep.breakdown.filter(
        (b) => remaining.has(b.drop.id) && b.count > 0,
      );
      for (const b of addedDrops) remaining.delete(b.drop.id);

      combinedPlan.push({ entry: bestStep, addedDrops });
    }
  }

  return { ranked: rawEntries, maxPerDrop, combinedPlan };
}

function createSourcePill(source) {
  const link = document.createElement("a");
  link.className = "farm-source-pill";
  link.href = source.url;
  link.title = `Voir la fiche de ${source.name}`;
  if (source.accentColor) {
    link.style.setProperty("--src-accent", source.accentColor);
  }

  link.append(
    createSpriteBox(source.imageCandidates, source.name, "farm-source-thumb"),
  );

  const nameEl = document.createElement("span");
  nameEl.className = "farm-source-name";
  nameEl.textContent = source.name;

  const arrow = document.createElement("span");
  arrow.className = "farm-source-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";

  link.append(nameEl, arrow);
  return link;
}

async function initFarmOptimizer() {
  const metaNote = document.querySelector("[data-farm-meta]");
  const diffGroup = document.querySelector("[data-farm-difficulty-group]");
  const maxWaveInput = document.querySelector("[data-farm-max-wave-input]");
  const waveCapEl = document.querySelector("[data-farm-wave-cap]");
  const sortSelect = document.querySelector("[data-farm-sort]");
  const recipeSelect = document.querySelector("[data-farm-recipe-preset]");
  const recipeFeedback = document.querySelector("[data-farm-recipe-feedback]");
  const selectedCountEl = document.querySelector("[data-farm-selected-count]");
  const clearBtn = document.querySelector("[data-farm-clear]");
  const selectedChipsEl = document.querySelector("[data-farm-selected-chips]");
  const categoryGroup = document.querySelector("[data-farm-category-group]");
  const dropSearchInput = document.querySelector("[data-farm-drop-search]");
  const dropsGrid = document.querySelector("[data-farm-drops-grid]");
  const dropsEmpty = document.querySelector("[data-farm-drops-empty]");
  const resultsMeta = document.querySelector("[data-farm-results-meta]");
  const resultsContainer = document.querySelector("[data-farm-results]");

  if (!diffGroup || !maxWaveInput || !dropsGrid || !resultsContainer) {
    throw new Error("La page Optimiseur de Farm est incomplète.");
  }

  const [wavesBugsData, bugsData, foundryData] = await Promise.all([
    fetchJsonSafe(WAVES_BUGS_URL),
    fetchJsonSafe(BUGS_URL),
    fetchJsonSafe(FOUNDRY_URL).catch(() => null),
  ]);

  if (!wavesBugsData) {
    throw new Error(`Impossible de charger ${WAVES_BUGS_URL}`);
  }

  const bugLabelLookup = buildBugLabelLookup(wavesBugsData);
  const { dropsList, dropsById } = buildDropsCatalog(bugsData, foundryData);
  const recipePresets = buildRecipePresets(foundryData, dropsById);
  const globalMaxWave = getGlobalMaxWave(wavesBugsData);

  if (metaNote) {
    metaNote.textContent = `${dropsList.length} débris référencés · 4 difficultés · vagues 1 à ${globalMaxWave}`;
    metaNote.hidden = false;
  }

  maxWaveInput.max = String(globalMaxWave);
  if (waveCapEl) waveCapEl.textContent = `/ ${globalMaxWave}`;

  // Restauration de l'état depuis l'URL
  const params = new URLSearchParams(window.location.search);
  const urlDiffRaw = params.get("difficulty");
  const urlMaxWave = Number.parseInt(params.get("maxWave") || "", 10);
  const urlSort = params.get("sort");
  const urlDrops = (params.get("drops") || "")
    .split(",")
    .map((s) => normalizeKey(s))
    .filter((id) => dropsById.has(id));

  let initialDiffs = new Set(CONCRETE_DIFF_KEYS);
  if (urlDiffRaw === "none") {
    initialDiffs = new Set();
  } else if (urlDiffRaw && urlDiffRaw !== "any") {
    const parsed = urlDiffRaw
      .split(",")
      .map((s) => normalizeKey(s))
      .filter((k) => CONCRETE_DIFF_KEYS.includes(k));
    if (parsed.length > 0) {
      initialDiffs = new Set(parsed);
    }
  }

  const state = {
    difficulties: initialDiffs,
    maxWave:
      Number.isFinite(urlMaxWave) &&
      urlMaxWave >= 1 &&
      urlMaxWave <= globalMaxWave
        ? urlMaxWave
        : globalMaxWave,
    sortMode: ["balanced", "total", "lowest-wave"].includes(urlSort)
      ? urlSort
      : "balanced",
    category: "all-categories",
    search: "",
    selectedIds: new Set(urlDrops),
  };

  sortSelect.value = state.sortMode;
  maxWaveInput.value = String(state.maxWave);

  const getActiveDiffKeys = () =>
    CONCRETE_DIFF_KEYS.filter((k) => state.difficulties.has(k));

  const areAllDiffsChecked = () =>
    CONCRETE_DIFF_KEYS.every((k) => state.difficulties.has(k));

  // Peuplement des recettes
  if (recipeSelect && recipePresets.length > 0) {
    for (const preset of recipePresets) {
      const opt = document.createElement("option");
      opt.value = preset.id;
      opt.textContent = preset.name;
      recipeSelect.append(opt);
    }
  }

  // Boutons de difficulté cochables/décochables (+ N'importe qui coche/décoche tout)
  const diffButtons = [];
  for (const diff of FARM_DIFFICULTIES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "farm-pill";
    btn.dataset.difficulty = diff.key;

    const check = document.createElement("span");
    check.className = "farm-pill-check";
    check.setAttribute("aria-hidden", "true");
    check.textContent = "✓";

    const label = document.createElement("span");
    label.textContent = diff.label;

    btn.append(check, label);

    btn.addEventListener("click", () => {
      if (diff.key === "any") {
        if (areAllDiffsChecked()) {
          state.difficulties.clear();
        } else {
          state.difficulties = new Set(CONCRETE_DIFF_KEYS);
        }
      } else if (state.difficulties.has(diff.key)) {
        state.difficulties.delete(diff.key);
      } else {
        state.difficulties.add(diff.key);
      }
      syncAll();
    });

    diffGroup.append(btn);
    diffButtons.push(btn);
  }

  const syncUrl = () => {
    const next = new URL(window.location.href);
    const activeDiffs = getActiveDiffKeys();
    if (activeDiffs.length === CONCRETE_DIFF_KEYS.length) {
      next.searchParams.delete("difficulty");
    } else if (activeDiffs.length === 0) {
      next.searchParams.set("difficulty", "none");
    } else {
      next.searchParams.set("difficulty", activeDiffs.join(","));
    }

    if (state.maxWave !== globalMaxWave) {
      next.searchParams.set("maxWave", String(state.maxWave));
    } else {
      next.searchParams.delete("maxWave");
    }
    if (state.sortMode !== "balanced") {
      next.searchParams.set("sort", state.sortMode);
    } else {
      next.searchParams.delete("sort");
    }
    if (state.selectedIds.size > 0) {
      next.searchParams.set("drops", [...state.selectedIds].join(","));
    } else {
      next.searchParams.delete("drops");
    }
    window.history.replaceState(null, "", next.toString());
  };

  const setMaxWave = (value) => {
    const clamped = Math.max(
      1,
      Math.min(globalMaxWave, Number.parseInt(value, 10) || 1),
    );
    state.maxWave = clamped;
    maxWaveInput.value = String(clamped);
    syncAll();
  };

  const toggleDrop = (dropId) => {
    if (state.selectedIds.has(dropId)) {
      state.selectedIds.delete(dropId);
    } else {
      state.selectedIds.add(dropId);
    }
    if (recipeSelect) recipeSelect.value = "";
    if (recipeFeedback) recipeFeedback.hidden = true;
    syncAll();
  };

  const getDropScopeInfo = (drop) => {
    const diffs = getActiveDiffKeys();
    if (diffs.length === 0) {
      return {
        available: false,
        noDiffSelected: true,
        bestCount: 0,
        earliestInDiff: null,
        earliestAny: null,
      };
    }

    let bestCount = 0;
    for (const dk of diffs) {
      const waves = wavesBugsData?.modes?.[dk]?.waves;
      if (!Array.isArray(waves)) continue;
      for (const w of waves) {
        if (Number(w.wave) > state.maxWave) continue;
        const c = getDropCountInWave(w, drop, bugLabelLookup);
        if (c > bestCount) bestCount = c;
      }
    }
    if (bestCount > 0) {
      return { available: true, noDiffSelected: false, bestCount };
    }
    const earliestInDiff = findEarliestAppearance(
      wavesBugsData,
      bugLabelLookup,
      drop,
      diffs,
    );
    const earliestAny =
      earliestInDiff ||
      findEarliestAppearance(
        wavesBugsData,
        bugLabelLookup,
        drop,
        CONCRETE_DIFF_KEYS,
      );
    return {
      available: false,
      noDiffSelected: false,
      bestCount: 0,
      earliestInDiff,
      earliestAny,
    };
  };

  const renderControls = () => {
    const allChecked = areAllDiffsChecked();
    for (const btn of diffButtons) {
      const key = btn.dataset.difficulty;
      const active = key === "any" ? allChecked : state.difficulties.has(key);
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    }
  };

  const renderSelectedBar = () => {
    const count = state.selectedIds.size;
    if (selectedCountEl) {
      selectedCountEl.textContent =
        count > 1
          ? `${count} débris sélectionnés`
          : `${count} débris sélectionné`;
    }
    if (clearBtn) clearBtn.hidden = count === 0;

    selectedChipsEl.replaceChildren();
    if (count === 0) {
      const ph = document.createElement("span");
      ph.className = "farm-selected-placeholder";
      ph.textContent =
        "Cliquez sur un ou plusieurs débris ci-dessous pour calculer la meilleure vague.";
      selectedChipsEl.append(ph);
      return;
    }

    for (const dropId of state.selectedIds) {
      const drop = dropsById.get(dropId);
      if (!drop) continue;

      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "farm-chip";
      chip.dataset.category = drop.category;
      chip.title = `Retirer ${drop.name}`;
      chip.append(
        createSpriteBox(drop.imageCandidates, drop.name, "farm-chip-thumb"),
      );

      const label = document.createElement("span");
      label.textContent = drop.name;
      chip.append(label);

      const x = document.createElement("span");
      x.className = "farm-chip-remove";
      x.setAttribute("aria-hidden", "true");
      x.textContent = "×";
      chip.append(x);

      chip.addEventListener("click", () => toggleDrop(drop.id));
      selectedChipsEl.append(chip);
    }
  };

  const renderDropsGrid = () => {
    const query = normalizeKey(state.search);
    const visibleDrops = dropsList.filter((drop) => {
      if (
        state.category !== "all-categories" &&
        drop.category !== state.category
      ) {
        return false;
      }
      if (query && !drop.searchText.includes(query)) return false;
      return true;
    });

    dropsGrid.replaceChildren();
    if (dropsEmpty) dropsEmpty.hidden = visibleDrops.length > 0;

    for (const drop of visibleDrops) {
      const selected = state.selectedIds.has(drop.id);
      const scope = getDropScopeInfo(drop);

      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "farm-drop-tile";
      tile.dataset.category = drop.category;
      tile.setAttribute("aria-pressed", String(selected));
      if (selected) tile.classList.add("is-selected");
      if (!scope.available) tile.classList.add("is-out-of-scope");

      tile.append(createSpriteBox(drop.imageCandidates, drop.name));

      const info = document.createElement("span");
      info.className = "farm-drop-info";

      const nameEl = document.createElement("span");
      nameEl.className = "farm-drop-name";
      nameEl.textContent = drop.name;

      const srcEl = document.createElement("span");
      srcEl.className = "farm-drop-source";
      srcEl.textContent = drop.sourceSummary;

      const statusEl = document.createElement("span");
      statusEl.className = "farm-drop-status";
      if (scope.available) {
        statusEl.textContent = drop.allMobs
          ? `Max ×${scope.bestCount} mobs`
          : `Jusqu'à ×${scope.bestCount} / vague`;
      } else {
        statusEl.classList.add("is-locked");
        if (scope.noDiffSelected) {
          statusEl.textContent = "Aucune difficulté";
        } else if (scope.earliestInDiff) {
          statusEl.textContent = `Dès vague ${scope.earliestInDiff.wave}`;
        } else if (scope.earliestAny) {
          const dLabel =
            DIFFICULTY_BY_KEY.get(scope.earliestAny.difficulty)?.label ||
            scope.earliestAny.difficulty;
          statusEl.textContent = `${dLabel} · V.${scope.earliestAny.wave}+`;
        } else {
          statusEl.textContent = "Indisponible";
        }
      }

      info.append(nameEl, srcEl, statusEl);

      const check = document.createElement("span");
      check.className = "farm-drop-check";
      check.setAttribute("aria-hidden", "true");
      check.textContent = "✓";

      tile.append(info, check);
      tile.addEventListener("click", () => toggleDrop(drop.id));
      dropsGrid.append(tile);
    }
  };

  const renderResults = () => {
    resultsContainer.replaceChildren();

    const activeDiffKeys = getActiveDiffKeys();
    const diffSummary = formatDifficultiesLabel(activeDiffKeys);
    const selectedDrops = [...state.selectedIds]
      .map((id) => dropsById.get(id))
      .filter(Boolean);

    if (activeDiffKeys.length === 0) {
      if (resultsMeta) {
        resultsMeta.textContent = `Aucune difficulté cochée · Vagues 1 à ${state.maxWave}`;
      }
      const empty = document.createElement("div");
      empty.className = "farm-empty-state";

      const msg = document.createElement("p");
      msg.textContent =
        "Cochez au moins une difficulté dans les paramètres (ou cliquez sur « N'importe » pour toutes les activer).";
      empty.append(msg);

      const enableAllBtn = document.createElement("button");
      enableAllBtn.type = "button";
      enableAllBtn.className = "farm-pill";
      enableAllBtn.dataset.difficulty = "any";
      enableAllBtn.textContent = "Tout cocher (N'importe)";
      enableAllBtn.addEventListener("click", () => {
        state.difficulties = new Set(CONCRETE_DIFF_KEYS);
        syncAll();
      });
      empty.append(enableAllBtn);

      resultsContainer.append(empty);
      return;
    }

    if (selectedDrops.length === 0) {
      if (resultsMeta) {
        resultsMeta.textContent = `Limite actuelle : ${diffSummary} · Vagues 1 à ${state.maxWave}`;
      }
      const empty = document.createElement("div");
      empty.className = "farm-empty-state";

      const msg = document.createElement("p");
      msg.textContent =
        "Sélectionnez un ou plusieurs débris ci-dessus (ou choisissez une recette à pré-remplir) pour trouver la vague la plus rentable dans vos limites.";
      empty.append(msg);

      const examples = [
        { label: "Limaille (tous les mobs)", ids: ["scrap"] },
        {
          label: "Copeau + Écaille (multi-farm)",
          ids: ["stack-trace-curl", "shell-scale"],
        },
        {
          label: "Grappe + Branche + Clé privée",
          ids: ["swarm-cluster", "forked-branch", "private-key"],
        },
      ].filter((ex) => ex.ids.every((id) => dropsById.has(id)));

      if (examples.length > 0) {
        const exWrap = document.createElement("div");
        exWrap.className = "farm-quick-examples";
        for (const ex of examples) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "farm-pill";
          btn.textContent = `Tester : ${ex.label}`;
          btn.addEventListener("click", () => {
            state.selectedIds = new Set(ex.ids);
            syncAll();
          });
          exWrap.append(btn);
        }
        empty.append(exWrap);
      }

      resultsContainer.append(empty);
      return;
    }

    const { ranked, maxPerDrop, combinedPlan } = evaluateWaves({
      wavesBugsData,
      bugLabelLookup,
      selectedDrops,
      difficultyKeys: activeDiffKeys,
      maxWave: state.maxWave,
      sortMode: state.sortMode,
    });

    // 1. Alertes pour les débris introuvables dans la limite actuelle
    const unavailableDrops = selectedDrops.filter(
      (d) => (maxPerDrop.get(d.id) || 0) === 0,
    );

    if (unavailableDrops.length > 0) {
      const alertsWrap = document.createElement("div");
      alertsWrap.className = "farm-alerts";

      for (const drop of unavailableDrops) {
        const alert = document.createElement("div");
        alert.className = "farm-alert";

        const text = document.createElement("span");
        const earliestInDiff = findEarliestAppearance(
          wavesBugsData,
          bugLabelLookup,
          drop,
          activeDiffKeys,
        );
        const earliestAny =
          earliestInDiff ||
          findEarliestAppearance(
            wavesBugsData,
            bugLabelLookup,
            drop,
            CONCRETE_DIFF_KEYS,
          );

        if (earliestInDiff) {
          const dName =
            DIFFICULTY_BY_KEY.get(earliestInDiff.difficulty)?.label ||
            earliestInDiff.difficulty;
          text.textContent = `${drop.name} n'apparaît qu'à partir de la vague ${earliestInDiff.wave} (${dName}) — hors de votre limite (Vague ${state.maxWave}).`;
          alert.append(text);

          const raiseBtn = document.createElement("button");
          raiseBtn.type = "button";
          raiseBtn.className = "farm-alert-btn";
          raiseBtn.textContent = `Passer vague max à ${earliestInDiff.wave}`;
          raiseBtn.addEventListener("click", () =>
            setMaxWave(earliestInDiff.wave),
          );
          alert.append(raiseBtn);
        } else if (earliestAny) {
          const dName =
            DIFFICULTY_BY_KEY.get(earliestAny.difficulty)?.label ||
            earliestAny.difficulty;
          text.textContent = `${drop.name} est absent des difficultés cochées (disponible en ${dName} dès la vague ${earliestAny.wave}).`;
          alert.append(text);

          const addDiffBtn = document.createElement("button");
          addDiffBtn.type = "button";
          addDiffBtn.className = "farm-alert-btn";
          addDiffBtn.textContent = `Activer ${dName} (V.${Math.max(state.maxWave, earliestAny.wave)})`;
          addDiffBtn.addEventListener("click", () => {
            state.difficulties.add(earliestAny.difficulty);
            if (earliestAny.wave > state.maxWave) {
              state.maxWave = earliestAny.wave;
              maxWaveInput.value = String(state.maxWave);
            }
            syncAll();
          });
          alert.append(addDiffBtn);
        } else {
          text.textContent = `Aucune vague trouvée pour ${drop.name} dans les données actuelles.`;
          alert.append(text);
        }

        alertsWrap.append(alert);
      }

      resultsContainer.append(alertsWrap);
    }

    if (ranked.length === 0) {
      if (resultsMeta) {
        resultsMeta.textContent = `0 vague compatible (${diffSummary} · Vagues 1 à ${state.maxWave})`;
      }
      const empty = document.createElement("div");
      empty.className = "farm-empty-state";
      const p = document.createElement("p");
      p.textContent =
        "Aucune vague dans votre limite actuelle ne contient les débris sélectionnés. Augmentez la vague max ou cochez d'autres difficultés.";
      empty.append(p);
      resultsContainer.append(empty);
      return;
    }

    const best = ranked[0];
    const isFullMatch = best.matchedCount === selectedDrops.length;

    if (resultsMeta) {
      resultsMeta.textContent = `${ranked.length} vagues compatibles · ${diffSummary} · Vagues 1 à ${state.maxWave}`;
    }

    // 2. Carte Hero (#1 Meilleure vague)
    const hero = document.createElement("article");
    hero.className = `farm-hero-card${isFullMatch ? "" : " is-partial"}`;

    const heroTop = document.createElement("div");
    heroTop.className = "farm-hero-top";

    const heroLeft = document.createElement("div");

    const badges = document.createElement("div");
    badges.className = "farm-hero-badges";

    const rankBadge = document.createElement("span");
    rankBadge.className = "farm-badge farm-badge--rank";
    rankBadge.textContent = "#1 · Meilleure vague";

    const diffBadge = document.createElement("span");
    diffBadge.className = `farm-badge farm-badge--diff-${best.difficulty}`;
    diffBadge.textContent = best.diffLabel;

    const covBadge = document.createElement("span");
    covBadge.className = `farm-badge ${isFullMatch ? "farm-badge--full" : "farm-badge--partial"}`;
    covBadge.textContent = isFullMatch
      ? selectedDrops.length > 1
        ? `Match complet (${best.matchedCount}/${selectedDrops.length})`
        : "Optimal"
      : `Match partiel (${best.matchedCount}/${selectedDrops.length})`;

    badges.append(rankBadge, diffBadge, covBadge);

    const heroTitle = document.createElement("h4");
    heroTitle.className = "farm-hero-title";
    heroTitle.textContent = `${best.diffLabel} · Vague ${best.wave}`;

    const heroSub = document.createElement("p");
    heroSub.className = "farm-hero-sub";
    const effPercent = Math.round(best.balancedScore * 100);
    const subParts = [
      `${best.totalWaveBugs} mobs au total dans la vague`,
      selectedDrops.length > 1 ? `Indice d'équilibre : ${effPercent} %` : null,
      best.bossNames.length > 0 ? `Boss : ${best.bossNames.join(", ")}` : null,
    ].filter(Boolean);
    heroSub.textContent = subParts.join(" · ");

    heroLeft.append(badges, heroTitle, heroSub);

    const heroCta = document.createElement("a");
    heroCta.className = "farm-cta-btn";
    heroCta.href = buildWaveDetailUrl(best.difficulty, best.wave);
    heroCta.textContent = "Voir la vague →";
    setIcons(heroCta);

    heroTop.append(heroLeft, heroCta);
    hero.append(heroTop);

    // Détail par débris + sources visuelles avec GIF
    const breakdownList = document.createElement("div");
    breakdownList.className = "farm-breakdown-list";

    for (const item of best.breakdown) {
      const row = document.createElement("div");
      row.className = `farm-breakdown-row${item.count === 0 ? " is-missing" : ""}`;

      const main = document.createElement("div");
      main.className = "farm-breakdown-main";
      main.append(
        createSpriteBox(
          item.drop.imageCandidates,
          item.drop.name,
          "farm-chip-thumb",
        ),
      );

      const nameEl = document.createElement("span");
      nameEl.className = "farm-breakdown-name";
      nameEl.textContent = item.drop.name;

      const countEl = document.createElement("span");
      countEl.className = "farm-breakdown-count";
      countEl.textContent =
        item.count > 0
          ? item.drop.allMobs
            ? `×${item.count} mobs`
            : `×${item.count}`
          : "Absent";

      main.append(nameEl, countEl);
      row.append(main);

      if (item.maxInScope > 0) {
        const track = document.createElement("div");
        track.className = "farm-bar-track";
        const fill = document.createElement("div");
        fill.className = "farm-bar-fill";
        fill.style.width = `${Math.round(item.ratio * 100)}%`;
        track.append(fill);
        row.append(track);
      }

      const sourcesWrap = document.createElement("div");
      sourcesWrap.className = "farm-breakdown-sources";

      if (item.drop.allMobs) {
        const pill = document.createElement("span");
        pill.className = "farm-source-pill farm-source-pill--static";
        const dot = document.createElement("span");
        dot.className = "farm-source-dot";
        dot.setAttribute("aria-hidden", "true");
        const lbl = document.createElement("span");
        lbl.textContent =
          item.count > 0 ? "Tous les mobs de la vague" : "Indisponible";
        pill.append(dot, lbl);
        sourcesWrap.append(pill);
      } else if (item.drop.mobSources.length > 0) {
        for (const src of item.drop.mobSources) {
          sourcesWrap.append(createSourcePill(src));
        }
      }

      row.append(sourcesWrap);
      breakdownList.append(row);
    }

    hero.append(breakdownList);
    resultsContainer.append(hero);

    // 3. Plan combiné si match partiel
    if (combinedPlan.length > 1) {
      const planBox = document.createElement("div");
      planBox.className = "farm-plan-box";

      const planTitle = document.createElement("h4");
      planTitle.className = "farm-plan-title";
      planTitle.textContent = `Plan combiné optimal (${combinedPlan.length} vagues)`;

      const planDesc = document.createElement("p");
      planDesc.className = "farm-plan-desc";
      planDesc.textContent =
        "Aucune vague unique dans vos limites ne regroupe tous vos débris. Alternez ces vagues pour couvrir 100 % des débris disponibles :";

      const stepsWrap = document.createElement("div");
      stepsWrap.className = "farm-plan-steps";

      combinedPlan.forEach((step, idx) => {
        const card = document.createElement("div");
        card.className = "farm-plan-step";

        const head = document.createElement("div");
        head.className = "farm-plan-step-head";

        const title = document.createElement("span");
        title.className = "farm-plan-step-title";
        title.textContent = `Étape ${idx + 1} · ${step.entry.diffLabel} V.${step.entry.wave}`;

        const link = document.createElement("a");
        link.className = "farm-cta-btn farm-cta-btn--small";
        link.href = buildWaveDetailUrl(step.entry.difficulty, step.entry.wave);
        link.textContent = "Vague →";
        setIcons(link);

        head.append(title, link);

        const tags = document.createElement("div");
        tags.className = "farm-plan-step-tags";
        for (const b of step.addedDrops) {
          const tag = document.createElement("span");
          tag.className = "farm-mini-tag";
          tag.append(document.createTextNode(`${b.drop.name} `));
          const strong = document.createElement("strong");
          strong.textContent = `×${b.count}`;
          tag.append(strong);
          tags.append(tag);
        }

        card.append(head, tags);
        stepsWrap.append(card);
      });

      planBox.append(planTitle, planDesc, stepsWrap);
      resultsContainer.append(planBox);
    }

    // 4. Autres bonnes vagues (Top 2 à 10)
    const alternatives = ranked.slice(1, 10);
    if (alternatives.length > 0) {
      const altsTitle = document.createElement("h4");
      altsTitle.className = "farm-alts-title";
      altsTitle.textContent = `Autres meilleures vagues (${alternatives.length})`;
      resultsContainer.append(altsTitle);

      const altsGrid = document.createElement("div");
      altsGrid.className = "farm-alts-grid";

      alternatives.forEach((alt, idx) => {
        const card = document.createElement("article");
        card.className = "farm-alt-card";

        const head = document.createElement("div");
        head.className = "farm-alt-head";

        const title = document.createElement("h5");
        title.className = "farm-alt-title";
        title.textContent = `#${idx + 2} · ${alt.diffLabel} · Vague ${alt.wave}`;

        const cov = document.createElement("span");
        const full = alt.matchedCount === selectedDrops.length;
        cov.className = `farm-badge ${full ? "farm-badge--full" : "farm-badge--partial"}`;
        cov.textContent = `${alt.matchedCount}/${selectedDrops.length}`;

        head.append(title, cov);

        const sub = document.createElement("p");
        sub.className = "farm-alt-sub";
        sub.textContent =
          alt.bossNames.length > 0
            ? `${alt.totalWaveBugs} mobs · Boss : ${alt.bossNames.join(", ")}`
            : `${alt.totalWaveBugs} mobs au total`;

        const tags = document.createElement("div");
        tags.className = "farm-alt-tags";
        for (const b of alt.breakdown) {
          const tag = document.createElement("span");
          tag.className = `farm-mini-tag${b.count === 0 ? " is-missing" : ""}`;
          tag.append(document.createTextNode(`${b.drop.name} `));
          if (b.count > 0) {
            const strong = document.createElement("strong");
            strong.textContent = `×${b.count}`;
            tag.append(strong);
          }
          tags.append(tag);
        }

        const foot = document.createElement("div");
        foot.className = "farm-alt-foot";

        const scoreEl = document.createElement("span");
        scoreEl.className = "farm-alt-score";
        scoreEl.textContent =
          selectedDrops.length > 1
            ? `Équilibre : ${Math.round(alt.balancedScore * 100)} %`
            : `×${alt.totalTargetMobs} cibles`;

        const link = document.createElement("a");
        link.className = "farm-cta-btn farm-cta-btn--small";
        link.href = buildWaveDetailUrl(alt.difficulty, alt.wave);
        link.textContent = "Voir →";
        setIcons(link);

        foot.append(scoreEl, link);
        card.append(head, sub, tags, foot);
        altsGrid.append(card);
      });

      resultsContainer.append(altsGrid);
    }
  };

  const syncAll = () => {
    renderControls();
    renderSelectedBar();
    renderDropsGrid();
    renderResults();
    syncUrl();
  };

  // Événements
  maxWaveInput.addEventListener("change", () => setMaxWave(maxWaveInput.value));
  maxWaveInput.addEventListener("input", () => {
    const val = Number.parseInt(maxWaveInput.value, 10);
    if (Number.isFinite(val) && val >= 1 && val <= globalMaxWave) {
      state.maxWave = val;
      syncAll();
    }
  });

  sortSelect?.addEventListener("change", () => {
    state.sortMode = sortSelect.value;
    syncAll();
  });

  clearBtn?.addEventListener("click", () => {
    state.selectedIds.clear();
    if (recipeSelect) recipeSelect.value = "";
    if (recipeFeedback) recipeFeedback.hidden = true;
    syncAll();
  });

  dropSearchInput?.addEventListener("input", () => {
    state.search = dropSearchInput.value;
    renderDropsGrid();
  });

  categoryGroup?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-farm-category]");
    if (!btn) return;
    state.category = btn.dataset.farmCategory;
    for (const pill of categoryGroup.querySelectorAll("[data-farm-category]")) {
      const active = pill === btn;
      pill.classList.toggle("is-active", active);
      pill.setAttribute("aria-pressed", String(active));
    }
    renderDropsGrid();
  });

  recipeSelect?.addEventListener("change", () => {
    const presetId = recipeSelect.value;
    if (!presetId) {
      if (recipeFeedback) recipeFeedback.hidden = true;
      return;
    }
    const preset = recipePresets.find((p) => p.id === presetId);
    if (!preset) return;

    state.selectedIds = new Set(preset.dropIds);

    if (recipeFeedback) {
      recipeFeedback.replaceChildren();
      const noteText = preset.hasWildcardShards
        ? `Débris de base sélectionnés pour « ${preset.name} » (ajoutez un noyau de boss au choix pour les éclats).`
        : `Débris de base sélectionnés automatiquement pour « ${preset.name} ».`;
      recipeFeedback.append(document.createTextNode(noteText));

      const craftUrl = new URL(CRAFTS_URL, window.location.href);
      craftUrl.searchParams.set("item", preset.id);
      const link = document.createElement("a");
      link.href = craftUrl.toString();
      link.textContent = "Voir la recette ↗";
      recipeFeedback.append(link);
      recipeFeedback.hidden = false;
    }

    syncAll();
  });

  syncAll();
}

initFarmOptimizer().catch((error) => {
  console.error(error);
  const resultsContainer = document.querySelector("[data-farm-results]");
  if (resultsContainer) {
    resultsContainer.innerHTML =
      '<div class="farm-empty-state"><p>Impossible de charger les données de vagues ou de débris.</p></div>';
  }
});