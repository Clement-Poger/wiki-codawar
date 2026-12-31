import { loadPlayerData, computeTowerStats } from "../shared/player-data.js";
import { loadTowersData, getRarityKey } from "../shared/site.js";
import {
  loadAugmentCatalog,
  resolveAugments,
  getAugmentEffects,
  getSlotCount,
} from "../shared/augments.js";

// Géométrie logique du jeu : grille 24 × 12, chemin "x,y", emplacements "colonne,ligne", fichier PNG.
const MAPS = [
  [
    "Open Space (1-10)",
    "open-space",
    "0,2.5 20.5,2.5 20.5,5.5 3.5,5.5 3.5,9.5 24,9.5",
    "3,0 9,0 15,0 21,3 16,6 12,6 7,6 1,6 10,10 19,10",
  ],
  [
    "Salle des serveurs (11-20)",
    "server-room",
    "0,.5 4.5,.5 4.5,11.5 10.5,11.5 10.5,.5 16.5,.5 16.5,11.5 21.5,11.5 21.5,5.5 24,5.5",
    "2,1 6,5 2,9 7,9 12,7 7,1 13,2 13,9 18,9 22,7",
  ],
  [
    "Cafétéria (21-30)",
    "cafeteria",
    "0,6.5 3.5,6.5 3.5,.5 8.5,.5 8.5,11.5 13.5,11.5 13.5,.5 18.5,.5 18.5,11.5 24,11.5",
    "1,8 5,3 5,1 5,8 10,9 11,3 15,2 20,5 16,8 20,9",
  ],
  [
    "Salle de réunion (31-40)",
    "meeting-room",
    "0,5.5 5.5,5.5 5.5,1.5 20.5,1.5 20.5,7.5 9.5,7.5 9.5,10.5 24,10.5",
    "2,3 3,0 9,3 14,2 22,3 17,4 19,8 13,8 12,5 6,8",
  ],
  [
    "Production (41-50)",
    "production",
    "0,1.5 10.5,1.5 10.5,6.5 2.5,6.5 2.5,10.5 15.5,10.5 15.5,3.5 21.5,3.5 21.5,8.5 24,8.5",
    "2,2 7,3 12,2 0,8 6,8 11,8 13,4 18,5 22,1 19,9",
  ],
  [
    "L'Effondrement (51)",
    "collapse",
    "0,5.5 2.5,5.5 2.5,10.5 6.5,10.5 6.5,6.5 10.5,6.5 10.5,3.5 13.5,3.5 13.5,.5 23.5,.5 23.5,7.5 18.5,7.5 18.5,11.5 24,11.5",
    "3,5 3,8 7,7 8,4 11,1 17,1 21,1 21,5 16,7 20,9",
  ],
].map(([name, image, path, slots]) => {
  const parse = (s) => s.split(" ").map((p) => p.split(",").map(Number));
  const points = parse(path);
  const samples = [];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1],
      [bx, by] = points[i];
    const n = Math.round((Math.abs(bx - ax) + Math.abs(by - ay)) * 10);
    for (let k = 0; k < n; k++)
      samples.push([
        ax + ((bx - ax) * (k + 0.5)) / n,
        ay + ((by - ay) * (k + 0.5)) / n,
      ]);
  }
  // Le centre d'un emplacement 2 × 2 est à (colonne + 1, ligne + 1).
  return {
    name,
    image,
    path,
    points,
    samples,
    slots: parse(slots).map(([c, r]) => [c + 1, r + 1]),
  };
});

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

const IMG = "../../../assets/img/TowerDefense";
const FULL_MAPS_DIR = "../../../assets/img/maps";
const GIF_DIR = `${IMG}/Asset/gif_gallery`;
const BANNERS = [
  "open_space",
  "salle_des_serveurs",
  "cafetaria",
  "salle_de_reunion",
  "production",
  "l_effondrement",
];

const $ = (id) => document.getElementById(id);
const store = "codawar-wiki:board-settings:v1";
let settings = {
  map: 0,
  max: 10,
  bonus: true,
  stack: false,
  excluded: [],
  slots: {},
};
try {
  settings = { ...settings, ...JSON.parse(localStorage.getItem(store)) };
} catch {}
const save = () => {
  try {
    localStorage.setItem(store, JSON.stringify(settings));
  } catch {}
};

const data = loadPlayerData();
const nameOf = (t) => t.towerId.replace(/_/g, " ");
const previewOf = (t) =>
  `${IMG}/Asset/previews/${t.towerId.replace(/-/g, "_")}.png`;
