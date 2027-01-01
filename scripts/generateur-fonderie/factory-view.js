// Dessine le plan de l'usine en vue isométrique, avec les sprites du jeu.

const FRAME_MS = 50;
const BELT_SPEED = 1.4; // cases par seconde, purement décoratif
const ITEM_SPACING = 3;
const ITEM_SIZE = 20;
const BELT_HEIGHT = 12; // le tapis dépasse du sol de 12 px
const BRIDGE_HEIGHT = 7;
const FLOOR_CHUNK = 8;
const LARGE_PLAN = 1200; // au-delà, l’animation est ralentie
const MAX_EXPORT_WIDTH = 4000;
const FLOOR_TILE = { width: 66, height: 36, plain: [402, 0], lava: [0, 37] };
const ZOOM = { min: 0.15, max: 3 };

const images = new Map();
function loadImage(url) {
  if (!images.has(url))
    images.set(
      url,
      new Promise((resolve) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        image.src = url;
      }),
    );
  return images.get(url);
}

const isAxis = (dirs, axis) => dirs.every((dir) => dir[1 - axis] === 0);

/** Choisit le sprite d'une case de tapis selon ses voisins. */
function getBeltShape(cell) {
  const dirs = [...cell.in, ...cell.out].filter(
    (dir, i, all) =>
      all.findIndex((d) => d[0] === dir[0] && d[1] === dir[1]) === i,
  );
  if (isAxis(dirs, 0)) return { type: "straight", mirror: false };
  if (isAxis(dirs, 1)) return { type: "straight", mirror: true };
  const has = (x, y) => dirs.some((dir) => dir[0] === x && dir[1] === y);
  if (dirs.length === 2) {
    if (has(-1, 0) && has(0, -1)) return { type: "turn_left", flip: false };
    if (has(1, 0) && has(0, 1)) return { type: "turn_left", flip: true };
    return { type: "turn_right", mirror: has(1, 0) };
  }
  const alongX = has(-1, 0) && has(1, 0);
  return {
    type: cell.in.length > 1 ? "merger" : "splitter",
    mirror: !alongX,
  };
}

