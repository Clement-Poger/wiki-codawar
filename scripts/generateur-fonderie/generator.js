// Page « Générateur de fonderie » : réglages, résultats et lien de partage.
import { loadGameData } from "../shared/game-data.js";
import { resolveSiteAsset } from "../shared/site.js";
import { buildBigItemImageUrl, formatSlugName, normalizeKey } from "../shared/utils.js";
import { loadPlayerData } from "../shared/player-data.js";
import { createPlan, createRecipeBook, getChoiceFamilies, getMaxAmount, hasFoundry } from "./planner.js";
import { createLayers } from "./layers.js";
import { createFactoryPlan } from "./factory-plan.js";
import { createFactoryView } from "./factory-view.js";
import { renderChain } from "./chain-view.js";

const [foundryData, catalog] = await Promise.all([
  loadGameData("data/foundry-stats.json"),
  loadGameData("data/item-catalog.json"),
]);
const { factory, machine_info: machineInfo } = foundryData;
const book = createRecipeBook(foundryData.machines);
const families = getChoiceFamilies(book);

const MAX_AMOUNT = 99999;
const MAX_DRAWN_MACHINES = 400;
const UNITS = {
  min: { period: 60, suffix: "/min" },
  hour: { period: 3600, suffix: "/h" },
  batch: { period: null, suffix: "" },
};

const $ = (name) => document.querySelector(`[data-${name}]`);
const assetUrl = (path) => resolveSiteAsset(path.replace(/^(\.\.\/)+/, ""));
const itemInfo = (id) => catalog.foundry_items[id] || catalog.mob_drops[id];
const itemName = (id) => itemInfo(id)?.name || formatSlugName(id);
const itemUrl = (id) => buildBigItemImageUrl(itemInfo(id)?.file);
const machineName = (machine) => machineInfo[machine]?.label || machine;

const numberFormat = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const formatNumber = (value) =>
  value > 0 && value < 0.01 ? "< 0,01" : numberFormat.format(value);

function formatTime(seconds) {
  if (seconds < 60) return `${formatNumber(seconds)} s`;
  const total = Math.ceil(seconds);
  const parts = [
    [Math.floor(total / 86400), "j"],
    [Math.floor(total / 3600) % 24, "h"],
    [Math.floor(total / 60) % 60, "min"],
    [total % 60, "s"],
  ].filter(([value]) => value);
  return parts.slice(0, 2).map(([value, unit]) => `${value} ${unit}`).join(" ");
}

/** Petit utilitaire de création : el("div", { class: "x" }, enfant, "texte"). */
function el(tag, attributes = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(attributes)) {
    if (value === false || value == null) continue;
    if (key.startsWith("on")) element.addEventListener(key.slice(2), value);
    else element.setAttribute(key, value === true ? "" : value);
  }
  element.append(...children.filter((child) => child != null && child !== false));
  return element;
}
const sprite = (id, size = 40) =>
  el("img", { src: itemUrl(id), alt: "", width: size, height: size, class: "gen-sprite" });
const machineSprite = (building) =>
  el("img", { src: assetUrl(factory.buildings[building].preview), alt: "", class: "gen-machine" });

const clampAmount = (value) => {
  const amount = Math.round(Number(value));
  return Number.isFinite(amount) ? Math.min(MAX_AMOUNT, Math.max(1, amount)) : 1;
};

// --- État, lu depuis l'adresse de la page ---

function readState() {
  const params = new URLSearchParams(window.location.search);
  const list = (name) => (params.get(name) || "").split(",").filter(Boolean);
  const targets = new Map();
  for (const entry of list("t")) {
    const [item, amount] = entry.split(":");
    if (book.has(item)) targets.set(item, { item, amount: clampAmount(amount) });
  }
  const choices = {};
  for (const item of list("c"))
    for (const [family, options] of families)
      if (options.includes(item)) choices[family] = item;
  return {
    targets: targets.size ? [...targets.values()] : [{ ...factory.example }],
    unit: Object.hasOwn(UNITS, params.get("u")) ? params.get("u") : "min",
    choices,
    supplied: new Set(list("s").filter((item) => book.has(item))),
    useFoundry: params.get("f") !== "0",
  };
}

