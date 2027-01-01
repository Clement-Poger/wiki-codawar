import { loadPlayerData, computeTowerStats } from "../shared/player-data.js";
import { loadGameData } from "../shared/game-data.js";
import {
  loadTowersData,
  getRarityKey,
  resolveSiteAsset,
} from "../shared/site.js";
import {
  loadAugmentCatalog,
  resolveAugments,
  getAugmentEffects,
  getSlotCount,
} from "../shared/augments.js";
import { optimizeBoard, samplePath } from "./board-optimizer.js";

// Géométrie logique du jeu (data/maps.json) : grille 24 × 12, chemin et emplacements.
const MAPS = Object.values(await loadGameData("data/maps.json")).map(
  ({ name, from, to, board_image, path, slots }) => ({
    name: `${name} (${from === to ? from : `${from}-${to}`})`,
    image: resolveSiteAsset(board_image),
    points: path,
    samples: samplePath(path),
    // Le centre d'un emplacement 2 × 2 est à (colonne + 1, ligne + 1).
    slots: slots.map(([column, row]) => [column + 1, row + 1]),
  }),
);
const MAX_TOWERS = Math.max(...MAPS.map((map) => map.slots.length));

// Projection isométrique 2:1 des images 1920 × 960 (commune aux 6 cartes).
const VIEW_W = 1920;
const VIEW_H = 960;
const ISO = { ox: 660, oy: 72, sx: 50, sy: 25 };
// Taille et ancrage vertical du GIF sur le socle (anchorY = 0.72 pose la base sur le "+").
const SPRITE = { w: 132, h: 132, anchorY: 0.72 };

const toIso = (gx, gy) => [
  ISO.ox + (gx - gy) * ISO.sx,
  ISO.oy + (gx + gy) * ISO.sy,
];
const padPoints = (gx, gy) =>
  [
    toIso(gx - 1, gy - 1),
    toIso(gx + 1, gy - 1),
    toIso(gx + 1, gy + 1),
    toIso(gx - 1, gy + 1),
  ]
    .map((p) => p.join(","))
    .join(" ");

const $ = (id) => document.getElementById(id);

const STORAGE_KEY = "codawar-wiki:board-settings:v1";
const BLOCKED = "blocked";
const AUTO = "auto";

const clampMax = (value) =>
  Math.min(MAX_TOWERS, Math.max(1, Math.round(Number(value)) || MAX_TOWERS));

/** Réglages enregistrés ; une valeur absente ou invalide reprend sa valeur par défaut. */
function loadSettings() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {}
  const { map, max, bonus, stack, excluded, slots } = saved || {};
  return {
    map: MAPS[map] ? Number(map) : 0,
    max: clampMax(max),
    bonus: bonus !== false,
    stack: stack === true,
    excluded: Array.isArray(excluded) ? excluded : [],
    // Par carte : { emplacement: "blocked" ou uid de la tour imposée }.
    slots: slots && typeof slots === "object" ? slots : {},
  };
}

const settings = loadSettings();
const data = loadPlayerData();

// Sans catalogue (chargement impossible), le board se calcule sans augments.
const orEmpty = (error) => {
  console.error(error);
  return new Map();
};
const [catalog, towersById] = await Promise.all([
  loadAugmentCatalog().catch(orEmpty),
  loadTowersData().then(
    (list) => new Map(list.map((tower) => [tower.id, tower])),
    orEmpty,
  ),
]);

const nameOf = (t) => towersById.get(t.towerId)?.name || t.towerId;
const describe = (t) => `${nameOf(t)} (niv. ${t.level}, ${t.stars}★)`;
const gifOf = (t) => resolveSiteAsset(towersById.get(t.towerId)?.gif || "");
const previewOf = (t) =>
  gifOf(t).replace("/gif_gallery/", "/previews/").replace(/\.gif$/, ".png");

// Les résonances viennent de toutes les tours posées, le reste de la tour elle-même.
const statsOf = (t, resonances = []) =>
  computeTowerStats(
    t.towerId,
    t.level,
    t.stars,
    settings.bonus ? data.bonuses : null,
    getAugmentEffects([
      ...t.resolved.filter((augment) => augment.kind !== "resonance"),
      ...resonances,
    ]),
  );

const inventory = data.inventory
  .map((t) => ({
    ...t,
    resolved: resolveAugments(
      t.augments,
      catalog,
      getSlotCount(getRarityKey(towersById.get(t.towerId)?.rarity)),
    ),
  }))
  .filter((t) => statsOf(t));

/** Enregistre les réglages puis recalcule le board. */
function update() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {}
  render();
}

const svg = (tag, attrs, text) => {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text !== undefined && text !== null) el.textContent = text;
  return el;
};

