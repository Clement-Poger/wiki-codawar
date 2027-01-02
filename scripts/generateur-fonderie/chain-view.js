// Schéma de production : une carte par étape, reliées de gauche à droite.

const CARD = { width: 216, height: 118 };
const SMALL = { width: 190, height: 96 };
const RELAY_HEIGHT = 20;
const GAP_X = 104;
const GAP_Y = 18;
const SVG_NS = "http://www.w3.org/2000/svg";

const svg = (name, attributes) => {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes))
    element.setAttribute(key, value);
  return element;
};

/** createCard(bloc) renvoie le contenu de la carte ; formatAmount(quantité) son libellé, ou null. */
export function renderChain(root, layers, { createCard, formatAmount }) {
  const boxes = new Map();
  const sizeOf = (block) =>
    block.kind === "craft"
      ? CARD
      : block.kind === "relay"
        ? { width: 0, height: RELAY_HEIGHT }
        : SMALL;
  const heights = layers.columns.map((column) =>
    column.reduce((sum, block) => sum + sizeOf(block).height + GAP_Y, -GAP_Y),
  );
  const totalHeight = Math.max(...heights);
  let x = 0;
  layers.columns.forEach((column, index) => {
    const width = Math.max(...column.map((block) => sizeOf(block).width));
    let y = (totalHeight - heights[index]) / 2;
    for (const block of column) {
      const { height } = sizeOf(block);
      boxes.set(block.id, { block, x, y, width, height });
      y += height + GAP_Y;
    }
    x += width + GAP_X;
  });
  const totalWidth = x - GAP_X;

  const lines = svg("svg", {
    class: "chain-lines",
    width: totalWidth,
    height: totalHeight,
    viewBox: `0 0 ${totalWidth} ${totalHeight}`,
    "aria-hidden": "true",
  });
  // Répartit les liens sur la hauteur de la carte, dans l'ordre des voisins.
  const getPort = (link, side) => {
    const box = boxes.get(side === "out" ? link.from : link.to);
    const near = (l) => boxes.get(side === "out" ? l.to : l.from).y;
    const group = layers.links
      .filter((l) => (side === "out" ? l.from === link.from : l.to === link.to))
      .sort((a, b) => near(a) - near(b));
    return box.y + (box.height * (group.indexOf(link) + 1)) / (group.length + 1);
  };
  const labels = [];
  for (const link of layers.links) {
    const from = boxes.get(link.from);
    const to = boxes.get(link.to);
    const x1 = from.x + from.width;
    const x2 = to.x;
    const y1 = getPort(link, "out");
    const y2 = getPort(link, "in");
    const curve = `M${x1} ${y1} C${x1 + GAP_X / 2} ${y1} ${x2 - GAP_X / 2} ${y2} ${x2} ${y2}`;
    // Un relais traverse sa colonne en ligne droite.
    const through = to.block.kind === "relay" ? ` H${to.x + to.width}` : "";
    lines.append(
      svg("path", { d: curve + through, class: "chain-belt" }),
      svg("path", { d: curve + through, class: "chain-flow" }),
    );
    if (formatAmount && to.block.kind !== "relay") {
      const label = document.createElement("span");
      label.className = "chain-amount";
      label.textContent = formatAmount(link.amount);
      label.style.right = `${totalWidth - x2 + 6}px`;
      label.style.top = `${y2}px`;
      labels.push(label);
    }
  }

  const canvas = document.createElement("div");
  canvas.className = "chain-canvas";
  canvas.style.width = `${totalWidth}px`;
  canvas.style.height = `${totalHeight}px`;
  canvas.append(lines);
  for (const { block, ...box } of boxes.values()) {
    if (block.kind === "relay") continue;
    const card = createCard(block);
    card.classList.add("chain-card");
    card.style.left = `${box.x}px`;
    card.style.top = `${box.y}px`;
    card.style.width = `${box.width}px`;
    card.style.height = `${box.height}px`;
    canvas.append(card);
  }
  canvas.append(...labels);
  root.replaceChildren(canvas);
}
