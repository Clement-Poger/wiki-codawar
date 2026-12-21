const dataPaths = {
  talents: new URL("../../data/talents/talents.json", import.meta.url),
  names: new URL("../../data/talents/talents-X.json", import.meta.url),
  effects: new URL("../../data/talents/talents-Y.json", import.meta.url),
  locale: new URL("../../data/talents/talents-Z.json", import.meta.url),
  prices: new URL("../../data/talents/talents-prices.json", import.meta.url)
};
const pixiModuleUrl = "https://cdn.jsdelivr.net/npm/pixi.js@7.4.3/+esm";
const branchColors = {
  root: 0xffe26b,
  trunk: 0xffc857,
  tokens: 0x8e8bff,
  bits: 0x6fe3ae
};

const elements = {
  viewport: document.querySelector("[data-map-viewport]"),
  status: document.querySelector("[data-map-status]"),
  count: document.querySelector("[data-talent-count]"),
  search: document.querySelector("[data-talent-search]"),
  results: document.querySelector("[data-search-results]"),
  zoomIn: document.querySelector("[data-zoom-in]"),
  zoomOut: document.querySelector("[data-zoom-out]"),
  fit: document.querySelector("[data-fit-map]"),
  name: document.querySelector("[data-detail-name]"),
  description: document.querySelector("[data-detail-description]"),
  branch: document.querySelector("[data-detail-branch]"),
  level: document.querySelector("[data-detail-level]"),
  ring: document.querySelector("[data-detail-ring]"),
  price: document.querySelector("[data-detail-price]"),
  requirement: document.querySelector("[data-detail-requirement]"),
  id: document.querySelector("[data-detail-id]")
};

let pixiApp;
let world;
let nodesById;
let nodeDataById;
let recordsById;
let routeAdjacency;
let routeRootByNode;
let linkGeometryByKey;
let mapRecords;
let mapBounds;
let latestSelectionPayload;
let pendingSearchQuery = "";
let activePathGraphics;
let routePulseGraphics;
let beamPulseGraphics;
let routePulseSamples = [];
let routePulseDistance = 0;
let animatedTalentGlows = [];
let animatedBeamLinks = [];
let isDragging = false;
let hasMovedMap = false;
let dragStart;

function assertElements() {
  if (!elements.viewport || !elements.status) {
    throw new Error("La zone de canevas ou son état de chargement est absent.");
  }
}

async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Impossible de charger ${path} (${response.status}).`);
  }
  return response.json();
}

function formatCurrencyAmount(currency, amount) {
  const labels = { tokens: "tokens", bits: "bits" };
  return `${new Intl.NumberFormat("fr-FR").format(amount)} ${labels[currency] || currency}`;
}

function formatPrice(price) {
  if (!price || Object.keys(price).length === 0) {
    return "Aucun coût suivant";
  }
  return Object.entries(price)
    .map(([currency, amount]) => formatCurrencyAmount(currency, amount))
    .join(" + ");
}

function getDescription(node, data) {
  const variants = data.effects[node.id];
  if (variants && typeof variants === "object") {
    const levelDescription = variants[String(node.maxLevel)];
    if (levelDescription) {
      return levelDescription;
    }
    const lastDescription = Object.values(variants).at(-1);
    if (lastDescription) {
      return lastDescription;
    }
  }

  if (node.effect?.kind === "lock") {
    return node.id === "root"
      ? data.locale.nodes.rootEffect
      : data.locale.nodes.lockEffect;
  }

  const ruleKey = node.effect?.rule || node.effect?.key || node.id.split(".").at(-1);
  const rule = data.locale.nodes.rules?.[ruleKey];
  if (rule?.description) {
    return rule.description;
  }

  const effect = node.effect;
  if (effect && typeof effect === "object") {
    return Object.entries(effect)
      .filter(([key]) => key !== "kind")
      .map(([key, value]) => `${key} : ${value}`)
      .join(" · ") || "Talent de progression";
  }
  return "Talent de progression";
}

function makeRecord(node, data) {
  const savedProgress = data.prices[node.id];
  return {
    node,
    name: data.names[node.id] || (node.id === "root" ? data.locale.nodes.root : node.id),
    description: getDescription(node, data),
    progress: Number.isFinite(savedProgress?.level) ? savedProgress.level : 0,
    price: savedProgress?.nextPrice,
    color: branchColors[node.part] || 0xc3c5d3
  };
}

function publishSelection(record, path) {
  const toTalent = selectedRecord => ({
    id: selectedRecord.node.id,
    name: selectedRecord.name,
    color: `#${selectedRecord.color.toString(16).padStart(6, "0")}`,
    kind: selectedRecord.node.kind,
    part: selectedRecord.node.part,
    subBranch: selectedRecord.node.subBranch,
    description: selectedRecord.description,
    progress: selectedRecord.progress,
    maxLevel: selectedRecord.node.maxLevel,
    ring: selectedRecord.node.ring,
    price: selectedRecord.price,
    requiredLevels: selectedRecord.node.requiredLevels
  });
  latestSelectionPayload = {
    type: "codawar-talent-selected",
    talent: toTalent(record),
    path: path.map(id => toTalent(recordsById.get(id)))
  };
  if (window.parent !== window) {
    window.parent.postMessage(latestSelectionPayload, window.location.origin);
  }
}