function setSlot(s, value) {
  const slots = (settings.slots[settings.map] ??= {});
  if (value === AUTO) delete slots[s];
  else {
    // Une tour ne peut être imposée qu'à un seul emplacement.
    if (value !== BLOCKED)
      for (const k in slots) if (slots[k] === value) delete slots[k];
    slots[s] = value;
  }
  update();
}

function renderTowers() {
  $("empty").hidden = inventory.length > 0;
  $("towers").replaceChildren(
    ...inventory.map((t) => {
      const label = document.createElement("label");
      label.className = "board-tower";
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = !settings.excluded.includes(t.uid);
      box.addEventListener("change", () => {
        settings.excluded = settings.excluded.filter((id) => id !== t.uid);
        if (!box.checked) settings.excluded.push(t.uid);
        update();
      });
      const img = document.createElement("img");
      img.src = previewOf(t);
      img.alt = "";
      const text = document.createElement("span");
      text.textContent = `${nameOf(t)} · niv. ${t.level} · ${t.stars}★${t.note ? ` · ${t.note}` : ""}`;
      label.append(box, img, text);
      return label;
    }),
  );
}

function buildMapBackground(map) {
  const isoPath = map.points.map(([x, y]) => toIso(x, y).join(",")).join(" ");

  const fallback = svg("g", { class: "map-fallback" });
  fallback.append(
    svg("rect", { width: VIEW_W, height: VIEW_H, class: "fallback-bg" }),
    svg("polygon", {
      points: [toIso(0, 0), toIso(24, 0), toIso(24, 12), toIso(0, 12)]
        .map((p) => p.join(","))
        .join(" "),
      class: "fallback-floor",
    }),
    svg("polyline", { points: isoPath, class: "path-edge" }),
    svg("polyline", { points: isoPath, class: "path" }),
    svg("polyline", { points: isoPath, class: "path-stones" }),
  );

  const bg = svg("image", {
    href: map.image,
    x: 0,
    y: 0,
    width: VIEW_W,
    height: VIEW_H,
    preserveAspectRatio: "xMidYMid slice",
    class: "map-bg",
  });
  bg.addEventListener("load", () => {
    fallback.setAttribute("visibility", "hidden");
  });
  bg.addEventListener("error", () => {
    bg.remove();
    fallback.removeAttribute("visibility");
  });

  return [fallback, bg];
}

/** Répartit les emplacements de la carte : tours imposées et places libres. */
function readChoices(map, towers) {
  const choices = settings.slots[settings.map] || {};
  const pins = {};
  map.slots.forEach((_, s) => {
    const i = towers.findIndex((t) => t.uid === choices[s]);
    if (i >= 0 && Object.keys(pins).length < settings.max) pins[s] = i;
  });
  const isBlocked = (s) => choices[s] === BLOCKED;
  const free = [...map.slots.keys()].filter((s) => !isBlocked(s) && !(s in pins));
  return { pins, free, isBlocked };
}

function createRange([px, py], range) {
  // Portée illimitée : un cercle plus grand que la carte.
  const r = range ?? 30;
  return svg("ellipse", {
    class: "range",
    cx: px,
    cy: py,
    rx: r * ISO.sx * Math.SQRT2,
    ry: r * ISO.sy * Math.SQRT2,
  });
}

function createSprite([px, py], tower) {
  const image = svg("image", {
    class: "slot-sprite",
    href: gifOf(tower),
    x: px - SPRITE.w / 2,
    y: py - SPRITE.h * SPRITE.anchorY,
    width: SPRITE.w,
    height: SPRITE.h,
    preserveAspectRatio: "xMidYMax meet",
  });
  image.addEventListener(
    "error",
    () => image.setAttribute("href", previewOf(tower)),
    { once: true },
  );
  return image;
}

/** Emplacement cliquable du plateau. */
function createSlot({ s, center, tower, blocked, pinned, rangeEl }) {
  const [px, py] = toIso(...center);
  const content = blocked
    ? "Bloqué (cliquer pour débloquer)"
    : tower
      ? describe(tower)
      : "Vide";
  const tooltip = `Slot #${s + 1} : ${content}`;
  const g = svg("g", {
    class: `slot${blocked ? " blocked" : ""}${pinned ? " pinned" : ""}`,
    tabindex: 0,
    role: "button",
    "aria-label": tooltip,
    "data-slot": s,
  });
  // Losange cliquable aligné sur le socle 2 × 2 de la carte isométrique.
  g.append(
    svg("title", {}, tooltip),
    svg("polygon", { class: "slot-hit", points: padPoints(...center) }),
  );
  if (blocked)
    g.append(
      svg("path", {
        class: "slot-blocked-mark",
        d: `M${px - 28} ${py - 16} L${px + 28} ${py + 16} M${px + 28} ${py - 16} L${px - 28} ${py + 16}`,
      }),
    );
  else if (tower) g.append(createSprite([px, py], tower));

  if (rangeEl) {
    const setActive = (active) => () =>
      rangeEl.classList.toggle("active", active);
    g.addEventListener("pointerenter", setActive(true));
    g.addEventListener("pointerleave", setActive(false));
    g.addEventListener("focus", setActive(true));
    g.addEventListener("blur", setActive(false));
  }

  const toggle = () => {
    setSlot(s, blocked ? AUTO : BLOCKED);
    $("board").querySelector(`[data-slot="${s}"]`)?.focus();
  };
  g.addEventListener("click", toggle);
  g.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    toggle();
  });
  return g;
}