const state = readState();

function writeState() {
  const params = new URLSearchParams();
  params.set("t", state.targets.map(({ item, amount }) => `${item}:${amount}`).join(","));
  params.set("u", state.unit);
  const choices = Object.values(state.choices);
  if (choices.length) params.set("c", choices.join(","));
  if (state.supplied.size) params.set("s", [...state.supplied].join(","));
  if (!state.useFoundry) params.set("f", "0");
  const query = params.toString().replaceAll("%3A", ":").replaceAll("%2C", ",");
  window.history.replaceState(null, "", `?${query}${window.location.hash}`);
}

// --- Calcul ---

const getFoundry = () => {
  const { foundry } = loadPlayerData();
  return state.useFoundry && isFilled(foundry) ? foundry : null;
};
/** Vrai dès qu'une machine ou un bonus utile au calcul est renseigné. */
const isFilled = (foundry) =>
  hasFoundry(foundry) || foundry.speedPct > 0 || foundry.yieldPct > 0 || foundry.size > 0 ||
  foundry.beltLevel > 0 ||
  Object.values(foundry.machines).some((machine) => machine.speedPct > 0);

const getOptions = (foundry) => ({
  book,
  targets: state.targets,
  period: UNITS[state.unit].period,
  choices: state.choices,
  supplied: state.supplied,
  foundry,
});
const formatAmount = (amount) => `${formatNumber(amount)}${UNITS[state.unit].suffix}`;

function update({ keepTargets = false } = {}) {
  writeState();
  const foundry = getFoundry();
  const plan = createPlan(getOptions(foundry));
  const layers = createLayers(plan);
  if (!keepTargets) renderTargets();
  renderUnits();
  renderChoices(plan);
  renderSupplied();
  renderFoundry(foundry);
  renderSummary(plan, foundry);
  renderMachines(plan, foundry);
  renderRaws(plan);
  renderSteps(plan);
  renderFactory(plan, layers, foundry);
  renderChain($("chain"), layers, { createCard: createChainCard, formatAmount });
}

// --- Réglages ---

function renderTargets() {
  $("targets").replaceChildren(
    ...state.targets.map((target) => {
      const input = el("input", {
        type: "number", min: 1, max: MAX_AMOUNT, step: 1, inputmode: "numeric",
        value: target.amount, "aria-label": `Quantité de ${itemName(target.item)}`,
      });
      const set = (value) => {
        target.amount = clampAmount(value);
        input.value = target.amount;
        update({ keepTargets: true });
      };
      input.addEventListener("change", () => set(input.value));
      const step = (delta, label) =>
        el("button", {
          type: "button", class: "gen-step",
          "aria-label": `${label} la quantité de ${itemName(target.item)}`,
          onclick: () => set(target.amount + delta),
        }, delta > 0 ? "+" : "−");
      return el("li", { class: "gen-target" },
        el("button", {
          type: "button", class: "gen-target-item",
          "aria-label": `Remplacer ${itemName(target.item)}`,
          onclick: () => openPicker(target),
        }, sprite(target.item, 48), el("span", {}, itemName(target.item), el("small", {}, "Changer"))),
        el("div", { class: "gen-stepper" }, step(-1, "Baisser"), input, step(1, "Augmenter")),
        state.targets.length > 1 && el("button", {
          type: "button", class: "gen-remove", "aria-label": `Retirer ${itemName(target.item)}`,
          onclick: () => {
            state.targets.splice(state.targets.indexOf(target), 1);
            update();
            $("add-target").focus();
          },
        }, el("span", { class: "icon icon-close", "aria-hidden": "true" })),
      );
    }),
  );
}

function renderUnits() {
  for (const button of document.querySelectorAll("[data-unit]"))
    button.setAttribute("aria-pressed", String(button.dataset.unit === state.unit));
}