function setStatus(message, isError = false) {
  if (!elements.status) {
    return;
  }
  elements.status.textContent = message;
  elements.status.dataset.state = isError ? "error" : "loading";
  elements.status.hidden = false;
}

function getLinkKey(fromId, toId) {
  return [fromId, toId].sort().join("|");
}

function traceLink(graphics, fromId, toId) {
  const link = linkGeometryByKey.get(getLinkKey(fromId, toId));
  const target = nodeDataById.get(toId).position;
  if (!link || link.type !== "curve") {
    graphics.lineTo(target.x, target.y);
    return;
  }

  const isForward = link.fromId === fromId;
  const control1 = isForward ? link.control1 : link.control2;
  const control2 = isForward ? link.control2 : link.control1;
  graphics.bezierCurveTo(
    control1.x,
    control1.y,
    control2.x,
    control2.y,
    target.x,
    target.y
  );
}

function getLinkPoint(fromId, toId, progress) {
  const from = nodeDataById.get(fromId).position;
  const to = nodeDataById.get(toId).position;
  const link = linkGeometryByKey.get(getLinkKey(fromId, toId));
  if (!link || link.type !== "curve") {
    return {
      x: from.x + (to.x - from.x) * progress,
      y: from.y + (to.y - from.y) * progress
    };
  }

  const isForward = link.fromId === fromId;
  const control1 = isForward ? link.control1 : link.control2;
  const control2 = isForward ? link.control2 : link.control1;
  const inverse = 1 - progress;
  return {
    x: inverse ** 3 * from.x
      + 3 * inverse ** 2 * progress * control1.x
      + 3 * inverse * progress ** 2 * control2.x
      + progress ** 3 * to.x,
    y: inverse ** 3 * from.y
      + 3 * inverse ** 2 * progress * control1.y
      + 3 * inverse * progress ** 2 * control2.y
      + progress ** 3 * to.y
  };
}

function makeRoutePulseSamples(path) {
  const samples = [];
  let distance = 0;
  let previous = nodeDataById.get(path[0]).position;
  for (let index = 1; index < path.length; index += 1) {
    for (let step = 1; step <= 16; step += 1) {
      const point = getLinkPoint(path[index - 1], path[index], step / 16);
      distance += Math.hypot(point.x - previous.x, point.y - previous.y);
      samples.push({ ...point, distance });
      previous = point;
    }
  }
  return { samples, distance };
}

