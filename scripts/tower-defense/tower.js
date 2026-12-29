import {
  loadTowersData,
  resolveSiteAsset,
  redirectToNotFound,
  getRarityKey
} from "../shared/site.js";

// [dégâts par tir, tirs/s, portée (null = toute la carte), critique %]
// niveau 1, 0 étoile
const TOURS = {
  curl:                [84,   5.208333, 3,    3],
  proxy:               [240,  2.604167, 3,    8],
  timeout:             [336,  1.302083, 3,    5],
  broadcast:           [269,  2.604167, 3,    3],
  hotfix:              [883,  1.302083, 3,    18],
  antivirus:           [600,  2.604167, 3.3,  15],
  "garbage-collector": [600,  2.604167, 3.2,  8],
  mutex:               [840,  1.302083, 3,    5],
  "ci-cd-pipeline":    [960,  2.604167, 3.6,  8],
  rollback:            [2016, 0.868056, 3.1,  5],
  scanner:             [1632, 1.302083, 4.4,  10],
  cluster:             [897,  5.208333, 3.4,  4], // dégâts des 4 projectiles
  "rm-rf":             [6084, 0.868056, 3.8,  10],
  oracle:              [2760, 2.604167, null, 20],
  kernel:              [3328, 3.90625,  3.9,  12]
};

const DEGATS_CRITIQUES = {
  curl: 300, timeout: 300, broadcast: 300, mutex: 300, rollback: 300, cluster: 300,
  proxy: 250, "garbage-collector": 250, "ci-cd-pipeline": 250, scanner: 250, "rm-rf": 250, kernel: 250,
  hotfix: 200, antivirus: 200, oracle: 200
};

const TOURS_SUPPORT = {
  "rubber-duck": {
    portee: 6.1,
    etoilesActives: true,
    bonusPuissanceBase: (niveau) => 20 + 5 * (niveau - 1),
    multEtoiles: (etoiles = 0) => (255 + 19 * etoiles) / 255,
    bonusPuissance: (niveau, etoiles = 0) =>
      Math.floor((20 + 5 * (niveau - 1)) * (255 + 19 * etoiles) / 255) // en %
  },
  nightly: {
    portee: 6.1,
    etoilesActives: false, // passer à true si les étoiles affectent Nightly en jeu
    bonusCadence: 20, // en %
    risquePlantage: (niveau) => Math.round(100 - (niveau - 1) * 80 / 49) / 10 // en %
  }
};

// Correspondance entre les IDs de data/towers.json et les clés de TOURS / TOURS_SUPPORT
const TOWER_STAT_ALIASES = {
  garbage_collector: "garbage-collector",
  ci_cd: "ci-cd-pipeline",
  rm_rf: "rm-rf",
  mulex: "mutex",
  rubber_duck: "rubber-duck"
};

const MIN_LEVEL = 1;
const MAX_LEVEL = 50;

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
const LEGENDARY_PLUS = new Set(["legendary", "mythic", "secret", "limited"]);
const LEVEL_MILESTONES = [1, 5, 10, 15, 20, 25, 30, 40, 50];
const nameCollator = new Intl.Collator("fr", { sensitivity: "base" });

function getStatKey(id) {
  return TOWER_STAT_ALIASES[id] || id;
}

function getSupportConfig(id) {
  return TOURS_SUPPORT[getStatKey(id)] || null;
}

function clampLevel(value, fallback = MIN_LEVEL) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, parsed));
}

function clampStars(value) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return 0;
  return Math.min(5, Math.max(0, parsed));
}

function statsTour(id, niveau = 1, etoiles = 0) {
  const statKey = getStatKey(id);
  if (!TOURS[statKey]) return null;
  const lvl = clampLevel(niveau, MIN_LEVEL);
  const [degats, cadence, portee, critique] = TOURS[statKey];
  const degatsCritiques = DEGATS_CRITIQUES[statKey] ?? 200;

  const multNiveau = 1 + 0.08 * (lvl - 1);
  const multEtoilesDegats = (7 / 6) ** etoiles;
  const multDegatsTotal = multNiveau * multEtoilesDegats;
  const bonusEtoiles = 1 + 0.04 * etoiles;

  const degatsParTirExact = degats * multDegatsTotal;
  const tirsParSecondeExact = cadence * bonusEtoiles;
  const dpsBaseExact = degatsParTirExact * tirsParSecondeExact;

  const critMult = degatsCritiques / 100;
  const critChance = critique / 100;
  const multCritMoyen = 1 + critChance * (critMult - 1);
  const dpsMoyenExact = dpsBaseExact * multCritMoyen;
  const degatsCoupCritExact = degatsParTirExact * critMult;

  return {
    degatsParTirExact,
    degatsParTir: Math.round(degatsParTirExact),
    degatsCoupCritExact,
    degatsCoupCrit: Math.round(degatsCoupCritExact),
    tirsParSecondeExact,
    tirsParSeconde: +tirsParSecondeExact.toFixed(3),
    intervalle: +(1 / tirsParSecondeExact).toFixed(3),
    dpsExact: dpsBaseExact,
    dpsMoyenExact,
    dps: Math.round(dpsBaseExact),
    dpsMoyen: Math.round(dpsMoyenExact),
    gainCritPct: +((multCritMoyen - 1) * 100).toFixed(1),
    portee: portee === null ? null : +(portee * bonusEtoiles).toFixed(2),
    critique,
    degatsCritiques,
    critMult,
    multNiveau,
    multEtoilesDegats,
    multDegatsTotal,
    bonusCadencePorteePct: etoiles * 4
  };
}

function statsTourSupport(id, niveau = 1, etoiles = 0) {
  const statKey = getStatKey(id);
  const config = TOURS_SUPPORT[statKey];
  if (!config) return null;

  const lvl = clampLevel(niveau, MIN_LEVEL);
  const stars = config.etoilesActives ? clampStars(etoiles) : 0;

  if (statKey === "rubber-duck") {
    const bonusBase = config.bonusPuissanceBase(lvl);
    const multEtoiles = config.multEtoiles(stars);
    const bonusPuissance = config.bonusPuissance(lvl, stars);
    return {
      key: statKey,
      portee: config.portee,
      etoilesActives: config.etoilesActives,
      bonusBase,
      multEtoiles,
      bonusEtoilesPct: +((multEtoiles - 1) * 100).toFixed(1),
      bonusPuissance,
      gainNetPts: bonusPuissance - bonusBase
    };
  }

  if (statKey === "nightly") {
    const risquePlantage = config.risquePlantage(lvl);
    const risqueBase = config.risquePlantage(MIN_LEVEL);
    return {
      key: statKey,
      portee: config.portee,
      etoilesActives: config.etoilesActives,
      bonusCadence: config.bonusCadence,
      risquePlantage,
      reductionPlantage: +(risqueBase - risquePlantage).toFixed(1)
    };
  }

  return null;
}

