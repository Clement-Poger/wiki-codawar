import {
  loadTowersData,
  resolveSiteAsset,
  getRarityKey,
  getTowerPageUrl,
} from "../shared/site.js";
import {
  BONUS_GROUPS,
  ALL_BONUS_FIELDS,
  MIN_TOWER_LEVEL,
  MAX_TOWER_LEVEL,
  TOTAL_WAVES,
  isStorageAvailable,
  loadPlayerData,
  savePlayerData,
  updatePlayerBonuses,
  addInventoryTowers,
  updateInventoryTower,
  duplicateInventoryTower,
  removeInventoryTower,
  updateWaveProgress,
  clearWaveProgress,
  clearPlayerBonuses,
  clearPlayerInventory,
  resetPlayerData,
  normalizePlayerData,
  normalizeWaveProgress,
  getCombinedBonuses,
  computeTowerStats,
  towerSupportsStars,
  clampLevel,
  clampWave,
  parseBonusFieldValue,
  isBonusFieldActive,
  getGroupFields,
} from "../shared/player-data.js";
import {
  loadAugmentCatalog,
  resolveAugments,
  getAugmentEffects,
  getSlotCount,
  augmentKey,
} from "../shared/augments.js";
import { createAugmentPicker, createSlotButton } from "./augment-picker.js";

const RARITY_ORDER = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "mythic",
  "secret",
  "limited",
];
const RARITY_LABELS = {
  common: "Commune",
  uncommon: "Peu commune",
  rare: "Rare",
  epic: "Épique",
  legendary: "Légendaire",
  mythic: "Mythique",
  secret: "Secrète",
  limited: "Limitée",
};
// DPS affichés à part car ils dépendent des Bugs présents.
const SITUATION_LABELS = {
  boss: "DPS vs boss",
  essaims: "DPS vs essaims",
  ralentis: "DPS vs ralentis",
  groupe: "DPS sur un groupe",
};
const WAVE_DIFFICULTY_LABELS = {
  easy: "Facile",
  medium: "Moyen",
  hard: "Difficile",
  hardcore: "Hardcore",
};
const MERGED_BONUS_RULES = [
  {
    label: "Puissance / dégâts des tourelles",
    sign: "+",
    unit: "%",
    matchLabels: [
      "puissance des tourelles",
      "puissance / dégâts des tourelles",
    ],
  },
  {
    label: "Rendement du Tower Defense",
    sign: "+",
    unit: "%",
    matchLabels: [
      "rendement du tower defense",
      "rendement horaire du tower defense",
    ],
  },
  {
    label: "Fenêtre du rendement",
    sign: "+",
    unit: "min",
    matchLabels: [
      "fenêtre du rendement",
      "fenêtre du rendement du tower defense",
    ],
  },
  {
    label: "Gain passif de crédits",
    sign: "+",
    unit: "%",
    matchLabels: [
      "gain passif de crédits",
      "crédits gagnés par le gain passif",
    ],
  },
  {
    label: "Plafond du gain passif de crédits",
    sign: "+",
    unit: "crédits",
    matchLabels: ["plafond du gain passif de crédits"],
  },
  {
    label: "Chance Épique et au-dessus",
    sign: "+",
    unit: "pts",
    matchLabels: [
      "chance vers épique et au-dessus",
      "chance lootboxes achetées (épique+)",
    ],
  },
];

// Ordre de tri par stat pure dans le récapitulatif (indépendant des catégories)
const PURE_STAT_ORDER = [
  // Combat & tourelles
  "towerDamagePct",
  "allianceTowerPowerPct",
  "towerAttackSpeedPct",
  "towerRangePct",
  "towerCritChancePct",
  "towerCritDamagePct",
  "towerAoeZonePct",
  "bossDamagePct",
  "bugSpeedReductionPct",
  // Coûts & règles TD chiffrées
  "towerUpgradeDiscountPct",
  "towerMergeDiscountPct",
  "towerSlotPriceDiscountPct",
  "turretLocks",
  "ruleRiposteLevel",
  "ruleExtraHeartsLevel",
  // Rendement, bits & crédits
  "tdHourlyYieldPct",
  "allianceTdYieldPct",
  "tdYieldWindowMin",
  "allianceYieldWindowMin",
  "bitsPerBugPct",
  "bugBitsDailyCap",
  "passiveCreditsRatePct",
  "passiveCreditsGainPct",
  "alliancePassiveCreditsPct",
  "passiveCreditsCap",
  "alliancePassiveCreditsCap",
  // Coffres & lootboxes
  "lootboxEpicLuckPts",
  "allianceEpicLuckPts",
  "lootboxConsolationPct",
  "chestUpgradeChancePts",
  "freeChestBitsPct",
  "timeSkipChancePct",
  // Canvas & alliance (méta)
  "canvasToolResistancePct",
  "canvasProtectionBoostPct",
  "allianceXpPct",
  "allianceMissionCommitsPct",
  "allianceSlots",
  // Spécialités des tours
  "specProxyDamagePct",
  "specCurlDamagePct",
  "specDuckRange",
  "specClusterOverheatSec",
  "specClusterRecoverySec",
  "specTimeoutSleepSec",
  "specMutexLockSec",
  "specHotfixFrontMult",
  "specBroadcastWavePct",
  "specCollectorExecutePct",
  "specAntivirusIsolatedMult",
  "specScannerMarkSec",
  "specPipelineToughMult",
  "specRollbackPeriodSec",
  "specErasePeriodSec",
  "specOracleToughMult",
  // Faiblesses des Bugs
  "weakHordeCount",
  "weakHeisenbugPhaseSec",
  "weakEncryptedHits",
  "weakDaemonRegenPct",
  "weakMemoryLeakGrowthPct",
  "weakRaceConditionSpeedPct",
  "weakMonkeyPatchHealPct",
  "weakSpamMaxLarvae",
  "weakSegfaultDisableSec",
  "weakRootkitDetectRange",
  "weakForkFragmentHpPct",
  // Règles & compétences actives (booléens)
  "ruleUndo",
  "ruleOverclocking",
  "ruleSigkill",
  "ruleRefactorMemory",
  "ruleNightWatch",
  "rulePermanentExtension",
  "ruleHeadStart",
  "ruleGenerousChest",
  "ruleDailyReroll",
  "ruleAssiduity",
  "ruleSpecialCharges",
  "ruleFreeSlot",
  "ruleKeptSpeed",
  "ruleDoubledPurse",
  "ruleEnchantment",
  // Les outils Canvas (tool*) suivent automatiquement dans leur ordre d'origine
];

