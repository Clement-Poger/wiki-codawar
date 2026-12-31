// Chargement des données du jeu : toutes les valeurs viennent des fichiers du dossier data/.
const siteRoot = new URL("../../", import.meta.url);
const cache = new Map();

function showLoadError() {
  const main = document.querySelector("main");
  if (!main || main.querySelector("[data-load-error]")) return;
  const message = document.createElement("p");
  message.className = "wiki-empty";
  message.dataset.loadError = "";
  message.setAttribute("role", "alert");
  message.textContent =
    "Impossible de charger les données du jeu. Rechargez la page.";
  main.prepend(message);
}

/** Charge un JSON une seule fois. Exemple : loadGameData("data/towers.json"). */
export function loadGameData(path) {
  if (!cache.has(path)) {
    cache.set(
      path,
      fetch(new URL(path, siteRoot))
        .then((response) => {
          if (!response.ok)
            throw new Error(`Impossible de charger ${path} (${response.status}).`);
          return response.json();
        })
        .catch((error) => {
          showLoadError();
          throw error;
        }),
    );
  }
  return cache.get(path);
}