function getTowerDpsExact(id, level = 1, stars = 0, includeCrit = true) {
  const data = statsTour(id, level, stars);
  if (!data) return null;
  return includeCrit ? data.dpsMoyenExact : data.dpsExact;
}

function getCopiesRequired(rarityKey) {
  return LEGENDARY_PLUS.has(rarityKey) ? 2 : 3;
}

function getStepDpsRatio(stars) {
  return (7 / 6) * ((1 + 0.04 * (stars + 1)) / (1 + 0.04 * stars));
}

function getMinSoloLevel(stars, sacrificedLevels) {
  const ratio = getStepDpsRatio(stars);
  const sacrificedMult = sacrificedLevels.reduce((sum, lvl) => sum + (1 + 0.08 * (lvl - 1)), 0);
  const raw = 1 + ((sacrificedMult / (ratio - 1)) - 1) / 0.08;
  return Math.max(MIN_LEVEL, Math.ceil(raw - 1e-9));
}

function formatNumber(value, maxFractionDigits = 0) {
  return Number(value).toLocaleString("fr-FR", {
    maximumFractionDigits: maxFractionDigits
  });
}

function formatPoints(value, signed = false) {
  const absVal = Math.abs(value);
  const unit = absVal >= 2 ? "pts" : "pt";
  const prefix = signed ? (value > 0 ? "+" : value < 0 ? "−" : "") : "";
  return `${prefix}${formatNumber(absVal, 1)} ${unit}`;
}

function setText(el, text) {
  if (el) el.textContent = text;
}

function parseLevelInput(input, fallback = MIN_LEVEL) {
  return clampLevel(input.value, fallback);
}

function clampInputWhileTyping(input) {
  if (input.value === "") return;
  const parsed = Number.parseInt(input.value, 10);
  if (Number.isFinite(parsed) && parsed > MAX_LEVEL) {
    input.value = String(MAX_LEVEL);
  }
}

function syncCustomSelect(select, disabled = null) {
  if (!select) return;
  if (disabled !== null) {
    select.disabled = disabled;
  }
  const wrapper = select.nextElementSibling;
  if (wrapper && wrapper.classList.contains("custom-select")) {
    const trigger = wrapper.querySelector(".custom-select-trigger");
    const selected = select.options[select.selectedIndex];
    if (trigger) {
      if (selected) trigger.textContent = selected.textContent;
      if (disabled !== null) {
        trigger.disabled = disabled;
        trigger.style.opacity = disabled ? "0.45" : "";
        trigger.style.cursor = disabled ? "not-allowed" : "";
      }
    }
    wrapper.querySelectorAll(".custom-select-option").forEach((btn) => {
      const isSelected = btn.dataset.value === select.value;
      btn.setAttribute("aria-selected", String(isSelected));
      btn.tabIndex = isSelected ? 0 : -1;
    });
  }
}

function createCell(text, isStrong = false) {
  const td = document.createElement("td");
  if (isStrong) {
    const strong = document.createElement("strong");
    strong.textContent = text;
    td.appendChild(strong);
  } else {
    td.textContent = text;
  }
  return td;
}

function createBonusItem(label, value) {
  const li = document.createElement("li");
  const span = document.createElement("span");
  span.textContent = label;
  const strong = document.createElement("strong");
  strong.textContent = value;
  li.append(span, strong);
  return li;
}

function createStatCard(label, value, sub = "") {
  const wrapper = document.createElement("div");
  const dt = document.createElement("dt");
  dt.textContent = label;
  const dd = document.createElement("dd");
  const valSpan = document.createElement("span");
  valSpan.textContent = value;
  dd.appendChild(valSpan);
  if (sub) {
    const small = document.createElement("small");
    small.textContent = sub;
    dd.appendChild(small);
  }
  wrapper.append(dt, dd);
  return wrapper;
}

function setTableHeaders(tbody, labels) {
  const thead = tbody?.closest("table")?.querySelector("thead");
  if (!thead) return;
  const tr = document.createElement("tr");
  for (const label of labels) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = label;
    tr.appendChild(th);
  }
  thead.replaceChildren(tr);
}

function showPageError(message) {
  const status = document.querySelector("[data-page-status]");
  const messageEl = document.querySelector("[data-page-message]");
  if (status && messageEl) {
    messageEl.textContent = message;
    status.hidden = false;
  }
}