const PURE_STAT_RANK = new Map(
  PURE_STAT_ORDER.map((key, index) => [key, index]),
);
const FIELD_INDEX_BY_KEY = new Map(
  ALL_BONUS_FIELDS.map((field, index) => [field.key, index]),
);
const nameCollator = new Intl.Collator("fr", { sensitivity: "base" });

function getStatSortRank(key) {
  if (PURE_STAT_RANK.has(key)) return PURE_STAT_RANK.get(key);
  return (
    PURE_STAT_ORDER.length +
    (FIELD_INDEX_BY_KEY.get(key) ?? Number.MAX_SAFE_INTEGER)
  );
}

function normalizeBonusLabel(label) {
  return String(label || "")
    .toLowerCase()
    .replaceAll("’", "'")
    .replace(/\s+/g, " ")
    .trim();
}

function formatNumber(value, maxFractionDigits = 0) {
  return Number(value).toLocaleString("fr-FR", {
    maximumFractionDigits: maxFractionDigits,
  });
}

function formatBonusValue(field, value) {
  if (field.type === "boolean") {
    return value ? "Actif" : "Inactif";
  }
  const digits = field.step && field.step < 1 ? 2 : 0;
  return `${field.sign || ""}${formatNumber(value, digits)} ${field.unit || ""}`.trim();
}

function createStarButton(starValue, isActive, disabled = false) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "player-star-btn";
  btn.dataset.starValue = String(starValue);
  btn.disabled = disabled;
  btn.setAttribute(
    "aria-label",
    `${starValue} ${starValue === 1 ? "étoile" : "étoiles"}`,
  );
  btn.setAttribute("aria-pressed", String(isActive));

  const icon = document.createElement("span");
  icon.className = `icon icon-star ${isActive ? "text-gold" : "text-disabled"}`;
  icon.setAttribute("aria-hidden", "true");
  btn.appendChild(icon);
  return btn;
}

function createStatBlock(label, value) {
  const div = document.createElement("div");
  const dt = document.createElement("dt");
  dt.textContent = label;
  const dd = document.createElement("dd");
  dd.textContent = value;
  div.append(dt, dd);
  return div;
}

