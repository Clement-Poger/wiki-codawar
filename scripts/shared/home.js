// Accueil : recherche dans tout le wiki, compteurs des cartes et dernière mise à jour.
import { loadGameData } from "./game-data.js";
import { createRelease } from "./patchnotes.js";
import { getBugPageUrl, getTowerPageUrl, loadBugsData, loadTowersData, resolveSiteAsset } from "./site.js";
import { buildBigItemImageUrl, normalizeKey } from "./utils.js";

const MAX_RESULTS = 8;
const $ = (name) => document.querySelector(`[data-${name}]`);

// --- Données, chargées une seule fois ---

const loadAll = () => Promise.all([
  loadTowersData(),
  loadBugsData(),
  loadGameData("data/item-catalog.json"),
  loadGameData("data/foundry-stats.json"),
  loadGameData("data/RunesCodawars.json"),
  loadGameData("data/chest-stats.json"),
]);

const countRecipes = (foundry) =>
  new Set(Object.values(foundry.machines).flatMap((recipes) =>
    Object.values(recipes).map((recipe) => recipe.result.item)));

function showCounts([towers, bugs, , foundry, { runes }, chests]) {
  const counts = {
    td: `${towers.length} tours · ${bugs.length} bugs`,
    fonderie: `${countRecipes(foundry).size} recettes · ${runes.length} runes`,
    items: `${Object.keys(chests).length} coffres`,
  };
  for (const [key, text] of Object.entries(counts)) {
    const badge = document.querySelector(`[data-count="${key}"]`);
    badge.textContent = text;
    badge.hidden = false;
  }
}

// --- Recherche ---

const withParam = (page, name, value) => `${resolveSiteAsset(page)}?${name}=${encodeURIComponent(value)}`;

/** Les pages viennent des liens de l'accueil, le reste des données du jeu. */
function createIndex([towers, bugs, catalog, foundry, { runes }, chests]) {
  const entries = [];
  const add = (name, kind, href, image, words = "") =>
    entries.push({ name, kind, href, image, key: normalizeKey(name), words: normalizeKey(`${kind} ${words}`) });

  const pages = new Map();
  for (const link of document.querySelectorAll("main [data-page]"))
    if (!pages.has(link.href)) pages.set(link.href, link);
  for (const link of pages.values()) add(link.dataset.page, "Page", link.href, "");

  for (const tower of towers) add(tower.name, "Tour", getTowerPageUrl(tower.id).href, resolveSiteAsset(tower.gif), ["tourelle", ...(tower.aliases || [])].join(" "));
  for (const bug of bugs) add(bug.name, bug.type, getBugPageUrl(bug.id).href, resolveSiteAsset(bug.gif), ["bug", ...(bug.aliases || [])].join(" "));
  const recipes = countRecipes(foundry);
  for (const [id, item] of Object.entries(catalog.foundry_items))
    if (recipes.has(id))
      add(item.name, "Recette", withParam("wiki/fonderie/crafts/index.html", "item", id), buildBigItemImageUrl(item.file));
  for (const [id, item] of Object.entries(catalog.mob_drops))
    if (!recipes.has(id))
      add(item.name, "Ressource à farmer", withParam("wiki/fonderie/farm/index.html", "drops", id), buildBigItemImageUrl(item.file));
  for (const rune of runes)
    add(rune.name_fr || rune.name, "Rune", withParam("wiki/fonderie/forge/index.html", "rune", rune.id), "", rune.name);

  // Objets des coffres qui n'ont pas déjà leur fiche (outils, modes, sauts dans le temps).
  const known = new Set([...entries.map((entry) => entry.key), ...towers.flatMap((tower) => tower.aliases || []).map(normalizeKey)]);
  const drops = Object.values(chests).flatMap((groups) => Object.entries(groups))
    .filter(([group]) => group !== "Garantie").flatMap(([, items]) => Object.keys(items));
  for (const name of new Set(drops))
    if (name !== "Global" && !known.has(normalizeKey(name)))
      add(name, "Objet de coffre", withParam("wiki/items/index.html", "item", name), "");
  return entries;
}

/** Un nom qui commence par la recherche passe avant un nom qui la contient. */
function search(entries, query) {
  const getScore = ({ key, words }) =>
    key.startsWith(query) ? 3 : key.includes(query) ? 2 : words.includes(query) ? 1 : 0;
  return entries.map((entry) => ({ entry, score: getScore(entry) }))
    .filter(({ score }) => score)
    .sort((a, b) => b.score - a.score || a.entry.name.length - b.entry.name.length)
    .slice(0, MAX_RESULTS)
    .map(({ entry }) => entry);
}

function createResult({ name, kind, href, image }) {
  const item = document.createElement("li");
  const link = document.createElement("a");
  link.href = href;
  const media = document.createElement("span");
  media.className = "home-result-media";
  media.setAttribute("aria-hidden", "true");
  if (image) {
    const img = document.createElement("img");
    img.src = image;
    img.alt = "";
    media.append(img);
  } else {
    const icon = document.createElement("span");
    icon.className = "icon icon-arrow-right";
    media.append(icon);
  }
  const label = document.createElement("strong");
  label.textContent = name;
  const type = document.createElement("small");
  type.textContent = kind;
  link.append(media, label, type);
  item.append(link);
  return item;
}

function startSearch(data) {
  const entries = createIndex(data);
  const input = $("search");
  const results = $("results");
  const status = $("search-status");

  const render = () => {
    const query = normalizeKey(input.value);
    const found = query ? search(entries, query) : [];
    results.replaceChildren(...found.map(createResult));
    results.hidden = !found.length;
    status.textContent = !query ? "" : found.length ? `${found.length} résultat${found.length > 1 ? "s" : ""}` : "Aucun résultat.";
  };
  const move = (event) => {
    const links = [input, ...results.querySelectorAll("a")];
    const index = links.indexOf(document.activeElement);
    const next = { ArrowDown: index + 1, ArrowUp: index - 1 }[event.key];
    if (next === undefined || !links[next]) return;
    event.preventDefault();
    links[next].focus();
  };
  input.addEventListener("input", render);
  $("search-form").addEventListener("keydown", move);
  $("search-form").addEventListener("submit", (event) => {
    event.preventDefault();
    results.querySelector("a")?.click();
  });
  // Échap ou un clic ailleurs ferme la liste ; revenir dans le champ la rouvre.
  $("search-form").addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || results.hidden) return;
    event.preventDefault();
    input.focus();
    results.hidden = true;
  });
  document.addEventListener("click", (event) => {
    if (!$("search-form").contains(event.target)) results.hidden = true;
  });
  input.addEventListener("click", render);
  render(); // le joueur a pu taper pendant le chargement
}

// --- Mises à jour ---

async function showLatest() {
  const { types, releases, upcoming } = await loadGameData("data/patchnotes.json");
  $("latest").replaceChildren(createRelease(releases[0], types));
  $("upcoming").replaceChildren(...upcoming.map(({ title, text }) => {
    const item = document.createElement("li");
    const name = document.createElement("strong");
    name.textContent = title;
    item.append(name, ` ${text}`);
    return item;
  }));
}

showLatest().catch(console.error);
loadAll().then((data) => {
  showCounts(data);
  startSearch(data);
}).catch(console.error);