function initTowerRefactorSection(tower, allTowers) {
  const section = document.querySelector("[data-refactor-section]");
  const toggleBtn = document.querySelector("[data-refactor-toggle]");
  const panel = document.querySelector("[data-refactor-panel]");
  if (!section || !toggleBtn || !panel) return null;

  if (!statsTour(tower.id, 1, 0)) {
    section.hidden = true;
    return null;
  }

  section.hidden = false;

  const rarityKey = getRarityKey(tower.rarity);
  const rarityLabel = RARITY_LABELS[rarityKey] || tower.rarity || "Commune";
  const copies = getCopiesRequired(rarityKey);
  const needsThird = copies === 3;
  const freedSlots = copies - 1;

  const costLabel = document.querySelector("[data-refactor-cost-label]");
  const nameSpans = [...document.querySelectorAll("[data-refactor-tower-name]")];
  const introEl = document.querySelector("[data-refactor-intro]");
  const ruleCostEl = document.querySelector("[data-refactor-rule-cost]");
  const ruleReplEl = document.querySelector("[data-refactor-rule-repl]");

  const includeCritInput = document.querySelector("[data-refactor-include-crit]");
  const starsSelect = document.querySelector("[data-refactor-stars]");
  const lvl1Input = document.querySelector("[data-refactor-lvl1]");
  const lvl2Input = document.querySelector("[data-refactor-lvl2]");
  const lvl3Wrap = document.querySelector("[data-refactor-lvl3-wrap]");
  const lvl3Input = document.querySelector("[data-refactor-lvl3]");

  const repl1Tower = document.querySelector("[data-refactor-repl1-tower]");
  const repl1Lvl = document.querySelector("[data-refactor-repl1-lvl]");
  const repl1Stars = document.querySelector("[data-refactor-repl1-stars]");
  const repl2Wrap = document.querySelector("[data-refactor-repl2-wrap]");
  const repl2Tower = document.querySelector("[data-refactor-repl2-tower]");
  const repl2Lvl = document.querySelector("[data-refactor-repl2-lvl]");
  const repl2Stars = document.querySelector("[data-refactor-repl2-stars]");

  const verdict = document.querySelector("[data-refactor-verdict]");
  const badge = document.querySelector("[data-refactor-badge]");
  const summary = document.querySelector("[data-refactor-summary]");
  const beforeLabel = document.querySelector("[data-refactor-before-label]");
  const beforeEl = document.querySelector("[data-refactor-before]");
  const afterLabel = document.querySelector("[data-refactor-after-label]");
  const afterEl = document.querySelector("[data-refactor-after]");
  const diffEl = document.querySelector("[data-refactor-diff]");
  const thresholdSoloEl = document.querySelector("[data-refactor-threshold-solo]");
  const thresholdReplEl = document.querySelector("[data-refactor-threshold-repl]");

  const tableContext = document.querySelector("[data-refactor-table-context]");
  const neededCol = document.querySelector("[data-refactor-needed-col]");
  const stepsTbody = document.querySelector("[data-refactor-steps-tbody]");

  [lvl1Input, lvl2Input, lvl3Input, repl1Lvl, repl2Lvl].forEach((input) => {
    if (!input) return;
    input.min = String(MIN_LEVEL);
    input.max = String(MAX_LEVEL);
  });

  nameSpans.forEach((el) => { el.textContent = tower.name; });
  setText(costLabel, `${copies} tours requises (${freedSlots} place${freedSlots > 1 ? "s" : ""} libérée${freedSlots > 1 ? "s" : ""})`);
  setText(neededCol, needsThird ? "DPS min. (2 places)" : "DPS min. (1 place)");

  if (introEl) {
    introEl.innerHTML = needsThird
      ? `Passer <strong>${tower.name}</strong> à l’étoile supérieure augmente son DPS de <strong>+20,7 % à +21,3 %</strong> (×7/6 dégâts et +4 % vitesse d’attaque) et sa portée de <strong>+4 %</strong>. Comme elle est <strong>${rarityLabel}</strong>, il faut <strong>3 exemplaires</strong> : au même niveau, 1 ${tower.name} (e+1)★ ne bat jamais 3 ${tower.name} e★ toute seule.`
      : `Passer <strong>${tower.name}</strong> à l’étoile supérieure augmente son DPS de <strong>+20,7 % à +21,3 %</strong> (×7/6 dégâts et +4 % vitesse d’attaque) et sa portée de <strong>+4 %</strong>. Comme elle est <strong>${rarityLabel}</strong>, il faut <strong>2 exemplaires</strong> : au même niveau, 1 ${tower.name} (e+1)★ ne bat jamais 2 ${tower.name} e★ toute seule.`;
  }

  if (ruleCostEl) {
    ruleCostEl.innerHTML = needsThird
      ? `<b>${tower.name} (${rarityLabel})</b> : en dessous de Légendaire, chaque passage consomme <b>3 tours</b> et libère <b>2 emplacements</b> sur le plateau.`
      : `<b>${tower.name} (${rarityLabel})</b> : rareté Légendaire+, chaque passage consomme <b>2 tours</b> et libère <b>1 emplacement</b> sur le plateau.`;
  }

  if (ruleReplEl) {
    ruleReplEl.innerHTML = needsThird
      ? `Rentable dès que les <b>2 remplaçantes</b> posées totalisent au moins <b>~179 %</b> du DPS d’une ${tower.name} (~89,5 % chacune). Sans remplacement, c’est <b>impossible seul</b> (plafond niv. ${MAX_LEVEL}).`
      : `Rentable dès que la <b>remplaçante</b> posée fait au moins <b>~79 %</b> du DPS d’une ${tower.name}, ou seule à partir du <b>niv. 48–49</b> contre une copie niv. 1.`;
  }

  if (lvl3Wrap) lvl3Wrap.hidden = !needsThird;
  if (repl2Wrap) repl2Wrap.hidden = !needsThird;

  toggleBtn.addEventListener("click", () => {
    const isOpen = toggleBtn.getAttribute("aria-expanded") === "true";
    toggleBtn.setAttribute("aria-expanded", String(!isOpen));
    panel.hidden = isOpen;
  });

  const computableTowers = allTowers
    .filter((item) => Boolean(statsTour(item.id, 1, 0)))
    .map((item) => {
      const rKey = getRarityKey(item.rarity);
      return {
        tower: item,
        rarityKey: rKey,
        rarityRank: RARITY_ORDER.indexOf(rKey)
      };
    })
    .sort((a, b) => (a.rarityRank - b.rarityRank) || nameCollator.compare(a.tower.name, b.tower.name));

  const fillReplacementSelect = (select) => {
    if (!select) return;
    const fragment = document.createDocumentFragment();
    const emptyOpt = document.createElement("option");
    emptyOpt.value = "";
    emptyOpt.textContent = "Aucune (place laissée vide)";
    fragment.appendChild(emptyOpt);

    for (const entry of computableTowers) {
      const opt = document.createElement("option");
      opt.value = entry.tower.id;
      const rLabel = RARITY_LABELS[entry.rarityKey] || entry.tower.rarity;
      opt.textContent = entry.tower.id === tower.id
        ? `${entry.tower.name} — autre copie (${rLabel})`
        : `${entry.tower.name} (${rLabel})`;
      fragment.appendChild(opt);
    }
    select.replaceChildren(fragment);
  };

  fillReplacementSelect(repl1Tower);
  fillReplacementSelect(repl2Tower);

  const renderStepsTable = (activeStars, lvl, includeCrit) => {
    if (!stepsTbody) return;
    setText(
      tableContext,
      `Niveau ${lvl} · ${includeCrit ? "DPS moyen (crit. inclus)" : "DPS hors critiques"}`
    );

    const rows = [];
    for (let s = 0; s < 5; s += 1) {
      const dpsNow = getTowerDpsExact(tower.id, lvl, s, includeCrit);
      const dpsNext = getTowerDpsExact(tower.id, lvl, s + 1, includeCrit);
      const gain = dpsNext - dpsNow;
      const gainPct = (dpsNext / dpsNow - 1) * 100;
      const neededFree = Math.max(0, copies * dpsNow - dpsNext);
      const neededPct = (neededFree / dpsNow) * 100;
      const neededPerSlot = neededFree / freedSlots;
      const soloMin = getMinSoloLevel(s, needsThird ? [1, 1] : [1]);
      const soloLabel = soloMin > MAX_LEVEL ? `Impossible (max ${MAX_LEVEL})` : `Niv. ${soloMin}+`;

      const viable = computableTowers
        .map((entry) => ({
          name: entry.tower.name,
          dps: getTowerDpsExact(entry.tower.id, lvl, s, includeCrit)
        }))
        .filter((item) => item.dps >= neededPerSlot - 1e-6)
        .sort((a, b) => a.dps - b.dps);

      let viableLabel = "Aucune au même niv./★";
      if (viable.length > 0) {
        const names = viable.slice(0, 3).map((item) => item.name);
        const extra = viable.length > 3 ? ` +${viable.length - 3}` : "";
        viableLabel = needsThird
          ? `≥ ${formatNumber(Math.round(neededPerSlot))} / place (ex. ${names.slice(0, 2).join(", ")})`
          : `${names.join(", ")}${extra}`;
      }

      const tr = document.createElement("tr");
      if (s === activeStars) tr.classList.add("is-active");
      tr.tabIndex = 0;
      tr.setAttribute("role", "button");
      tr.setAttribute("aria-label", `Tester le passage ${s}★ vers ${s + 1}★ dans le calculateur`);
      const applyStep = () => {
        starsSelect.value = String(s);
        syncCustomSelect(starsSelect);
        renderRefactor();
      };
      tr.addEventListener("click", applyStep);
      tr.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          applyStep();
        }
      });

      tr.append(
        createCell(`${s}★ → ${s + 1}★`, true),
        createCell(formatNumber(Math.round(dpsNow))),
        createCell(formatNumber(Math.round(dpsNext))),
        createCell(`+${formatNumber(Math.round(gain))} (+${formatNumber(gainPct, 1)} %)`, true),
        createCell(`${formatNumber(Math.round(neededFree))} (${formatNumber(neededPct, 1)} %)`, true),
        createCell(soloLabel),
        createCell(viableLabel)
      );
      rows.push(tr);
    }

    stepsTbody.replaceChildren(...rows);
  };

  const renderRefactor = () => {
    const stars = Number.parseInt(starsSelect.value, 10) || 0;
    const includeCrit = includeCritInput ? includeCritInput.checked : true;

    const lvl1 = parseLevelInput(lvl1Input, 1);
    const lvl2 = parseLevelInput(lvl2Input, 1);
    const lvl3 = parseLevelInput(lvl3Input, 1);

    const hasRepl1 = Boolean(repl1Tower && repl1Tower.value);
    if (repl1Lvl) repl1Lvl.disabled = !hasRepl1;
    syncCustomSelect(repl1Stars, !hasRepl1);

    const hasRepl2 = needsThird && Boolean(repl2Tower && repl2Tower.value);
    if (repl2Lvl) repl2Lvl.disabled = !hasRepl2;
    syncCustomSelect(repl2Stars, !hasRepl2);

    const dpsMainBefore = getTowerDpsExact(tower.id, lvl1, stars, includeCrit);
    const dpsCopy2 = getTowerDpsExact(tower.id, lvl2, stars, includeCrit);
    const dpsCopy3 = needsThird ? getTowerDpsExact(tower.id, lvl3, stars, includeCrit) : 0;
    const dpsBefore = dpsMainBefore + dpsCopy2 + dpsCopy3;

    const dpsUpgraded = getTowerDpsExact(tower.id, lvl1, stars + 1, includeCrit);
    const dpsRepl1 = hasRepl1
      ? getTowerDpsExact(repl1Tower.value, parseLevelInput(repl1Lvl, 1), Number.parseInt(repl1Stars.value, 10) || 0, includeCrit)
      : 0;
    const dpsRepl2 = hasRepl2
      ? getTowerDpsExact(repl2Tower.value, parseLevelInput(repl2Lvl, 1), Number.parseInt(repl2Stars.value, 10) || 0, includeCrit)
      : 0;
    const dpsAfter = dpsUpgraded + dpsRepl1 + dpsRepl2;

    const diff = dpsAfter - dpsBefore;
    const diffPct = dpsBefore > 0 ? (diff / dpsBefore) * 100 : 0;
    const roundedDiff = Math.round(diff);

    if (verdict) {
      if (roundedDiff > 0) {
        verdict.dataset.state = "profit";
        setText(badge, "Rentable");
        setText(summary, `Passer ${tower.name} en ${stars + 1}★ vous fait gagner +${formatNumber(roundedDiff)} DPS (+${formatNumber(diffPct, 1)} %) et +4 % de portée.`);
      } else if (roundedDiff < 0) {
        verdict.dataset.state = "loss";
        setText(badge, "Pas rentable");
        setText(summary, `Garder vos ${copies} ${tower.name} ${stars}★ reste supérieur de ${formatNumber(Math.abs(roundedDiff))} DPS (${formatNumber(Math.abs(diffPct), 1)} %).`);
      } else {
        verdict.dataset.state = "even";
        setText(badge, "Équivalent");
        setText(summary, `Même DPS total, avec +4 % de portée en bonus pour ${tower.name} ${stars + 1}★.`);
      }
    }

    setText(beforeLabel, `Avant (${copies} × ${tower.name} ${stars}★)`);
    setText(beforeEl, `${formatNumber(Math.round(dpsBefore))} DPS`);

    const replCount = (hasRepl1 ? 1 : 0) + (hasRepl2 ? 1 : 0);
    setText(
      afterLabel,
      replCount > 0
        ? `Après (${tower.name} ${stars + 1}★ + ${replCount} remplaçante${replCount > 1 ? "s" : ""})`
        : `Après (1 × ${tower.name} ${stars + 1}★ seul)`
    );
    setText(afterEl, `${formatNumber(Math.round(dpsAfter))} DPS`);

    const sign = roundedDiff > 0 ? "+" : "";
    setText(diffEl, `${sign}${formatNumber(roundedDiff)} DPS (${sign}${formatNumber(diffPct, 1)} %)`);

    const sacrificedLevels = needsThird ? [lvl2, lvl3] : [lvl2];
    const minSolo = getMinSoloLevel(stars, sacrificedLevels);
    const sacDesc = needsThird
      ? `deux copies niv. ${lvl2} et niv. ${lvl3}`
      : `une copie niv. ${lvl2}`;

    if (minSolo > MAX_LEVEL) {
      setText(
        thresholdSoloEl,
        `Sans remplacement : impossible seul avec le plafond niveau ${MAX_LEVEL} (il faudrait le niveau ${minSolo} face à ${sacDesc}) — il faut combler ${needsThird ? "les 2 places libérées" : "la place libérée"} ou fusionner depuis la réserve.`
      );
    } else if (lvl1 >= minSolo) {
      setText(
        thresholdSoloEl,
        `Sans remplacement : déjà rentable seul (niveau ${lvl1} ≥ niveau ${minSolo} requis face à ${sacDesc}).`
      );
    } else {
      setText(
        thresholdSoloEl,
        `Sans remplacement : ${tower.name} doit atteindre au moins le niveau ${minSolo} pour battre seule ${sacDesc}.`
      );
    }

    const neededReplDps = Math.max(0, dpsBefore - dpsUpgraded);
    if (neededReplDps <= 0) {
      setText(thresholdReplEl, "Place(s) libre(s) : aucun DPS supplémentaire requis, toute tour posée est du bonus pur.");
    } else {
      const neededPct = (neededReplDps / dpsMainBefore) * 100;
      const slotWord = needsThird ? "les 2 places libérées" : "la place libérée";
      const missingNow = Math.max(0, neededReplDps - (dpsRepl1 + dpsRepl2));
      setText(
        thresholdReplEl,
        missingNow > 0
          ? `Avec remplacement : il faut au moins ${formatNumber(Math.round(neededReplDps))} DPS dans ${slotWord} (${formatNumber(neededPct, 1)} % d’une ${tower.name} niv. ${lvl1} ${stars}★) — il manque encore ${formatNumber(Math.round(missingNow))} DPS.`
          : `Avec remplacement : seuil atteint (${formatNumber(Math.round(dpsRepl1 + dpsRepl2))} DPS posés ≥ ${formatNumber(Math.round(neededReplDps))} DPS requis dans ${slotWord}).`
      );
    }

    renderStepsTable(stars, lvl1, includeCrit);
  };

  const syncNumberInput = (input) => {
    input.value = String(parseLevelInput(input, 1));
    renderRefactor();
  };

  [starsSelect, includeCritInput, repl1Tower, repl1Stars, repl2Tower, repl2Stars].forEach((el) => {
    if (el) el.addEventListener("change", renderRefactor);
  });

  [lvl1Input, lvl2Input, lvl3Input, repl1Lvl, repl2Lvl].forEach((input) => {
    if (!input) return;
    input.addEventListener("input", () => {
      clampInputWhileTyping(input);
      renderRefactor();
    });
    input.addEventListener("change", () => syncNumberInput(input));
    input.addEventListener("blur", () => syncNumberInput(input));
  });

  renderRefactor();

  return {
    syncFromTowerControls(activeStars, level) {
      const targetStep = Math.min(4, Math.max(0, activeStars));
      starsSelect.value = String(targetStep);
      syncCustomSelect(starsSelect);
      lvl1Input.value = String(clampLevel(level, MIN_LEVEL));
      renderRefactor();
    }
  };
}

