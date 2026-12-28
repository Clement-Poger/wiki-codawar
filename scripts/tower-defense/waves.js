import {
  getBugPageUrl,
  getRarityKey,
  loadBugsData,
  resolveSiteAsset
} from "../shared/site.js";
import { fetchJsonSafe, normalizeKey } from "../shared/utils.js";

const TOTAL_WAVES = 51;
const DIFFICULTY_ORDER = ["easy", "medium", "hard", "hardcore"];
const DIFFICULTY_LABELS = {
  easy: "Facile",
  medium: "Moyenne",
  hard: "Difficile",
  hardcore: "Hardcore"
};
const MODE_KEYS = {
  easy: "facile",
  medium: "moyen",
  hard: "difficile",
  hardcore: "hardcore"
};
const BOSS_NAME_TO_ID = {
  "legacy code": "boss-legacy-code",
  "spaghetti code": "boss-spaghetti-code",
  "blue screen": "boss-blue-screen",
  "zero-day": "boss-zero-day",
  "zero day": "boss-zero-day",
  "la reine du backlog": "boss-backlog-queen",
  "backlog queen": "boss-backlog-queen",
  "end of life": "boss-end-of-life"
};

const nameCollator = new Intl.Collator("fr", { sensitivity: "base" });
const integerFormatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
const percentFormatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const compactFormatter = new Intl.NumberFormat("fr-FR", {
  notation: "compact",
  maximumFractionDigits: 2
});

/* --------------------------------------------------------------------------
   01. Chargement des données & résolveurs
   -------------------------------------------------------------------------- */

async function loadFirstAvailableJson(paths, label, { optional = false } = {}) {
  for (const relativePath of paths) {
    const data = await fetchJsonSafe(resolveSiteAsset(relativePath));
    if (data !== null) return data;
  }
  if (optional) return null;
  throw new Error(`Impossible de charger ${label}.`);
}

async function loadAllWaveResources() {
  const [bugs, waveScaling, enemyRatios, mapsRaw, wavesBugs] = await Promise.all([
    loadBugsData(),
    loadFirstAvailableJson(
      ["data/WaveRatioHPScaling.json", "data/elouan/WaveRatioHPScaling.json"],
      "les données de PV des vagues"
    ),
    loadFirstAvailableJson(
      ["data/EnemyHpDenRatio.json", "data/elouan/EnemyHpDenRatio.json"],
      "les ratios de PV des bugs",
      { optional: true }
    ),
    loadFirstAvailableJson(["data/maps.json"], "les cartes"),
    loadFirstAvailableJson(["data/waves-bugs.json"], "la composition des vagues")
  ]);

  const bugsById = Object.fromEntries(bugs.map(bug => [bug.id, bug]));
  const maps = Object.values(mapsRaw).sort((a, b) => a.from - b.from);

  return {
    bugs,
    bugsById,
    waveScaling,
    enemyRatios: enemyRatios || {},
    maps,
    wavesBugs
  };
}

function resolveBossId(bossName) {
  const normalized = normalizeKey(bossName);
  return BOSS_NAME_TO_ID[normalized] || null;
}

/* --------------------------------------------------------------------------
   02. Parsing des PV & lecture exacte de data/waves-bugs.json
   -------------------------------------------------------------------------- */

function parseWaveHealth(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const match = value.match(/(\d+(?:[.,]\d+)?)\s*$/);
  return match ? Number(match[1].replace(",", ".")) : null;
}

function getWaveBaseHealth(waveScaling, difficulty, wave) {
  const diffNode = waveScaling?.[difficulty];
  const raw = diffNode?.[`wave_${wave}`] ?? diffNode?.[String(wave)];
  const health = parseWaveHealth(raw);
  if (!Number.isFinite(health) || health <= 0) {
    throw new Error(`PV de base indisponibles pour ${difficulty} / vague ${wave}.`);
  }
  return health;
}

function getBugRatio(bug, enemyRatios) {
  const ratio = enemyRatios?.[bug.id];
  const hp = Number.isFinite(ratio?.hp) && ratio.hp > 0 ? ratio.hp : bug.health[0];
  const den = Number.isFinite(ratio?.den) && ratio.den > 0 ? ratio.den : bug.health[1];
  return { hp, den, fraction: ratio?.fraction || `${hp}/${den}` };
}

function computeBugUnitHealth(waveBaseHealth, bug, enemyRatios) {
  const { hp, den } = getBugRatio(bug, enemyRatios);
  return Math.ceil((waveBaseHealth * hp) / den);
}

function getWaveRecord(wavesBugs, difficulty, wave) {
  const modeKey = MODE_KEYS[difficulty] || difficulty;
  const modeData = wavesBugs?.modes?.[modeKey];
  if (!modeData || !Array.isArray(modeData.waves)) return null;
  return modeData.waves.find(entry => Number(entry.wave) === wave) || modeData.waves[wave - 1] || null;
}

