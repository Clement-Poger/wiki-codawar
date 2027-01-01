// Décor de l'usine : sol, murs, coulée de lave, cheminées, chaudières, pont roulant, mécaniciens et canard.
// Les images et leur place sont dans « factory.scenery » (foundry-stats.json).

const GROUND = 9; // cases de sol sombre autour de l'usine
const TOP = 230; // place pour les murs et les cheminées, en pixels
const LAVA = { start: -4.5, near: 0.5, far: 3.5, drop: 10 };
const LAVA_FLOWS = [
  { at: 1.4, width: 44, color: "#8f2408", dash: [], speed: 0 },
  { at: 1.1, width: 22, color: "#d9480f", dash: [], speed: 0 },
  { at: 2.3, width: 9, color: "#c93a0c", dash: [60, 40, 110, 52], speed: 20 },
  { at: 3, width: 6, color: "#a52c09", dash: [36, 60, 70, 48], speed: 13 },
  { at: 1, width: 12, color: "#ff8a1f", dash: [90, 30, 44, 26], speed: 16 },
  { at: 1.1, width: 4, color: "#ffd75a", dash: [30, 64, 14, 52], speed: 16 },
];
const FACE = { height: 20, fill: "#2a2120", top: "#3b2f2a", glow: "rgba(255, 122, 26, 0.55)" };
const RAIL = { height: 14, rail: "#d07a2c", post: "#2a1a14" };
const WALK_SPEED = 0.9; // cases par seconde
const REST = 4.5; // secondes de pause au bout de chaque trajet
const POSE = 3; // durée d'une pose pour ceux qui ne marchent pas
const CREW_FPS = 10;
const WALL_LIGHT_EVERY = 5;

/** Nombre stable entre 0 et 1 pour une case : le sol ne change pas d'un dessin à l'autre. */
function getNoise(x, y) {
  const value = Math.imul(x * 374761 + y * 668265, 1274126177);
  return ((value ^ (value >>> 15)) >>> 0) / 4294967296;
}

