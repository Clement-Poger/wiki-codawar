import {
  formatBugArrival,
  getBugPageUrl,
  loadBugsData
} from "./shared/site.js";

const nameCollator = new Intl.Collator("fr", { sensitivity: "base" });

function getArrivalWave(bug, bugsById) {
  let current = bug;
  const visited = new Set();
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    if (typeof current.arrival.wave === "number") {
      return current.arrival.wave;
    }
    if (current.arrival.kind !== "spawn") {
      break;
    }
    current = bugsById[current.arrival.parent];
  }
  return null;
}

async function renderWaves() {
  const waveList = document.querySelector("[data-wave-list]");
  const emptyMessage = document.querySelector("[data-wave-empty]");
  if (!waveList || !emptyMessage) {
    throw new Error("La page des informations par vagues est incomplète.");
  }

  const bugs = await loadBugsData();
  const bugsById = Object.fromEntries(bugs.map(bug => [bug.id, bug]));
  const arrivalWaves = bugs
    .map(bug => getArrivalWave(bug, bugsById))
    .filter(Number.isFinite);
  const lastDocumentedWave = Math.max(...arrivalWaves);
  const waves = new Map();

  const addAppearance = (wave, bug, recurring = false) => {
    if (!waves.has(wave)) {
      waves.set(wave, []);
    }
    waves.get(wave).push({ bug, recurring });
  };

  bugs.forEach(bug => {
    const startWave = getArrivalWave(bug, bugsById);
    if (startWave === null) {
      return;
    }

    if (bug.arrival.kind === "boss"
      && Number.isFinite(bug.arrival.period)
      && bug.arrival.period > 0) {
      for (let wave = startWave; wave <= lastDocumentedWave; wave += bug.arrival.period) {
        addAppearance(wave, bug, wave !== startWave);
      }
      return;
    }

    addAppearance(startWave, bug);
  });

  const waveEntries = [...waves.entries()]
    .sort(([first], [second]) => first - second)
    .map(([wave, appearances]) => {
      const entry = document.createElement("li");
      entry.className = "wave-entry";
      const heading = document.createElement("h3");
      heading.textContent = `Vague ${wave}`;
      const creatureList = document.createElement("ul");
      creatureList.className = "wave-creature-list";

      appearances
        .sort((first, second) => nameCollator.compare(first.bug.name, second.bug.name))
        .forEach(({ bug, recurring }) => {
          const creature = document.createElement("li");
          const link = document.createElement("a");
          link.href = getBugPageUrl(bug.id).href;
          link.textContent = bug.name;
          const type = document.createElement("span");
          type.className = "wave-creature-type";
          type.textContent = bug.type;
          const note = document.createElement("small");
          note.textContent = recurring
            ? `Réapparaît toutes les ${bug.arrival.period} vagues`
            : formatBugArrival(bug, bugsById);
          creature.append(link, type, note);
          creatureList.append(creature);
        });

      entry.append(heading, creatureList);
      return entry;
    });

  waveList.replaceChildren(...waveEntries);
  emptyMessage.hidden = waveEntries.length > 0;
}

renderWaves().catch(error => {
  console.error(error);
  const emptyMessage = document.querySelector("[data-wave-empty]");
  if (emptyMessage) {
    emptyMessage.textContent = "Impossible de charger les données des vagues.";
    emptyMessage.hidden = false;
  }
});
