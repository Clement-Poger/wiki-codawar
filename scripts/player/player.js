import {
  loadTowersData,
  resolveSiteAsset,
  getRarityKey,
  getTowerPageUrl
} from "../shared/site.js";
import {
  BONUS_GROUPS,
  ALL_BONUS_FIELDS,
  getGroupFields,
  isBonusFieldActive,
  parseBonusFieldValue,
  MIN_TOWER_LEVEL,
  MAX_TOWER_LEVEL,
  isStorageAvailable,
  loadPlayerData,
  savePlayerData,
  updatePlayerBonuses,
  addInventoryTowers,
  updateInventoryTower,
  duplicateInventoryTower,
  removeInventoryTower,
  clearPlayerBonuses,
  clearPlayerInventory,
  resetPlayerData,
  normalizePlayerData,
  getCombinedBonuses,
  computeTowerStats,
  towerSupportsStars,
  clampLevel
} from "../shared/player-data.js";

const RARITY_ORDER = ["common", "uncommon", "rare", "epic", "legendary", "mythic", "secret", "limited"];
const RARITY_LABELS = {
  common: "Commune",
  uncommon: "Peu commune",
  rare: "Rare",
  epic: "Épique",
  legendary: "Légendaire",
  mythic: "Mythique",
  secret: "Secrète",
  limited: "Limitée"
};
const nameCollator = new Intl.Collator("fr", { sensitivity: "base" });

function formatNumber(value, maxFractionDigits = 0) {
  return Number(value).toLocaleString("fr-FR", {
    maximumFractionDigits: maxFractionDigits
  });
}

function formatBonusValue(field, value) {
  if (field.type === "boolean") return "Actif";
  const digits = field.step < 1 ? 2 : 0;
  if (field.unit === "palier") {
    return `Palier ${formatNumber(value, 0)}`;
  }
  const sign = field.sign || "";
  const unit = field.unit ? ` ${field.unit}` : "";
  return `${sign}${formatNumber(value, digits)}${unit}`.trim();
}