function buildWaveSnapshot(resources, difficulty, wave) {
  const { bugsById, waveScaling, enemyRatios, maps, wavesBugs } = resources;
  const map = maps.find(entry => wave >= entry.from && wave <= entry.to) || maps[0];
  const baseHealth = getWaveBaseHealth(waveScaling, difficulty, wave);
  const record = getWaveRecord(wavesBugs, difficulty, wave);

  if (!record) {
    throw new Error(`Composition introuvable dans waves-bugs.json pour ${difficulty} / vague ${wave}.`);
  }

  const incomingCounts = new Map();

  // 1. Bugs standards entrants
  for (const [bugId, count] of Object.entries(record.bugs || {})) {
    if (Number.isFinite(count) && count > 0 && bugsById[bugId]) {
      incomingCounts.set(bugId, (incomingCounts.get(bugId) || 0) + count);
    }
  }

  // 2. Boss de la vague
  for (const bossName of record.bossNames || []) {
    const bossId = resolveBossId(bossName);
    if (bossId && bugsById[bossId]) {
      incomingCounts.set(bossId, (incomingCounts.get(bossId) || 0) + 1);
    }
  }

  const mainEntries = [];
  for (const [bugId, count] of incomingCounts.entries()) {
    const bug = bugsById[bugId];
    const ratio = getBugRatio(bug, enemyRatios);
    const unitHp = computeBugUnitHealth(baseHealth, bug, enemyRatios);
    const totalHp = unitHp * count;

    mainEntries.push({
      bug,
      count,
      unitHp,
      totalHp,
      ratio,
      isBoss: bug.type === "Boss" || bug.arrival?.kind === "boss" || bug.arrival?.kind === "final",
      isFinal: bug.arrival?.kind === "final",
      spawnNote: null,
      isMaxEstimate: false
    });
  }

  // 3. Bugs invoqués en combat (Fragments, Classiques de Legacy Code, Larves de Spam)
  const spawnEntries = [];
  let guaranteedSpawnsCount = 0;
  let guaranteedSpawnsHp = 0;
  let maxOptionalSpawnsHp = 0;

  if (record.fragments > 0 && bugsById["fork-fragment"]) {
    const bug = bugsById["fork-fragment"];
    const ratio = getBugRatio(bug, enemyRatios);
    const unitHp = computeBugUnitHealth(baseHealth, bug, enemyRatios);
    const totalHp = unitHp * record.fragments;
    guaranteedSpawnsCount += record.fragments;
    guaranteedSpawnsHp += totalHp;
    spawnEntries.push({
      bug,
      count: record.fragments,
      unitHp,
      totalHp,
      ratio,
      isBoss: false,
      isFinal: false,
      spawnNote: "Invoqués par Fork (2 par Fork)",
      isMaxEstimate: false
    });
  }

  if (record.legacyCodeClassics > 0 && bugsById["classic"]) {
    const bug = bugsById["classic"];
    const ratio = getBugRatio(bug, enemyRatios);
    const unitHp = computeBugUnitHealth(baseHealth, bug, enemyRatios);
    const totalHp = unitHp * record.legacyCodeClassics;
    guaranteedSpawnsCount += record.legacyCodeClassics;
    guaranteedSpawnsHp += totalHp;
    spawnEntries.push({
      bug,
      count: record.legacyCodeClassics,
      unitHp,
      totalHp,
      ratio,
      isBoss: false,
      isFinal: false,
      spawnNote: "Lâchés par Legacy Code",
      isMaxEstimate: false
    });
  }

  if (record.spamLarvaeMax > 0 && bugsById["spam-larva"]) {
    const bug = bugsById["spam-larva"];
    const ratio = getBugRatio(bug, enemyRatios);
    const unitHp = computeBugUnitHealth(baseHealth, bug, enemyRatios);
    const totalHp = unitHp * record.spamLarvaeMax;
    maxOptionalSpawnsHp += totalHp;
    spawnEntries.push({
      bug,
      count: record.spamLarvaeMax,
      unitHp,
      totalHp,
      ratio,
      isBoss: false,
      isFinal: false,
      spawnNote: "Pondus par Spam (maximum possible)",
      isMaxEstimate: true
    });
  }

  const incomingBugCount = record.totalIncoming ?? mainEntries.reduce((s, e) => s + e.count, 0);
  const totalBugCount = record.totalInGameCounter ?? (incomingBugCount + guaranteedSpawnsCount);
  const incomingHp = mainEntries.reduce((s, e) => s + e.totalHp, 0);
  const totalWaveHp = incomingHp + guaranteedSpawnsHp;

  mainEntries.forEach(entry => {
    entry.hpShare = totalWaveHp > 0 ? (entry.totalHp / totalWaveHp) * 100 : 0;
  });
  spawnEntries.forEach(entry => {
    entry.hpShare = totalWaveHp > 0 ? (entry.totalHp / totalWaveHp) * 100 : 0;
  });

  const sortedEntries = [...mainEntries].sort((a, b) => {
    if (b.totalHp !== a.totalHp) return b.totalHp - a.totalHp;
    return nameCollator.compare(a.bug.name, b.bug.name);
  });

  const bosses = mainEntries.filter(entry => entry.isBoss);
  const topThreat = sortedEntries[0] || null;

  return {
    difficulty,
    wave,
    map,
    baseHealth,
    entries: sortedEntries,
    spawnEntries,
    bosses,
    hasBoss: bosses.length > 0,
    isFinalWave: wave === TOTAL_WAVES || bosses.some(entry => entry.isFinal),
    incomingBugCount,
    guaranteedSpawnsCount,
    totalBugCount,
    spamLarvaeMax: record.spamLarvaeMax || 0,
    distinctTypesCount: mainEntries.length,
    incomingHp,
    guaranteedSpawnsHp,
    maxOptionalSpawnsHp,
    totalWaveHp,
    topThreat,
    hasExclusions: bosses.some(b =>
      b.bug.id === "boss-backlog-queen" || b.bug.id === "boss-end-of-life"
    )
  };
}

/* --------------------------------------------------------------------------
   03. Formatage & URLs
   -------------------------------------------------------------------------- */

function formatHp(value, { compact = false } = {}) {
  if (!Number.isFinite(value)) return "—";
  if (compact && value >= 1_000_000) {
    return `${compactFormatter.format(value)} PV`;
  }
  return `${integerFormatter.format(value)} PV`;
}

function formatCompactNote(value) {
  if (!Number.isFinite(value) || value < 1_000_000) return "";
  return `≈ ${compactFormatter.format(value)} PV`;
}

function getWaveDetailUrl(difficulty, wave) {
  const url = new URL("wiki/tower-defense/wave-detail/index.html", resolveSiteAsset("index.html"));
  url.searchParams.set("difficulty", difficulty);
  url.searchParams.set("wave", String(wave));
  return url.href;
}