const gifOf = (t) => `${GIF_DIR}/${t.towerId.replace(/-/g, "_")}.gif`;
// Sans catalogue (chargement impossible), le board se calcule sans augments.
const [catalog, rarities] = await Promise.all([
  loadAugmentCatalog(),
  loadTowersData().then(
    (list) => new Map(list.map((t) => [t.id, getRarityKey(t.rarity)])),
  ),
]).catch((error) => {
  console.error(error);
  return [new Map(), new Map()];
});
const isResonance = (a) => a.kind === "resonance";
// Les résonances viennent de toutes les tours posées, le reste de la tour elle-même.
const statsOf = (t, resonances = []) =>
  computeTowerStats(
    t.towerId,
    t.level,
    t.stars,
    settings.bonus ? data.bonuses : null,
    getAugmentEffects([
      ...t.resolved.filter((a) => !isResonance(a)),
      ...resonances,
    ]),
  );
const inventory = data.inventory
  .map((t) => ({
    ...t,
    resolved: resolveAugments(
      t.augments,
      catalog,
      getSlotCount(rarities.get(t.towerId)),
    ),
  }))
  .filter((t) => statsOf(t));

function optimize(towers, map, free, pins, stack, max) {
  // free : emplacements automatiques ; pins : tour imposée (index) par emplacement.
  const active = [...free, ...Object.keys(pins).map(Number)];
  const pinned = new Set(Object.values(pins));
  const pool = towers.map((_, i) => i).filter((i) => !pinned.has(i));
  const start0 = map.slots.map((_, s) => pins[s] ?? -1);
  // Longueur de chemin couverte par emplacement, selon la portée.
  const coverByRange = new Map();
  const coverOf = (portee) => {
    if (!coverByRange.has(portee))
      coverByRange.set(
        portee,
        map.slots.map(([x, y]) =>
          portee === null
            ? map.samples.length / 10
            : map.samples.filter(
                ([px, py]) => Math.hypot(px - x, py - y) <= portee,
              ).length / 10,
        ),
      );
    return coverByRange.get(portee);
  };
  // Total des résonances posées par type : deux boards de même total partagent leurs stats.
  const types = [
    ...new Set(
      towers.flatMap((t) => t.resolved.filter(isResonance).map((a) => a.id)),
    ),
  ];
  const resonancesOf = towers.map((t) =>
    t.resolved.filter(isResonance).map((a) => [types.indexOf(a.id), a.value]),
  );
  const contexts = new Map();
  const contextOf = (board) => {
    const totals = types.map(() => 0);
    for (const s of active)
      if (board[s] >= 0)
        for (const [type, value] of resonancesOf[board[s]])
          totals[type] += value;
    const key = totals.join();
    let context = contexts.get(key);
    if (!context) {
      const placed = active.filter((s) => board[s] >= 0);
      const resonances = placed.flatMap((s) =>
        towers[board[s]].resolved.filter(isResonance),
      );
      context = { resonances, stats: [], cover: [] };
      contexts.set(key, context);
    }
    // Seules les tours réellement posées sont calculées.
    for (const s of active) {
      const i = board[s];
      if (i < 0 || context.stats[i]) continue;
      context.stats[i] = statsOf(towers[i], context.resonances);
      context.cover[i] = coverOf(context.stats[i].portee);
    }
    return context;
  };
  const dist = map.slots.map(([x, y]) =>
    map.slots.map(([a, b]) => Math.hypot(a - x, b - y)),
  );

  // Dégâts relatifs sur un Bug qui traverse toute la carte : DPS × longueur couverte.
  function evaluate(board) {
    const { stats, cover } = contextOf(board);
    const parts = board.map(() => 0);
    let total = 0;
    for (const s of active) {
      const i = board[s];
      if (i < 0 || stats[i].role !== "dps") continue;
      let power = 0,
        speed = 0;
      for (const o of active) {
        const j = board[o];
        if (o === s || j < 0) continue;
        const aura = stats[j];
        if (aura.role !== "support" || dist[o][s] > aura.portee) continue;
        if (aura.key === "rubber-duck")
          power = stack
            ? power + aura.bonusPuissance
            : Math.max(power, aura.bonusPuissance);
        else {
          // Hypothèse : le gain de cadence est réduit par le risque de plantage.
          const gain =
            (1 + aura.bonusCadence / 100) * (1 - aura.risquePlantage / 100) - 1;
          speed = stack ? speed + gain : Math.max(speed, gain);
        }
      }
      parts[s] =
        stats[i].dpsMoyenExact *
        (1 + power / 100) *
        (1 + speed) *
        cover[i][s];
      total += parts[s];
    }
    return { total, parts, stats, cover };
  }

  // Recherche par recuit simulé, à graine fixe pour un résultat reproductible.
  let seed = 7;
  const rand = (n) => (seed = (seed * 48271) % 2147483647) % n;
  let best = { ...evaluate(start0), board: start0 };
  if (!pool.length || !free.length || pinned.size >= max)
    return best;
  for (let run = 0; run < 8; run++) {
    const board = start0.slice();
    let score = evaluate(board).total;
    const start =
      best.total * 0.05 ||
      towers.reduce((m, t) => Math.max(m, statsOf(t).dpsMoyenExact || 0), 1);
    for (let step = 0; step < 25000; step++) {
      const a = free[rand(free.length)];
      const next = board.slice();
      if (rand(2)) {
        const b = free[rand(free.length)];
        [next[a], next[b]] = [next[b], next[a]];
      } else {
        const i = pool[rand(pool.length)];
        const at = next.indexOf(i);
        if (at >= 0) next[at] = next[a];
        next[a] = i;
        if (next.filter((t) => t >= 0).length > max) continue;
      }
      const result = evaluate(next);
      const temp = start * (1 - step / 25000) ** 3 + 1e-9;
      if (
        result.total >= score ||
        rand(1000000) / 1000000 < Math.exp((result.total - score) / temp)
      ) {
        board.splice(0, board.length, ...next);
        score = result.total;
        if (score > best.total) best = { ...result, board: next };
      }
    }
  }
  return best;
}