function drawRegularPolygon(graphics, sides, radius, rotation = 0) {
  const points = [];
  for (let index = 0; index < sides; index += 1) {
    const angle = rotation + (index / sides) * Math.PI * 2;
    points.push(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  graphics.drawPolygon(points);
}

function showSelection(record) {
  const path = findPathFromRoot(record.node.id);
  const pathIds = new Set(path);

  for (const [id, displayObject] of nodesById) {
    displayObject.pathHalo.visible = pathIds.has(id);
    displayObject.selectionHalo.visible = id === record.node.id;
  }

  activePathGraphics.clear();
  routePulseGraphics.clear();
  routePulseSamples = [];
  routePulseDistance = 0;
  if (path.length > 1) {
    const firstPoint = nodeDataById.get(path[0]).position;
    const drawRoute = () => {
      activePathGraphics.moveTo(firstPoint.x, firstPoint.y);
      for (let index = 1; index < path.length; index += 1) {
        traceLink(activePathGraphics, path[index - 1], path[index]);
      }
    };
    activePathGraphics.lineStyle(36, 0x236cb0, 0.42);
    drawRoute();
    activePathGraphics.lineStyle(18, 0x4caeff, 0.98);
    drawRoute();
    routePulseSamples = makeRoutePulseSamples(path).samples;
  } else if (path.length === 1) {
    const point = nodeDataById.get(path[0]).position;
    activePathGraphics.lineStyle(12, 0x4caeff, 0.98);
    activePathGraphics.drawCircle(point.x, point.y, 76);
  }

  if (elements.name) elements.name.textContent = record.name;
  if (elements.description) elements.description.textContent = record.description;
  if (elements.branch) {
    elements.branch.textContent = [record.node.part, record.node.subBranch]
      .filter(Boolean)
      .join(" · ") || "—";
  }
  if (elements.level) elements.level.textContent = `${record.progress} / ${record.node.maxLevel}`;
  if (elements.ring) elements.ring.textContent = record.node.ring ?? "—";
  if (elements.price) elements.price.textContent = formatPrice(record.price);
  if (elements.requirement) {
    elements.requirement.textContent = record.node.requiredLevels
      ? `${new Intl.NumberFormat("fr-FR").format(record.node.requiredLevels)} niveaux`
      : "Aucun";
  }
  if (elements.id) elements.id.textContent = record.node.id;
  publishSelection(record, path);
}

function findPathFromRoot(targetId) {
  const rootId = routeRootByNode.get(targetId);
  if (!rootId) {
    return [];
  }
  if (targetId === rootId) {
    return [rootId];
  }

  const queue = [rootId];
  const previous = new Map([[rootId, null]]);
  for (let index = 0; index < queue.length; index += 1) {
    const currentId = queue[index];
    for (const neighborId of routeAdjacency.get(currentId) || []) {
      if (!nodeDataById.has(neighborId) || previous.has(neighborId)) {
        continue;
      }
      previous.set(neighborId, currentId);
      if (neighborId === targetId) {
        const path = [targetId];
        let parentId = currentId;
        while (parentId !== null) {
          path.unshift(parentId);
          parentId = previous.get(parentId);
        }
        return path;
      }
      queue.push(neighborId);
    }
  }
  return [];
}

window.addEventListener("message", event => {
  if (event.source !== window.parent || event.origin !== window.location.origin) {
    return;
  }
  if (event.data?.type === "codawar-talent-parent-ready") {
    if (latestSelectionPayload) {
      window.parent.postMessage(latestSelectionPayload, window.location.origin);
    }
  } else if (event.data?.type === "codawar-talent-search") {
    pendingSearchQuery = event.data.query;
    postSearchResults();
  } else if (event.data?.type === "codawar-talent-select") {
    const record = recordsById?.get(event.data.id);
    if (record) {
      showSelection(record);
      centerOn(record);
    }
  }
});

function postSearchResults() {
  if (!mapRecords) {
    return;
  }
  const normalizedQuery = pendingSearchQuery.trim().toLocaleLowerCase("fr");
  const matches = normalizedQuery
    ? mapRecords
      .filter(record => `${record.name} ${record.description} ${record.node.id}`.toLocaleLowerCase("fr").includes(normalizedQuery))
      .map(record => ({
        id: record.node.id,
        name: record.name,
        meta: `${record.node.part} · anneau ${record.node.ring}`
      }))
    : [];
  window.parent.postMessage({
    type: "codawar-talent-search-results",
    matches
  }, window.location.origin);
}

function buildRouteAdjacency(nodes) {
  const adjacency = new Map(nodes.map(({ id }) => [id, new Set()]));
  for (const node of nodes) {
    for (const neighborId of node.neighbors || []) {
      if (!adjacency.has(neighborId)) {
        continue;
      }
      adjacency.get(node.id).add(neighborId);
      adjacency.get(neighborId).add(node.id);
    }
  }

  const components = [];
  const visited = new Set();
  for (const node of nodes) {
    if (visited.has(node.id)) {
      continue;
    }
    const component = [];
    const queue = [node.id];
    visited.add(node.id);
    for (let index = 0; index < queue.length; index += 1) {
      const currentId = queue[index];
      component.push(currentId);
      for (const neighborId of adjacency.get(currentId)) {
        if (!visited.has(neighborId)) {
          visited.add(neighborId);
          queue.push(neighborId);
        }
      }
    }
    components.push(component);
  }

  routeRootByNode = new Map();
  for (const component of components) {
    const rootId = component.find(id => nodeDataById.get(id).kind === "root")
      || component.find(id => nodeDataById.get(id).kind === "hub")
      || component.slice().sort((firstId, secondId) => (
        nodeDataById.get(firstId).ring - nodeDataById.get(secondId).ring
      ))[0];
    for (const id of component) {
      routeRootByNode.set(id, rootId);
    }
  }
  return adjacency;
}

function findOrbitLoopEdges(nodes) {
  const orbitGroups = new Map();
  for (const node of nodes) {
    if (!node.orbit) {
      continue;
    }
    const orbitKey = `${node.orbit.x},${node.orbit.y}`;
    if (!orbitGroups.has(orbitKey)) {
      orbitGroups.set(orbitKey, []);
    }
    orbitGroups.get(orbitKey).push(node);
  }

  const loopEdges = new Set();
  for (const group of orbitGroups.values()) {
    const groupIds = new Set(group.map(node => node.id));
    const edges = new Set();
    const degrees = new Map(group.map(node => [node.id, 0]));
    for (const node of group) {
      for (const neighborId of node.neighbors || []) {
        if (groupIds.has(neighborId) && neighborId !== node.id) {
          edges.add(getLinkKey(node.id, neighborId));
        }
      }
    }

    if (group.length < 3 || edges.size !== group.length) {
      continue;
    }
    for (const key of edges) {
      const [firstId, secondId] = key.split("|");
      degrees.set(firstId, degrees.get(firstId) + 1);
      degrees.set(secondId, degrees.get(secondId) + 1);
    }
    if ([...degrees.values()].some(degree => degree !== 2)) {
      continue;
    }
    for (const key of edges) {
      loopEdges.add(key);
    }
  }
  return loopEdges;
}

function createOrbitLink(fromNode, toNode) {
  const center = fromNode.orbit;
  const from = fromNode.position;
  const to = toNode.position;
  const startAngle = Math.atan2(from.y - center.y, from.x - center.x);
  const endAngle = Math.atan2(to.y - center.y, to.x - center.x);
  const delta = Math.atan2(
    Math.sin(endAngle - startAngle),
    Math.cos(endAngle - startAngle)
  );
  const radius = (
    Math.hypot(from.x - center.x, from.y - center.y)
    + Math.hypot(to.x - center.x, to.y - center.y)
  ) / 2;
  const tangent = (4 / 3) * Math.tan(delta / 4) * radius;
  return {
    type: "curve",
    fromId: fromNode.id,
    toId: toNode.id,
    control1: {
      x: from.x - Math.sin(startAngle) * tangent,
      y: from.y + Math.cos(startAngle) * tangent
    },
    control2: {
      x: to.x + Math.sin(endAngle) * tangent,
      y: to.y - Math.cos(endAngle) * tangent
    }
  };
}

function createStarfield(PIXI, nodes) {
  const positions = nodes.map(node => node.position);
  const minX = Math.min(...positions.map(point => point.x));
  const maxX = Math.max(...positions.map(point => point.x));
  const minY = Math.min(...positions.map(point => point.y));
  const maxY = Math.max(...positions.map(point => point.y));
  const paddingX = (maxX - minX) * 0.13;
  const paddingY = (maxY - minY) * 0.13;
  let seed = 0x5eed1234;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const stars = new PIXI.Graphics();

  stars.beginFill(0x8196c9, 0.13);
  for (let index = 0; index < 280; index += 1) {
    const x = minX - paddingX + random() * (maxX - minX + paddingX * 2);
    const y = minY - paddingY + random() * (maxY - minY + paddingY * 2);
    stars.drawCircle(x, y, 5 + random() * 12);
  }
  stars.endFill();

  stars.beginFill(0xc3d8ff, 0.22);
  for (let index = 0; index < 36; index += 1) {
    const x = minX - paddingX + random() * (maxX - minX + paddingX * 2);
    const y = minY - paddingY + random() * (maxY - minY + paddingY * 2);
    stars.drawCircle(x, y, 14 + random() * 18);
  }
  stars.endFill();
  return stars;
}

function centerOn(record) {
  const point = record.node.position;
  world.position.set(
    pixiApp.screen.width / 2 - point.x * world.scale.x,
    pixiApp.screen.height / 2 - point.y * world.scale.y
  );
  clampWorldPosition();
  hasMovedMap = true;
}

function clampWorldPosition() {
  if (!mapBounds || !pixiApp || !world) {
    return;
  }
  const scale = world.scale.x;
  const scaledWidth = (mapBounds.maxX - mapBounds.minX) * scale;
  const scaledHeight = (mapBounds.maxY - mapBounds.minY) * scale;
  const x = scaledWidth <= pixiApp.screen.width
    ? (pixiApp.screen.width - (mapBounds.minX + mapBounds.maxX) * scale) / 2
    : Math.min(
      -mapBounds.minX * scale,
      Math.max(pixiApp.screen.width - mapBounds.maxX * scale, world.x)
    );
  const y = scaledHeight <= pixiApp.screen.height
    ? (pixiApp.screen.height - (mapBounds.minY + mapBounds.maxY) * scale) / 2
    : Math.min(
      -mapBounds.minY * scale,
      Math.max(pixiApp.screen.height - mapBounds.maxY * scale, world.y)
    );
  world.position.set(x, y);
}

function fitMap(viewportWidth = pixiApp.screen.width, viewportHeight = pixiApp.screen.height) {
  const { minX, maxX, minY, maxY } = mapBounds;
  const scale = Math.min(
    viewportWidth / Math.max(1, maxX - minX),
    viewportHeight / Math.max(1, maxY - minY),
    1.2
  );
  world.scale.set(Math.max(0.012, scale));
  const scaledWidth = (maxX - minX) * scale;
  const scaledHeight = (maxY - minY) * scale;
  world.position.set(
    (viewportWidth - scaledWidth) / 2 - minX * scale,
    (viewportHeight - scaledHeight) / 2 - minY * scale
  );
  hasMovedMap = false;
}

function zoomAt(screenX, screenY, factor) {
  const previousScale = world.scale.x;
  const nextScale = Math.min(2.4, Math.max(0.012, previousScale * factor));
  const mapX = (screenX - world.x) / previousScale;
  const mapY = (screenY - world.y) / previousScale;
  world.scale.set(nextScale);
  world.position.set(screenX - mapX * nextScale, screenY - mapY * nextScale);
  clampWorldPosition();
  hasMovedMap = true;
}

function pointFromEvent(event) {
  const bounds = pixiApp.view.getBoundingClientRect();
  return {
    x: (event.clientX - bounds.left) * (pixiApp.screen.width / bounds.width),
    y: (event.clientY - bounds.top) * (pixiApp.screen.height / bounds.height)
  };
}

function drawMap(PIXI, nodes) {
  const viewportBounds = elements.viewport.getBoundingClientRect();
  pixiApp = new PIXI.Application({
    width: Math.max(1, Math.round(viewportBounds.width)),
    height: Math.max(1, Math.round(viewportBounds.height)),
    backgroundAlpha: 0,
    antialias: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    autoDensity: true
  });
  elements.viewport.prepend(pixiApp.view);

  world = new PIXI.Container();
  pixiApp.stage.addChild(world);
  world.addChild(createStarfield(PIXI, nodes));
  const edgeGlowLayer = new PIXI.Graphics();
  world.addChild(edgeGlowLayer);
  const edgeLayer = new PIXI.Graphics();
  world.addChild(edgeLayer);
  const edgeCoreLayer = new PIXI.Graphics();
  world.addChild(edgeCoreLayer);
  beamPulseGraphics = new PIXI.Graphics();
  world.addChild(beamPulseGraphics);
  activePathGraphics = new PIXI.Graphics();
  world.addChild(activePathGraphics);
  routePulseGraphics = new PIXI.Graphics();
  world.addChild(routePulseGraphics);

  nodeDataById = new Map(nodes.map(node => [node.id, node]));
  const nodePositions = nodes.map(node => node.position);
  const mapPadding = 200;
  mapBounds = {
    minX: Math.min(...nodePositions.map(point => point.x)) - mapPadding,
    maxX: Math.max(...nodePositions.map(point => point.x)) + mapPadding,
    minY: Math.min(...nodePositions.map(point => point.y)) - mapPadding,
    maxY: Math.max(...nodePositions.map(point => point.y)) + mapPadding
  };
  routeAdjacency = buildRouteAdjacency(nodes);
  linkGeometryByKey = new Map();
  const orbitLoopEdges = findOrbitLoopEdges(nodes);
  const drawnEdges = new Set();
  edgeGlowLayer.lineStyle(38, 0x356cff, 0.14);
  edgeLayer.lineStyle(12, 0x648dff, 0.62);
  edgeCoreLayer.lineStyle(3.5, 0xc3ddff, 0.72);
  for (const node of nodes) {
    for (const neighborId of node.neighbors || []) {
      const neighbor = nodeDataById.get(neighborId);
      if (!neighbor) {
        continue;
      }
      const edgeKey = [node.id, neighborId].sort().join("|");
      if (drawnEdges.has(edgeKey)) {
        continue;
      }
      drawnEdges.add(edgeKey);
      if (drawnEdges.size % 3 === 1) {
        animatedBeamLinks.push({
          fromId: node.id,
          toId: neighborId,
          phase: drawnEdges.size * 0.618
        });
      }
      const geometry = orbitLoopEdges.has(edgeKey)
        ? createOrbitLink(node, neighbor)
        : { type: "line", fromId: node.id, toId: neighborId };
      linkGeometryByKey.set(edgeKey, geometry);
      edgeGlowLayer.moveTo(node.position.x, node.position.y);
      traceLink(edgeGlowLayer, node.id, neighborId);
      edgeLayer.moveTo(node.position.x, node.position.y);
      traceLink(edgeLayer, node.id, neighborId);
      edgeCoreLayer.moveTo(node.position.x, node.position.y);
      traceLink(edgeCoreLayer, node.id, neighborId);
    }
  }

  nodesById = new Map();
  let talentIndex = 0;
  for (const node of nodes) {
    const record = recordsById.get(node.id);
    const isRootTalent = node.kind === "root" || node.kind === "hub";
    const radius = isRootTalent ? 46 : 38;
    const marker = new PIXI.Container();
    marker.position.set(node.position.x, node.position.y);
    marker.eventMode = "static";
    marker.cursor = "pointer";

    const pathHalo = new PIXI.Graphics();
    pathHalo.lineStyle(14, 0x4caeff, 0.95);
    pathHalo.beginFill(0x4caeff, 0.2);
    pathHalo.drawCircle(0, 0, radius + 12);
    pathHalo.endFill();
    pathHalo.visible = false;
    marker.addChild(pathHalo);

    const glow = new PIXI.Graphics();
    glow.beginFill(record.color, 0.12);
    glow.drawCircle(0, 0, radius * 1.65);
    glow.endFill();
    marker.addChild(glow);
    animatedTalentGlows.push({
      graphic: glow,
      phase: talentIndex * 0.73
    });
    talentIndex += 1;

    const circle = new PIXI.Graphics();
    circle.lineStyle(isRootTalent ? 10 : 8, 0xe9efff, 0.88);
    circle.beginFill(record.color, 0.92);
    if (isRootTalent) {
      const points = [];
      for (let index = 0; index < 12; index += 1) {
        const angle = (index / 12) * Math.PI * 2 - Math.PI / 2;
        const pointRadius = index % 2 === 0 ? radius : radius * 0.72;
        points.push(Math.cos(angle) * pointRadius, Math.sin(angle) * pointRadius);
      }
      circle.drawPolygon(points);
    } else {
      drawRegularPolygon(circle, 4, radius, Math.PI / 4);
    }
    circle.endFill();
    marker.addChild(circle);

    const core = new PIXI.Graphics();
    core.beginFill(0xffffff, 0.56);
    core.drawCircle(-radius * 0.22, -radius * 0.22, Math.max(4, radius * 0.12));
    core.endFill();
    marker.addChild(core);

    const halo = new PIXI.Graphics();
    halo.lineStyle(8, 0xfff36b, 1);
    halo.drawCircle(0, 0, radius + 16);
    halo.visible = false;
    marker.addChild(halo);
    marker.pathHalo = pathHalo;
    marker.selectionHalo = halo;
    marker.on("pointerover", () => marker.scale.set(1.16));
    marker.on("pointerout", () => marker.scale.set(1));
    marker.on("pointertap", () => {
      showSelection(record);
      if (elements.search) elements.search.value = "";
      if (elements.results) elements.results.hidden = true;
    });
    world.addChild(marker);
    nodesById.set(node.id, marker);
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  pixiApp.ticker.add(ticker => {
    if (!reduceMotion) {
      const time = ticker.lastTime;
      edgeGlowLayer.alpha = 0.82 + Math.sin(time / 420) * 0.18;
      for (const { graphic, phase } of animatedTalentGlows) {
        const pulse = (Math.sin(time / 520 + phase) + 1) / 2;
        graphic.alpha = 0.55 + pulse * 0.45;
        graphic.scale.set(0.82 + pulse * 0.28);
      }

      beamPulseGraphics.clear();
      for (const { fromId, toId, phase } of animatedBeamLinks) {
        const progress = (time / 6800 + phase) % 1;
        const point = getLinkPoint(fromId, toId, progress);
        const shimmer = (Math.sin(time / 180 + phase) + 1) / 2;
        beamPulseGraphics.beginFill(0x62aaff, 0.18 + shimmer * 0.14);
        beamPulseGraphics.drawCircle(point.x, point.y, 13 + shimmer * 5);
        beamPulseGraphics.endFill();
        beamPulseGraphics.beginFill(0xe6f6ff, 0.72 + shimmer * 0.26);
        beamPulseGraphics.drawCircle(point.x, point.y, 3.5 + shimmer * 2);
        beamPulseGraphics.endFill();
      }
    }
    if (reduceMotion || routePulseSamples.length < 2) {
      return;
    }
    const totalDistance = routePulseSamples[routePulseSamples.length - 1].distance;
    routePulseDistance = (routePulseDistance + ticker.deltaMS * 0.32) % totalDistance;
    let rightIndex = 0;
    while (
      rightIndex < routePulseSamples.length - 1
      && routePulseSamples[rightIndex].distance < routePulseDistance
    ) {
      rightIndex += 1;
    }
    const right = routePulseSamples[rightIndex];
    const left = routePulseSamples[Math.max(0, rightIndex - 1)];
    const segmentLength = right.distance - left.distance || 1;
    const amount = (routePulseDistance - left.distance) / segmentLength;
    const x = left.x + (right.x - left.x) * amount;
    const y = left.y + (right.y - left.y) * amount;
    routePulseGraphics.clear();
    routePulseGraphics.beginFill(0x63bdff, 0.2);
    routePulseGraphics.drawCircle(x, y, 54);
    routePulseGraphics.endFill();
    routePulseGraphics.beginFill(0xd8f3ff, 0.96);
    routePulseGraphics.drawCircle(x, y, 17);
    routePulseGraphics.endFill();
  });

  pixiApp.stage.eventMode = "static";
  pixiApp.stage.hitArea = pixiApp.screen;
  pixiApp.stage.on("pointerdown", event => {
    if (event.target !== pixiApp.stage) {
      return;
    }
    isDragging = true;
    dragStart = {
      x: event.data.global.x,
      y: event.data.global.y,
      worldX: world.x,
      worldY: world.y
    };
  });
  pixiApp.stage.on("pointermove", event => {
    if (!isDragging) {
      return;
    }
    world.position.set(
      dragStart.worldX + event.data.global.x - dragStart.x,
      dragStart.worldY + event.data.global.y - dragStart.y
    );
    clampWorldPosition();
    hasMovedMap = true;
  });
  pixiApp.stage.on("pointerup", () => { isDragging = false; });
  pixiApp.stage.on("pointerupoutside", () => { isDragging = false; });

  pixiApp.view.addEventListener("wheel", event => {
    event.preventDefault();
    const point = pointFromEvent(event);
    zoomAt(point.x, point.y, event.deltaY < 0 ? 1.15 : 1 / 1.15);
  }, { passive: false });

  let resizeFrame = 0;
  const resizeMap = () => {
    const width = Math.max(1, Math.round(elements.viewport.clientWidth));
    const height = Math.max(1, Math.round(elements.viewport.clientHeight));
    pixiApp.renderer.resize(width, height);
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      if (!hasMovedMap) {
        fitMap(width, height);
      }
    });
  };
  const resizeObserver = new ResizeObserver(resizeMap);
  resizeObserver.observe(elements.viewport);
  window.addEventListener("resize", resizeMap);
  window.visualViewport?.addEventListener("resize", resizeMap);
  requestAnimationFrame(() => fitMap());
}

function renderSearchResults(query) {
  if (!elements.results) {
    return;
  }
  const normalizedQuery = query.trim().toLocaleLowerCase("fr");
  if (!normalizedQuery) {
    elements.results.hidden = true;
    elements.results.replaceChildren();
    return;
  }

  const matches = mapRecords
    .filter(record => `${record.name} ${record.description} ${record.node.id}`.toLocaleLowerCase("fr").includes(normalizedQuery))
    .slice(0, 12);
  elements.results.replaceChildren();
  elements.results.hidden = matches.length === 0;

  for (const record of matches) {
    const button = document.createElement("button");
    button.className = "talent-search-result";
    button.type = "button";
    const title = document.createElement("span");
    title.textContent = record.name;
    const meta = document.createElement("small");
    meta.textContent = `${record.node.part} · anneau ${record.node.ring}`;
    button.append(title, meta);
    button.addEventListener("click", () => {
      showSelection(record);
      centerOn(record);
      elements.results.hidden = true;
      elements.search.value = record.name;
    });
    elements.results.append(button);
  }
}

async function initialize() {
  try {
    assertElements();
    setStatus("Chargement de PixiJS et des données…");
    const [PIXI, talents, names, effects, locale, prices] = await Promise.all([
      import(pixiModuleUrl),
      loadJson(dataPaths.talents),
      loadJson(dataPaths.names),
      loadJson(dataPaths.effects),
      loadJson(dataPaths.locale),
      loadJson(dataPaths.prices)
    ]);

    if (!Array.isArray(talents) || talents.length === 0) {
      throw new Error("Le fichier des talents ne contient aucun nœud.");
    }
    const data = { names, effects, locale, prices };
    mapRecords = talents.map(node => makeRecord(node, data));
    recordsById = new Map(mapRecords.map(record => [record.node.id, record]));
    if (pendingSearchQuery) {
      postSearchResults();
    }
    nodesById = new Map();
    if (elements.count) {
      elements.count.textContent = `${talents.length} talents · Tous affichés`;
    }
    elements.status.hidden = true;

    drawMap(PIXI, talents);
    showSelection(mapRecords.find(({ node }) => node.id === "root") || mapRecords[0]);
    if (elements.search) {
      elements.search.addEventListener("input", () => renderSearchResults(elements.search.value));
    }
    if (elements.zoomIn) {
      elements.zoomIn.addEventListener("click", () => zoomAt(pixiApp.screen.width / 2, pixiApp.screen.height / 2, 1.25));
    }
    if (elements.zoomOut) {
      elements.zoomOut.addEventListener("click", () => zoomAt(pixiApp.screen.width / 2, pixiApp.screen.height / 2, 0.8));
    }
    if (elements.fit) elements.fit.addEventListener("click", fitMap);
    elements.viewport.addEventListener("keydown", event => {
      if (event.key === "+" || event.key === "=") {
        zoomAt(pixiApp.screen.width / 2, pixiApp.screen.height / 2, 1.25);
      } else if (event.key === "-") {
        zoomAt(pixiApp.screen.width / 2, pixiApp.screen.height / 2, 0.8);
      } else if (event.key === "0") {
        fitMap();
      }
    });
  } catch (error) {
    console.error("Impossible d’initialiser la carte des talents.", error);
    setStatus("La carte n’a pas pu être chargée. Vérifiez la connexion et les fichiers de données, puis actualisez la page.", true);
    if (elements.count) elements.count.textContent = "Erreur de chargement";
  }
}

initialize();