function getWavesCatalogUrl(difficulty) {
  const url = new URL("wiki/tower-defense/waves/index.html", resolveSiteAsset("index.html"));
  if (difficulty && DIFFICULTY_LABELS[difficulty]) {
    url.searchParams.set("difficulty", difficulty);
  }
  return url.href;
}

function createIcon(name) {
  const span = document.createElement("span");
  span.className = `icon icon-${name}`;
  span.setAttribute("aria-hidden", "true");
  return span;
}

function parseDifficultyParam(raw) {
  return DIFFICULTY_LABELS[raw] ? raw : "easy";
}

function parseWaveParam(raw) {
  const num = Number.parseInt(raw, 10);
  if (!Number.isFinite(num)) return 1;
  return Math.min(TOTAL_WAVES, Math.max(1, num));
}

/* --------------------------------------------------------------------------
   04. PAGE 1 : Catalogue des 51 vagues (wiki/tower-defense/waves/index.html)
   -------------------------------------------------------------------------- */

function createWaveOverviewCard(snapshot) {
  const li = document.createElement("li");
  const card = document.createElement("a");
  card.className = "wave-overview-card";
  card.href = getWaveDetailUrl(snapshot.difficulty, snapshot.wave);
  card.dataset.hasBoss = String(snapshot.hasBoss);
  card.dataset.final = String(snapshot.isFinalWave);
  card.setAttribute(
    "aria-label",
    `Vague ${snapshot.wave} (${DIFFICULTY_LABELS[snapshot.difficulty]}) — ${integerFormatter.format(snapshot.totalBugCount)} bugs, ${formatHp(snapshot.totalWaveHp)}`
  );

  const top = document.createElement("div");
  top.className = "wave-card-top";
  const heading = document.createElement("h4");
  heading.className = "wave-card-number";
  heading.textContent = `Vague ${snapshot.wave}`;
  top.appendChild(heading);

  if (snapshot.isFinalWave) {
    const badge = document.createElement("span");
    badge.className = "wave-badge wave-badge--final";
    badge.textContent = "Boss final";
    top.appendChild(badge);
  } else if (snapshot.hasBoss) {
    const badge = document.createElement("span");
    badge.className = "wave-badge wave-badge--boss";
    badge.textContent = snapshot.bosses.length > 1 ? `${snapshot.bosses.length} Boss` : "Boss";
    top.appendChild(badge);
  }

  const sprites = document.createElement("div");
  sprites.className = "wave-card-sprites";
  const prioritized = [
    ...snapshot.entries.filter(e => e.isBoss),
    ...snapshot.entries.filter(e => !e.isBoss)
  ];
  const maxVisibleSprites = 5;
  prioritized.slice(0, maxVisibleSprites).forEach(entry => {
    const chip = document.createElement("span");
    chip.className = "wave-sprite-chip";
    chip.style.setProperty(
      "--chip-color",
      `var(--color-rarity-${getRarityKey(entry.bug["glint-color"])})`
    );
    chip.title = `${entry.bug.name} ×${integerFormatter.format(entry.count)}`;

    const img = document.createElement("img");
    img.src = resolveSiteAsset(entry.bug.gif);
    img.alt = "";
    img.loading = "lazy";
    chip.appendChild(img);
    sprites.appendChild(chip);
  });

  if (prioritized.length > maxVisibleSprites) {
    const more = document.createElement("span");
    more.className = "wave-sprite-more";
    more.textContent = `+${prioritized.length - maxVisibleSprites}`;
    more.title = `${prioritized.length - maxVisibleSprites} autre(s) type(s) de bug`;
    sprites.appendChild(more);
  }

  const metrics = document.createElement("dl");
  metrics.className = "wave-card-metrics";

  const bugsMetric = document.createElement("div");
  bugsMetric.className = "wave-card-metric";
  const bugsDt = document.createElement("dt");
  bugsDt.textContent = "Bugs";
  const bugsDd = document.createElement("dd");
  bugsDd.textContent = integerFormatter.format(snapshot.totalBugCount);
  if (snapshot.spamLarvaeMax > 0) {
    bugsDd.title = `${snapshot.incomingBugCount} entrants · ${snapshot.totalBugCount} compteur en jeu (+ max ${snapshot.spamLarvaeMax} larves Spam)`;
  } else if (snapshot.guaranteedSpawnsCount > 0) {
    bugsDd.title = `${snapshot.incomingBugCount} entrants + ${snapshot.guaranteedSpawnsCount} invoqués`;
  }
  bugsMetric.append(bugsDt, bugsDd);

  const hpMetric = document.createElement("div");
  hpMetric.className = "wave-card-metric wave-card-metric--hp";
  const hpDt = document.createElement("dt");
  hpDt.textContent = "PV totaux";
  const hpDd = document.createElement("dd");
  hpDd.textContent = formatHp(snapshot.totalWaveHp, { compact: true });
  hpDd.title = formatHp(snapshot.totalWaveHp);
  hpMetric.append(hpDt, hpDd);

  metrics.append(bugsMetric, hpMetric);

  const footer = document.createElement("div");
  footer.className = "wave-card-footer";
  const info = document.createElement("span");
  info.textContent = snapshot.hasBoss
    ? snapshot.bosses[0].bug.name
    : `${snapshot.distinctTypesCount} ${snapshot.distinctTypesCount > 1 ? "types" : "type"}`;

  const cta = document.createElement("span");
  cta.className = "wave-card-cta";
  cta.append(document.createTextNode("Détails"), createIcon("arrow-right"));

  footer.append(info, cta);
  card.append(top, sprites, metrics, footer);
  li.appendChild(card);
  return li;
}