function renderChoices(plan) {
  const used = new Set(
    plan.nodes.flatMap((node) => (node.ingredients || []).map((entry) => entry.family).filter(Boolean)),
  );
  const root = $("choices");
  const signature = [...used].map((family) => `${family}=${state.choices[family]}`).join();
  $("choices-block").hidden = !used.size;
  if (root.dataset.signature === signature) return; // évite de fermer une liste ouverte
  root.dataset.signature = signature;
  root.replaceChildren(
    ...[...used].map((family) => {
      const options = families.get(family);
      const label = catalog.wildcard_ingredients[family] || family;
      const current = state.choices[family] || options[0];
      const select = el("select", { "aria-label": `${label} : ${itemName(current)}` },
        ...options.map((item) => el("option", { value: item, selected: item === current }, itemName(item))),
      );
      select.addEventListener("change", () => {
        state.choices[family] = select.value;
        update();
      });
      return el("div", { class: "gen-field" }, el("span", {}, label),
        el("div", { class: "gen-choice" }, sprite(current, 40), select));
    }),
  );
}

function toggleSupplied(item) {
  if (!state.supplied.delete(item)) state.supplied.add(item);
  update();
}

function renderSupplied() {
  const active = [...state.supplied].filter((item) => !state.targets.some((t) => t.item === item));
  $("supplied-block").hidden = !active.length;
  $("supplied").replaceChildren(
    ...active.map((item) =>
      el("button", {
        type: "button", class: "gen-chip", "aria-label": `Fabriquer à nouveau ${itemName(item)}`,
        onclick: () => toggleSupplied(item),
      }, sprite(item, 24), itemName(item), el("span", { class: "icon icon-close", "aria-hidden": "true" })),
    ),
  );
}

function renderFoundry(foundry) {
  const saved = loadPlayerData().foundry;
  $("use-foundry").checked = state.useFoundry;
  $("foundry-status").textContent = !isFilled(saved)
    ? "Votre fonderie n’est pas encore renseignée : le calcul utilise les machines sans amélioration."
    : foundry
      ? `Vitesse +${formatNumber(foundry.speedPct)} %, rendement +${formatNumber(foundry.yieldPct)} %, bonus par machine compris.`
      : "Votre fonderie est ignorée : le calcul utilise les machines sans amélioration.";
  const max = foundry && getMaxAmount(getOptions(foundry), MAX_AMOUNT);
  const button = $("max");
  button.hidden = max === null || max === undefined;
  if (button.hidden) return;
  button.disabled = max === 0;
  button.textContent = max
    ? `Mon maximum : ${formatAmount(max)}`
    : "Vos machines ne suffisent pas pour 1";
  button.onclick = () => {
    state.targets[0].amount = max;
    update();
  };
}

// --- Résultats ---

const stat = (label, value, note) =>
  el("article", { class: "gen-stat" }, el("span", {}, label), el("strong", {}, value), note && el("small", {}, note));

function renderSummary(plan, foundry) {
  const rate = UNITS[state.unit].period;
  const machines = plan.machines.reduce((sum, entry) => sum + entry.needed, 0);
  const missing = plan.machines.reduce((sum, entry) => sum + entry.missing, 0);
  const raws = plan.raws.reduce((sum, node) => sum + node.amount, 0);
  $("summary").replaceChildren(
    stat(rate ? "Machines nécessaires" : "Machines, une par étape", formatNumber(machines),
      foundry && hasFoundry(foundry)
        ? missing ? `${formatNumber(missing)} à construire` : "Vous avez tout ce qu’il faut"
        : null),
    stat("Étapes de fabrication", formatNumber(plan.nodes.length - plan.raws.length)),
    stat("Ressources à apporter", formatAmount(raws)),
    rate
      ? stat("Usage moyen des machines", `${formatNumber(Math.round(
          (100 * plan.nodes.reduce((sum, node) => sum + (node.exactMachines || 0), 0)) / machines))} %`)
      : stat("Temps minimum", formatTime(plan.minSeconds),
          foundry && hasFoundry(foundry) ? "Avec vos machines, sans attente" : "Avec 1 machine de chaque type"),
  );
}