const svg = (tag, attrs, text) => {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text !== undefined && text !== null) el.textContent = text;
  return el;
};

function setSlot(s, value) {
  const slots = (settings.slots[settings.map] ??= {});
  if (value === "auto") delete slots[s];
  else {
    // Une tour ne peut être imposée qu'à un seul emplacement.
    if (value !== "blocked")
      for (const k in slots) if (slots[k] === value) delete slots[k];
    slots[s] = value;
  }
  save();
  render();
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
        save();
        render();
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
    href: `${FULL_MAPS_DIR}/${map.image}.png`,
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

function render() {
  const index = settings.map;
  const map = MAPS[index];
  const towers = inventory.filter(
    (t) => !settings.excluded.includes(t.uid),
  );
  const choices = settings.slots[index] || {};
  const max = settings.max;

  const pins = {};
  map.slots.forEach((_, s) => {
    const i = towers.findIndex((t) => t.uid === choices[s]);
    if (i >= 0 && Object.keys(pins).length < max) pins[s] = i;
  });
  const free = map.slots
    .map((_, i) => i)
    .filter((s) => choices[s] !== "blocked" && !(s in pins));
  const { board, parts, total, stats, cover } = optimize(
    towers,
    map,
    free,
    pins,
    settings.stack,
    max,
  );

  const banner = $("banner");
  if (banner) banner.src = `${IMG}/maps/${BANNERS[index]}.png`;

  const boardEl = $("board");
  boardEl.setAttribute("viewBox", `0 0 ${VIEW_W} ${VIEW_H}`);

  // Calque dédié aux ellipses de portée (toujours sous les tourelles).
  const rangesLayer = svg("g", { class: "ranges-layer" });
  const slotLayer = svg("g", { class: "slots-layer" });
  boardEl.replaceChildren(...buildMapBackground(map), rangesLayer, slotLayer);
  $("rows").replaceChildren();

  const renderQueue = [];

  map.slots.forEach(([gx, gy], s) => {
    const [px, py] = toIso(gx, gy);
    const tower = towers[board[s]];
    const blocked = choices[s] === "blocked";
    const label = blocked ? "Bloqué" : tower ? nameOf(tower) : "Vide";
    const tooltip = blocked
      ? `Slot #${s + 1} : Bloqué (cliquer pour débloquer)`
      : tower
        ? `Slot #${s + 1} : ${nameOf(tower)} (niv. ${tower.level}, ${tower.stars}★)`
        : `Slot #${s + 1} : Vide`;

    let rangeEl = null;
    if (tower) {
      const r = stats[board[s]].portee ?? 30;
      rangeEl = svg("ellipse", {
        class: "range",
        cx: px,
        cy: py,
        rx: r * ISO.sx * Math.SQRT2,
        ry: r * ISO.sy * Math.SQRT2,
      });
      rangesLayer.append(rangeEl);
    }

    const g = svg("g", {
      class: `slot${blocked ? " blocked" : ""}${s in pins ? " pinned" : ""}`,
      tabindex: 0,
      role: "button",
      "aria-label": tooltip,
      "data-slot": s,
    });
    g.append(svg("title", {}, tooltip));

    // Losange cliquable aligné sur le socle 2 × 2 de la carte isométrique.
    g.append(
      svg("polygon", {
        class: "slot-hit",
        points: padPoints(gx, gy),
      }),
    );

    if (blocked) {
      g.append(
        svg("path", {
          class: "slot-blocked-mark",
          d: `M${px - 28} ${py - 16} L${px + 28} ${py + 16} M${px + 28} ${py - 16} L${px - 28} ${py + 16}`,
        }),
      );
    } else if (tower) {
      const imgEl = svg("image", {
        class: "slot-sprite",
        href: gifOf(tower),
        x: px - SPRITE.w / 2,
        y: py - SPRITE.h * SPRITE.anchorY,
        width: SPRITE.w,
        height: SPRITE.h,
        preserveAspectRatio: "xMidYMax meet",
      });
      imgEl.addEventListener("error", () => {
        if (!imgEl.dataset.fallback) {
          imgEl.dataset.fallback = "1";
          imgEl.setAttribute("href", previewOf(tower));
        }
      });
      g.append(imgEl);
    }

    if (rangeEl) {
      const show = () => rangeEl.classList.add("active");
      const hide = () => rangeEl.classList.remove("active");
      g.addEventListener("pointerenter", show);
      g.addEventListener("pointerleave", hide);
      g.addEventListener("focus", show);
      g.addEventListener("blur", hide);
    }

    const toggle = () => {
      setSlot(s, blocked ? "auto" : "blocked");
      boardEl.querySelector(`[data-slot="${s}"]`)?.focus();
    };
    g.addEventListener("click", toggle);
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggle();
      }
    });

    renderQueue.push({ depth: gx + gy, g });

    // Le tableau conserve l'ordre des slots 1 à 10.
    const select = document.createElement("select");
    select.setAttribute("aria-label", `Choix du slot ${s + 1}`);
    select.add(
      new Option(!blocked && !(s in pins) ? `Auto : ${label}` : "Auto", "auto"),
    );
    select.add(new Option("Bloqué", "blocked"));
    towers.forEach((t) =>
      select.add(
        new Option(
          `Imposer ${nameOf(t)} (niv. ${t.level}, ${t.stars}★)`,
          t.uid,
        ),
      ),
    );
    select.value = blocked ? "blocked" : s in pins ? choices[s] : "auto";
    select.addEventListener("change", () => setSlot(s, select.value));

    const row = $("rows").insertRow();
    row.insertCell().textContent = s + 1;
    row.insertCell().append(select);
    const share = !tower
      ? "—"
      : stats[board[s]].role === "support"
        ? "Soutien"
        : `${Math.round((100 * parts[s]) / (total || 1))} %`;
    for (const value of [
      tower?.level ?? "—",
      tower?.stars ?? "—",
      tower?.resolved
        .map((a) => `${a.spec.name} ${a.level}`)
        .join(", ") || "—",
      tower ? `${cover[board[s]][s].toFixed(1)} tuiles` : "—",
      share,
    ]) {
      row.insertCell().textContent = value;
    }
  });

  // Tri de l'arrière vers l'avant pour gérer proprement les socles accolés.
  renderQueue.sort((a, b) => a.depth - b.depth);
  slotLayer.append(...renderQueue.map((item) => item.g));

  $("status").textContent = towers.length
    ? `Score du board : ${Math.round(total).toLocaleString("fr-FR")} (DPS × tuiles couvertes)`
    : "Aucune tour sélectionnée.";
}

MAPS.forEach((m, i) => $("map").add(new Option(m.name, i)));
$("map").value = settings.map;
$("max").value = settings.max;
$("bonus").checked = settings.bonus;
$("stack").checked = settings.stack;
$("map").addEventListener("change", () => {
  settings.map = Number($("map").value);
  save();
  render();
});
$("max").addEventListener("change", () => {
  settings.max = Math.min(
    10,
    Math.max(1, Math.round(Number($("max").value)) || 10),
  );
  $("max").value = settings.max;
  save();
  render();
});
for (const key of ["bonus", "stack"]) {
  $(key).addEventListener("change", () => {
    settings[key] = $(key).checked;
    save();
    render();
  });
}
$("all").addEventListener("click", () => {
  settings.excluded = [];
  save();
  renderTowers();
  render();
});
$("none").addEventListener("click", () => {
  settings.excluded = inventory.map((t) => t.uid);
  save();
  renderTowers();
  render();
});
$("reset").addEventListener("click", () => {
  delete settings.slots[settings.map];
  save();
  render();
});
renderTowers();
render();