async function initWavesCatalog() {
  const difficultySelect = document.querySelector("[data-waves-difficulty]");
  const zoneSelect = document.querySelector("[data-waves-zone]");
  const searchInput = document.querySelector("[data-waves-search]");
  const bossOnlyToggle = document.querySelector("[data-waves-boss-only]");
  const countLabel = document.querySelector("[data-waves-count-label]");
  const summaryWaves = document.querySelector("[data-summary-waves]");
  const summaryBugs = document.querySelector("[data-summary-bugs]");
  const summaryHp = document.querySelector("[data-summary-hp]");
  const summaryPeak = document.querySelector("[data-summary-peak]");
  const quickLinks = document.querySelector("[data-waves-quick-links]");
  const noticeEl = document.querySelector("[data-waves-notice]");
  const zonesContainer = document.querySelector("[data-waves-zones-container]");
  const emptyMessage = document.querySelector("[data-waves-empty]");

  if (!difficultySelect || !zoneSelect || !searchInput || !bossOnlyToggle || !zonesContainer) {
    throw new Error("La page du catalogue des vagues est incomplète.");
  }

  const resources = await loadAllWaveResources();

  resources.maps.forEach(map => {
    const option = document.createElement("option");
    option.value = map.id;
    option.textContent = `${map.name} (${map.from === map.to ? `V.${map.from}` : `V.${map.from}–${map.to}`})`;
    zoneSelect.appendChild(option);
  });

  const urlParams = new URLSearchParams(window.location.search);
  const initialDifficulty = parseDifficultyParam(urlParams.get("difficulty"));
  difficultySelect.value = initialDifficulty;
  difficultySelect.dispatchEvent(new Event("change"));

  const snapshotsCache = new Map();
  const getDifficultySnapshots = difficulty => {
    if (!snapshotsCache.has(difficulty)) {
      snapshotsCache.set(
        difficulty,
        Array.from({ length: TOTAL_WAVES }, (_, i) => buildWaveSnapshot(resources, difficulty, i + 1))
      );
    }
    return snapshotsCache.get(difficulty);
  };

  const renderQuickLinks = difficulty => {
    if (!quickLinks) return;
    const keyWaves = [
      { wave: 1, label: "Vague 1" },
      { wave: 10, label: "Boss V.10" },
      { wave: 20, label: "Boss V.20" },
      { wave: 30, label: "Boss V.30" },
      { wave: 40, label: "Boss V.40" },
      { wave: 50, label: "Boss V.50" },
      { wave: 51, label: "Boss final V.51" }
    ];
    quickLinks.replaceChildren(
      ...keyWaves.map(({ wave, label }) => {
        const link = document.createElement("a");
        link.className = "waves-mini-btn";
        link.href = getWaveDetailUrl(difficulty, wave);
        link.textContent = label;
        return link;
      })
    );
  };

  const render = () => {
    const difficulty = parseDifficultyParam(difficultySelect.value);
    const selectedZone = zoneSelect.value;
    const query = normalizeKey(searchInput.value);
    const bossOnly = bossOnlyToggle.checked;

    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set("difficulty", difficulty);
    window.history.replaceState(null, "", nextUrl);

    renderQuickLinks(difficulty);

    const allSnapshots = getDifficultySnapshots(difficulty);
    const filtered = allSnapshots.filter(snapshot => {
      if (selectedZone !== "all" && snapshot.map.id !== selectedZone) return false;
      if (bossOnly && !snapshot.hasBoss) return false;
      if (!query) return true;

      const haystack = normalizeKey(
        `vague ${snapshot.wave} ${snapshot.map.name} ${
          snapshot.entries.map(e => `${e.bug.name} ${e.bug.type}`).join(" ")
        } ${
          snapshot.spawnEntries.map(e => e.bug.name).join(" ")
        }`
      );
      return haystack.includes(query);
    });

    countLabel.textContent = `${filtered.length} / ${TOTAL_WAVES} vagues · ${DIFFICULTY_LABELS[difficulty]}`;
    summaryWaves.textContent = `${filtered.length} / ${TOTAL_WAVES}`;

    const totalBugs = filtered.reduce((sum, s) => sum + s.totalBugCount, 0);
    const totalIncoming = filtered.reduce((sum, s) => sum + s.incomingBugCount, 0);
    summaryBugs.replaceChildren(document.createTextNode(integerFormatter.format(totalBugs)));
    if (totalBugs !== totalIncoming) {
      const small = document.createElement("small");
      small.textContent = `dont ${integerFormatter.format(totalIncoming)} entrants`;
      summaryBugs.appendChild(small);
    }

    const totalFilteredHp = filtered.reduce((sum, s) => sum + s.totalWaveHp, 0);
    summaryHp.replaceChildren(document.createTextNode(formatHp(totalFilteredHp, { compact: true })));
    summaryHp.title = formatHp(totalFilteredHp);
    if (totalFilteredHp >= 1_000_000) {
      const exactSmall = document.createElement("small");
      exactSmall.textContent = formatHp(totalFilteredHp);
      summaryHp.appendChild(exactSmall);
    }

    const peakWave = filtered.reduce(
      (best, current) => (!best || current.totalWaveHp > best.totalWaveHp ? current : best),
      null
    );
    summaryPeak.replaceChildren();
    if (peakWave) {
      const link = document.createElement("a");
      link.className = "waves-summary-link";
      link.href = getWaveDetailUrl(difficulty, peakWave.wave);
      link.append(document.createTextNode(`Vague ${peakWave.wave}`), createIcon("arrow-up-right"));
      const sub = document.createElement("small");
      sub.textContent = formatHp(peakWave.totalWaveHp, { compact: true });
      summaryPeak.append(link, sub);
    } else {
      summaryPeak.textContent = "—";
    }

    if (noticeEl) {
      noticeEl.textContent =
        "Les totaux comptabilisent les bugs entrants, les Fragments de Fork et les Classiques lâchés par Legacy Code. Les Larves de Spam (Difficile/Hardcore), de la Reine du Backlog et les invocations d’End of Life varient selon la durée du combat.";
      noticeEl.hidden = false;
    }

    const fragments = [];
    resources.maps.forEach(map => {
      const zoneWaves = filtered.filter(s => s.map.id === map.id);
      if (zoneWaves.length === 0) return;

      const section = document.createElement("section");
      section.className = "wave-zone-group";
      section.setAttribute("aria-label", `Zone ${map.name}`);

      const header = document.createElement("header");
      header.className = "wave-zone-header";

      const bg = document.createElement("img");
      bg.className = "wave-zone-header-bg";
      bg.src = resolveSiteAsset(map.src);
      bg.alt = "";
      bg.loading = "lazy";

      const headContent = document.createElement("div");
      headContent.className = "wave-zone-header-content";
      const eyebrow = document.createElement("p");
      eyebrow.className = "wave-zone-eyebrow";
      eyebrow.textContent =
        map.from === map.to ? `Vague ${map.from}` : `Vagues ${map.from} à ${map.to}`;
      const title = document.createElement("h3");
      title.textContent = map.name;
      headContent.append(eyebrow, title);

      const meta = document.createElement("div");
      meta.className = "wave-zone-header-meta";
      const zoneWavePill = document.createElement("span");
      zoneWavePill.className = "wave-zone-pill";
      zoneWavePill.textContent = `${zoneWaves.length} ${zoneWaves.length > 1 ? "vagues" : "vague"}`;
      meta.appendChild(zoneWavePill);

      const zoneHp = zoneWaves.reduce((sum, s) => sum + s.totalWaveHp, 0);
      const zoneHpPill = document.createElement("span");
      zoneHpPill.className = "wave-zone-pill";
      zoneHpPill.textContent = formatHp(zoneHp, { compact: true });
      zoneHpPill.title = `PV cumulés de la zone : ${formatHp(zoneHp)}`;
      meta.appendChild(zoneHpPill);

      header.append(bg, headContent, meta);

      const list = document.createElement("ol");
      list.className = "wave-list-grid";
      list.append(...zoneWaves.map(createWaveOverviewCard));

      section.append(header, list);
      fragments.push(section);
    });

    zonesContainer.replaceChildren(...fragments);
    if (emptyMessage) emptyMessage.hidden = fragments.length > 0;
  };

  difficultySelect.addEventListener("change", render);
  zoneSelect.addEventListener("change", render);
  searchInput.addEventListener("input", render);
  bossOnlyToggle.addEventListener("change", render);
  render();
}