function renderMachines(plan, foundry) {
  const owned = foundry && hasFoundry(foundry);
  const rate = UNITS[state.unit].period;
  $("machines").replaceChildren(
    ...plan.machines
      .sort((a, b) => machineInfo[a.machine].rank - machineInfo[b.machine].rank)
      .map(({ machine, needed, owned: count, missing, workSeconds }) =>
        el("li", { class: "gen-machine-card", style: `--machine:${machineInfo[machine].accent}` },
          el("div", { class: "gen-machine-stage" }, machineSprite(machine)),
          el("div", {},
            el("h4", {}, machineName(machine)),
            el("p", {}, el("b", {}, rate ? `× ${formatNumber(needed)}` : formatTime(workSeconds)),
              rate ? "" : " de travail"),
            owned && el("small", { class: missing ? "is-missing" : "is-ok" },
              missing ? `Vous en avez ${formatNumber(count)}, il en manque ${formatNumber(missing)}` : `Vous en avez ${formatNumber(count)}`),
          )),
      ),
  );
}

function renderRaws(plan) {
  $("raws").replaceChildren(
    ...plan.raws.map((node) =>
      el("li", { class: "gen-raw" }, sprite(node.item, 40),
        el("div", {}, el("h4", {}, itemName(node.item)), el("p", {}, el("b", {}, formatAmount(node.amount)))),
        node.craftable && el("button", { type: "button", class: "gen-link", onclick: () => toggleSupplied(node.item) }, "Fabriquer")),
    ),
  );
  $("raws-empty").hidden = plan.raws.length > 0;
  const toFarm = plan.raws.filter((node) => catalog.mob_drops[node.item]).map((node) => node.item);
  const link = $("farm-link");
  link.hidden = !toFarm.length;
  link.href = resolveSiteAsset(`wiki/fonderie/farm/index.html`) + `?drops=${toFarm.join(",")}`;
}

function renderSteps(plan) {
  const rate = UNITS[state.unit].period;
  const steps = plan.nodes.filter((node) => node.kind === "craft").reverse();
  $("steps").replaceChildren(
    ...steps.map((node) => {
      const isTarget = state.targets.some((target) => target.item === node.item);
      return el("li", { class: "gen-stepcard", style: `--machine:${machineInfo[node.machine].accent}` },
        el("div", { class: "gen-stepcard-head" }, sprite(node.item, 48),
          el("div", {},
            el("h4", {}, el("a", {
              href: `${resolveSiteAsset("wiki/fonderie/crafts/index.html")}?item=${encodeURIComponent(node.item)}`,
            }, itemName(node.item))),
            el("p", {}, el("b", {}, formatAmount(node.amount)),
              node.surplus > 0 && ` + ${formatNumber(node.surplus)} en trop`))),
        el("ul", { class: "gen-ingredients" },
          ...(node.ingredients.length
            ? node.ingredients.map((entry) => el("li", {}, sprite(entry.item, 28), `${formatAmount(entry.amount)} ${itemName(entry.item)}`))
            : [el("li", {}, "Aucun ingrédient")])),
        el("div", { class: "gen-stepcard-machine" }, machineSprite(node.machine),
          el("div", {},
            el("b", {}, rate ? `${formatNumber(node.machines)} × ${machineName(node.machine)}` : machineName(node.machine)),
            el("small", {}, rate
              ? `${formatNumber(node.output)} toutes les ${formatNumber(node.seconds)} s par machine`
              : `${formatNumber(node.crafts)} × ${formatNumber(node.seconds)} s = ${formatTime(node.workSeconds)}`),
            rate && createLoad(node))),
        !isTarget && el("button", { type: "button", class: "gen-link", onclick: () => toggleSupplied(node.item) }, "J’en ai déjà"),
      );
    }),
  );
}

function createLoad(node) {
  const percent = Math.round(node.load * 100);
  return el("span", { class: "gen-load", style: `--load:${percent}%` }, el("i", { "aria-hidden": "true" }), `${percent} % d’usage`);
}

