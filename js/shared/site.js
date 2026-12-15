const siteRoot = new URL("../../", import.meta.url);
const towersDataFile = new URL("data/towers.json", siteRoot);
const bugsDataFile = new URL("data/bugs.json", siteRoot);
const ItemsDataFile = new URL("data/items.json", siteRoot);

let towersDataPromise;
let bugsDataPromise;

export async function loadTowersData() {
  towersDataPromise ??= fetch(towersDataFile).then(response => {
    if (!response.ok) {
      throw new Error(`Impossible de charger les données des tours : ${response.status}`);
    }

    return response.json();
  }).then(data => {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Le fichier towers.json doit contenir un objet de tours.");
    }

    const towers = Object.values(data);
    const isValidTower = tower =>
      tower && typeof tower === "object"
      && typeof tower.id === "string"
      && typeof tower.name === "string"
      && typeof tower.rarity === "string"
      && typeof tower.gif === "string"
      && typeof tower.dps === "number"
      && typeof tower.sps === "number"
      && typeof tower.critic_percentage === "number"
      && typeof tower.portee === "number";

    towers.forEach(tower => {
      if (!isValidTower(tower)) {
        throw new Error(`La Tour ${tower.name} pose probleme (${typeof tower.id},
          ${typeof tower.name}, ${typeof tower.rarity}, ${typeof tower.gif},
          ${typeof tower.dps}, ${typeof tower.sps}, ${typeof tower.critic_percentage},
          ${typeof tower.portee})`);
        
      }
    })

    return towers;
  });

  return towersDataPromise;
}

export async function loadBugsData() {
  bugsDataPromise ??= fetch(bugsDataFile).then(response => {
    if (!response.ok) {
      throw new Error(`Impossible de charger les données des bugs : ${response.status}`);
    }

    return response.json();
  }).then(data => {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Le fichier bugs.json doit contenir un objet de bugs.");
    }

    const bugs = Object.values(data);
    const isValidBug = bug =>
      bug && typeof bug === "object"
      && typeof bug.id === "string"
      && typeof bug.name === "string"
      && typeof bug.gif === "string"
      && Array.isArray(bug.health) && bug.health.length === 2
      && bug.health.every(Number.isFinite)
      && Array.isArray(bug.speed) && bug.speed.length === 2
      && bug.speed.every(Number.isFinite)
      && typeof bug.valueQuarters === "number"
      && bug.arrival && typeof bug.arrival === "object"
      && typeof bug.arrival.kind === "string"
      && typeof bug.drop === "string"
      && typeof bug["glint-color"] === "string"
      && typeof bug.type === "string";

    bugs.forEach(bug => {
      if (!isValidBug(bug)) {
        throw new Error(`Les données du bug ${bug && bug.name || "inconnu"} sont invalides.`);
      }
    });

    return bugs;
  });

  return bugsDataPromise;
}

export function resolveSiteAsset(filePath) {
  return new URL(filePath.replace(/^\.\//, ""), siteRoot).href;
}

export function getTowerPageUrl(towerId) {
  const url = new URL("tower-defense/tower-detail.html", siteRoot);
  url.searchParams.set("id", towerId);
  return url;
}

export function getBugPageUrl(bugId) {
  const url = new URL("tower-defense/bug-detail.html", siteRoot);
  url.searchParams.set("id", bugId);
  return url;
}

export function getItemPageUrl(itemId) {
  const url = new URL("tower-defense/item-detail.html", siteRoot);
  url.searchParams.set("id", itemId);
  return url;
}

export function formatBugArrival(bug, bugsById = {}) {
  const arrival = bug.arrival;
  if (arrival.kind === "wave") {
    return `Vague ${arrival.wave}`;
  }
  if (arrival.kind === "boss") {
    return `Boss, vague ${arrival.wave}${arrival.period ? ` (toutes les ${arrival.period} vagues)` : ""}`;
  }
  if (arrival.kind === "final") {
    return `Boss final, vague ${arrival.wave}`;
  }
  if (arrival.kind === "spawn") {
    const parentName = bugsById[arrival.parent] && bugsById[arrival.parent].name;
    return parentName ? `Apparaît après ${parentName}` : "Apparition spéciale";
  }
  return "Apparition non renseignée";
}

export function getRarityKey(rarity) {
  const normalized = (rarity || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr")
    .trim();

  const rarityKeys = {
    commune: "common",
    common: "common",
    "peu commune": "uncommon",
    uncommon: "uncommon",
    rare: "rare",
    epique: "epic",
    epic: "epic",
    legendaire: "legendary",
    legendary: "legendary",
    mythique: "mythic",
    mythic: "mythic",
    secrete: "secret",
    secret: "secret",
    limitee: "limited",
    limited: "limited"
  };

  return rarityKeys[normalized] || "common";
}

export function createTowerCard(tower) {
  const card = document.createElement("a");
  card.className = "tower-card";
  card.href = getTowerPageUrl(tower.id).href;
  card.setAttribute("aria-label", `Découvrir la tour ${tower.name}`);
  card.dataset.rarity = getRarityKey(tower.rarity);

  const art = document.createElement("div");
  art.className = "tower-card-art";
  const image = document.createElement("img");
  image.src = resolveSiteAsset(tower.gif);
  image.alt = `Illustration de la tour ${tower.name}`;
  image.loading = "lazy";
  art.appendChild(image);

  const content = document.createElement("div");
  content.className = "tower-card-content";
  const name = document.createElement("h3");
  name.textContent = tower.name;
  const rarity = document.createElement("span");
  rarity.className = "tower-card-rarity";
  rarity.textContent = tower.rarity;
  content.append(name, rarity);
  card.append(art, content);
  return card;
}

export function createBugCard(bug, bugsById = {}) {
  const card = document.createElement("a");
  card.className = "tower-card bug-card";
  card.href = getBugPageUrl(bug.id).href;
  card.setAttribute("aria-label", `Découvrir le bug ${bug.name}`);
  card.style.setProperty(
    "--bug-glint-color",
    `var(--color-rarity-${getRarityKey(bug["glint-color"])})`
  );

  const art = document.createElement("div");
  art.className = "tower-card-art";
  const image = document.createElement("img");
  image.src = resolveSiteAsset(bug.gif);
  image.alt = `Illustration du bug ${bug.name}`;
  image.loading = "lazy";
  const imageFallback = document.createElement("span");
  imageFallback.className = "bug-image-fallback";
  imageFallback.textContent = "Illustration indisponible";
  imageFallback.hidden = true;
  image.addEventListener("error", () => {
    image.hidden = true;
    imageFallback.hidden = false;
  }, { once: true });
  art.append(image, imageFallback);

  const content = document.createElement("div");
  content.className = "tower-card-content";
  const name = document.createElement("h3");
  name.textContent = bug.name;
  const action = document.createElement("span");
  action.className = "tower-card-action";
  action.textContent = "Voir plus ↗";
  content.append(name, action);
  card.append(art, content);
  return card;
}

export function showPageStatus(message) {
  const status = document.querySelector("[data-page-status]");
  const messageElement = document.querySelector("[data-page-message]");

  if (!status || !messageElement) {
    return;
  }

  messageElement.textContent = message;
  status.hidden = false;
}
