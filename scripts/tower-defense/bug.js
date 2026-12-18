import {
  formatBugArrival,
  getRarityKey,
  loadBugsData,
  resolveSiteAsset,
  showPageStatus
} from "../shared/site.js";

async function renderBugPage() {
  const page = document.querySelector("[data-bug-page]");
  if (!page) {
    throw new Error("Le modèle de fiche bug est introuvable.");
  }

  const bugId = new URLSearchParams(window.location.search).get("id");
  if (!bugId) {
    showPageStatus("Aucun bug n’a été sélectionné.");
    return;
  }

  const bugs = await loadBugsData();
  const bug = bugs.find(item => item.id === bugId);
  if (!bug) {
    showPageStatus("Ce bug est introuvable.");
    return;
  }

  const image = document.querySelector("[data-bug-image]");
  const imageFallback = document.querySelector("[data-bug-image-fallback]");
  const name = document.querySelector("[data-bug-name]");
  const rarity = document.querySelector("[data-bug-rarity]");
  const health = document.querySelector("[data-bug-health]");
  const speed = document.querySelector("[data-bug-speed]");
  const value = document.querySelector("[data-bug-value]");
  const arrival = document.querySelector("[data-bug-arrival]");
  const drop = document.querySelector("[data-bug-drop]");
  if (!image || !imageFallback || !name || !rarity || !health || !speed || !value || !arrival || !drop) {
    throw new Error("Le modèle de fiche bug ne contient pas tous les champs attendus.");
  }

  const bugsById = Object.fromEntries(bugs.map(item => [item.id, item]));
  image.src = resolveSiteAsset(bug.gif);
  image.alt = `Illustration du bug ${bug.name}`;
  image.addEventListener("error", () => {
    image.hidden = true;
    imageFallback.hidden = false;
  }, { once: true });
  name.textContent = bug.name;
  rarity.textContent = bug["glint-color"];
  page.dataset.rarity = getRarityKey(bug["glint-color"]);
  health.textContent = bug.health.join(" / ");
  speed.textContent = bug.speed.join(" / ");
  value.textContent = `${bug.valueQuarters} quarts`;
  arrival.textContent = formatBugArrival(bug, bugsById);
  drop.textContent = bug.drop.replace(/-/g, " ");
  document.title = `${bug.name} — Codawar Wiki`;
  page.hidden = false;
}

renderBugPage().catch(error => {
  console.error(error);
  showPageStatus("Impossible de charger la fiche de ce bug.");
});