async function initPlayerPage() {
  const statusEl = document.querySelector("[data-player-status]");
  const warningEl = document.querySelector("[data-storage-warning]");
  const exportBtn = document.querySelector("[data-export-btn]");
  const importInput = document.querySelector("[data-import-input]");
  const resetAllBtn = document.querySelector("[data-reset-all-btn]");

  const kpiTowers = document.querySelector("[data-kpi-towers]");
  const kpiBonuses = document.querySelector("[data-kpi-bonuses]");
  const kpiPower = document.querySelector("[data-kpi-power]");
  const kpiDps = document.querySelector("[data-kpi-dps]");

  const tabButtons = [...document.querySelectorAll("[data-player-tab]")];
  const panels = [...document.querySelectorAll("[data-player-panel]")];
  const tabBonusesCount = document.querySelector("[data-tab-bonuses-count]");
  const tabInventoryCount = document.querySelector(
    "[data-tab-inventory-count]",
  );
  const tabWavesCount = document.querySelector("[data-tab-waves-count]");

  const bonusGroupsRoot = document.querySelector("[data-bonus-groups]");
  const activeBonusesWrap = document.querySelector(
    "[data-active-bonuses-wrap]",
  );
  const activeBonusesList = document.querySelector(
    "[data-active-bonuses-list]",
  );
  const activeBonusesCount = document.querySelector(
    "[data-active-bonuses-count]",
  );
  const activeBonusesMeta = document.querySelector(
    "[data-active-bonuses-meta]",
  );
  const collapseAllBtn = document.querySelector("[data-collapse-all-btn]");
  const clearBonusesBtn = document.querySelector("[data-clear-bonuses-btn]");

  const addForm = document.querySelector("[data-add-tower-form]");
  const addTowerSelect = document.querySelector("[data-add-tower-select]");
  const addLevelInput = document.querySelector("[data-add-level]");
  const addStarsWrap = document.querySelector("[data-add-stars]");
  const addStarsLabel = document.querySelector("[data-add-stars-label]");
  const addQtyInput = document.querySelector("[data-add-qty]");
  const addNoteInput = document.querySelector("[data-add-note]");
  const addPreviewEl = document.querySelector("[data-add-preview]");

  const invSearchInput = document.querySelector("[data-inv-search]");
  const invRaritySelect = document.querySelector("[data-inv-rarity]");
  const invSortSelect = document.querySelector("[data-inv-sort]");
  const invApplyBonusesInput = document.querySelector(
    "[data-inv-apply-bonuses]",
  );
  const invListEl = document.querySelector("[data-inv-list]");
  const invEmptyEl = document.querySelector("[data-inv-empty]");
  const clearInventoryBtn = document.querySelector(
    "[data-clear-inventory-btn]",
  );

  const waveDifficultySelect = document.querySelector("[data-wave-difficulty]");
  const waveCurrentInput = document.querySelector("[data-wave-current]");
  const waveSummaryEl = document.querySelector("[data-wave-summary]");
  const clearWavesBtn = document.querySelector("[data-clear-waves-btn]");

  if (!isStorageAvailable() && warningEl) {
    warningEl.hidden = false;
  }

  let playerData = loadPlayerData();
  let addStarsValue = 0;

  const setStatus = (message, isError = false) => {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.dataset.state = isError ? "error" : "ok";
  };

  const announceSave = (result, okLabel) => {
    if (result?.data) playerData = result.data;
    if (result?.ok) {
      setStatus(`${okLabel} · Sauvegardé`);
    } else {
      setStatus(`${okLabel} · Sauvegarde locale impossible`, true);
    }
  };

  // Chargement du catalogue des tours depuis data/towers.json
  const rawTowers = await loadTowersData();
  const towers = rawTowers
    .map((tower) => {
      const rarityKey = getRarityKey(tower.rarity);
      return {
        ...tower,
        rarityKey,
        rarityLabel: RARITY_LABELS[rarityKey] || tower.rarity || "Inconnue",
        rarityRank: RARITY_ORDER.indexOf(rarityKey),
        imageUrl: resolveSiteAsset(
          tower.gif ||
            tower.image ||
            "assets/img/TowerDefense/Asset/gif_gallery/curl.gif",
        ),
        pageUrl: getTowerPageUrl(tower.id).href,
      };
    })
    .sort((a, b) => nameCollator.compare(a.name, b.name));

  const towersById = new Map(towers.map((t) => [t.id, t]));

  // Augments de la Forge : sans le catalogue, l'inventaire reste utilisable.
  const augmentCatalog = await loadAugmentCatalog().catch((error) => {
    console.error(error);
    return new Map();
  });
  const augmentPicker = createAugmentPicker(augmentCatalog);
  const augmentsOf = (augments, tower) =>
    resolveAugments(augments, augmentCatalog, getSlotCount(tower.rarityKey));
  const statsWithAugments = (entry, tower, bonuses, augments = entry.augments) =>
    computeTowerStats(
      tower,
      entry.level,
      entry.stars,
      bonuses,
      getAugmentEffects(augmentsOf(augments, tower)),
    );

  addTowerSelect.replaceChildren();
  for (const tower of towers) {
    const opt = document.createElement("option");
    opt.value = tower.id;
    opt.textContent = `${tower.name} (${tower.rarityLabel})`;
    addTowerSelect.appendChild(opt);
  }
  if (towersById.has("curl")) {
    addTowerSelect.value = "curl";
  }

  // Onglets
  const activateTab = (tabName) => {
    for (const btn of tabButtons) {
      const selected = btn.dataset.playerTab === tabName;
      btn.setAttribute("aria-selected", String(selected));
      btn.tabIndex = selected ? 0 : -1;
    }
    for (const panel of panels) {
      panel.hidden = panel.dataset.playerPanel !== tabName;
    }
  };

  for (const btn of tabButtons) {
    btn.addEventListener("click", () => activateTab(btn.dataset.playerTab));
  }

  // Construction des groupes de bonus (repliables via <details>)
  const bonusInputs = new Map();
  const groupCountBadges = new Map();

  const updateGroupCountBadges = () => {
    for (const [, { badge, fields }] of groupCountBadges.entries()) {
      const activeCount = fields.filter((f) =>
        isBonusFieldActive(f, playerData.bonuses[f.key]),
      ).length;
      badge.textContent = String(activeCount);
      badge.classList.toggle("has-active", activeCount > 0);
    }
  };

  const createBonusRow = (field) => {
    const row = document.createElement("div");
    row.className = "player-bonus-row";
    const inputId = `bonus-${field.key}`;

    if (field.type === "boolean") {
      row.classList.add("player-bonus-row--toggle");
      const label = document.createElement("label");
      label.htmlFor = inputId;
      label.textContent = field.label;

      const toggleWrap = document.createElement("label");
      toggleWrap.className = "player-bonus-toggle";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.id = inputId;
      const stateText = document.createElement("span");
      stateText.textContent = "Non";
      toggleWrap.append(checkbox, stateText);

      checkbox.addEventListener("change", () => {
        const res = updatePlayerBonuses({ [field.key]: checkbox.checked });
        announceSave(res, `${field.label} mis à jour`);
        syncBonusInputsFromState();
        renderSummaryAndKpis();
        renderAddPreview();
        renderInventory();
      });

      bonusInputs.set(field.key, {
        type: "boolean",
        input: checkbox,
        stateText,
        row,
        field,
      });

      row.append(label, toggleWrap);
      return row;
    }

    const label = document.createElement("label");
    label.htmlFor = inputId;
    label.textContent = field.label;

    const wrap = document.createElement("div");
    wrap.className = "player-bonus-input-wrap";
    if (!field.sign) wrap.classList.add("has-no-sign");

    const sign = document.createElement("span");
    sign.className = "player-bonus-sign";
    sign.textContent = field.sign || "";

    const input = document.createElement("input");
    input.type = "number";
    input.id = inputId;
    input.min = "0";
    input.step = String(field.step || 0.1);
    input.inputMode = "decimal";
    input.placeholder = field.placeholder || "0";
    if (typeof field.max === "number") {
      input.max = String(field.max);
      input.title = `Limite : ${field.max} ${field.unit || ""}`.trim();
    }

    const unit = document.createElement("span");
    unit.className = "player-bonus-unit";
    unit.textContent = field.unit || "";

    const commitBonus = () => {
      const parsed = parseBonusFieldValue(field, input.value);
      const res = updatePlayerBonuses({ [field.key]: parsed });
      announceSave(res, `${field.label} mis à jour`);
      input.value = parsed > 0 ? String(parsed) : "";
      row.classList.toggle("is-active", isBonusFieldActive(field, parsed));
      updateGroupCountBadges();
      renderSummaryAndKpis();
      renderAddPreview();
      renderInventory();
    };

    input.addEventListener("change", commitBonus);
    input.addEventListener("blur", () => {
      const val = playerData.bonuses[field.key];
      input.value = isBonusFieldActive(field, val) ? String(val) : "";
    });

    bonusInputs.set(field.key, { type: "number", input, row, field });
    if (field.sign) {
      wrap.append(sign, input, unit);
    } else {
      wrap.append(input, unit);
    }
    row.append(label, wrap);
    return row;
  };

  const buildBonusGroups = () => {
    const frag = document.createDocumentFragment();
    groupCountBadges.clear();
    bonusInputs.clear();

    for (const group of BONUS_GROUPS) {
      const card = document.createElement("details");
      card.className = "player-bonus-group player-bonus-group--collapsible";
      if (group.fullWidth) card.classList.add("player-bonus-group--full");
      card.style.setProperty("--group-accent", group.accent);

      const head = document.createElement("summary");
      head.className = "player-bonus-group-head";

      const titleRow = document.createElement("div");
      titleRow.className = "player-bonus-group-title-row";
      const h3 = document.createElement("h3");
      h3.textContent = group.title;
      const countBadge = document.createElement("span");
      countBadge.className = "player-group-count";
      countBadge.textContent = "0";
      groupCountBadges.set(group.id, {
        badge: countBadge,
        fields: getGroupFields(group),
      });
      titleRow.append(h3, countBadge);

      const sub = document.createElement("p");
      sub.textContent = group.subtitle;
      head.append(titleRow, sub);

      card.appendChild(head);

      if (Array.isArray(group.sections)) {
        const subGrid = document.createElement("div");
        subGrid.className = "player-bonus-subgrid";
        for (const section of group.sections) {
          const subCard = document.createElement("section");
          subCard.className = "player-bonus-subcard";
          const h4 = document.createElement("h4");
          h4.textContent = section.title;
          const list = document.createElement("div");
          list.className = "player-bonus-list";
          for (const field of section.fields) {
            list.appendChild(createBonusRow(field));
          }
          subCard.append(h4, list);
          subGrid.appendChild(subCard);
        }
        card.appendChild(subGrid);
      } else {
        const list = document.createElement("div");
        list.className = "player-bonus-list";
        for (const field of group.fields) {
          list.appendChild(createBonusRow(field));
        }
        card.appendChild(list);
      }

      frag.appendChild(card);
    }
    bonusGroupsRoot.replaceChildren(frag);
  };

  const syncBonusInputsFromState = () => {
    for (const [key, meta] of bonusInputs.entries()) {
      const val = playerData.bonuses[key];
      if (meta.type === "boolean") {
        const checked = Boolean(val);
        meta.input.checked = checked;
        if (meta.stateText)
          meta.stateText.textContent = checked ? "Actif" : "Non";
        meta.row.classList.toggle("is-active", checked);
      } else {
        const active = isBonusFieldActive(meta.field, val);
        meta.input.value = active ? String(val) : "";
        meta.row.classList.toggle("is-active", active);
      }
    }
    updateGroupCountBadges();
  };

  // Vague en cours (onglet 3)
  const renderWaveProgress = () => {
    const progress = normalizeWaveProgress(playerData?.waveProgress);
    playerData.waveProgress = progress;

    if (waveDifficultySelect) waveDifficultySelect.value = progress.difficulty;
    if (waveCurrentInput) waveCurrentInput.value = String(progress.currentWave);
    if (tabWavesCount)
      tabWavesCount.textContent = `${progress.currentWave}/${TOTAL_WAVES}`;

    if (waveSummaryEl) {
      const clearedCount = Math.max(0, progress.currentWave - 1);
      const diffLabel = WAVE_DIFFICULTY_LABELS[progress.difficulty] || "Facile";
      const strong = document.createElement("strong");
      strong.textContent = `Vague ${progress.currentWave}`;
      waveSummaryEl.replaceChildren(
        document.createTextNode("En cours : "),
        strong,
        document.createTextNode(
          ` · ${diffLabel} (${clearedCount}/${TOTAL_WAVES} terminées)`,
        ),
      );
    }
  };

  const commitWaveProgress = () => {
    const res = updateWaveProgress({
      difficulty: waveDifficultySelect?.value,
      currentWave: clampWave(waveCurrentInput?.value, 1),
    });
    announceSave(res, "Vague en cours enregistrée");
    renderWaveProgress();
  };

  waveDifficultySelect?.addEventListener("change", commitWaveProgress);
  waveCurrentInput?.addEventListener("change", commitWaveProgress);
  waveCurrentInput?.addEventListener("blur", commitWaveProgress);

  const renderSummaryAndKpis = () => {
    const activeFields = ALL_BONUS_FIELDS.filter((f) =>
      isBonusFieldActive(f, playerData.bonuses[f.key]),
    );
    const combined = getCombinedBonuses(playerData.bonuses);
    const applyBonuses = invApplyBonusesInput.checked
      ? playerData.bonuses
      : null;

    let totalDps = 0;
    for (const entry of playerData.inventory) {
      const tower = towersById.get(entry.towerId);
      if (!tower) continue;
      const stats = statsWithAugments(entry, tower, applyBonuses);
      if (stats && stats.role === "dps") {
        totalDps += stats.dpsMoyenExact;
      }
    }

    kpiTowers.textContent = formatNumber(playerData.inventory.length);
    kpiBonuses.textContent = formatNumber(activeFields.length);
    kpiPower.textContent = `+${formatNumber(combined.totalTowerPowerPct, 2)} %`;
    kpiDps.textContent = formatNumber(Math.round(totalDps));

    tabBonusesCount.textContent = formatNumber(activeFields.length);
    tabInventoryCount.textContent = formatNumber(playerData.inventory.length);
    renderWaveProgress();

    if (activeFields.length === 0) {
      activeBonusesWrap.hidden = true;
      activeBonusesWrap.open = false;
      activeBonusesList.replaceChildren();
      if (activeBonusesCount) activeBonusesCount.textContent = "0";
      if (activeBonusesMeta) activeBonusesMeta.textContent = "";
      return;
    }

    // 1. Fusion des bonus cumulatifs présents dans plusieurs catégories (ex. Alliance + Talents)
    const consumedKeys = new Set();
    const mergedItems = [];

    for (const rule of MERGED_BONUS_RULES) {
      const matched = activeFields.filter(
        (f) =>
          f.type !== "boolean" &&
          rule.matchLabels.includes(normalizeBonusLabel(f.label)),
      );
      if (matched.length < 2) continue;

      let rawSum = 0;
      const parts = [];
      for (const f of matched) {
        consumedKeys.add(f.key);
        const num = Number(playerData.bonuses[f.key]) || 0;
        rawSum += num;
        const partDigits = f.step && f.step < 1 ? 2 : 0;
        parts.push(`${formatNumber(num, partDigits)} ${f.unit || ""}`.trim());
      }

      const total = Math.round(rawSum * 10000) / 10000;
      const totalDigits =
        !Number.isInteger(total) || matched.some((f) => f.step && f.step < 1)
          ? 2
          : 0;
      const sortRank = Math.min(...matched.map((f) => getStatSortRank(f.key)));

      mergedItems.push({
        label: rule.label,
        valueText:
          `${rule.sign || ""}${formatNumber(total, totalDigits)} ${rule.unit || ""}`.trim(),
        detailText: `(${parts.join(" + ")})`,
        accent: "var(--accent)",
        sortRank,
      });
    }

    // 2. Liste unique triée par stat pure (indépendamment des catégories)
    const groupAccentById = new Map(BONUS_GROUPS.map((g) => [g.id, g.accent]));
    const summaryItems = [
      ...mergedItems,
      ...activeFields
        .filter((f) => !consumedKeys.has(f.key))
        .map((f) => ({
          label: f.label,
          valueText: formatBonusValue(f, playerData.bonuses[f.key]),
          detailText: "",
          accent: groupAccentById.get(f.groupId) || "var(--accent)",
          sortRank: getStatSortRank(f.key),
        })),
    ].sort((a, b) => a.sortRank - b.sortRank);

    // 3. Construction du DOM : une seule liste plate dans le bloc repliable
    activeBonusesWrap.hidden = false;
    if (activeBonusesCount)
      activeBonusesCount.textContent = formatNumber(summaryItems.length);
    if (activeBonusesMeta) {
      const mergedText =
        mergedItems.length > 0
          ? ` · ${mergedItems.length} ${mergedItems.length > 1 ? "cumuls fusionnés" : "cumul fusionné"}`
          : "";
      activeBonusesMeta.textContent = `${formatNumber(summaryItems.length)} ${summaryItems.length > 1 ? "bonus actifs" : "bonus actif"}${mergedText} · Trié par stat · Cliquez pour afficher ou réduire`;
    }

    const ul = document.createElement("ul");
    ul.className = "player-bonus-chips";

    for (const item of summaryItems) {
      const li = document.createElement("li");
      li.className = "player-bonus-chip";
      li.style.setProperty("--chip-accent", item.accent);

      const labelSpan = document.createElement("span");
      labelSpan.textContent = `${item.label} :`;
      const strong = document.createElement("strong");
      strong.textContent = item.valueText;
      li.append(labelSpan, strong);

      if (item.detailText) {
        const detail = document.createElement("span");
        detail.className = "player-bonus-chip-detail";
        detail.textContent = item.detailText;
        li.appendChild(detail);
      }
      ul.appendChild(li);
    }

    activeBonusesList.replaceChildren(ul);
  };

  // Sélecteur d'étoiles dans le formulaire d'ajout
  const syncAddStarsUi = () => {
    const tower = towersById.get(addTowerSelect.value);
    const supportsStars = towerSupportsStars(tower);
    if (!supportsStars) addStarsValue = 0;

    addStarsWrap.classList.toggle("is-disabled", !supportsStars);
    const buttons = [...addStarsWrap.querySelectorAll(".player-star-btn")];
    buttons.forEach((btn) => {
      const val = Number.parseInt(btn.dataset.starValue, 10);
      const active = supportsStars && val <= addStarsValue;
      btn.disabled = !supportsStars;
      btn.setAttribute("aria-pressed", String(active));
      const icon = btn.querySelector(".icon-star");
      if (icon) {
        icon.classList.toggle("text-gold", active);
        icon.classList.toggle("text-disabled", !active);
      }
    });

    addStarsLabel.textContent = supportsStars
      ? `${addStarsValue} ★`
      : "Sans effet";
  };

  addStarsWrap.addEventListener("click", (event) => {
    const btn = event.target.closest(".player-star-btn");
    if (!btn || btn.disabled) return;
    const clicked = Number.parseInt(btn.dataset.starValue, 10);
    addStarsValue = clicked === addStarsValue ? clicked - 1 : clicked;
    syncAddStarsUi();
    renderAddPreview();
  });

  const renderAddPreview = () => {
    const tower = towersById.get(addTowerSelect.value);
    if (!tower) {
      addPreviewEl.textContent = "Sélectionnez une tour pour voir ses stats.";
      return;
    }

    const level = clampLevel(addLevelInput.value, MIN_TOWER_LEVEL);
    const supportsStars = towerSupportsStars(tower);
    const stars = supportsStars ? addStarsValue : 0;
    const bonuses = invApplyBonusesInput.checked ? playerData.bonuses : null;
    const stats = computeTowerStats(tower, level, stars, bonuses);

    addPreviewEl.replaceChildren();
    const strong = document.createElement("strong");
    strong.textContent = `${tower.name} · Niv. ${level}${supportsStars ? ` · ${stars} ★` : ""}`;
    addPreviewEl.appendChild(strong);

    if (!stats) return;
    const detail = document.createTextNode(
      stats.role === "dps"
        ? ` — ${formatNumber(stats.dpsMoyen)} DPS moyen · ${formatNumber(stats.degatsParTir)} dégâts · Portée ${stats.portee === null ? "Carte" : formatNumber(stats.portee, 2)}`
        : stats.supportType === "power"
          ? ` — Bonus puissance +${formatNumber(stats.bonusPuissance)} % · Portée ${formatNumber(stats.portee, 2)}`
          : ` — Cadence +${formatNumber(stats.bonusCadence)} % · Plantage ${formatNumber(stats.risquePlantage, 1)} % · Portée ${formatNumber(stats.portee, 2)}`,
    );
    addPreviewEl.appendChild(detail);
  };

  addTowerSelect.addEventListener("change", () => {
    syncAddStarsUi();
    renderAddPreview();
  });

  addLevelInput.addEventListener("input", renderAddPreview);
  addLevelInput.addEventListener("blur", () => {
    addLevelInput.value = String(
      clampLevel(addLevelInput.value, MIN_TOWER_LEVEL),
    );
    renderAddPreview();
  });

  addForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const towerId = addTowerSelect.value;
    const tower = towersById.get(towerId);
    if (!tower) return;

    const level = clampLevel(addLevelInput.value, MIN_TOWER_LEVEL);
    const stars = towerSupportsStars(tower) ? addStarsValue : 0;
    const qty = Math.min(
      20,
      Math.max(1, Number.parseInt(addQtyInput.value, 10) || 1),
    );
    const note = addNoteInput.value.trim();

    const result = addInventoryTowers(towerId, level, stars, qty, note);
    announceSave(result, qty > 1 ? `${qty} tours ajoutées` : "Tour ajoutée");
    addQtyInput.value = "1";
    addNoteInput.value = "";
    renderSummaryAndKpis();
    renderInventory();
  });

  const describeGain = (before, after) => {
    if (!before || !after) return "";
    const changes = [];
    const compare = (label, a, b, digits = 0) => {
      if (a === b || a == null || b == null) return;
      const pct = a > 0 ? ` (${b > a ? "+" : ""}${formatNumber((b / a - 1) * 100, 1)} %)` : "";
      changes.push(
        `${label} : ${formatNumber(a, digits)} → ${formatNumber(b, digits)}${pct}`,
      );
    };
    compare("DPS moyen", before.dpsMoyen, after.dpsMoyen);
    compare("Portée", before.portee, after.portee, 2);
    for (const [key, label] of Object.entries(SITUATION_LABELS)) {
      const value = after.situations?.[key];
      if (value && value !== before.situations?.[key])
        changes.push(`${label} : ${formatNumber(Math.round(value))}`);
    }
    return changes.join(" · ") || "Aucun effet sur les stats de cette tour.";
  };

  const createAugmentsBlock = (entry, tower, bonuses) => {
    const block = document.createElement("div");
    block.className = "player-inv-augments";
    const slotCount = getSlotCount(tower.rarityKey);
    const equipped = augmentsOf(entry.augments, tower);
    const heading = document.createElement("p");
    heading.className = "player-inv-augments-title";
    heading.textContent = `Augments ${equipped.length}/${slotCount}`;
    const slots = document.createElement("div");
    slots.className = "augment-slots";

    for (let i = 0; i < slotCount; i += 1) {
      const current = equipped[i];
      const btn = createSlotButton(current, i, tower.name);
      const withChoice = (augment) => {
        const next = equipped.map(({ kind, id, level }) => ({ kind, id, level }));
        next.splice(i < next.length ? i : next.length, 1, ...(augment ? [augment] : []));
        return next;
      };
      btn.addEventListener("click", () =>
        augmentPicker.open({
          title: `${tower.name} · emplacement ${i + 1}`,
          current,
          usedKeys: new Set(
            equipped.filter((item) => item !== current).map(augmentKey),
          ),
          preview: (augment) => {
            const gain = describeGain(
              statsWithAugments(entry, tower, bonuses, withChoice(null)),
              statsWithAugments(entry, tower, bonuses, withChoice(augment)),
            );
            return augment.kind === "resonance"
              ? `${gain} Profite aussi aux autres tours posées (voir le générateur de board).`
              : gain;
          },
          onSave: (augment) => {
            const res = updateInventoryTower(entry.uid, {
              augments: withChoice(augment),
            });
            announceSave(
              res,
              augment
                ? `Augment équipé sur ${tower.name}`
                : `Augment retiré de ${tower.name}`,
            );
            renderSummaryAndKpis();
            renderInventory();
            invListEl
              .querySelector(
                `[data-uid="${CSS.escape(entry.uid)}"] [data-augment-slot="${i}"]`,
              )
              ?.focus();
          },
        }),
      );
      slots.appendChild(btn);
    }
    block.append(heading, slots);
    return block;
  };

  // Rendu de la grille d'inventaire
  const renderInventory = () => {
    const query = invSearchInput.value.trim().toLocaleLowerCase("fr");
    const rarityFilter = invRaritySelect.value;
    const sortMode = invSortSelect.value;
    const activeBonuses = invApplyBonusesInput.checked
      ? playerData.bonuses
      : null;

    const enriched = playerData.inventory
      .map((entry) => {
        const tower = towersById.get(entry.towerId);
        if (!tower) return null;
        const stats = statsWithAugments(entry, tower, activeBonuses);
        return { entry, tower, stats };
      })
      .filter(Boolean)
      .filter(({ entry, tower }) => {
        if (rarityFilter !== "all" && tower.rarityKey !== rarityFilter)
          return false;
        if (!query) return true;
        const haystack =
          `${tower.name} ${tower.rarityLabel} ${entry.note}`.toLocaleLowerCase(
            "fr",
          );
        return haystack.includes(query);
      });

    enriched.sort((a, b) => {
      if (sortMode === "level-desc") {
        return (
          b.entry.level - a.entry.level ||
          b.entry.stars - a.entry.stars ||
          nameCollator.compare(a.tower.name, b.tower.name)
        );
      }
      if (sortMode === "stars-desc") {
        return (
          b.entry.stars - a.entry.stars ||
          b.entry.level - a.entry.level ||
          nameCollator.compare(a.tower.name, b.tower.name)
        );
      }
      if (sortMode === "rarity-desc") {
        return (
          b.tower.rarityRank - a.tower.rarityRank ||
          b.entry.level - a.entry.level ||
          nameCollator.compare(a.tower.name, b.tower.name)
        );
      }
      if (sortMode === "name-asc") {
        return (
          nameCollator.compare(a.tower.name, b.tower.name) ||
          b.entry.level - a.entry.level
        );
      }
      if (sortMode === "recent-desc") {
        return b.entry.createdAt - a.entry.createdAt;
      }
      const aDps =
        a.stats && a.stats.role === "dps" ? a.stats.dpsMoyenExact : -1;
      const bDps =
        b.stats && b.stats.role === "dps" ? b.stats.dpsMoyenExact : -1;
      if (bDps !== aDps) return bDps - aDps;
      return (
        b.entry.level - a.entry.level ||
        nameCollator.compare(a.tower.name, b.tower.name)
      );
    });

    if (enriched.length === 0) {
      invListEl.replaceChildren();
      invEmptyEl.hidden = false;
      invEmptyEl.textContent =
        playerData.inventory.length === 0
          ? "Votre inventaire est vide. Utilisez le formulaire ci-dessus pour ajouter votre première tour."
          : "Aucune tour de votre inventaire ne correspond à ce filtre.";
      return;
    }

    invEmptyEl.hidden = true;
    const frag = document.createDocumentFragment();

    for (const { entry, tower, stats } of enriched) {
      const card = document.createElement("article");
      card.className = "player-inv-card";
      card.dataset.rarity = tower.rarityKey;
      card.dataset.uid = entry.uid;

      const head = document.createElement("div");
      head.className = "player-inv-head";

      const thumb = document.createElement("div");
      thumb.className = "player-inv-thumb";
      const img = document.createElement("img");
      img.src = tower.imageUrl;
      img.alt = tower.name;
      img.loading = "lazy";
      thumb.appendChild(img);

      const titleWrap = document.createElement("div");
      titleWrap.className = "player-inv-title";
      const h3 = document.createElement("h3");
      const link = document.createElement("a");
      link.href = tower.pageUrl;
      link.textContent = tower.name;
      h3.appendChild(link);

      const meta = document.createElement("div");
      meta.className = "player-inv-meta";
      const raritySpan = document.createElement("span");
      raritySpan.className = "player-inv-rarity";
      raritySpan.textContent = tower.rarityLabel;
      meta.appendChild(raritySpan);

      if (entry.note) {
        const noteSpan = document.createElement("span");
        noteSpan.className = "player-inv-note";
        noteSpan.textContent = entry.note;
        noteSpan.title = entry.note;
        meta.appendChild(noteSpan);
      }

      titleWrap.append(h3, meta);
      head.append(thumb, titleWrap);

      const controls = document.createElement("div");
      controls.className = "player-inv-controls";

      const levelCtrl = document.createElement("div");
      levelCtrl.className = "player-inv-level-ctrl";
      const levelLbl = document.createElement("span");
      levelLbl.textContent = "Niv.";
      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.className = "player-step-btn";
      decBtn.textContent = "−";
      decBtn.setAttribute("aria-label", `Baisser le niveau de ${tower.name}`);
      const levelInput = document.createElement("input");
      levelInput.type = "number";
      levelInput.className = "player-inv-level-input";
      levelInput.min = String(MIN_TOWER_LEVEL);
      levelInput.max = String(MAX_TOWER_LEVEL);
      levelInput.value = String(entry.level);
      levelInput.setAttribute("aria-label", `Niveau de ${tower.name}`);
      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.className = "player-step-btn";
      incBtn.textContent = "+";
      incBtn.setAttribute("aria-label", `Monter le niveau de ${tower.name}`);
      levelCtrl.append(levelLbl, decBtn, levelInput, incBtn);

      const applyLevel = (nextLevel) => {
        const clamped = clampLevel(nextLevel, entry.level);
        const res = updateInventoryTower(entry.uid, { level: clamped });
        announceSave(res, `${tower.name} niv. ${clamped}`);
        renderSummaryAndKpis();
        renderInventory();
      };

      decBtn.addEventListener("click", () => applyLevel(entry.level - 1));
      incBtn.addEventListener("click", () => applyLevel(entry.level + 1));
      levelInput.addEventListener("change", () => applyLevel(levelInput.value));

      controls.appendChild(levelCtrl);

      if (towerSupportsStars(tower)) {
        const starsCtrl = document.createElement("div");
        starsCtrl.className = "player-inv-stars-ctrl";
        for (let s = 1; s <= 5; s += 1) {
          const starBtn = createStarButton(s, s <= entry.stars, false);
          starBtn.addEventListener("click", () => {
            const nextStars = s === entry.stars ? s - 1 : s;
            const res = updateInventoryTower(entry.uid, { stars: nextStars });
            announceSave(res, `${tower.name} ${nextStars} ★`);
            renderSummaryAndKpis();
            renderInventory();
          });
          starsCtrl.appendChild(starBtn);
        }
        controls.appendChild(starsCtrl);
      } else {
        const starsDisabled = document.createElement("span");
        starsDisabled.className = "player-inv-stars-disabled";
        starsDisabled.textContent = "Étoiles sans effet";
        controls.appendChild(starsDisabled);
      }

      const statsDl = document.createElement("dl");
      statsDl.className = "player-inv-stats";
      if (stats && stats.role === "dps") {
        statsDl.append(
          createStatBlock("DPS moyen", formatNumber(stats.dpsMoyen)),
          createStatBlock("Dégâts / tir", formatNumber(stats.degatsParTir)),
          createStatBlock(
            "Cadence",
            `${formatNumber(stats.tirsParSeconde, 2)} /s`,
          ),
          createStatBlock(
            "Portée",
            stats.portee === null ? "Carte" : formatNumber(stats.portee, 2),
          ),
          createStatBlock("Critique", `${formatNumber(stats.critique, 2)} %`),
          createStatBlock(
            "Dégâts critiques",
            `${formatNumber(stats.degatsCritiques, 2)} %`,
          ),
        );
        for (const [key, label] of Object.entries(SITUATION_LABELS)) {
          const value = stats.situations?.[key];
          if (value)
            statsDl.append(createStatBlock(label, formatNumber(Math.round(value))));
        }
      } else if (stats && stats.supportType === "power") {
        statsDl.append(
          createStatBlock(
            "Bonus puissance",
            `+${formatNumber(stats.bonusPuissance)} %`,
          ),
          createStatBlock("Portée", formatNumber(stats.portee, 2)),
        );
      } else if (stats && stats.supportType === "cadence") {
        statsDl.append(
          createStatBlock("Cadence", `+${formatNumber(stats.bonusCadence)} %`),
          createStatBlock(
            "Plantage",
            `${formatNumber(stats.risquePlantage, 1)} %`,
          ),
          createStatBlock("Portée", formatNumber(stats.portee, 2)),
        );
      }

      const actions = document.createElement("div");
      actions.className = "player-inv-actions";
      const dupBtn = document.createElement("button");
      dupBtn.type = "button";
      dupBtn.className = "player-btn player-btn-ghost";
      dupBtn.textContent = "Dupliquer";
      dupBtn.addEventListener("click", () => {
        const res = duplicateInventoryTower(entry.uid);
        announceSave(res, `${tower.name} dupliquée`);
        renderSummaryAndKpis();
        renderInventory();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "player-btn player-btn-danger";
      delBtn.textContent = "Supprimer";
      delBtn.addEventListener("click", () => {
        const res = removeInventoryTower(entry.uid);
        announceSave(res, `${tower.name} supprimée`);
        renderSummaryAndKpis();
        renderInventory();
      });

      actions.append(dupBtn, delBtn);
      card.append(
        head,
        controls,
        createAugmentsBlock(entry, tower, activeBonuses),
        statsDl,
        actions,
      );
      frag.appendChild(card);
    }

    invListEl.replaceChildren(frag);
  };

  // Filtres inventaire
  invSearchInput.addEventListener("input", renderInventory);
  invRaritySelect.addEventListener("change", renderInventory);
  invSortSelect.addEventListener("change", renderInventory);
  invApplyBonusesInput.addEventListener("change", () => {
    renderSummaryAndKpis();
    renderAddPreview();
    renderInventory();
  });

  // Actions globales
  collapseAllBtn?.addEventListener("click", () => {
    if (activeBonusesWrap) activeBonusesWrap.open = false;
    bonusGroupsRoot
      .querySelectorAll("details.player-bonus-group[open]")
      .forEach((details) => {
        details.open = false;
      });
    setStatus("Tous les blocs réduits");
  });

  exportBtn.addEventListener("click", () => {
    const payload = JSON.stringify(playerData, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "codawar-profil-joueur.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatus("Profil exporté en JSON");
  });

  importInput.addEventListener("change", async () => {
    const file = importInput.files?.[0];
    importInput.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = savePlayerData(normalizePlayerData(parsed));
      announceSave(result, "Profil importé avec succès");
      syncBonusInputsFromState();
      renderSummaryAndKpis();
      renderAddPreview();
      renderInventory();
    } catch {
      setStatus("Fichier JSON invalide", true);
    }
  });

  clearBonusesBtn.addEventListener("click", () => {
    if (!window.confirm("Remettre tous vos bonus à 0 ?")) return;
    announceSave(clearPlayerBonuses(), "Bonus réinitialisés");
    syncBonusInputsFromState();
    renderSummaryAndKpis();
    renderAddPreview();
    renderInventory();
  });

  clearInventoryBtn.addEventListener("click", () => {
    if (!window.confirm("Supprimer toutes les tours de votre inventaire ?"))
      return;
    announceSave(clearPlayerInventory(), "Inventaire vidé");
    renderSummaryAndKpis();
    renderInventory();
  });

  clearWavesBtn?.addEventListener("click", () => {
    if (!window.confirm("Réinitialiser la vague en cours à 1 ?")) return;
    announceSave(clearWaveProgress(), "Vague réinitialisée");
    renderWaveProgress();
  });

  resetAllBtn.addEventListener("click", () => {
    if (
      !window.confirm(
        "Effacer l’ensemble de votre profil local (bonus + inventaire + vague) ?",
      )
    )
      return;
    announceSave(resetPlayerData(), "Profil entièrement réinitialisé");
    syncBonusInputsFromState();
    renderSummaryAndKpis();
    renderAddPreview();
    renderInventory();
  });

  // Initialisation
  buildBonusGroups();
  syncBonusInputsFromState();
  syncAddStarsUi();
  renderSummaryAndKpis();
  renderAddPreview();
  renderInventory();

  if (playerData.updatedAt) {
    const savedDate = new Date(playerData.updatedAt).toLocaleString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
    setStatus(`Profil chargé · Dernière sauvegarde le ${savedDate}`);
  }
}

initPlayerPage().catch((error) => {
  console.error(error);
  const statusEl = document.querySelector("[data-player-status]");
  if (statusEl) {
    statusEl.textContent = "Erreur lors du chargement des données des tours.";
    statusEl.dataset.state = "error";
  }
});