export function createScenery({ factory, project, assetUrl, loadImage }) {
  const { scenery, floor } = factory;
  const scale = factory.tile.width / scenery.tile_width;
  const at = (x, y) => project(x + 0.5, y + 0.5); // centre d'une case

  function drawFrame(paint, image, frame, [x, y], cut = 0) {
    if (!image) return;
    paint.drawImage(
      image, frame.x + cut, frame.y, frame.width - cut, frame.height,
      x - (frame.anchor_x - cut) * scale, y - frame.anchor_y * scale,
      (frame.width - cut) * scale, frame.height * scale,
    );
  }

  /** Charge les images et prépare le fond d'une usine de « size » cases. */
  async function load(size, ports) {
    const theme = scenery.themes.find((entry) => entry.size >= size) || scenery.themes.at(-1);
    const [floors, walls, props, crewImages] = await Promise.all([
      loadImage(assetUrl(floor.sheet)),
      loadImage(assetUrl(scenery.walls_sheet)),
      Promise.all(scenery.props.map((prop) => loadImage(assetUrl(prop.sheet)))),
      Promise.all(scenery.crew.map((member) => loadImage(assetUrl(member.sheet)))),
    ]);
    return {
      size,
      props,
      back: createBack(size, theme, floors, walls, props),
      crew: placeCrew(size, ports, crewImages),
    };
  }

  /** Vrai pour le décor posé de l'autre côté de la lave, devant l'usine. */
  const isFrontProp = ({ behind }) => behind === "south" || behind === "east";

  /** Dessine les éléments retenus par « filter ». La distance se compte depuis le bord de l'usine. */
  function drawProps(paint, size, images, filter) {
    scenery.props.forEach((prop, index) => {
      if (!filter(prop)) return;
      const along = Math.round(prop.along * (size - 1));
      const across = isFrontProp(prop) ? size - 1 + prop.distance : -prop.distance;
      const isRow = prop.behind === "north" || prop.behind === "south";
      const [x, y] = isRow ? at(along, across) : at(across, along);
      drawFrame(paint, images[index], prop.frame, [x, y - prop.lift * scale]);
    });
  }

  function createBack(size, theme, floors, walls, props) {
    const canvas = document.createElement("canvas");
    const cells = size + GROUND * 2;
    canvas.width = cells * factory.tile.width;
    canvas.height = cells * factory.tile.height + TOP;
    const left = -canvas.width / 2;
    const top = project(-GROUND, -GROUND)[1] - TOP;
    const paint = canvas.getContext("2d");
    paint.translate(-left, -top);
    paint.imageSmoothingEnabled = false;
    const drawTile = (x, y) =>
      drawFrame(paint, floors, theme.floors[getNoise(x, y) < 0.06 ? 1 : 0], at(x, y));

    for (let y = -GROUND; y < size + GROUND; y++)
      for (let x = -GROUND; x < size + GROUND; x++) {
        if (x >= -1 && y >= -1 && x <= size && y <= size) continue;
        const distance = Math.hypot(Math.max(-1 - x, x - size, 0), Math.max(-1 - y, y - size, 0));
        paint.globalAlpha = Math.max(0, 0.42 * (1 - distance / GROUND));
        drawTile(x, y);
      }
    paint.globalAlpha = 1;

    const isBack = (prop) => !isFrontProp(prop);
    drawProps(paint, size, props, (prop) => isBack(prop) && !prop.over_walls);

    // La bordure porte les goulottes et les monte-charges : elle est plus sombre.
    for (let y = -1; y <= size; y++)
      for (let x = -1; x <= size; x++) {
        const isBorder = x < 0 || y < 0 || x >= size || y >= size;
        drawTile(x, y);
        if (!isBorder) continue;
        tracePath(paint, [[x - 0.5, y - 0.5], [x + 0.5, y - 0.5], [x + 0.5, y + 0.5], [x - 0.5, y + 0.5]]);
        paint.fillStyle = "rgba(12, 8, 8, 0.45)";
        paint.fill();
      }
    drawHazardLine(paint, size);
    for (let along = -1; along <= size; along++) {
      const variant = along % WALL_LIGHT_EVERY === 2 ? 1 : 0;
      // Le montant d'un mur n'est dessiné qu'au bout : les panneaux se suivent sans joint.
      drawFrame(paint, walls, theme.walls.x[variant], at(along - 0.5, -1.5), along === -1 ? 0 : 2);
      drawFrame(paint, walls, theme.walls.y[variant], at(-1.5, along - 0.5), along === size ? 0 : 5);
    }
    drawProps(paint, size, props, (prop) => isBack(prop) && prop.over_walls);
    return { canvas, left, top };
  }

  function tracePath(paint, points, drop = 0) {
    paint.beginPath();
    for (const [x, y] of points) {
      const [px, py] = at(x, y);
      paint.lineTo(px, py + drop);
    }
    paint.closePath();
  }

  /** Bande jaune et noire au bord de la surface où l'on peut construire. */
  function drawHazardLine(paint, size) {
    const end = size - 0.44;
    tracePath(paint, [[-0.56, -0.56], [end, -0.56], [end, end], [-0.56, end]]);
    paint.lineWidth = 2.5;
    paint.strokeStyle = "#1b1120";
    paint.stroke();
    paint.strokeStyle = "#f2b632";
    paint.setLineDash([8, 8]);
    paint.stroke();
    paint.setLineDash([]);
  }

  function drawBack(paint, { size, back }, clock) {
    paint.drawImage(back.canvas, back.left, back.top);
    const near = size + LAVA.near;
    const far = size + LAVA.far;
    paint.save();
    tracePath(paint, [[near, LAVA.start], [far, LAVA.start], [far, far], [LAVA.start, far], [LAVA.start, near], [near, near]], LAVA.drop);
    paint.fillStyle = "#5c1607";
    paint.fill();
    paint.clip();
    paint.lineJoin = "round";
    paint.lineCap = "round";
    for (const { at: offset, width, color, dash, speed } of LAVA_FLOWS) {
      const line = size + offset;
      paint.beginPath();
      for (const [x, y] of [[line, LAVA.start], [line, line], [LAVA.start, line]]) {
        const [px, py] = at(x, y);
        paint.lineTo(px, py + LAVA.drop);
      }
      paint.lineWidth = width;
      paint.strokeStyle = color;
      paint.setLineDash(dash);
      paint.lineDashOffset = -clock * speed;
      paint.stroke();
    }
    paint.restore();

    // Tranche de la plateforme, éclairée par la lave.
    const corners = [at(-1.5, near), at(near, near), at(near, -1.5)];
    for (const [from, height, color] of [[0, FACE.height, FACE.fill], [0, 3, FACE.top], [FACE.height - 4, 4, FACE.glow]]) {
      paint.beginPath();
      for (const [x, y] of corners) paint.lineTo(x, y + from);
      for (const [x, y] of [...corners].reverse()) paint.lineTo(x, y + from + height);
      paint.closePath();
      paint.fillStyle = color;
      paint.fill();
    }
  }

  /** Garde-corps des deux côtés ouverts, devant tout le reste. */
  function drawFront(paint, { size, props }) {
    const edge = size + 0.5;
    const sides = [(along) => at(along, edge), (along) => at(edge, along)];
    for (const side of sides) {
      const [from, to] = [side(-1.5), side(edge)];
      for (const height of [RAIL.height, RAIL.height / 2]) {
        paint.beginPath();
        paint.moveTo(from[0], from[1] - height);
        paint.lineTo(to[0], to[1] - height);
        paint.lineWidth = 2;
        paint.strokeStyle = RAIL.rail;
        paint.stroke();
      }
      paint.fillStyle = RAIL.post;
      for (let along = -1.5; along <= edge; along++) {
        const [x, y] = side(along);
        paint.fillRect(x - 1, y - RAIL.height, 2, RAIL.height);
      }
    }
    drawProps(paint, size, props, isFrontProp);
  }

  // --- Équipe ---

  /** Plus longue suite de cases libres sur un côté, entre les goulottes et les monte-charges. */
  function findFreeRun(size, side, taken) {
    const cellAt = {
      south: (along) => [along, size], east: (along) => [size, along],
      north: (along) => [along, -1], west: (along) => [-1, along],
    }[side];
    let best = [];
    let run = [];
    for (let along = 0; along < size; along++) {
      const cell = cellAt(along);
      run = taken.has(cell.join()) ? [] : [...run, cell];
      if (run.length > best.length) best = run;
    }
    return best;
  }

  function placeCrew(size, ports, images) {
    const taken = new Set(ports.map(({ x, y }) => `${x},${y}`));
    return scenery.crew.flatMap((member, index) => {
      const run = findFreeRun(size, member.side, taken);
      if (!images[index] || run.length < 3) return [];
      const route = member.spot ? [member.spot === "end" ? run.at(-1) : run[0]] : [run[0], run.at(-1)];
      return [{ member, image: images[index], route }];
    });
  }

  function getPose({ member, route: [from, to] }, clock) {
    const time = clock + member.phase;
    const restAt = (duration) => member.rest[Math.floor(time / duration) % member.rest.length];
    if (!to) return { cell: from, action: restAt(POSE), direction: 1 };
    const walk = Math.hypot(to[0] - from[0], to[1] - from[1]) / WALK_SPEED;
    const leg = walk + REST;
    const inLoop = time % (leg * 2);
    const [start, end] = inLoop < leg ? [from, to] : [to, from];
    const done = Math.min(1, (inLoop % leg) / walk);
    const [dx, dy] = [end[0] - start[0], end[1] - start[1]];
    // Sens des images du jeu : 0 vers le sud, puis est, nord, ouest.
    const direction = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 1 : 3) : dy >= 0 ? 0 : 2;
    return {
      cell: [start[0] + dx * done, start[1] + dy * done],
      action: done < 1 ? member.walk : restAt(leg),
      direction,
    };
  }

  /** L'équipe à cet instant : chacun avec sa profondeur, pour passer derrière les machines. */
  function getCrew({ crew }, clock) {
    return crew.map((entry) => {
      const { member, image } = entry;
      const { cell, action, direction } = getPose(entry, clock);
      const row = direction * member.actions.length + member.actions.indexOf(action);
      const frame = {
        x: (Math.floor(clock * CREW_FPS) % member.frames) * member.frame_width,
        y: row * member.frame_height,
        width: member.frame_width,
        height: member.frame_height,
        anchor_x: member.frame_width / 2,
        anchor_y: member.anchor_y,
      };
      return {
        depth: Math.round(cell[0]) + Math.round(cell[1]) + 0.45,
        draw: (paint) => drawFrame(paint, image, frame, at(...cell)),
      };
    });
  }

  return { load, drawBack, drawFront, getCrew };
}