function createStarButton(starValue, isActive, disabled = false) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "player-star-btn";
  btn.dataset.starValue = String(starValue);
  btn.disabled = disabled;
  btn.setAttribute("aria-label", `${starValue} ${starValue === 1 ? "étoile" : "étoiles"}`);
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
  const tabPanels = [...document.querySelectorAll("[data-player-panel]")];
  const tabBonusesCount = document.querySelector("[data-tab-bonuses-count]");
  const tabInventoryCount = document.querySelector("[data-tab-inventory-count]");

  const bonusGroupsRoot = document.querySelector("[data-bonus-groups]");
  const activeBonusesWrap = document.querySelector("[data-active-bonuses-wrap]");
  const activeBonusesList = document.querySelector("[data-active-bonuses-list]");
  const clearBonusesBtn = document.querySelector("[data-clear-bonuses-btn]");
  const collapseAllBtn = document.querySelector("[data-collapse-all-btn]");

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
  const invApplyBonusesInput = document.querySelector("[data-inv-apply-bonuses]");
  const invListEl = document.querySelector("[data-inv-list]");
  const invEmptyEl = document.querySelector("[data-inv-empty]");
  const clearInventoryBtn = document.querySelector("[data-clear-inventory-btn]");

  const storageOk = isStorageAvailable();
  if (warningEl) warningEl.hidden = storageOk;

  let playerData = loadPlayerData();
  let addStarsValue = 0;

  const setStatus = (message, isError = false) => {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.dataset.state = isError ? "error" : "ok";
  };

  const announceSave = (result, customLabel = "Sauvegardé automatiquement") => {
    playerData = result.data;
    if (!result.ok) {
      setStatus("Impossible d’écrire dans le stockage local", true);
      return;
    }
    const time = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    setStatus(`${customLabel} · ${time}`);
  };

  // Chargement des tours depuis data/towers.json
  const rawTowers = await loadTowersData();
  const towersById = new Map();
  const sortedTowers = rawTowers
    .map((tower) => {
      const rarityKey = getRarityKey(tower.rarity);
      const entry = {
        ...tower,
        rarityKey,
        rarityLabel: RARITY_LABELS[rarityKey] || tower.rarity,
        rarityRank: RARITY_ORDER.indexOf(rarityKey)
      };
      towersById.set(entry.id, entry);
      return entry;
    })
    .sort((a, b) => (a.rarityRank - b.rarityRank) || nameCollator.compare(a.name, b.name));

  // Remplissage du sélecteur d'ajout
  const selectFrag = document.createDocumentFragment();
  for (const tower of sortedTowers) {
    const opt = document.createElement("option");
    opt.value = tower.id;
    opt.textContent = `${tower.name} (${tower.rarityLabel})`;
    selectFrag.appendChild(opt);
  }
  addTowerSelect.replaceChildren(selectFrag);

  // Gestion des onglets
  const setActiveTab = (tabName) => {
    tabButtons.forEach((btn) => {
      const active = btn.dataset.playerTab === tabName;
      btn.setAttribute("aria-selected", String(active));
    });
    tabPanels.forEach((panel) => {
      panel.hidden = panel.dataset.playerPanel !== tabName;
    });
  };

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => setActiveTab(btn.dataset.playerTab));
  });

  // Construction du formulaire des bonus
  const bonusInputs = new Map();
  const groupCountBadges = new Map();

  const createBonusRow = (field) => {
    const row = document.createElement("div");
    row.className = field.type === "boolean" ? "player-bonus-row player-bonus-row--toggle" : "player-bonus-row";

    const inputId = `bonus-${field.key}`;
    const label = document.createElement("label");
    label.htmlFor = inputId;
    label.textContent = field.label;

    if (field.type === "boolean") {
      const toggleWrap = document.createElement("label");
      toggleWrap.className = "player-bonus-toggle";
      toggleWrap.htmlFor = inputId;

      const input = document.createElement("input");
      input.id = inputId;
      input.type = "checkbox";
      input.dataset.bonusKey = field.key;

      const stateText = document.createElement("span");
      stateText.className = "player-bonus-toggle-text";
      stateText.textContent = "Non";

      input.addEventListener("change", () => {
        const val = input.checked;
        row.classList.toggle("is-active", val);
        stateText.textContent = val ? "Actif" : "Non";
        announceSave(updatePlayerBonuses({ [field.key]: val }), "Bonus sauvegardé");
        renderSummaryAndKpis();
        if (invApplyBonusesInput.checked) {
          renderAddPreview();
          renderInventory();
        }
      });

      bonusInputs.set(field.key, { input, row, field, stateText });
      toggleWrap.append(input, stateText);
      row.append(label, toggleWrap);
      return row;
    }

    const wrap = document.createElement("div");
    wrap.className = "player-bonus-input-wrap";
    if (!field.sign) wrap.classList.add("has-no-sign");

    if (field.sign) {
      const sign = document.createElement("span");
      sign.className = "player-bonus-sign";
      sign.textContent = field.sign;
      wrap.appendChild(sign);
    }

    const input = document.createElement("input");
    input.id = inputId;
    input.type = "number";
    input.min = "0";
    if (typeof field.max === "number") {
      input.max = String(field.max);
      input.title = `Limite : ${field.max} ${field.unit || ""}`.trim();
    }
    input.step = String(field.step);
    input.inputMode = field.step < 1 ? "decimal" : "numeric";
    input.placeholder = field.placeholder;
    input.dataset.bonusKey = field.key;

    wrap.appendChild(input);

    if (field.unit) {
      const unit = document.createElement("span");
      unit.className = "player-bonus-unit";
      unit.textContent = field.unit;
      wrap.appendChild(unit);
    }

    input.addEventListener("input", () => {
      const val = parseBonusFieldValue(field, input.value);
      row.classList.toggle("is-active", val > 0);
      announceSave(updatePlayerBonuses({ [field.key]: val }), "Bonus sauvegardé");
      renderSummaryAndKpis();
      if (invApplyBonusesInput.checked) {
        renderAddPreview();
        renderInventory();
      }
    });

    input.addEventListener("blur", () => {
      const val = playerData.bonuses[field.key] || 0;
      input.value = val > 0 ? String(val) : "";
    });

    bonusInputs.set(field.key, { input, row, field });
    row.append(label, wrap);
    return row;
  };

  const buildBonusGroups = () => {
    const frag = document.createDocumentFragment();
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
      groupCountBadges.set(group.id, { badge: countBadge, fields: getGroupFields(group) });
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
    for (const [key, entry] of bonusInputs.entries()) {
      const { input, row, field, stateText } = entry;
      const val = playerData.bonuses[key];
      const active = isBonusFieldActive(field, val);
      if (field.type === "boolean") {
        input.checked = active;
        if (stateText) stateText.textContent = active ? "Actif" : "Non";
      } else {
        input.value = active ? String(val) : "";
      }
      row.classList.toggle("is-active", active);
    }
  };

  const renderSummaryAndKpis = () => {
    const activeFields = ALL_BONUS_FIELDS.filter((f) => isBonusFieldActive(f, playerData.bonuses[f.key]));
    const combined = getCombinedBonuses(playerData.bonuses);
    const applyBonuses = invApplyBonusesInput.checked ? playerData.bonuses : null;

    for (const { badge, fields } of groupCountBadges.values()) {
      const activeInGroup = fields.filter((f) => isBonusFieldActive(f, playerData.bonuses[f.key])).length;
      badge.textContent = `${activeInGroup}/${fields.length}`;
      badge.classList.toggle("has-active", activeInGroup > 0);
    }

    let totalDps = 0;
    for (const entry of playerData.inventory) {
      const stats = computeTowerStats(entry.towerId, entry.level, entry.stars, applyBonuses);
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

    if (activeFields.length === 0) {
      activeBonusesWrap.hidden = true;
      activeBonusesList.replaceChildren();
      return;
    }

    activeBonusesWrap.hidden = false;
    const frag = document.createDocumentFragment();
    for (const field of activeFields) {
      const li = document.createElement("li");
      li.className = "player-bonus-chip";
      const text = document.createElement("span");
      const prefix = field.sectionTitle ? `${field.sectionTitle} — ` : "";
      text.textContent = `${prefix}${field.label} :`;
      const strong = document.createElement("strong");
      strong.textContent = formatBonusValue(field, playerData.bonuses[field.key]);
      li.append(text, strong);
      frag.appendChild(li);
    }
    activeBonusesList.replaceChildren(frag);
  };

  // Sélecteur d'étoiles dans le formulaire d'ajout
  const syncAddStarsUi = () => {
    const towerId = addTowerSelect.value;
    const supportsStars = towerSupportsStars(towerId);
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

    addStarsLabel.textContent = supportsStars ? `${addStarsValue} ★` : "Sans effet";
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
    const stars = towerSupportsStars(tower.id) ? addStarsValue : 0;
    const bonuses = invApplyBonusesInput.checked ? playerData.bonuses : null;
    const stats = computeTowerStats(tower.id, level, stars, bonuses);

    addPreviewEl.replaceChildren();
    const strong = document.createElement("strong");
    strong.textContent = `${tower.name} · Niv. ${level}${towerSupportsStars(tower.id) ? ` · ${stars} ★` : ""}`;
    addPreviewEl.appendChild(strong);

    if (!stats) return;
    const detail = document.createTextNode(
      stats.role === "dps"
        ? ` — ${formatNumber(stats.dpsMoyen)} DPS moyen · ${formatNumber(stats.degatsParTir)} dégâts · Portée ${stats.portee === null ? "Carte" : formatNumber(stats.portee, 2)}`
        : stats.key === "rubber-duck"
          ? ` — Bonus puissance +${formatNumber(stats.bonusPuissance)} % · Portée ${formatNumber(stats.portee, 2)}`
          : ` — Cadence +${formatNumber(stats.bonusCadence)} % · Plantage ${formatNumber(stats.risquePlantage, 1)} % · Portée ${formatNumber(stats.portee, 2)}`
    );
    addPreviewEl.appendChild(detail);
  };

  addTowerSelect.addEventListener("change", () => {
    syncAddStarsUi();
    renderAddPreview();
  });

  addLevelInput.addEventListener("input", renderAddPreview);
  addLevelInput.addEventListener("blur", () => {
    addLevelInput.value = String(clampLevel(addLevelInput.value, MIN_TOWER_LEVEL));
    renderAddPreview();
  });

  addForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const towerId = addTowerSelect.value;
    if (!towersById.has(towerId)) return;

    const level = clampLevel(addLevelInput.value, MIN_TOWER_LEVEL);
    const qty = Math.min(20, Math.max(1, Number.parseInt(addQtyInput.value, 10) || 1));
    const note = addNoteInput.value.trim();

    const result = addInventoryTowers(towerId, level, addStarsValue, qty, note);
    announceSave(result, qty > 1 ? `${qty} tours ajoutées` : "Tour ajoutée");
    addQtyInput.value = "1";
    addNoteInput.value = "";
    renderSummaryAndKpis();
    renderInventory();
  });

  // Rendu de la grille d'inventaire
  const renderInventory = () => {
    const query = invSearchInput.value.trim().toLocaleLowerCase("fr");
    const rarityFilter = invRaritySelect.value;
    const sortMode = invSortSelect.value;
    const activeBonuses = invApplyBonusesInput.checked ? playerData.bonuses : null;

    const enriched = playerData.inventory
      .map((entry) => {
        const tower = towersById.get(entry.towerId);
        if (!tower) return null;
        const stats = computeTowerStats(entry.towerId, entry.level, entry.stars, activeBonuses);
        return { entry, tower, stats };
      })
      .filter(Boolean)
      .filter(({ entry, tower }) => {
        if (rarityFilter !== "all" && tower.rarityKey !== rarityFilter) return false;
        if (!query) return true;
        const haystack = `${tower.name} ${tower.rarityLabel} ${entry.note}`.toLocaleLowerCase("fr");
        return haystack.includes(query);
      });

    enriched.sort((a, b) => {
      if (sortMode === "level-desc") {
        return (b.entry.level - a.entry.level) || (b.entry.stars - a.entry.stars) || nameCollator.compare(a.tower.name, b.tower.name);
      }
      if (sortMode === "stars-desc") {
        return (b.entry.stars - a.entry.stars) || (b.entry.level - a.entry.level) || nameCollator.compare(a.tower.name, b.tower.name);
      }
      if (sortMode === "rarity-desc") {
        return (b.tower.rarityRank - a.tower.rarityRank) || (b.entry.level - a.entry.level) || nameCollator.compare(a.tower.name, b.tower.name);
      }
      if (sortMode === "name-asc") {
        return nameCollator.compare(a.tower.name, b.tower.name) || (b.entry.level - a.entry.level);
      }
      if (sortMode === "recent-desc") {
        return (b.entry.createdAt - a.entry.createdAt);
      }
      const aDps = a.stats && a.stats.role === "dps" ? a.stats.dpsMoyenExact : -1;
      const bDps = b.stats && b.stats.role === "dps" ? b.stats.dpsMoyenExact : -1;
      if (bDps !== aDps) return bDps - aDps;
      return (b.entry.level - a.entry.level) || nameCollator.compare(a.tower.name, b.tower.name);
    });

    if (enriched.length === 0) {
      invListEl.replaceChildren();
      invEmptyEl.hidden = false;
      invEmptyEl.textContent = playerData.inventory.length === 0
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

      const head = document.createElement("div");
      head.className = "player-inv-head";

      const thumb = document.createElement("div");
      thumb.className = "player-inv-thumb";
      const img = document.createElement("img");
      img.src = resolveSiteAsset(tower.gif);
      img.alt = tower.name;
      img.loading = "lazy";
      thumb.appendChild(img);

      const titleWrap = document.createElement("div");
      titleWrap.className = "player-inv-title";
      const h3 = document.createElement("h3");
      const link = document.createElement("a");
      link.href = getTowerPageUrl(tower.id).href;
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

      const lvlCtrl = document.createElement("div");
      lvlCtrl.className = "player-inv-level-ctrl";
      const lvlLabel = document.createElement("span");
      lvlLabel.textContent = "Niv.";

      const minusBtn = document.createElement("button");
      minusBtn.type = "button";
      minusBtn.className = "player-step-btn";
      minusBtn.textContent = "−";
      minusBtn.setAttribute("aria-label", `Diminuer le niveau de ${tower.name}`);
      minusBtn.disabled = entry.level <= MIN_TOWER_LEVEL;

      const lvlInput = document.createElement("input");
      lvlInput.type = "number";
      lvlInput.className = "player-inv-level-input";
      lvlInput.min = String(MIN_TOWER_LEVEL);
      lvlInput.max = String(MAX_TOWER_LEVEL);
      lvlInput.value = String(entry.level);
      lvlInput.setAttribute("aria-label", `Niveau de ${tower.name}`);

      const plusBtn = document.createElement("button");
      plusBtn.type = "button";
      plusBtn.className = "player-step-btn";
      plusBtn.textContent = "+";
      plusBtn.setAttribute("aria-label", `Augmenter le niveau de ${tower.name}`);
      plusBtn.disabled = entry.level >= MAX_TOWER_LEVEL;

      const commitLevel = (newLevel) => {
        const clamped = clampLevel(newLevel, entry.level);
        if (clamped === entry.level) {
          lvlInput.value = String(clamped);
          return;
        }
        announceSave(updateInventoryTower(entry.uid, { level: clamped }), `${tower.name} niv. ${clamped}`);
        renderSummaryAndKpis();
        renderInventory();
      };

      minusBtn.addEventListener("click", () => commitLevel(entry.level - 1));
      plusBtn.addEventListener("click", () => commitLevel(entry.level + 1));
      lvlInput.addEventListener("change", () => commitLevel(lvlInput.value));

      lvlCtrl.append(lvlLabel, minusBtn, lvlInput, plusBtn);

      const starsCtrl = document.createElement("div");
      starsCtrl.className = "player-inv-stars-ctrl";
      if (towerSupportsStars(tower.id)) {
        for (let s = 1; s <= 5; s += 1) {
          const starBtn = createStarButton(s, s <= entry.stars);
          starBtn.addEventListener("click", () => {
            const nextStars = s === entry.stars ? s - 1 : s;
            announceSave(updateInventoryTower(entry.uid, { stars: nextStars }), `${tower.name} ${nextStars}★`);
            renderSummaryAndKpis();
            renderInventory();
          });
          starsCtrl.appendChild(starBtn);
        }
      } else {
        const noStar = document.createElement("span");
        noStar.className = "player-inv-stars-disabled";
        noStar.textContent = "Étoiles sans effet";
        starsCtrl.appendChild(noStar);
      }

      controls.append(lvlCtrl, starsCtrl);

      const dl = document.createElement("dl");
      dl.className = "player-inv-stats";
      if (stats && stats.role === "dps") {
        const isCluster = tower.id === "cluster";
        dl.append(
          createStatBlock("DPS moyen", formatNumber(stats.dpsMoyen)),
          createStatBlock(isCluster ? "Dégâts / salve" : "Dégâts / tir", formatNumber(stats.degatsParTir)),
          createStatBlock("Cadence", `${formatNumber(stats.tirsParSeconde, 2)} /s`),
          createStatBlock("Portée", stats.portee === null ? "Toute la carte" : formatNumber(stats.portee, 2))
        );
      } else if (stats && stats.key === "rubber-duck") {
        dl.append(
          createStatBlock("Bonus puissance", `+${formatNumber(stats.bonusPuissance)} %`),
          createStatBlock("Portée", formatNumber(stats.portee, 2))
        );
      } else if (stats && stats.key === "nightly") {
        dl.append(
          createStatBlock("Bonus cadence", `+${formatNumber(stats.bonusCadence)} %`),
          createStatBlock("Risque plantage", `${formatNumber(stats.risquePlantage, 1)} %`),
          createStatBlock("Portée", formatNumber(stats.portee, 2))
        );
      }

      const actions = document.createElement("div");
      actions.className = "player-inv-actions";

      const dupBtn = document.createElement("button");
      dupBtn.type = "button";
      dupBtn.className = "player-btn";
      dupBtn.textContent = "Dupliquer";
      dupBtn.addEventListener("click", () => {
        announceSave(duplicateInventoryTower(entry.uid), `${tower.name} dupliquée`);
        renderSummaryAndKpis();
        renderInventory();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "player-btn player-btn-danger";
      delBtn.textContent = "Supprimer";
      delBtn.addEventListener("click", () => {
        announceSave(removeInventoryTower(entry.uid), `${tower.name} supprimée`);
        renderSummaryAndKpis();
        renderInventory();
      });

      actions.append(dupBtn, delBtn);
      card.append(head, controls, dl, actions);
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

  // Actions globales : Export / Import / Reset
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

  collapseAllBtn?.addEventListener("click", () => {
    bonusGroupsRoot
      .querySelectorAll("details.player-bonus-group[open]")
      .forEach((details) => {
        details.open = false;
      });
    setStatus("Tous les blocs réduits");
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
    if (!window.confirm("Supprimer toutes les tours de votre inventaire ?")) return;
    announceSave(clearPlayerInventory(), "Inventaire vidé");
    renderSummaryAndKpis();
    renderInventory();
  });

  resetAllBtn.addEventListener("click", () => {
    if (!window.confirm("Effacer l’ensemble de votre profil local (bonus + inventaire) ?")) return;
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
      minute: "2-digit"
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