export function createFactoryView({ canvas, tooltip, factory, assetUrl, itemUrl, describe }) {
  const context = canvas.getContext("2d");
  const halfW = factory.tile.width / 2;
  const halfH = factory.tile.height / 2;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const camera = { x: 0, y: 0, zoom: 1 };
  let scene = null;
  let paused = reducedMotion.matches;
  let visible = true;
  let frameRequest = 0;
  let clock = 0;
  let lastTime = 0;
  let dirty = true; // une action du joueur attend d’être affichée
  let loadId = 0;
  let floorChunk = null;

  const project = (x, y) => [(x - y) * halfW, (x + y) * halfH];

  function createFloorChunk(sheet) {
    const chunk = document.createElement("canvas");
    chunk.width = FLOOR_CHUNK * factory.tile.width + 8;
    chunk.height = FLOOR_CHUNK * factory.tile.height + 12;
    const paint = chunk.getContext("2d");
    paint.imageSmoothingEnabled = false;
    for (let y = 0; y < FLOOR_CHUNK; y++)
      for (let x = 0; x < FLOOR_CHUNK; x++) {
        const cracked = (x * 7 + y * 13) % 29 === 5;
        const [sx, sy] = cracked ? FLOOR_TILE.lava : FLOOR_TILE.plain;
        const [px, py] = project(x, y);
        paint.drawImage(
          sheet,
          sx,
          sy,
          FLOOR_TILE.width,
          FLOOR_TILE.height,
          px + chunk.width / 2 - halfW - 1,
          py,
          factory.tile.width + 2,
          factory.tile.height + 4,
        );
      }
    return chunk;
  }

  /** Affiche un plan. floorSize : côté de l'usine du joueur, ou 0. */
  async function setPlan(plan, { floorSize = 0, beltLevel = 1, blocked = new Set() } = {}) {
    const id = ++loadId;
    const belts =
      factory.belts.find((belt) => belt.level === beltLevel) || factory.belts[0];
    const sprites = { ...belts, merger: factory.merger, splitter: factory.splitter };
    const spriteOf = (block) =>
      factory.buildings[
        block.kind === "raw" ? "input" : block.kind === "output" ? "output" : block.machine
      ];

    const sheets = new Map();
    const items = new Map();
    const used = [
      ...Object.values(sprites).filter((sprite) => sprite?.sheet),
      ...plan.buildings.map((building) => spriteOf(building.block)),
    ];
    const names = new Set([
      ...plan.buildings.map((building) => building.block.item),
      ...plan.routes.map((route) => route.item),
    ]);
    const [floor] = await Promise.all([
      loadImage(assetUrl(factory.floor.sheet)),
      ...used.map(async (sprite) =>
        sheets.set(sprite, await loadImage(assetUrl(sprite.sheet))),
      ),
      ...[...names].map(async (item) =>
        items.set(item, await loadImage(itemUrl(item))),
      ),
    ]);
    if (id !== loadId) return; // un plan plus récent a été demandé entre-temps
    if (floor && !floorChunk) floorChunk = createFloorChunk(floor);

    const byPlace = new Map();
    for (const cell of plan.cells) {
      const key = `${cell.x},${cell.y}`;
      if (!byPlace.has(key)) byPlace.set(key, []);
      byPlace.get(key).push({ ...cell, in: [...cell.in], out: [...cell.out], routes: [] });
    }
    // Relie chaque tapis à la machine d'où il part et à celle où il arrive.
    const paths = plan.routes.map((route, index) => {
      const cells = route.cells.map(([x, y]) => {
        const stack = byPlace.get(`${x},${y}`);
        return (
          stack.find((cell) => cell.track === `net:${index}`) ||
          stack.find((cell) => !cell.track.startsWith("net:"))
        );
      });
      cells[0].in.push([-1, 0]);
      cells.at(-1).out.push([1, 0]);
      cells.forEach((cell) => cell.routes.push(route));
      return { route, cells, offset: (index * 1.27) % ITEM_SPACING };
    });
    const belt = [...byPlace.values()].flat().map((cell) => {
      const shape = getBeltShape(cell);
      return {
        depth: cell.x + cell.y + cell.level * 0.1,
        cell,
        shape,
        sprite: sprites[shape.type],
        lift: cell.crossing && cell.level ? BRIDGE_HEIGHT : 0,
      };
    });
    const liftOf = new Map(belt.map((entry) => [entry.cell, entry.lift]));
    const buildings = plan.buildings.map((building) => ({
      depth: building.x + building.y + building.size - 1,
      building,
      sprite: spriteOf(building.block),
      blocked: blocked.has(building),
    }));
    const width = Math.max(plan.width, floorSize);
    const height = Math.max(plan.height, floorSize);
    scene = {
      statics: [...belt, ...buildings].sort((a, b) => a.depth - b.depth),
      buildings,
      byPlace,
      paths,
      liftOf,
      sheets,
      items,
      width,
      height,
    };
    fit();
    schedule();
  }

  function fit() {
    if (!scene) return;
    const { width, height } = scene;
    const spanX = (width + height + 5) * halfW;
    const spanY = (width + height + 5) * halfH + 90;
    const { clientWidth, clientHeight } = canvas;
    camera.zoom = Math.min(
      2,
      Math.max(ZOOM.min, Math.min(clientWidth / spanX, clientHeight / spanY)),
    );
    const [cx, cy] = project(width / 2, height / 2);
    camera.x = cx;
    camera.y = cy - 30;
    draw();
  }

  function outline(margin, drop = 0) {
    const { width, height } = scene;
    context.beginPath();
    for (const [x, y] of [
      [-margin, -margin],
      [width + margin, -margin],
      [width + margin, height + margin],
      [-margin, height + margin],
    ]) {
      const [px, py] = project(x, y);
      context.lineTo(px, py + drop);
    }
    context.closePath();
  }

  function drawFloor() {
    const { width, height } = scene;
    const pulse = 0.5 + 0.5 * Math.sin(clock * 1.6);
    outline(2.1, 12);
    context.fillStyle = "#0e0a09";
    context.fill();
    outline(2.1);
    context.fillStyle = "#33241f";
    context.fill();
    // Coulée de lave autour du sol, comme dans le jeu.
    outline(1.05);
    context.lineJoin = "miter";
    for (const [size, color] of [
      [46, `rgba(255, 87, 34, ${0.1 + 0.08 * pulse})`],
      [30, "#8f2408"],
      [22, "#e8480f"],
      [12, "#ff8a1f"],
    ]) {
      context.lineWidth = size;
      context.strokeStyle = color;
      context.stroke();
    }
    context.lineWidth = 4;
    context.strokeStyle = "#ffd75a";
    context.setLineDash([26, 38, 10, 30]);
    context.lineDashOffset = -clock * 14;
    context.stroke();
    context.setLineDash([]);

    context.save();
    outline(0.15);
    context.fillStyle = "#2a1d22";
    context.fill();
    context.clip();
    if (floorChunk)
      for (let y = 0; y < height; y += FLOOR_CHUNK)
        for (let x = 0; x < width; x += FLOOR_CHUNK) {
          const [px, py] = project(x, y);
          context.drawImage(floorChunk, px - floorChunk.width / 2, py);
        }
    context.restore();
  }

  function drawBelt({ cell, shape, sprite, lift }) {
    const sheet = scene.sheets.get(sprite);
    if (!sheet) return;
    const [sx, sy] = project(cell.x, cell.y);
    const width = sprite.frame_width;
    const frame = Math.floor((clock * 1000) / FRAME_MS) % sprite.frames;
    const top = sy - BELT_HEIGHT - lift - (sheet.height > 41 ? sheet.height - 41 : 0);
    if (!shape.mirror && !shape.flip) {
      context.drawImage(sheet, frame * width, 0, width, sheet.height, sx - width / 2, top, width, sheet.height);
      return;
    }
    context.save();
    context.translate(sx, top);
    if (shape.mirror) context.scale(-1, 1);
    if (shape.flip) {
      // Virage vers l'avant : le même sprite retourné, sans ses pieds.
      const surface = 22;
      context.translate(0, 31);
      context.scale(1, -1);
      context.drawImage(sheet, frame * width, 0, width, surface, -width / 2, 0, width, surface);
    } else {
      context.drawImage(sheet, frame * width, 0, width, sheet.height, -width / 2, 0, width, sheet.height);
    }
    context.restore();
  }

  function getBuildingBox({ building, sprite }) {
    const sheet = scene.sheets.get(sprite);
    const [sx, sy] = project(building.x, building.y);
    const height = sheet?.height || 60;
    return {
      x: sx - sprite.frame_width / 2,
      y: sy + building.size * factory.tile.height + 3 - height,
      width: sprite.frame_width,
      height,
    };
  }

  function drawBuilding(entry) {
    const sheet = scene.sheets.get(entry.sprite);
    if (!sheet) return;
    const box = getBuildingBox(entry);
    const frame =
      (Math.floor((clock * 1000) / FRAME_MS) + entry.building.index * 5) %
      entry.sprite.frames;
    context.drawImage(
      sheet, frame * box.width, 0, box.width, box.height,
      box.x, box.y, box.width, box.height,
    );
  }

  function drawItem(item, x, y, size) {
    const image = scene.items.get(item);
    if (!image) return;
    const ratio = size / Math.max(image.width, image.height);
    const width = image.width * ratio;
    const height = image.height * ratio;
    context.drawImage(image, x - width / 2, y - height, width, height);
  }

  /** Pastille au-dessus d'une machine : ce qu'elle produit, ou « ! » s'il en manque une. */
  function drawBadge(entry) {
    const box = getBuildingBox(entry);
    const x = box.x + box.width / 2;
    const y = box.y - 4;
    context.fillStyle = entry.blocked ? "#ffb300" : "rgba(20, 17, 16, 0.86)";
    context.strokeStyle = entry.blocked ? "#5d3b00" : "#ff8a50";
    context.lineWidth = 2;
    context.beginPath();
    context.rect(x - 13, y - 26, 26, 26);
    context.fill();
    context.stroke();
    drawItem(entry.building.block.item, x, y - 3, 20);
    if (!entry.blocked) return;
    context.fillStyle = "#c62828";
    context.fillRect(x + 7, y - 33, 12, 14);
    context.fillStyle = "#fff";
    context.font = "bold 12px sans-serif";
    context.textAlign = "center";
    context.fillText("!", x + 13, y - 22);
  }

  function getMovingItems() {
    const moving = [];
    for (const { route, cells, offset } of scene.paths) {
      const length = cells.length;
      const shift = (clock * BELT_SPEED + offset) % ITEM_SPACING;
      for (let at = shift; at < length; at += ITEM_SPACING) {
        const index = Math.floor(at);
        const part = at - index;
        const cell = cells[index];
        // Entre dans la case par un bord et en sort par l'autre.
        const before = cells[index - 1] || { x: cell.x - 1, y: cell.y };
        const after = cells[index + 1] || { x: cell.x + 1, y: cell.y };
        const other = part < 0.5 ? before : after;
        const weight = Math.abs(part - 0.5);
        const x = cell.x + (other.x - cell.x) * weight;
        const y = cell.y + (other.y - cell.y) * weight;
        const [px, py] = project(x, y);
        moving.push({
          depth: cell.x + cell.y + cell.level * 0.1 + 0.05,
          item: route.item,
          x: px,
          y: py + halfH - BELT_HEIGHT - scene.liftOf.get(cell) + 6,
        });
      }
    }
    return moving.sort((a, b) => a.depth - b.depth);
  }

  function draw() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    paint(width, height, camera, camera.zoom * ratio);
  }

  function paint(width, height, view, scale) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = "#0c0908";
    context.fillRect(0, 0, width, height);
    if (!scene) return;
    context.setTransform(scale, 0, 0, scale, width / 2 - view.x * scale, height / 2 - view.y * scale);
    context.imageSmoothingEnabled = scale < 1;
    drawFloor();
    const left = view.x - width / 2 / scale - 200;
    const right = view.x + width / 2 / scale + 200;
    const top = view.y - height / 2 / scale - 200;
    const bottom = view.y + height / 2 / scale + 200;
    const seen = ({ cell, building }) => {
      const [x, y] = project((cell || building).x, (cell || building).y);
      return x > left && x < right && y > top && y < bottom;
    };
    const moving = getMovingItems();
    let next = 0;
    const flush = (depth) => {
      for (; next < moving.length && moving[next].depth < depth; next++)
        drawItem(moving[next].item, moving[next].x, moving[next].y, ITEM_SIZE);
    };
    for (const entry of scene.statics) {
      flush(entry.depth);
      if (!seen(entry)) continue;
      if (entry.cell) drawBelt(entry);
      else drawBuilding(entry);
    }
    flush(Infinity);
    if (scale > 0.45) scene.buildings.filter(seen).forEach(drawBadge);
  }

  const redraw = () => {
    dirty = true;
    schedule();
  };

  function schedule() {
    if (frameRequest || !scene) return;
    frameRequest = requestAnimationFrame((time) => {
      frameRequest = 0;
      // Un grand plan est redessiné moins souvent, pour que la page reste fluide.
      if (!dirty && time - lastTime < (scene.statics.length > LARGE_PLAN ? 90 : 30)) return schedule();
      if (lastTime && !paused) clock += Math.min(0.25, (time - lastTime) / 1000);
      lastTime = paused ? 0 : time;
      dirty = false;
      draw();
      if (!paused && visible) schedule();
      else lastTime = 0;
    });
  }

  // Déplacement, zoom et infobulle
  const pointers = new Map();
  const toWorld = (event) => {
    const box = canvas.getBoundingClientRect();
    return [
      camera.x + (event.clientX - box.left - box.width / 2) / camera.zoom,
      camera.y + (event.clientY - box.top - box.height / 2) / camera.zoom,
    ];
  };

  function zoomBy(factor, event) {
    const anchor = event ? toWorld(event) : [camera.x, camera.y];
    const zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, camera.zoom * factor));
    const applied = zoom / camera.zoom;
    camera.x = anchor[0] - (anchor[0] - camera.x) / applied;
    camera.y = anchor[1] - (anchor[1] - camera.y) / applied;
    camera.zoom = zoom;
    redraw();
  }

  function findAt([wx, wy]) {
    const building = scene.buildings
      .filter((entry) => {
        const box = getBuildingBox(entry);
        return (
          wx > box.x + box.width * 0.1 &&
          wx < box.x + box.width * 0.9 &&
          wy > box.y &&
          wy < box.y + box.height
        );
      })
      .sort((a, b) => b.depth - a.depth)[0];
    if (building) return { building: building.building, blocked: building.blocked };
    const lifted = wy + BELT_HEIGHT;
    const x = Math.floor((wx / halfW + lifted / halfH) / 2);
    const y = Math.floor((lifted / halfH - wx / halfW) / 2);
    const cells = scene.byPlace.get(`${x},${y}`);
    return cells ? { routes: cells.flatMap((cell) => cell.routes) } : null;
  }

  function showTooltip(event) {
    const found = scene && findAt(toWorld(event));
    tooltip.hidden = !found;
    if (!found) return;
    tooltip.replaceChildren(...describe(found));
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    tooltip.style.left = `${Math.max(8, Math.min(box.width - tooltip.offsetWidth - 8, x + 14))}px`;
    tooltip.style.top = `${Math.max(8, Math.min(box.height - tooltip.offsetHeight - 8, y + 14))}px`;
  }

  canvas.addEventListener("pointerdown", (event) => {
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    canvas.setPointerCapture(event.pointerId);
    showTooltip(event);
  });
  canvas.addEventListener("pointermove", (event) => {
    const last = pointers.get(event.pointerId);
    if (!last) return showTooltip(event);
    const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1];
    const now = [event.clientX, event.clientY];
    if (other) {
      const distance = (point) => Math.hypot(point[0] - other[0], point[1] - other[1]);
      zoomBy(distance(now) / Math.max(1, distance(last)), {
        clientX: (now[0] + other[0]) / 2,
        clientY: (now[1] + other[1]) / 2,
      });
    } else {
      camera.x -= (now[0] - last[0]) / camera.zoom;
      camera.y -= (now[1] - last[1]) / camera.zoom;
    }
    pointers.set(event.pointerId, now);
    tooltip.hidden = true;
    redraw();
  });
  const release = (event) => pointers.delete(event.pointerId);
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("pointerleave", () => (tooltip.hidden = true));
  canvas.addEventListener(
    "wheel",
    (event) => {
      // Sans clic préalable, la molette continue de faire défiler la page.
      if (document.activeElement !== canvas && !event.ctrlKey) return;
      event.preventDefault();
      zoomBy(Math.exp(-event.deltaY * 0.0015), event);
    },
    { passive: false },
  );
  canvas.addEventListener("keydown", (event) => {
    const step = 60 / camera.zoom;
    const moves = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    if (moves[event.key]) {
      camera.x += moves[event.key][0];
      camera.y += moves[event.key][1];
      redraw();
    } else if (event.key === "+") zoomBy(1.25);
    else if (event.key === "-") zoomBy(0.8);
    else return;
    event.preventDefault();
  });

  new ResizeObserver(() => fit()).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
  }).observe(canvas);

  return {
    setPlan,
    clear() {
      loadId += 1;
      scene = null;
      tooltip.hidden = true;
      draw();
    },
    fit,
    zoomBy,
    isPaused: () => paused,
    setPaused(value) {
      paused = value;
      redraw();
    },
    /** Image PNG du plan entier, à taille réelle quand elle reste raisonnable. */
    toBlob() {
      const { width, height } = scene;
      const spanX = (width + height + 6) * halfW;
      const spanY = (width + height + 6) * halfH + 100;
      const scale = Math.min(2, MAX_EXPORT_WIDTH / spanX);
      const [cx, cy] = project(width / 2, height / 2);
      canvas.width = Math.round(spanX * scale);
      canvas.height = Math.round(spanY * scale);
      paint(canvas.width, canvas.height, { x: cx, y: cy - 35 }, scale);
      return new Promise((resolve) => {
        canvas.toBlob((blob) => {
          draw();
          resolve(blob);
        });
      });
    },
  };
}