function createChainCard(block) {
  if (block.kind !== "craft")
    return el("article", { class: `is-${block.kind}` }, sprite(block.item, 40),
      el("div", {}, el("h4", {}, itemName(block.item)),
        el("p", {}, el("b", {}, formatAmount(block.amount))),
        el("small", {}, block.kind === "raw" ? "À apporter" : "Objectif")));
  return el("article", { class: "is-craft", style: `--machine:${machineInfo[block.machine].accent}` },
    sprite(block.item, 40),
    el("div", {}, el("h4", {}, itemName(block.item)), el("p", {}, el("b", {}, formatAmount(block.produced)))),
    el("footer", {}, machineSprite(block.machine),
      el("small", {}, UNITS[state.unit].period ? `${formatNumber(block.machines)} × ${machineName(block.machine)}` : machineName(block.machine)),
      UNITS[state.unit].period && createLoad(block)));
}

// --- Plan de l'usine ---

const view = createFactoryView({
  canvas: $("factory"),
  tooltip: $("tooltip"),
  factory,
  assetUrl,
  itemUrl,
  describe({ building, blocked, routes }) {
    if (routes) {
      const seen = new Map(routes.map((route) => [`${route.item}>${route.to}`, route]));
      return [el("strong", {}, "Tapis"),
        ...[...seen.values()].slice(0, 6).map((route) =>
          el("span", {}, sprite(route.item, 20), `${itemName(route.item)} · ${formatAmount(route.amount)}`))];
    }
    const { block } = building;
    if (block.kind !== "craft")
      return [el("strong", {}, block.kind === "raw" ? "Arrivée" : "Sortie"),
        el("span", {}, sprite(block.item, 20), `${itemName(block.item)} · ${formatAmount(block.amount)}`)];
    return [el("strong", {}, machineName(block.machine)),
      el("span", {}, sprite(block.item, 20), itemName(block.item)),
      el("span", {}, UNITS[state.unit].period
        ? `Machine ${building.index + 1} sur ${block.machines} · ${Math.round(block.load * 100)} % d’usage`
        : `${formatNumber(block.crafts)} fabrications · ${formatTime(block.workSeconds)}`),
      blocked && el("span", { class: "is-missing" }, "Il vous manque cette machine")].filter(Boolean);
  },
});

function renderFactory(plan, layers, foundry) {
  const count = plan.machines.reduce((sum, entry) => sum + entry.needed, 0);
  const note = $("factory-note");
  $("factory-stage").classList.toggle("is-empty", count > MAX_DRAWN_MACHINES);
  if (count > MAX_DRAWN_MACHINES) {
    view.clear();
    note.textContent = `Avec ${formatNumber(count)} machines, le plan serait illisible : baissez la quantité pour le voir (${MAX_DRAWN_MACHINES} machines au plus).`;
    return;
  }
  const sizeOf = (block) =>
    factory.buildings[block.kind === "raw" ? "input" : block.kind === "output" ? "output" : block.machine].size;
  const drawn = createFactoryPlan(layers, sizeOf);
  const side = foundry?.size || 0;
  const fits = drawn.width <= side && drawn.height <= side;
  const needs = `Ce plan occupe ${drawn.width} × ${drawn.height} cases.`;
  note.textContent = !side
    ? needs
    : fits
      ? `${needs} Il tient dans votre usine de ${side} × ${side}.`
      : `${needs} Votre usine fait ${side} × ${side} : il faudra resserrer les machines ou baisser la quantité.`;
  note.classList.toggle("is-missing", Boolean(side && !fits));

  // Les machines que le joueur ne possède pas portent le « ! » du jeu.
  const blocked = new Set();
  if (foundry && hasFoundry(foundry)) {
    const left = Object.fromEntries(plan.machines.map(({ machine, owned }) => [machine, owned]));
    const period = UNITS[state.unit].period;
    for (const building of drawn.buildings) {
      const { machine } = building.block;
      if (!machine) continue;
      // En quantité unique, une seule machine peut faire plusieurs étapes.
      if (period ? left[machine]-- <= 0 : left[machine] === 0) blocked.add(building);
    }
  }
  view.setPlan(drawn, { floorSize: fits ? side : 0, beltLevel: foundry?.beltLevel || 1, blocked });
}

// --- Choix d'un objet ---

const picker = $("picker");
let pickedFor = null;

