import {
  getBugPageUrl,
  getRarityKey,
  resolveSiteAsset,
  loadBugsData
} from "../shared/site.js";

const nameCollator = new Intl.Collator("fr", { sensitivity: "base" });
const difficultyLabels = {
  easy: "Facile",
  medium: "Moyenne",
  hard: "Difficile",
  hardcore: "Hardcore"
};
const difficultyRanks = {
  easy: 1,
  medium: 5,
  hard: 6,
  hardcore: 7
};
const waveScalingUrl = new URL("../../data/elouan/WaveRatioHPScaling.json", import.meta.url);
const enemyRatioUrl = new URL("../../data/elouan/EnemyHpDenRatio.json", import.meta.url);
const mapsUrl = new URL("../../data/maps.json", import.meta.url);
const numberFormatter = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 2
});

function getArrivalUnlock(bug, bugsById) {
  let current = bug;
  const visited = new Set();
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    if (current.arrival.kind === "wave") {
      const encodedWave = current.arrival.wave;
      if (!Number.isInteger(encodedWave) || encodedWave < 1) {
        return null;
      }

      if (encodedWave < 50) {
        return { phase: 1, wave: encodedWave };
      }

      const phaseOffset = encodedWave < 100
        ? 50
        : encodedWave < 150
          ? 100
          : 150;
      return {
        phase: phaseOffset === 50 ? 5 : phaseOffset === 100 ? 6 : 7,
        wave: encodedWave - phaseOffset
      };
    }
    if (current.arrival.kind !== "spawn") {
      break;
    }
    current = bugsById[current.arrival.parent];
  }
  return null;
}