async function renderTowerPage() {
  const page = document.querySelector("[data-tower-page]");
  if (!page) {
    throw new Error("Le modèle de fiche tour est introuvable.");
  }

  const towerId = new URLSearchParams(window.location.search).get("id");
  if (!towerId) {
    redirectToNotFound();
    return;
  }

  const towers = await loadTowersData();
  const tower = towers.find(item => item.id === towerId);
  if (!tower) {
    redirectToNotFound();
    return;
  }

  const image = document.querySelector("[data-tower-image]");
  const name = document.querySelector("[data-tower-name]");
  const desc = document.querySelector("[data-tower-desc]");
  const rarity = document.querySelector("[data-tower-rarity]");

  const dpsAvg = document.querySelector("[data-tower-dps-avg]");
  const dpsAvgSub = document.querySelector("[data-tower-dps-avg-sub]");
  const dps = document.querySelector("[data-tower-dps]");
  const damage = document.querySelector("[data-tower-damage]");
  const damageLabel = document.querySelector("[data-tower-damage-label]");
  const damageSub = document.querySelector("[data-tower-damage-sub]");
  const critHit = document.querySelector("[data-tower-crit-hit]");
  const critHitSub = document.querySelector("[data-tower-crit-hit-sub]");
  const attackSpeed = document.querySelector("[data-tower-attack-speed]");
  const attackSpeedSub = document.querySelector("[data-tower-attack-speed-sub]");
  const interval = document.querySelector("[data-tower-interval]");
  const crit = document.querySelector("[data-tower-crit]");
  const critDamage = document.querySelector("[data-tower-crit-damage]");
  const critMultEl = document.querySelector("[data-tower-crit-mult]");
  const range = document.querySelector("[data-tower-range]");

  const bonusesStrip = document.querySelector("[data-tower-bonuses]");
  const bonusLevel = document.querySelector("[data-bonus-level]");
  const bonusStars = document.querySelector("[data-bonus-stars]");
  const bonusTotal = document.querySelector("[data-bonus-total]");
  const bonusSpeedRange = document.querySelector("[data-bonus-speed-range]");

  const tablesWrapper = document.querySelector("[data-tower-tables]");
  const starsTableLevel = document.querySelector("[data-stars-table-level]");
  const levelsTableStars = document.querySelector("[data-levels-table-stars]");
  const levelsTableTitle = document.getElementById("levels-table-title");
  const starsTbody = document.querySelector("[data-tower-stars-tbody]");
  const levelsTbody = document.querySelector("[data-tower-levels-tbody]");
  const starsTableBlock = starsTbody ? starsTbody.closest(".tower-progression-block") : null;
  const damageCols = [...document.querySelectorAll("[data-table-damage-col]")];

  const starInputs = [...document.querySelectorAll("[data-tower-star]")];
  const starIcons = [...document.querySelectorAll("[data-tower-star-icon]")];
  const starFieldset = starInputs[0] ? starInputs[0].closest("fieldset") : null;
  const starCount = document.querySelector("[data-star-count]");
  const levelInput = document.querySelector("[data-level-adjuster]");
  const levelOutput = document.querySelector("[data-level-output]");
  const configuration = document.querySelector("[data-tower-config]");
  const stats = document.querySelector("[data-tower-stats]");
  const statNote = document.querySelector("[data-tower-stat-note]");

  if (!image || !name || !desc || !rarity || !dps || !attackSpeed || !crit || !range
    || starInputs.length !== 5 || starIcons.length !== 5 || !starCount || !levelInput
    || !configuration || !stats || !statNote) {
    throw new Error("Le modèle de fiche tour ne contient pas tous les champs attendus.");
  }

  levelInput.min = String(MIN_LEVEL);
  levelInput.max = String(MAX_LEVEL);

  const supportConfig = getSupportConfig(tower.id);
  if (supportConfig && !supportConfig.etoilesActives) {
    if (starFieldset) starFieldset.disabled = true;
    starInputs.forEach((star) => {
      star.checked = false;
      star.disabled = true;
    });
  }

  const refactorController = initTowerRefactorSection(tower, towers);

  const isCluster = tower.id === "cluster";
  setText(damageLabel, isCluster ? "Dégâts par salve" : "Dégâts par tir");
  damageCols.forEach(col => {
    col.textContent = isCluster ? "Dégâts / salve" : "Dégâts / tir";
  });

  const baseStats = {
    dps: formatNumber(tower.dps),
    damage: tower.dps > 0 && tower.sps > 0 ? formatNumber(Math.round(tower.dps / tower.sps)) : "0",
    attackSpeed: formatNumber(tower.sps, 3),
    interval: tower.sps > 0 ? formatNumber(1 / tower.sps, 3) : "—",
    crit: `${formatNumber(tower.critic_percentage)} %`,
    range: tower.portee === -1 ? "Toute la carte" : formatNumber(tower.portee, 2) || "Non renseignée"
  };

  const setStars = (count) => {
    if (supportConfig && !supportConfig.etoilesActives) return;
    starInputs.forEach((star, index) => {
      star.checked = index < count;
    });
    renderConfiguration();
  };

  const setLevel = (level) => {
    levelInput.value = String(clampLevel(level, MIN_LEVEL));
    renderConfiguration();
  };

  const parseLevel = () => parseLevelInput(levelInput, MIN_LEVEL);

  const renderStarsTable = (level, activeStars) => {
    if (!starsTbody) return;
    setText(starsTableLevel, `Niveau ${level}`);
    const rows = [];

    for (let s = 0; s <= 5; s += 1) {
      const data = statsTour(tower.id, level, s);
      const tr = document.createElement("tr");
      if (s === activeStars) tr.classList.add("is-active");
      tr.tabIndex = 0;
      tr.setAttribute("role", "button");
      tr.setAttribute("aria-label", `Sélectionner ${s} ${s <= 1 ? "étoile" : "étoiles"}`);
      tr.addEventListener("click", () => setStars(s));
      tr.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setStars(s);
        }
      });

      tr.append(
        createCell(`${s} ★`, true),
        createCell(formatNumber(data.degatsParTir)),
        createCell(formatNumber(data.degatsCoupCrit)),
        createCell(`${formatNumber(data.tirsParSeconde, 3)} /s`),
        createCell(data.portee === null ? "Carte" : formatNumber(data.portee, 2)),
        createCell(formatNumber(data.dps)),
        createCell(formatNumber(data.dpsMoyen), true)
      );
      rows.push(tr);
    }

    starsTbody.replaceChildren(...rows);
  };

  const renderLevelsTable = (level, activeStars) => {
    if (!levelsTbody) return;
    setText(levelsTableStars, `${activeStars} ${activeStars <= 1 ? "étoile" : "étoiles"}`);
    const levels = [...new Set([...LEVEL_MILESTONES, level])].sort((a, b) => a - b);
    const rows = [];

    for (const lvl of levels) {
      const data = statsTour(tower.id, lvl, activeStars);
      const tr = document.createElement("tr");
      if (lvl === level) tr.classList.add("is-active");
      tr.tabIndex = 0;
      tr.setAttribute("role", "button");
      tr.setAttribute("aria-label", `Sélectionner le niveau ${lvl}`);
      tr.addEventListener("click", () => setLevel(lvl));
      tr.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setLevel(lvl);
        }
      });

      tr.append(
        createCell(`Niv. ${lvl}`, true),
        createCell(`×${formatNumber(data.multDegatsTotal, 2)}`),
        createCell(formatNumber(data.degatsParTir)),
        createCell(formatNumber(data.degatsCoupCrit)),
        createCell(formatNumber(data.dps)),
        createCell(formatNumber(data.dpsMoyen), true)
      );
      rows.push(tr);
    }

    levelsTbody.replaceChildren(...rows);
  };

  const renderSupportView = (computed, level, activeStars) => {
    const levels = [...new Set([...LEVEL_MILESTONES, level])].sort((a, b) => a - b);
    stats.dataset.role = "support";
    delete stats.dataset.damage;

    if (computed.key === "rubber-duck") {
      if (bonusesStrip) {
        bonusesStrip.hidden = false;
        bonusesStrip.replaceChildren(
          createBonusItem(`Base (niv. ${level})`, `+${formatNumber(computed.bonusBase)} %`),
          createBonusItem("Facteur étoiles", `×${formatNumber(computed.multEtoiles, 3)}`),
          createBonusItem("Gain étoiles", `+${formatNumber(computed.bonusEtoilesPct, 1)} %`),
          createBonusItem("Gain net", formatPoints(computed.gainNetPts, true))
        );
      }

      stats.replaceChildren(
        createStatCard("Bonus de puissance", `+${formatNumber(computed.bonusPuissance)} %`, "appliqué"),
        createStatCard(`Bonus hors étoiles (niv. ${level})`, `+${formatNumber(computed.bonusBase)} %`, "0 ★"),
        createStatCard("Portée", formatNumber(computed.portee, 2), "fixe")
      );

      statNote.textContent = "Tour de support. Portée fixe : 6,1. Bonus puissance : plancher((20 + 5 × (niveau − 1)) × (255 + 19 × étoiles) / 255). Cliquez sur une ligne des tableaux pour appliquer le palier.";

      if (tablesWrapper) tablesWrapper.hidden = false;
      if (starsTableBlock) starsTableBlock.hidden = false;
      setText(starsTableLevel, `Niveau ${level}`);
      setText(levelsTableStars, `${activeStars} ${activeStars <= 1 ? "étoile" : "étoiles"}`);

      if (starsTbody) {
        setTableHeaders(starsTbody, ["Refactor", "Facteur étoiles", "Gain étoiles", "Portée", "Bonus puissance"]);
        const starRows = [];
        for (let s = 0; s <= 5; s += 1) {
          const data = statsTourSupport(tower.id, level, s);
          const tr = document.createElement("tr");
          if (s === activeStars) tr.classList.add("is-active");
          tr.tabIndex = 0;
          tr.setAttribute("role", "button");
          tr.setAttribute("aria-label", `Sélectionner ${s} ${s <= 1 ? "étoile" : "étoiles"}`);
          tr.addEventListener("click", () => setStars(s));
          tr.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setStars(s);
            }
          });

          tr.append(
            createCell(`${s} ★`, true),
            createCell(`×${formatNumber(data.multEtoiles, 3)}`),
            createCell(`+${formatNumber(data.bonusEtoilesPct, 1)} %`),
            createCell(formatNumber(data.portee, 2)),
            createCell(`+${formatNumber(data.bonusPuissance)} %`, true)
          );
          starRows.push(tr);
        }
        starsTbody.replaceChildren(...starRows);
      }

      if (levelsTbody) {
        setTableHeaders(levelsTbody, ["Niveau", "Base (0 ★)", "Facteur étoiles", "Portée", "Bonus puissance"]);
        const levelRows = levels.map((lvl) => {
          const data = statsTourSupport(tower.id, lvl, activeStars);
          const tr = document.createElement("tr");
          if (lvl === level) tr.classList.add("is-active");
          tr.tabIndex = 0;
          tr.setAttribute("role", "button");
          tr.setAttribute("aria-label", `Sélectionner le niveau ${lvl}`);
          tr.addEventListener("click", () => setLevel(lvl));
          tr.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setLevel(lvl);
            }
          });

          tr.append(
            createCell(`Niv. ${lvl}`, true),
            createCell(`+${formatNumber(data.bonusBase)} %`),
            createCell(`×${formatNumber(data.multEtoiles, 3)}`),
            createCell(formatNumber(data.portee, 2)),
            createCell(`+${formatNumber(data.bonusPuissance)} %`, true)
          );
          return tr;
        });
        levelsTbody.replaceChildren(...levelRows);
      }

      stats.dataset.bonusPuissance = String(computed.bonusPuissance);
      return;
    }

    if (computed.key === "nightly") {
      if (bonusesStrip) bonusesStrip.hidden = true;

      const reductionSub = computed.reductionPlantage > 0
        ? `${formatPoints(-computed.reductionPlantage, true)} vs niv. 1`
        : "base niv. 1";

      stats.replaceChildren(
        createStatCard("Bonus de cadence", `+${formatNumber(computed.bonusCadence)} %`, "fixe"),
        createStatCard("Risque de plantage", `${formatNumber(computed.risquePlantage, 1)} %`, reductionSub),
        createStatCard("Portée", formatNumber(computed.portee, 2), "fixe")
      );

      statNote.textContent = "Tour de support. Portée fixe : 6,1. Bonus de cadence fixe (+20 %). Le risque de plantage diminue de 10 % (niv. 1) à 2 % (niv. 50). Cliquez sur une ligne du tableau pour appliquer le niveau.";

      if (tablesWrapper) tablesWrapper.hidden = false;
      if (starsTableBlock) starsTableBlock.hidden = true;
      if (levelsTableTitle) levelsTableTitle.textContent = "Paliers de niveaux";

      if (levelsTbody) {
        setTableHeaders(levelsTbody, ["Niveau", "Bonus cadence", "Portée", "Réduction vs niv. 1", "Risque de plantage"]);
        const levelRows = levels.map((lvl) => {
          const data = statsTourSupport(tower.id, lvl, 0);
          const tr = document.createElement("tr");
          if (lvl === level) tr.classList.add("is-active");
          tr.tabIndex = 0;
          tr.setAttribute("role", "button");
          tr.setAttribute("aria-label", `Sélectionner le niveau ${lvl}`);
          tr.addEventListener("click", () => setLevel(lvl));
          tr.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setLevel(lvl);
            }
          });

          tr.append(
            createCell(`Niv. ${lvl}`, true),
            createCell(`+${formatNumber(data.bonusCadence)} %`),
            createCell(formatNumber(data.portee, 2)),
            createCell(data.reductionPlantage > 0 ? formatPoints(-data.reductionPlantage, true) : "—"),
            createCell(`${formatNumber(data.risquePlantage, 1)} %`, true)
          );
          return tr;
        });
        levelsTbody.replaceChildren(...levelRows);
      }

      stats.dataset.bonusCadence = String(computed.bonusCadence);
      stats.dataset.risquePlantage = String(computed.risquePlantage);
    }
  };

  const renderConfiguration = () => {
    const activeStars = supportConfig && !supportConfig.etoilesActives
      ? 0
      : starInputs.filter(input => input.checked).length;
    const level = parseLevel();
    const computedSupport = statsTourSupport(tower.id, level, activeStars);
    const computed = computedSupport ? null : statsTour(tower.id, level, activeStars);
    const showBaseStats = activeStars === 0 && level === 1;

    starIcons.forEach((icon, index) => {
      const active = index < activeStars;
      icon.classList.toggle("text-gold", active);
      icon.classList.toggle("text-disabled", !active);
    });

    if (supportConfig && !supportConfig.etoilesActives) {
      starCount.textContent = "Sans effet sur cette tour";
      configuration.textContent = `Niveau ${level} · Étoiles sans effet`;
    } else {
      starCount.textContent = `${activeStars} / 5 ${activeStars === 1 ? "étoile active" : "étoiles actives"}`;
      configuration.textContent = `${activeStars} ${activeStars <= 1 ? "étoile" : "étoiles"} · Niveau ${level}`;
    }

    setText(levelOutput, String(level));

    if (computedSupport) {
      renderSupportView(computedSupport, level, activeStars);
    } else if (computed) {
      if (bonusesStrip) bonusesStrip.hidden = false;
      if (tablesWrapper) tablesWrapper.hidden = false;

      setText(bonusLevel, `×${formatNumber(computed.multNiveau, 2)} (+${formatNumber((level - 1) * 8)} %)`);
      setText(bonusStars, `×${formatNumber(computed.multEtoilesDegats, 2)}`);
      setText(bonusTotal, `×${formatNumber(computed.multDegatsTotal, 2)}`);
      setText(bonusSpeedRange, `+${formatNumber(computed.bonusCadencePorteePct)} %`);

      setText(dpsAvg, formatNumber(computed.dpsMoyen));
      setText(dpsAvgSub, `DPS (+${formatNumber(computed.gainCritPct, 1)} %)`);

      dps.textContent = formatNumber(computed.dps);
      setText(damage, formatNumber(computed.degatsParTir));
      setText(damageSub, isCluster
        ? `(~${formatNumber(computed.degatsParTirExact / 4, 1)} / proj.)`
        : "");

      setText(critHit, formatNumber(computed.degatsCoupCrit));
      setText(critHitSub, isCluster
        ? `(~${formatNumber(computed.degatsCoupCritExact / 4, 1)} / proj.)`
        : "");

      attackSpeed.textContent = attackSpeedSub
        ? formatNumber(computed.tirsParSeconde, 3)
        : `${formatNumber(computed.tirsParSeconde, 3)} tirs/s`;
      setText(attackSpeedSub, isCluster
        ? `salves/s · ${formatNumber(computed.tirsParSecondeExact * 4, 1)} proj./s`
        : "tirs/s");

      setText(interval, formatNumber(computed.intervalle, 3));
      crit.textContent = `${formatNumber(computed.critique)} %`;
      setText(critDamage, `${formatNumber(computed.degatsCritiques)} %`);
      setText(critMultEl, `×${formatNumber(computed.critMult, 1)}`);
      range.textContent = computed.portee === null ? "Toute la carte" : formatNumber(computed.portee, 2);

      statNote.textContent = isCluster
        ? "Les dégâts indiqués couvrent la salve complète (4 projectiles). Progression : +8 % dégâts/niveau ; par étoile : ×7/6 dégâts, +4 % vitesse d’attaque et portée."
        : "Progression : +8 % dégâts/niveau ; par étoile : ×7/6 dégâts, +4 % vitesse d’attaque et portée. Cliquez sur une ligne des tableaux pour appliquer le palier.";

      stats.dataset.damage = String(computed.degatsParTir);
      renderStarsTable(level, activeStars);
      renderLevelsTable(level, activeStars);
      if (refactorController) {
        refactorController.syncFromTowerControls(activeStars, level);
      }
    } else {
      if (bonusesStrip) bonusesStrip.hidden = true;
      if (tablesWrapper) tablesWrapper.hidden = true;

      setText(dpsAvg, showBaseStats ? baseStats.dps : "Non renseigné");
      setText(dpsAvgSub, showBaseStats ? "DPS" : "");
      dps.textContent = showBaseStats ? baseStats.dps : "Non renseigné";
      setText(damage, showBaseStats ? baseStats.damage : "Non renseignés");
      setText(damageSub, "");
      setText(critHit, "Non renseignés");
      setText(critHitSub, "");
      attackSpeed.textContent = showBaseStats
        ? (attackSpeedSub ? baseStats.attackSpeed : `${baseStats.attackSpeed} tirs/s`)
        : "Non renseignée";
      setText(attackSpeedSub, showBaseStats ? "tirs/s" : "");
      setText(interval, showBaseStats ? baseStats.interval : "—");
      crit.textContent = showBaseStats ? baseStats.crit : "Non renseignée";
      setText(critDamage, "Non renseignés");
      setText(critMultEl, "");
      range.textContent = showBaseStats ? baseStats.range : "Non renseignée";

      statNote.textContent = showBaseStats
        ? "Les valeurs affichées sont les statistiques de base. La progression par étoile et par niveau n’est pas encore renseignée pour cette tour."
        : "La progression par étoile et par niveau n’est pas encore renseignée pour cette tour.";
      delete stats.dataset.damage;
    }

    stats.dataset.stars = String(activeStars);
    stats.dataset.level = String(level);
  };

  const syncLevelInput = () => {
    levelInput.value = String(parseLevel());
    renderConfiguration();
  };

  starInputs.forEach((input, selectedIndex) => input.addEventListener("change", () => {
    if (supportConfig && !supportConfig.etoilesActives) return;
    const activating = input.checked;
    starInputs.forEach((star, index) => {
      star.checked = activating ? index <= selectedIndex : index < selectedIndex;
    });
    renderConfiguration();
  }));

  levelInput.addEventListener("input", () => {
    clampInputWhileTyping(levelInput);
    renderConfiguration();
  });
  levelInput.addEventListener("change", syncLevelInput);
  levelInput.addEventListener("blur", syncLevelInput);

  image.src = resolveSiteAsset(tower.gif);
  image.alt = `Illustration de la tour ${tower.name}`;
  name.textContent = tower.name;
  desc.textContent = tower.desc || "";
  rarity.textContent = tower.rarity || "Non renseignée";
  page.dataset.rarity = getRarityKey(tower.rarity);
  renderConfiguration();
  document.title = `${tower.name} — Codawar Wiki`;
  page.hidden = false;
}

renderTowerPage().catch(error => {
  console.error(error);
  showPageError("Impossible d’afficher la fiche de cette tour (vérifiez la console F12 pour le détail).");
});