/* --------------------------------------------------------------------------
   05. PAGE 2 : Fiche détaillée d'une vague (wiki/tower-defense/wave-detail/)
   -------------------------------------------------------------------------- */

function createWaveBugDetailCard(entry) {
  const li = document.createElement("li");
  const card = document.createElement("a");
  card.className = "wave-bug-card";
  card.href = getBugPageUrl(entry.bug.id).href;
  card.style.setProperty(
    "--bug-glint-color",
    `var(--color-rarity-${getRarityKey(entry.bug["glint-color"])})`
  );
  card.setAttribute(
    "aria-label",
    `Ouvrir la fiche de ${entry.bug.name} — ${formatHp(entry.unitHp)} par bug`
  );

  const header = document.createElement("div");
  header.className = "wave-bug-card-header";

  const stage = document.createElement("div");
  stage.className = "wave-bug-stage";
  const img = document.createElement("img");
  img.src = resolveSiteAsset(entry.bug.gif);
  img.alt = `Illustration du bug ${entry.bug.name}`;
  img.loading = "lazy";
  const fallback = document.createElement("span");
  fallback.className = "bug-image-fallback";
  fallback.textContent = "Image indisponible";
  fallback.hidden = true;
  img.addEventListener(
    "error",
    () => {
      img.hidden = true;
      fallback.hidden = false;
    },
    { once: true }
  );
  stage.append(img, fallback);

  const identity = document.createElement("div");
  identity.className = "wave-bug-identity";

  const identityTop = document.createElement("div");
  identityTop.className = "wave-bug-identity-top";

  const typeTag = document.createElement("span");
  typeTag.className = "wave-bug-type-tag";
  typeTag.textContent = entry.isFinal
    ? "Boss Final"
    : entry.isBoss
      ? "Boss"
      : entry.bug["glint-color"];

  const qtyBadge = document.createElement("span");
  qtyBadge.className = entry.isMaxEstimate
    ? "wave-bug-qty wave-bug-qty--unknown"
    : "wave-bug-qty";
  qtyBadge.textContent = entry.isMaxEstimate
    ? `Max ×${integerFormatter.format(entry.count)}`
    : `×${integerFormatter.format(entry.count)}`;

  identityTop.append(typeTag, qtyBadge);

  const name = document.createElement("h3");
  name.textContent = entry.bug.name;

  const submeta = document.createElement("p");
  submeta.className = "wave-bug-submeta";
  submeta.textContent = entry.spawnNote
    ? `${entry.spawnNote} · Ratio ${entry.ratio.fraction}`
    : `${entry.bug.type} · Ratio PV ${entry.ratio.fraction}`;

  identity.append(identityTop, name, submeta);
  header.append(stage, identity);

  const body = document.createElement("div");
  body.className = "wave-bug-card-body";

  const stats = document.createElement("dl");
  stats.className = "wave-bug-stats";

  const unitStat = document.createElement("div");
  unitStat.className = "wave-bug-stat";
  const unitDt = document.createElement("dt");
  unitDt.textContent = "PV / bug";
  const unitDd = document.createElement("dd");
  unitDd.textContent = formatHp(entry.unitHp);
  const unitCompact = formatCompactNote(entry.unitHp);
  if (unitCompact) {
    const small = document.createElement("small");
    small.textContent = unitCompact;
    unitDd.appendChild(small);
  }
  unitStat.append(unitDt, unitDd);

  const totalStat = document.createElement("div");
  totalStat.className = "wave-bug-stat wave-bug-stat--total";
  const totalDt = document.createElement("dt");
  totalDt.textContent = entry.isMaxEstimate
    ? `PV max (×${integerFormatter.format(entry.count)})`
    : `PV totaux (×${integerFormatter.format(entry.count)})`;
  const totalDd = document.createElement("dd");
  totalDd.textContent = formatHp(entry.totalHp);
  const totalCompact = formatCompactNote(entry.totalHp);
  if (totalCompact) {
    const small = document.createElement("small");
    small.textContent = totalCompact;
    totalDd.appendChild(small);
  }
  totalStat.append(totalDt, totalDd);

  stats.append(unitStat, totalStat);
  body.appendChild(stats);

  if (!entry.isMaxEstimate) {
    const shareWrap = document.createElement("div");
    shareWrap.className = "wave-bug-share";
    const shareRow = document.createElement("div");
    shareRow.className = "wave-bug-share-row";
    const shareLabel = document.createElement("span");
    shareLabel.textContent = "Part des PV de la vague";
    const shareValue = document.createElement("strong");
    shareValue.textContent = `${percentFormatter.format(entry.hpShare)} %`;
    shareRow.append(shareLabel, shareValue);

    const track = document.createElement("div");
    track.className = "wave-bug-share-track";
    const fill = document.createElement("div");
    fill.className = "wave-bug-share-fill";
    fill.style.width = `${Math.min(100, Math.max(0, entry.hpShare)).toFixed(2)}%`;
    track.appendChild(fill);

    shareWrap.append(shareRow, track);
    body.appendChild(shareWrap);
  }

  const foot = document.createElement("div");
  foot.className = "wave-bug-card-foot";
  const dropHint = document.createElement("span");
  dropHint.textContent = `Drop : ${entry.bug.drop.replace(/-/g, " ")}`;
  const linkHint = document.createElement("span");
  linkHint.className = "wave-bug-card-link";
  linkHint.append(document.createTextNode("Fiche bug"), createIcon("arrow-up-right"));
  foot.append(dropHint, linkHint);
  body.appendChild(foot);

  card.append(header, body);
  li.appendChild(card);
  return li;
}

