// Écrit un plan dans le format d'échange de la fonderie du jeu. Aucun accès à la page.

const FORMAT = "codawar-foundry-plan";
const VERSION = 1;
const MAX_NAME = 24; // limite du jeu

/** layout : résultat de createFactoryLayout ; buildings : « factory.buildings ». */
export function createPlanFile(layout, buildings, name) {
  const machines = layout.buildings
    .filter(({ block }) => block.kind === "craft")
    .map(({ x, y, block }) => ({
      x,
      y,
      type: buildings[block.machine].game_id,
      facing: "east",
      filter: null,
      recipe: getGameRecipe(block),
    }));
  const devices = layout.cells
    .filter((cell) => cell.type !== "belt")
    .map(({ x, y, type, facing, filter }) => ({ x, y, type, facing, filter: filter || null, recipe: null }));
  const conveyors = layout.cells
    .filter((cell) => cell.type === "belt")
    .map(({ x, y, beltLevel, facing, level }) => ({
      x,
      y,
      tier: beltLevel,
      facing,
      ...(level ? { isBridge: true } : {}),
    }));
  return {
    format: FORMAT,
    version: VERSION,
    name: name.slice(0, MAX_NAME).trim(),
    plan: {
      ports: layout.ports,
      gridSize: layout.gridSize,
      machines: [...machines, ...devices],
      conveyors,
    },
  };
}

/** Un alliage raffiné sort de la recette de l'alliage normal, avec un débris plus rare. */
const getGameRecipe = (block) => (block.yieldOnByproduct ? block.byproduct.item : block.item);

/** Même nom de fichier que le jeu : « plan-mon-nom.json ». */
export function getPlanFileName(name) {
  const slug = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `plan-${slug || "fonderie"}.json`;
}
