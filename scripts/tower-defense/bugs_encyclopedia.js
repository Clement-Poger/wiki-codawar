import {
  createBugCard,
  formatBugArrival,
  loadBugsData
} from "../shared/site.js";

const nameCollator = new Intl.Collator("fr", { sensitivity: "base" });

function getBugArrivalWave(bug, bugsById) {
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
  return Number.POSITIVE_INFINITY;
}

async function renderBugCatalog() {
  const bugList = document.querySelector("[data-bug-list]");
  const emptyMessage = document.querySelector("[data-bug-empty]");
  const search = document.querySelector("[data-bug-search]");
  const sort = document.querySelector("[data-bug-sort]");
  const separationToggle = document.querySelector("[data-bug-separation]");
  if (!bugList || !emptyMessage || !search || !sort || !separationToggle) {
    throw new Error("La page de l’encyclopédie des bugs est incomplète.");
  }

  const bugs = await loadBugsData();
  const bugsById = Object.fromEntries(bugs.map(bug => [bug.id, bug]));

  const render = () => {
    const query = search.value.trim().toLocaleLowerCase("fr");
    const [sortBy, direction] = sort.value.split("-");
    const multiplier = direction === "desc" ? -1 : 1;
    const visibleBugs = bugs.filter(bug =>
      `${bug.name} ${bug.type} ${formatBugArrival(bug, bugsById)} ${bug.dropName} ${bug["glint-color"]}`
        .toLocaleLowerCase("fr")
        .includes(query)
    );
    const compareBugs = (first, second) => {
      let comparison;
      if (sortBy === "arrival") {
        comparison = getBugArrivalWave(first, bugsById) - getBugArrivalWave(second, bugsById);
      } else if (sortBy === "name") {
        comparison = nameCollator.compare(first.name, second.name);
      } else if (sortBy === "health") {
        comparison = first.health[0] / first.health[1] - second.health[0] / second.health[1];
      } else {
        comparison = first.speed[0] / first.speed[1] - second.speed[0] / second.speed[1];
      }

      return comparison === 0
        ? nameCollator.compare(first.name, second.name)
        : comparison * multiplier;
    };

    let content;
    if (separationToggle.checked) {
      const bugTypes = [...new Set(bugs.map(bug => bug.type))];
      content = bugTypes.map(type => {
        const typeBugs = visibleBugs.filter(bug => bug.type === type).sort(compareBugs);
        if (typeBugs.length === 0) {
          return null;
        }

        const category = document.createElement("section");
        category.className = "bug-category";
        const heading = document.createElement("h3");
        heading.className = "bug-category-title";
        heading.textContent = type;
        const grid = document.createElement("div");
        grid.className = "tower-grid grid-auto";
        grid.append(...typeBugs.map(bug => createBugCard(bug, bugsById)));
        category.append(heading, grid);
        return category;
      }).filter(Boolean);
      bugList.classList.add("bug-categories");
    } else {
      const grid = document.createElement("div");
      grid.className = "tower-grid grid-auto";
      grid.append(...visibleBugs.sort(compareBugs).map(bug => createBugCard(bug, bugsById)));
      content = [grid];
      bugList.classList.remove("bug-categories");
    }

    bugList.replaceChildren(...content);
    emptyMessage.hidden = visibleBugs.length > 0;
  };

  search.addEventListener("input", render);
  sort.addEventListener("change", render);
  separationToggle.addEventListener("change", render);
  render();
}

renderBugCatalog().catch(error => {
  console.error(error);
  const emptyMessage = document.querySelector("[data-bug-empty]");
  if (emptyMessage) {
    emptyMessage.textContent = "Impossible de charger les données des bugs.";
    emptyMessage.hidden = false;
  }
});