async function initWaveDetail() {
  const backLink = document.querySelector("[data-wave-back-link]");
  const pagerAll = document.querySelector("[data-pager-all]");
  const difficultySelect = document.querySelector("[data-detail-difficulty]");
  const prevBtn = document.querySelector("[data-detail-prev]");
  const nextBtn = document.querySelector("[data-detail-next]");
  const waveInput = document.querySelector("[data-detail-wave-input]");
  const waveGrid = document.querySelector("[data-detail-wave-grid]");
  const hero = document.querySelector("[data-detail-hero]");
  const mapImage = document.querySelector("[data-detail-map-image]");
  const zoneEyebrow = document.querySelector("[data-detail-zone-eyebrow]");
  const titleEl = document.querySelector("[data-detail-title]");
  const subtitleEl = document.querySelector("[data-detail-subtitle]");
  const badgesEl = document.querySelector("[data-detail-badges]");
  const totalBugsEl = document.querySelector("[data-detail-total-bugs]");
  const totalHpEl = document.querySelector("[data-detail-total-hp]");
  const baseHpEl = document.querySelector("[data-detail-base-hp]");
  const topThreatEl = document.querySelector("[data-detail-top-threat]");
  const noticeEl = document.querySelector("[data-detail-notice]");
  const sortSelect = document.querySelector("[data-detail-sort]");
  const statusEl = document.querySelector("[data-detail-status]");
  const bugListEl = document.querySelector("[data-detail-bug-list]");
  const emptyEl = document.querySelector("[data-detail-empty]");
  const spawnsSection = document.querySelector("[data-detail-spawns-section]");
  const spawnsListEl = document.querySelector("[data-detail-spawns-list]");
  const compareWaveLabel = document.querySelector("[data-compare-wave-label]");
  const compareBody = document.querySelector("[data-detail-compare-body]");
  const pagerPrev = document.querySelector("[data-pager-prev]");
  const pagerPrevLabel = document.querySelector("[data-pager-prev-label]");
  const pagerNext = document.querySelector("[data-pager-next]");
  const pagerNextLabel = document.querySelector("[data-pager-next-label]");

  if (!difficultySelect || !waveInput || !waveGrid || !hero || !mapImage || !titleEl || !bugListEl) {
    throw new Error("La page de détail de vague est incomplète.");
  }

  const resources = await loadAllWaveResources();

  const waveButtons = Array.from({ length: TOTAL_WAVES }, (_, index) => {
    const w = index + 1;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "wave-number-option";
    button.value = String(w);
    button.textContent = String(w);
    button.setAttribute("aria-label", `Vague ${w}`);
    button.setAttribute("aria-pressed", "false");
    return button;
  });
  waveGrid.replaceChildren(...waveButtons);

  const waveField = waveInput.closest(".wave-number-field");
  const openWaveGrid = () => {
    waveGrid.hidden = false;
    waveInput.setAttribute("aria-expanded", "true");
  };
  const closeWaveGrid = () => {
    waveGrid.hidden = true;
    waveInput.setAttribute("aria-expanded", "false");
  };

  let mapTransitionTimer;
  let mapTransitionId = 0;
  const setMapImage = src => {
    const id = ++mapTransitionId;
    window.clearTimeout(mapTransitionTimer);
    if (mapImage.src === src) {
      mapImage.classList.remove("is-changing");
      return;
    }
    mapImage.classList.add("is-changing");
    mapTransitionTimer = window.setTimeout(() => {
      if (id !== mapTransitionId) return;
      mapImage.onload = () => {
        if (id === mapTransitionId) mapImage.classList.remove("is-changing");
      };
      mapImage.onerror = () => {
        if (id === mapTransitionId) mapImage.classList.remove("is-changing");
      };
      mapImage.src = src;
    }, 140);
  };

  const params = new URLSearchParams(window.location.search);
  let currentDifficulty = parseDifficultyParam(params.get("difficulty"));
  let currentWave = parseWaveParam(params.get("wave"));

  difficultySelect.value = currentDifficulty;
  difficultySelect.dispatchEvent(new Event("change"));
  waveInput.value = String(currentWave);

  const sortEntries = (entries, sortValue) => {
    const [field, direction] = sortValue.split("-");
    const mul = direction === "desc" ? -1 : 1;
    return [...entries].sort((a, b) => {
      let cmp = 0;
      if (field === "totalHp") cmp = a.totalHp - b.totalHp;
      else if (field === "unitHp") cmp = a.unitHp - b.unitHp;
      else if (field === "count") cmp = a.count - b.count;
      else cmp = nameCollator.compare(a.bug.name, b.bug.name);
      return cmp === 0 ? nameCollator.compare(a.bug.name, b.bug.name) : cmp * mul;
    });
  };

  const render = () => {
    currentDifficulty = parseDifficultyParam(difficultySelect.value);
    currentWave = parseWaveParam(waveInput.value);
    waveInput.value = String(currentWave);

    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set("difficulty", currentDifficulty);
    nextUrl.searchParams.set("wave", String(currentWave));
    window.history.replaceState(null, "", nextUrl);

    const catalogHref = getWavesCatalogUrl(currentDifficulty);
    if (backLink) backLink.href = catalogHref;
    if (pagerAll) pagerAll.href = catalogHref;

    const hasPrev = currentWave > 1;
    const hasNext = currentWave < TOTAL_WAVES;
    if (prevBtn) prevBtn.disabled = !hasPrev;
    if (nextBtn) nextBtn.disabled = !hasNext;

    if (pagerPrev && pagerPrevLabel) {
      pagerPrev.setAttribute("aria-disabled", String(!hasPrev));
      pagerPrev.href = hasPrev ? getWaveDetailUrl(currentDifficulty, currentWave - 1) : "#";
      pagerPrevLabel.textContent = hasPrev ? `Vague ${currentWave - 1}` : "Première vague";
    }
    if (pagerNext && pagerNextLabel) {
      pagerNext.setAttribute("aria-disabled", String(!hasNext));
      pagerNext.href = hasNext ? getWaveDetailUrl(currentDifficulty, currentWave + 1) : "#";
      pagerNextLabel.textContent = hasNext ? `Vague ${currentWave + 1}` : "Dernière vague";
    }

    waveButtons.forEach(button => {
      button.setAttribute("aria-pressed", String(Number(button.value) === currentWave));
    });

    const snapshot = buildWaveSnapshot(resources, currentDifficulty, currentWave);

    document.title = `Vague ${currentWave} (${DIFFICULTY_LABELS[currentDifficulty]}) — Codawar Wiki`;
    hero.dataset.hasBoss = String(snapshot.hasBoss);
    hero.dataset.final = String(snapshot.isFinalWave);

    setMapImage(resolveSiteAsset(snapshot.map.src));
    zoneEyebrow.textContent = `${snapshot.map.name} · ${
      snapshot.map.from === snapshot.map.to
        ? `Vague ${snapshot.map.from}`
        : `Vagues ${snapshot.map.from} à ${snapshot.map.to}`
    }`;
    titleEl.textContent = `Vague ${currentWave} · ${DIFFICULTY_LABELS[currentDifficulty]}`;
    subtitleEl.textContent = `${integerFormatter.format(snapshot.incomingBugCount)} bugs entrants (${integerFormatter.format(snapshot.totalBugCount)} au compteur en jeu) pour un total de ${formatHp(snapshot.totalWaveHp)}.`;

    badgesEl.replaceChildren();
    if (snapshot.isFinalWave) {
      const badge = document.createElement("span");
      badge.className = "wave-badge wave-badge--final";
      badge.textContent = "Vague finale";
      badgesEl.appendChild(badge);
    } else if (snapshot.hasBoss) {
      const badge = document.createElement("span");
      badge.className = "wave-badge wave-badge--boss";
      badge.textContent = `Boss : ${snapshot.bosses.map(b => b.bug.name).join(", ")}`;
      badgesEl.appendChild(badge);
    }

    totalBugsEl.replaceChildren(document.createTextNode(integerFormatter.format(snapshot.totalBugCount)));
    const bugDetails = [];
    if (snapshot.guaranteedSpawnsCount > 0) {
      bugDetails.push(`${integerFormatter.format(snapshot.incomingBugCount)} entrants + ${integerFormatter.format(snapshot.guaranteedSpawnsCount)} invoqués`);
    } else {
      bugDetails.push(`${snapshot.distinctTypesCount} ${snapshot.distinctTypesCount > 1 ? "types distincts" : "type distinct"}`);
    }
    if (snapshot.spamLarvaeMax > 0) {
      bugDetails.push(`+ max ${integerFormatter.format(snapshot.spamLarvaeMax)} larves`);
    }
    const bugSub = document.createElement("small");
    bugSub.textContent = bugDetails.join(" · ");
    totalBugsEl.appendChild(bugSub);

    totalHpEl.replaceChildren(document.createTextNode(formatHp(snapshot.totalWaveHp)));
    const hpNotes = [];
    const totalCompact = formatCompactNote(snapshot.totalWaveHp);
    if (totalCompact) hpNotes.push(totalCompact);
    if (snapshot.maxOptionalSpawnsHp > 0) {
      hpNotes.push(`+ max ${formatHp(snapshot.maxOptionalSpawnsHp, { compact: true })} (larves)`);
    }
    if (hpNotes.length > 0) {
      const sub = document.createElement("small");
      sub.textContent = hpNotes.join(" · ");
      totalHpEl.appendChild(sub);
    }

    baseHpEl.replaceChildren(document.createTextNode(formatHp(snapshot.baseHealth)));
    const baseCompact = formatCompactNote(snapshot.baseHealth);
    if (baseCompact) {
      const sub = document.createElement("small");
      sub.textContent = baseCompact;
      baseHpEl.appendChild(sub);
    }

    topThreatEl.replaceChildren();
    if (snapshot.topThreat) {
      const threatLink = document.createElement("a");
      threatLink.className = "waves-summary-link";
      threatLink.href = getBugPageUrl(snapshot.topThreat.bug.id).href;
      threatLink.append(
        document.createTextNode(snapshot.topThreat.bug.name),
        createIcon("arrow-up-right")
      );
      const sub = document.createElement("small");
      sub.textContent = `${percentFormatter.format(snapshot.topThreat.hpShare)} % des PV de la vague`;
      topThreatEl.append(threatLink, sub);
    } else {
      topThreatEl.textContent = "—";
    }

    if (noticeEl) {
      const notes = [];
      if (snapshot.hasBoss) {
        notes.push("L’escorte des boss (5 Classiques par boss) est déjà incluse dans le nombre de Classiques.");
      }
      if (snapshot.hasExclusions) {
        notes.push("Les Larves de la Reine du Backlog et les invocations d’End of Life ne sont pas comptabilisées car elles dépendent du temps qu’ils restent en vie.");
      }
      if (notes.length > 0) {
        noticeEl.textContent = notes.join(" ");
        noticeEl.hidden = false;
      } else {
        noticeEl.hidden = true;
      }
    }

    const sorted = sortEntries(snapshot.entries, sortSelect ? sortSelect.value : "totalHp-desc");
    bugListEl.replaceChildren(...sorted.map(createWaveBugDetailCard));
    if (statusEl) statusEl.hidden = true;
    if (emptyEl) emptyEl.hidden = sorted.length > 0;

    if (spawnsSection && spawnsListEl) {
      if (snapshot.spawnEntries.length > 0) {
        spawnsListEl.replaceChildren(...snapshot.spawnEntries.map(createWaveBugDetailCard));
        spawnsSection.hidden = false;
      } else {
        spawnsListEl.replaceChildren();
        spawnsSection.hidden = true;
      }
    }

    if (compareWaveLabel) {
      compareWaveLabel.textContent = `Vague ${currentWave} · ${snapshot.map.name}`;
    }
    if (compareBody) {
      const rows = DIFFICULTY_ORDER.map(diff => {
        const diffSnap =
          diff === currentDifficulty ? snapshot : buildWaveSnapshot(resources, diff, currentWave);

        const tr = document.createElement("tr");
        tr.dataset.active = String(diff === currentDifficulty);

        const tdDiff = document.createElement("td");
        const strongDiff = document.createElement("strong");
        strongDiff.textContent = DIFFICULTY_LABELS[diff];
        tdDiff.appendChild(strongDiff);

        const tdBase = document.createElement("td");
        tdBase.textContent = formatHp(diffSnap.baseHealth);

        const tdBugs = document.createElement("td");
        tdBugs.textContent =
          diffSnap.spamLarvaeMax > 0
            ? `${integerFormatter.format(diffSnap.totalBugCount)} (+${diffSnap.spamLarvaeMax} max)`
            : `${integerFormatter.format(diffSnap.totalBugCount)} bugs`;

        const tdTotal = document.createElement("td");
        const strongTotal = document.createElement("strong");
        strongTotal.textContent = formatHp(diffSnap.totalWaveHp);
        tdTotal.appendChild(strongTotal);

        const tdAction = document.createElement("td");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "wave-compare-switch";
        if (diff === currentDifficulty) {
          btn.setAttribute("aria-current", "true");
          btn.textContent = "Actuelle";
        } else {
          btn.textContent = "Afficher";
          btn.addEventListener("click", () => {
            difficultySelect.value = diff;
            difficultySelect.dispatchEvent(new Event("change"));
          });
        }
        tdAction.appendChild(btn);

        tr.append(tdDiff, tdBase, tdBugs, tdTotal, tdAction);
        return tr;
      });
      compareBody.replaceChildren(...rows);
    }
  };

  difficultySelect.addEventListener("change", render);
  if (sortSelect) sortSelect.addEventListener("change", render);

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      if (currentWave > 1) {
        waveInput.value = String(currentWave - 1);
        closeWaveGrid();
        render();
      }
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      if (currentWave < TOTAL_WAVES) {
        waveInput.value = String(currentWave + 1);
        closeWaveGrid();
        render();
      }
    });
  }

  waveInput.addEventListener("click", openWaveGrid);
  waveInput.addEventListener("focus", openWaveGrid);
  waveInput.addEventListener("change", () => {
    closeWaveGrid();
    render();
  });
  waveInput.addEventListener("keydown", event => {
    if (event.key === "Escape") closeWaveGrid();
  });

  waveButtons.forEach(button => {
    button.addEventListener("click", () => {
      waveInput.value = button.value;
      closeWaveGrid();
      render();
    });
  });

  document.addEventListener("click", event => {
    if (!waveField?.contains(event.target)) {
      closeWaveGrid();
    }
  });

  render();
}

/* --------------------------------------------------------------------------
   06. Point d'entrée automatique selon la page chargée
   -------------------------------------------------------------------------- */

async function bootstrap() {
  if (document.querySelector("[data-waves-catalog]")) {
    await initWavesCatalog();
    return;
  }
  if (document.querySelector("[data-wave-detail]")) {
    await initWaveDetail();
  }
}

bootstrap().catch(error => {
  console.error(error);
  const status =
    document.querySelector("[data-waves-status]") ||
    document.querySelector("[data-detail-status]");
  if (status) {
    status.textContent = "Impossible de charger les données des vagues.";
    status.hidden = false;
  }
});