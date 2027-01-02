import { loadGameData } from "../shared/game-data.js";
import { createRelease } from "../shared/patchnotes.js";

const { types, releases } = await loadGameData("data/patchnotes.json");
const list = document.querySelector("[data-releases]");
const filters = document.querySelector("[data-filters]");
let current = "all";

function render() {
  for (const button of filters.children)
    button.setAttribute("aria-pressed", String(button.dataset.type === current));
  list.replaceChildren(...releases.map((release) => createRelease(release, types, current)).filter(Boolean));
}

const all = releases.flatMap((release) => release.entries);
for (const [type, label] of Object.entries({ all: "Tout", ...types })) {
  const count = type === "all" ? all.length : all.filter((entry) => entry.type === type).length;
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.type = type;
  button.textContent = `${label} (${count})`;
  button.addEventListener("click", () => {
    current = type;
    render();
  });
  filters.append(button);
}
render();