function openPicker(target) {
  pickedFor = target;
  $("picker-search").value = "";
  renderPicker();
  picker.showModal();
}

function renderPicker() {
  const search = normalizeKey($("picker-search").value);
  const taken = new Set(state.targets.filter((t) => t !== pickedFor).map((t) => t.item));
  const groups = Object.entries(foundryData.machines).map(([machine, recipes]) => ({
    machine,
    items: Object.values(recipes).map((recipe) => recipe.result.item)
      .filter((item) => !search || normalizeKey(`${itemName(item)} ${itemInfo(item)?.kind || ""}`).includes(search)),
  })).filter((group) => group.items.length);
  $("picker-list").replaceChildren(
    ...groups.map(({ machine, items }) =>
      el("section", {}, el("h4", {}, machineSprite(machine), machineName(machine)),
        el("div", { class: "gen-picker-grid" },
          ...items.map((item) => el("button", {
            type: "button", disabled: taken.has(item), "aria-pressed": String(pickedFor?.item === item),
            onclick: () => pick(item),
          }, sprite(item, 48), itemName(item)))))),
    ...(groups.length ? [] : [el("p", { class: "wiki-empty" }, "Aucun objet ne porte ce nom.")]),
  );
}

function pick(item) {
  if (pickedFor) pickedFor.item = item;
  else state.targets.push({ item, amount: 1 });
  state.supplied.delete(item);
  picker.close();
  update();
}

// --- Actions ---

$("add-target").addEventListener("click", () => openPicker(null));
$("picker-search").addEventListener("input", renderPicker);
$("picker-close").addEventListener("click", () => picker.close());
picker.addEventListener("click", (event) => {
  if (event.target === picker) picker.close();
});
for (const button of document.querySelectorAll("[data-unit]"))
  button.addEventListener("click", () => {
    state.unit = button.dataset.unit;
    update();
  });
$("use-foundry").addEventListener("change", (event) => {
  state.useFoundry = event.target.checked;
  update();
});
$("share").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  const label = button.textContent;
  try {
    await navigator.clipboard.writeText(window.location.href);
    button.textContent = "Lien copié";
  } catch {
    button.textContent = "Copiez l’adresse de la page";
  }
  setTimeout(() => (button.textContent = label), 2000);
});

for (const tab of document.querySelectorAll("[data-view]"))
  tab.addEventListener("click", () => {
    for (const other of document.querySelectorAll("[data-view]")) {
      const selected = other === tab;
      other.setAttribute("aria-selected", String(selected));
      document.getElementById(other.getAttribute("aria-controls")).hidden = !selected;
    }
  });

$("zoom-in").addEventListener("click", () => view.zoomBy(1.3));
$("zoom-out").addEventListener("click", () => view.zoomBy(1 / 1.3));
$("fit").addEventListener("click", () => view.fit());
const pauseButton = $("pause");
const showPause = () => (pauseButton.textContent = view.isPaused() ? "Animer" : "Pause");
pauseButton.addEventListener("click", () => {
  view.setPaused(!view.isPaused());
  showPause();
});
showPause();

const stage = $("factory-stage");
const setFullscreen = (active) => {
  stage.classList.toggle("is-fullscreen", active);
  document.body.classList.toggle("gen-locked", active);
  $("fullscreen").textContent = active ? "Quitter" : "Plein écran";
};
$("fullscreen").addEventListener("click", () => setFullscreen(!stage.classList.contains("is-fullscreen")));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setFullscreen(false);
});
$("download").addEventListener("click", async () => {
  const button = $("download");
  button.disabled = true;
  button.textContent = "Préparation…";
  const blob = await view.toBlob();
  button.disabled = false;
  button.textContent = "Image";
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  el("a", { href: url, download: "plan-fonderie.png" }).click();
  URL.revokeObjectURL(url);
});

// Le profil peut changer dans un autre onglet ou avant un retour en arrière.
window.addEventListener("storage", () => update({ keepTargets: true }));
window.addEventListener("pageshow", (event) => event.persisted && update());

update();
$("loading").hidden = true;
$("app").hidden = false;
