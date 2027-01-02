import {
  formatBugArrival,
  getRarityKey,
  getTowerPageUrl,
  loadBugsData,
  loadTowersData,
  resolveSiteAsset,
  redirectToNotFound
} from "../shared/site.js";
import { loadGameData } from "../shared/game-data.js";
import { getAverageLoot, getBugLoot, getLootRange } from "../shared/loot.js";
import { DIFFICULTIES, TOTAL_WAVES } from "../shared/tower-data.js";
import { getDamageMultiplier, renderPowers, splitMatchups } from "./powers.js";

const numberFormatter = new Intl.NumberFormat("fr-FR");

const decimalFormatter = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 2
});

function formatBugSpeed([num, den]) {
  const ratio = num / den;
  const formatted = decimalFormatter.format(ratio);
  if (ratio > 1) return `${formatted}× plus rapide`;
  if (ratio < 1) return `${formatted}× (plus lent)`;
  return "1× (normale)";
}

function formatBugValue(valueQuarters) {
  return `${decimalFormatter.format(valueQuarters / 4)}x`;
}

function createCell(tag, text, note) {
  const cell = document.createElement(tag);
  cell.append(text);
  if (note) {
    const small = document.createElement("small");
    small.textContent = note;
    cell.append(small);
  }
  return cell;
}

/** Tableau du butin : une ligne par ressource, une colonne par difficulté. */
function renderLoot(bug, { mob_drops: names }) {
  const head = ["Ressource", "Chance", ...DIFFICULTIES.map(({ label }) => label)].map(text => {
    const cell = createCell("th", text);
    cell.scope = "col";
    return cell;
  });
  document.querySelector("[data-loot-head]").replaceChildren(...head);
  document.querySelector("[data-loot-rows]").replaceChildren(...getBugLoot(bug).map(roll => {
    const link = document.createElement("a");
    link.href = `${resolveSiteAsset("wiki/fonderie/farm/index.html")}?drops=${roll.item}`;
    link.textContent = names[roll.item].name;
    const row = document.createElement("tr");
    row.append(
      createCell("td", link),
      createCell("td", `${decimalFormatter.format(roll.chance)} %`),
      ...DIFFICULTIES.map(({ mode }) => {
        const [min, max] = getLootRange(roll, mode).map(value => decimalFormatter.format(value));
        return createCell("td", min === max ? min : `${min} à ${max}`,
          `≈ ${decimalFormatter.format(getAverageLoot(roll, mode) * 100)}`);
      })
    );
    return row;
  }));
}

async function loadJson(relativePath) {
  const response = await fetch(resolveSiteAsset(relativePath));
  if (!response.ok) {
    throw new Error(`Impossible de charger ${relativePath} (${response.status})`);
  }
  return response.json();
}

function parseWaveHp(rawValue) {
  if (typeof rawValue === "number") return rawValue;
  const match = String(rawValue ?? "").match(/\d+/);
  return match ? Number(match[0]) : Number.NaN;
}

function setupHpCalculator(bug, waveScaling, enemyRatios) {
  const difficultySelect = document.querySelector("[data-calc-difficulty]");
  const waveInput = document.querySelector("[data-calc-wave]");
  const resultEl = document.querySelector("[data-calc-result]");
  const formulaEl = document.querySelector("[data-calc-formula]");

  if (!difficultySelect || !waveInput || !resultEl || !formulaEl) {
    return;
  }

  // Pré-remplit avec la vague d'apparition du bug si elle est existante
  if (typeof bug.arrival?.wave === "number" && bug.arrival.wave >= 1 && bug.arrival.wave <= TOTAL_WAVES) {
    waveInput.value = String(bug.arrival.wave);
  }

  // Récupère num et den depuis EnemyHpDenRatio.json (sinon repli sur bug.health)
  const ratioEntry = enemyRatios?.[bug.id];
  const num = Number.isFinite(ratioEntry?.hp) ? ratioEntry.hp : bug.health[0];
  const den = Number.isFinite(ratioEntry?.den) ? ratioEntry.den : bug.health[1];

  const updateCalculation = () => {
    const difficulty = difficultySelect.value;
    let wave = Number.parseInt(waveInput.value, 10);

    if (!Number.isFinite(wave)) {
      resultEl.textContent = "—";
      formulaEl.textContent = `Saisissez un numéro de vague entre 1 et ${TOTAL_WAVES}.`;
      return;
    }

    wave = Math.min(TOTAL_WAVES, Math.max(1, wave));

    const rawWaveHp = waveScaling?.[difficulty]?.[`wave_${wave}`];
    const waveHp = parseWaveHp(rawWaveHp);

    if (!Number.isFinite(waveHp) || !den) {
      resultEl.textContent = "Indisponible";
      formulaEl.textContent = "";
      return;
    }

    const creatureHp = Math.round((waveHp * num) / den);

    resultEl.textContent = `${numberFormatter.format(creatureHp)} PV`;
    formulaEl.textContent = `Calcul : (${numberFormatter.format(waveHp)} × ${num}) / ${den}`;
  };

  difficultySelect.addEventListener("change", updateCalculation);
  waveInput.addEventListener("input", updateCalculation);
  waveInput.addEventListener("blur", () => {
    const wave = Number.parseInt(waveInput.value, 10);
    if (Number.isFinite(wave)) {
      waveInput.value = String(Math.min(TOTAL_WAVES, Math.max(1, wave)));
      updateCalculation();
    }
  });

  updateCalculation();
}