/** Ligne du tableau : choix de l'emplacement et détail de la tour posée. */
function createRow({ s, tower, towers, blocked, pinned, cover, share }) {
  const select = document.createElement("select");
  select.setAttribute("aria-label", `Choix du slot ${s + 1}`);
  select.add(
    new Option(
      blocked || pinned ? "Auto" : `Auto : ${tower ? nameOf(tower) : "Vide"}`,
      AUTO,
    ),
  );
  select.add(new Option("Bloqué", BLOCKED));
  for (const t of towers)
    select.add(new Option(`Imposer ${describe(t)}`, t.uid));
  select.value = blocked ? BLOCKED : pinned ? tower.uid : AUTO;
  select.addEventListener("change", () => {
    setSlot(s, select.value);
    $("rows").rows[s]?.querySelector("select").focus();
  });

  const row = document.createElement("tr");
  row.insertCell().textContent = s + 1;
  row.insertCell().append(select);
  const augments = tower?.resolved
    .map((augment) => `${augment.spec.name} ${augment.level}`)
    .join(", ");
  for (const value of [
    tower?.level ?? "—",
    tower?.stars ?? "—",
    augments || "—",
    cover,
    share,
  ])
    row.insertCell().textContent = value;
  return row;
}

const percent = (value) =>
  `${(value * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;

function render() {
  const map = MAPS[settings.map];
  const towers = inventory.filter((t) => !settings.excluded.includes(t.uid));
  const { pins, free, isBlocked } = readChoices(map, towers);
  const { board, parts, total, stats, cover, supportGains } = optimizeBoard({
    towers,
    map,
    free,
    pins,
    stack: settings.stack,
    max: settings.max,
    statsOf,
  });

  // Les portées restent sous les tourelles.
  const rangesLayer = svg("g", { class: "ranges-layer" });
  const slotLayer = svg("g", { class: "slots-layer" });
  const slots = [];
  const rows = [];

  map.slots.forEach((center, s) => {
    const index = board[s];
    const tower = towers[index];
    const common = { s, tower, blocked: isBlocked(s), pinned: s in pins };
    const rangeEl = tower
      ? createRange(toIso(...center), stats[index].portee)
      : null;
    if (rangeEl) rangesLayer.append(rangeEl);
    slots.push({
      depth: center[0] + center[1],
      g: createSlot({ ...common, center, rangeEl }),
    });

    const gain = supportGains[s];
    const isSupport = gain !== null;
    rows.push(
      createRow({
        ...common,
        towers,
        cover:
          tower && !isSupport ? `${cover[index][s].toFixed(1)} tuiles` : "—",
        share: !tower
          ? "—"
          : isSupport
            ? `Soutien : +${percent(gain)}`
            : percent(parts[s] / (total || 1)),
      }),
    );
  });

  // De l'arrière vers l'avant, pour bien superposer les socles accolés.
  slots.sort((a, b) => a.depth - b.depth);
  slotLayer.append(...slots.map(({ g }) => g));
  $("board").replaceChildren(
    ...buildMapBackground(map),
    rangesLayer,
    slotLayer,
  );
  $("rows").replaceChildren(...rows);
  $("status").textContent = towers.length
    ? `Score du board : ${Math.round(total).toLocaleString("fr-FR")} (DPS × tuiles couvertes)`
    : "Aucune tour sélectionnée.";
}

$("board").setAttribute("viewBox", `0 0 ${VIEW_W} ${VIEW_H}`);
MAPS.forEach((map, i) => $("map").add(new Option(map.name, i)));
$("map").value = settings.map;
$("max").max = MAX_TOWERS;
$("max").value = settings.max;
$("map").addEventListener("change", () => {
  settings.map = Number($("map").value);
  update();
});
$("max").addEventListener("change", () => {
  settings.max = clampMax($("max").value);
  $("max").value = settings.max;
  update();
});
for (const key of ["bonus", "stack"]) {
  $(key).checked = settings[key];
  $(key).addEventListener("change", () => {
    settings[key] = $(key).checked;
    update();
  });
}
const setExcluded = (excluded) => {
  settings.excluded = excluded;
  renderTowers();
  update();
};
$("all").addEventListener("click", () => setExcluded([]));
$("none").addEventListener("click", () =>
  setExcluded(inventory.map((t) => t.uid)),
);
$("reset").addEventListener("click", () => {
  delete settings.slots[settings.map];
  update();
});
renderTowers();
render();