async function loadJson(url, label) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Impossible de charger ${label} : ${response.status}`);
  }

  return response.json();
}

function parseWaveHealth(value) {
  if (typeof value !== "string") {
    return null;
  }

  const match = value.match(/:\s*(\d+(?:[.,]\d+)?)\s*$/);
  return match ? Number(match[1].replace(",", ".")) : null;
}

function getWaveHealth(waveScaling, difficulty, wave) {
  const value = waveScaling[difficulty]?.[`wave_${wave}`];
  const health = parseWaveHealth(value);
  if (!Number.isFinite(health) || health <= 0) {
    throw new Error(`Les données de santé de la vague ${wave} sont indisponibles.`);
  }

  return health;
}

function getSpawningBugs(bugs, bugsById, difficulty, wave) {
  const difficultyRank = difficultyRanks[difficulty];
  return bugs.filter(bug => {
    if (bug.arrival.kind === "boss") {
      if (wave === 51) {
        return true;
      }

      const startWave = bug.arrival.wave;
      const period = bug.arrival.period;
      return Number.isFinite(startWave)
        && Number.isFinite(period)
        && period > 0
        && wave >= startWave
        && (wave - startWave) % period === 0;
    }

    if (bug.arrival.kind === "final") {
      return bug.arrival.wave === wave;
    }

    const unlock = getArrivalUnlock(bug, bugsById);
    if (!unlock) {
      return false;
    }

    if (difficultyRank < unlock.phase) {
      return false;
    }

    return difficultyRank > unlock.phase || wave >= unlock.wave;
  });
}

function createCreatureResult(bug, waveHealth, enemyRatios) {
  const ratio = enemyRatios[bug.id];
  if (!ratio || !Number.isFinite(ratio.hp) || !Number.isFinite(ratio.den)
    || ratio.hp <= 0 || ratio.den <= 0) {
    throw new Error(`Le ratio de PV du bug ${bug.name} est indisponible.`);
  }

  const creatureHealth = Math.ceil(waveHealth * ratio.hp / ratio.den);
  const item = document.createElement("li");
  item.className = "wave-creature-result";
  item.dataset.health = creatureHealth;

  const card = document.createElement("a");
  card.className = "tower-card bug-card wave-creature-card";
  card.href = getBugPageUrl(bug.id).href;
  card.setAttribute("aria-label", `Voir ${bug.name} — ${numberFormatter.format(creatureHealth)} PV`);
  card.style.setProperty(
    "--bug-glint-color",
    `var(--color-rarity-${getRarityKey(bug["glint-color"])})`
  );

  const art = document.createElement("div");
  art.className = "tower-card-art";
  const image = document.createElement("img");
  image.src = resolveSiteAsset(bug.gif);
  image.alt = `Illustration du bug ${bug.name}`;
  image.loading = "lazy";
  const fallback = document.createElement("span");
  fallback.className = "bug-image-fallback";
  fallback.textContent = "Illustration indisponible";
  fallback.hidden = true;
  image.addEventListener("error", () => {
    image.hidden = true;
    fallback.hidden = false;
  }, { once: true });
  art.append(image, fallback);

  const content = document.createElement("div");
  content.className = "tower-card-content wave-creature-content";
  const name = document.createElement("h3");
  name.textContent = bug.name;
  const type = document.createElement("span");
  type.className = "wave-creature-type";
  type.textContent = bug.type;
  const health = document.createElement("strong");
  health.className = "wave-creature-health";
  health.textContent = `${numberFormatter.format(creatureHealth)} PV`;
  content.append(name, type, health);

  card.append(art, content);
  item.append(card);
  return item;
}

async function renderWave() {
  const form = document.querySelector("[data-wave-form]");
  const difficultySelect = document.querySelector("[data-wave-difficulty]");
  const waveInput = document.querySelector("[data-wave-number]");
  const waveGrid = document.querySelector("[data-wave-grid]");
  const resultTitle = document.querySelector("[data-wave-result-title]");
  const waveList = document.querySelector("[data-wave-list]");
  const emptyMessage = document.querySelector("[data-wave-empty]");
  const status = document.querySelector("[data-wave-status]");
  const mapBanner = document.querySelector("[data-wave-map-banner]");
  const mapImage = mapBanner?.querySelector("[data-wave-map-image]");

  if (!form || !difficultySelect || !waveInput || !waveGrid || !resultTitle
    || !waveList || !emptyMessage || !status || !mapBanner || !mapImage) {
    throw new Error("La page des informations par vagues est incomplète.");
  }

  const [bugs, waveScaling, enemyRatios, maps] = await Promise.all([
    loadBugsData(),
    loadJson(waveScalingUrl, "les données de PV des vagues"),
    loadJson(enemyRatioUrl, "les ratios de PV des bugs"),
    loadJson(mapsUrl, "les cartes")
  ]);
  const bugsById = Object.fromEntries(bugs.map(bug => [bug.id, bug]));
  const mapEntries = Object.values(maps);
  let mapImageTransition;
  let mapImageTransitionId = 0;

  const waveButtons = Array.from({ length: 51 }, (_, index) => {
    const wave = index + 1;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "wave-number-option";
    button.value = String(wave);
    button.textContent = String(wave);
    button.setAttribute("aria-label", `Vague ${wave}`);
    button.setAttribute("aria-pressed", String(wave === 1));
    return button;
  });
  waveGrid.replaceChildren(...waveButtons);

  const waveNumberField = waveInput.closest(".wave-number-field");
  const openWaveGrid = () => {
    waveGrid.hidden = false;
    waveInput.setAttribute("aria-expanded", "true");
  };
  const closeWaveGrid = () => {
    waveGrid.hidden = true;
    waveInput.setAttribute("aria-expanded", "false");
  };
  const syncWaveSelection = () => {
    const selectedWave = Number(waveInput.value);
    waveButtons.forEach(button => {
      button.setAttribute(
        "aria-pressed",
        String(Number(button.value) === selectedWave)
      );
    });
  };

  const setMapImage = src => {
    const transitionId = ++mapImageTransitionId;
    window.clearTimeout(mapImageTransition);
    if (mapImage.src === src) {
      mapImage.classList.remove("is-changing");
      return;
    }

    mapImage.classList.add("is-changing");
    mapImageTransition = window.setTimeout(() => {
      if (transitionId !== mapImageTransitionId) return;
      mapImage.onload = () => {
        if (transitionId === mapImageTransitionId) {
          mapImage.classList.remove("is-changing");
        }
      };
      mapImage.onerror = () => {
        if (transitionId === mapImageTransitionId) {
          mapImage.classList.remove("is-changing");
        }
      };
      mapImage.src = src;
    }, 180);
  };

  const update = () => {
    const difficulty = difficultySelect.value;
    const wave = Number(waveInput.value);
    syncWaveSelection();

    if (!difficultyLabels[difficulty] || !Number.isInteger(wave)
      || wave < 1 || wave > 51) {
      status.textContent = "Choisissez une difficulté et une vague entre 1 et 51.";
      status.hidden = false;
      waveList.replaceChildren();
      emptyMessage.hidden = true;
      return;
    }

    try {
      const map = mapEntries.find(entry =>
        wave >= entry.from && wave <= entry.to
      );
      if (!map) {
        throw new Error(`La carte de la vague ${wave} est indisponible.`);
      }

      const waveHealth = getWaveHealth(waveScaling, difficulty, wave);
      const spawningBugs = getSpawningBugs(bugs, bugsById, difficulty, wave)
        .sort((first, second) => nameCollator.compare(first.name, second.name));
      const entries = spawningBugs
        .map(bug => createCreatureResult(bug, waveHealth, enemyRatios))
        .sort((first, second) =>
          Number(first.dataset.health) - Number(second.dataset.health));

      resultTitle.textContent = `Vague ${wave} · ${difficultyLabels[difficulty]}`;
      setMapImage(resolveSiteAsset(map.src));
      mapBanner.setAttribute("aria-label", `Carte : ${map.name}`);
      waveList.replaceChildren(...entries);
      status.hidden = true;
      emptyMessage.hidden = entries.length > 0;
    } catch (error) {
      console.error(error);
      status.textContent = "Impossible de calculer les PV pour cette vague.";
      status.hidden = false;
      waveList.replaceChildren();
      emptyMessage.hidden = true;
    }
  };

  form.addEventListener("submit", event => {
    event.preventDefault();
    update();
  });
  difficultySelect.addEventListener("change", update);
  waveInput.addEventListener("click", openWaveGrid);
  waveInput.addEventListener("focus", openWaveGrid);
  waveInput.addEventListener("change", () => {
    closeWaveGrid();
    update();
  });
  waveInput.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeWaveGrid();
    }
  });
  waveButtons.forEach(button => {
    button.addEventListener("click", () => {
      waveInput.value = button.value;
      closeWaveGrid();
      update();
    });
  });
  document.addEventListener("click", event => {
    if (!waveNumberField?.contains(event.target)) {
      closeWaveGrid();
    }
  });
  update();
}

renderWave().catch(error => {
  console.error(error);
  const status = document.querySelector("[data-wave-status]");
  if (status) {
    status.textContent = "Impossible de charger les données des vagues.";
    status.hidden = false;
  }
});