async function renderBugPage() {
  const page = document.querySelector("[data-bug-page]");
  if (!page) {
    throw new Error("Le modèle de fiche bug est introuvable.");
  }

  const bugId = new URLSearchParams(window.location.search).get("id");
  if (!bugId) {
    redirectToNotFound();
    return;
  }

  const [bugs, towers, catalog, waveScaling, enemyRatios] = await Promise.all([
    loadBugsData(),
    loadTowersData(),
    loadGameData("data/item-catalog.json"),
    loadJson("data/WaveRatioHPScaling.json").catch(() => null),
    loadJson("data/EnemyHpDenRatio.json").catch(() => null)
  ]);

  const bug = bugs.find(item => item.id === bugId);
  if (!bug) {
    redirectToNotFound();
    return;
  }

  const image = document.querySelector("[data-bug-image]");
  const imageFallback = document.querySelector("[data-bug-image-fallback]");
  const name = document.querySelector("[data-bug-name]");
  const rarity = document.querySelector("[data-bug-rarity]");
  const speed = document.querySelector("[data-bug-speed]");
  const value = document.querySelector("[data-bug-value]");
  const arrival = document.querySelector("[data-bug-arrival]");
  const drop = document.querySelector("[data-bug-drop]");
  if (!image || !imageFallback || !name || !rarity || !speed || !value || !arrival || !drop) {
    throw new Error("Le modèle de fiche bug ne contient pas tous les champs attendus.");
  }

  const bugsById = Object.fromEntries(bugs.map(item => [item.id, item]));
  image.src = resolveSiteAsset(bug.gif);
  image.alt = `Illustration du bug ${bug.name}`;
  image.addEventListener("error", () => {
    image.hidden = true;
    imageFallback.hidden = false;
  }, { once: true });
  name.textContent = bug.name;
  rarity.textContent = bug["glint-color"];
  page.dataset.rarity = getRarityKey(bug["glint-color"]);
  speed.textContent = formatBugSpeed(bug.speed);
  value.textContent = formatBugValue(bug.valueQuarters);
  arrival.textContent = formatBugArrival(bug, bugsById);
  drop.textContent = bug.dropName;
  renderLoot(bug, catalog);
  document.querySelector("[data-bug-desc]").textContent = bug.desc || "";
  renderPowers({
    powers: bug.powers,
    tip: bug.tip,
    matchups: splitMatchups(towers.map(tower => ({
      name: tower.name,
      url: getTowerPageUrl(tower.id),
      multiplier: getDamageMultiplier(tower, bug.id)
    }))),
    strongTitle: "Tours efficaces",
    weakTitle: "Tours peu efficaces",
    note: "Valeurs de base, sans les talents."
  });
  document.title = `${bug.name} — Codawar Wiki`;

  if (waveScaling) {
    setupHpCalculator(bug, waveScaling, enemyRatios);
  }

  page.hidden = false;
}

renderBugPage().catch(error => {
  console.error(error);
  redirectToNotFound();
});