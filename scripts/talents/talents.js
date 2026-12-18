const mapFrame = document.querySelector("[data-talent-map]");
const stepsList = document.querySelector("[data-talent-steps]");
const searchInput = document.querySelector("[data-talent-search]");
const searchResults = document.querySelector("[data-talent-search-results]");

const fields = {
  dot: document.querySelector("[data-selected-dot]"),
  name: document.querySelector("[data-selected-name]"),
  branch: document.querySelector("[data-selected-branch]"),
  description: document.querySelector("[data-selected-description]"),
  level: document.querySelector("[data-selected-level]"),
  price: document.querySelector("[data-selected-price]"),
  summary: document.querySelector("[data-steps-summary]")
};

function formatPrice(price) {
  if (!price || Object.keys(price).length === 0) {
    return "Gratuit";
  }
  const labels = { tokens: "tokens", bits: "bits" };
  return Object.entries(price)
    .map(([currency, amount]) => (
      `${new Intl.NumberFormat("fr-FR").format(amount)} ${labels[currency] || currency}`
    ))
    .join(" + ");
}

function renderSteps(path, selectedId) {
  stepsList.replaceChildren();
  path.forEach((step, index) => {
    const item = document.createElement("li");
    item.className = "talent-step";
    if (step.kind === "root" || step.kind === "hub") {
      item.classList.add("is-root");
    }
    if (step.id === selectedId) {
      item.classList.add("is-selected");
    }

    const marker = document.createElement("span");
    marker.className = "talent-step-marker";
    marker.setAttribute("aria-hidden", "true");

    const content = document.createElement("span");
    content.className = "talent-step-content";
    const name = document.createElement("span");
    name.className = "talent-step-name";
    name.textContent = step.name;
    const meta = document.createElement("span");
    meta.className = "talent-step-meta";
    const branch = [step.part, step.subBranch].filter(Boolean).join(" · ");
    const details = [];
    if (step.requiredLevels) {
      details.push(`${new Intl.NumberFormat("fr-FR").format(step.requiredLevels)} niveaux requis`);
    }
    if (index < path.length - 1) {
      details.push(`Coût : ${formatPrice(step.price)}`);
    }
    meta.textContent = [branch, ...details].filter(Boolean).join(" · ");
    content.append(name, meta);
    item.append(marker, content);
    stepsList.append(item);
  });
  stepsList.scrollTop = stepsList.scrollHeight;
}

function updateSelectedTalent(message) {
  const { talent, path } = message;
  fields.dot.style.setProperty("--talent-color", talent.color);
  fields.dot.dataset.root = String(talent.kind === "root" || talent.kind === "hub");
  fields.name.textContent = talent.name;
  fields.branch.textContent = [talent.part, talent.subBranch].filter(Boolean).join(" · ");
  fields.description.textContent = talent.description;
  fields.level.textContent = talent.maxLevel;
  fields.price.textContent = formatPrice(talent.price);
  fields.summary.textContent = `${path.length} étape${path.length === 1 ? "" : "s"} jusqu’au talent sélectionné`;
  renderSteps(path, talent.id);
}

if (!mapFrame || !stepsList || !searchInput || !searchResults || Object.values(fields).some(field => !field)) {
  throw new Error("La page Talents ne contient pas les éléments de sélection requis.");
}

function postToMap(message) {
  mapFrame.contentWindow.postMessage(message, window.location.origin);
}

function renderSearchResults(matches) {
  searchResults.replaceChildren();
  searchResults.hidden = matches.length === 0;
  matches.forEach(match => {
    const button = document.createElement("button");
    button.className = "talent-map-search-result";
    button.type = "button";
    const title = document.createElement("span");
    title.textContent = match.name;
    const meta = document.createElement("small");
    meta.textContent = match.meta;
    button.append(title, meta);
    button.addEventListener("click", () => {
      postToMap({ type: "codawar-talent-select", id: match.id });
      searchInput.value = match.name;
      searchResults.hidden = true;
    });
    searchResults.append(button);
  });
}

window.addEventListener("message", event => {
  if (event.origin !== window.location.origin || event.source !== mapFrame.contentWindow) {
    return;
  }
  if (event.data?.type === "codawar-talent-selected") {
    updateSelectedTalent(event.data);
  } else if (event.data?.type === "codawar-talent-search-results") {
    renderSearchResults(event.data.matches);
  }
});

mapFrame.addEventListener("load", () => {
  postToMap({ type: "codawar-talent-parent-ready" });
});

searchInput.addEventListener("input", () => {
  const query = searchInput.value.trim();
  if (!query) {
    searchResults.hidden = true;
    searchResults.replaceChildren();
    return;
  }
  postToMap({ type: "codawar-talent-search", query });
});
