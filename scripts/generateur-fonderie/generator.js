// Page « Générateur de fonderie » : réglages, résultats et lien de partage.
import { loadGameData } from "../shared/game-data.js";
import { resolveSiteAsset } from "../shared/site.js";
import { buildBigItemImageUrl, formatSlugName, normalizeKey } from "../shared/utils.js";
import { loadPlayerData } from "../shared/player-data.js";
import {
  createPlan, createRecipeBook, createRules, getChoiceFamilies, getWayKey,
} from "./planner.js";
import { createLayers } from "./layers.js";
import { MIN_AMOUNT } from "./factory-search.js";
import { createPlanFile, getPlanFileName } from "./plan-export.js";
import { createFactoryView } from "./factory-view.js";
import { renderChain } from "./chain-view.js";

const [foundryData, catalog] = await Promise.all([
  loadGameData("data/foundry-stats.json"),
  loadGameData("data/item-catalog.json"),
]);
const { factory, machine_info: machineInfo } = foundryData;
const book = createRecipeBook(foundryData.machines);
const families = getChoiceFamilies(book);
const rules = createRules(foundryData);

const MAX_AMOUNT = 99999;

const $ = (name) => document.querySelector(`[data-${name}]`);
const assetUrl = (path) => resolveSiteAsset(path.replace(/^(\.\.\/)+/, ""));
const itemInfo = (id) => catalog.foundry_items[id] || catalog.mob_drops[id];
const itemName = (id) => itemInfo(id)?.name || formatSlugName(id);
const itemUrl = (id) => buildBigItemImageUrl(itemInfo(id)?.file);
const machineName = (machine) => machineInfo[machine]?.label || machine;

const numberFormat = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const formatNumber = (value) =>
  value > 0 && value < 0.01 ? "< 0,01" : numberFormat.format(value);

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

/** Quantité par minute, au dixième près. */
const clampAmount = (value) => {
  const amount = Math.round(Number(value) * 10) / 10;
  return Number(value) > 0 ? Math.min(MAX_AMOUNT, Math.max(MIN_AMOUNT, amount)) : 1;
};
// Anciens liens : une quantité par heure est ramenée à la minute, une quantité unique repart de 1.
const OLD_UNITS = { hour: (amount) => amount / 60, batch: () => 1 };

// --- État, lu depuis l'adresse de la page ---

function readState() {
  const params = new URLSearchParams(window.location.search);
  const list = (name) => (params.get(name) || "").split(",").filter(Boolean);
  const targets = new Map();
  const convert = OLD_UNITS[params.get("u")] || ((amount) => amount);
  for (const entry of list("t")) {
    const [item, amount] = entry.split(":");
    if (book.has(item)) targets.set(item, { item, amount: clampAmount(convert(Number(amount))) });
  }
  const choices = {};
  for (const item of list("c"))
    for (const [family, options] of families)
      if (options.includes(item)) choices[family] = item;
  const wayChoices = {};
  for (const entry of list("d")) {
    const [key, item] = entry.split("@");
    if (book.get(item)?.ways.some((way) => getWayKey(way) === key)) wayChoices[item] = key;
  }
  return {
    targets: [...targets.values()],
    choices,
    wayChoices,
    supplied: new Set(list("s").filter((item) => book.has(item))),
    useFoundry: params.get("f") !== "0",
    // Peu importe le débit : chaque objet est produit, les aiguillages partagent le reste.
    isFree: params.get("m") === "libre",
  };
}

const state = readState();

function writeState() {
  if (!state.targets.length) {
    window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    return;
  }
  const params = new URLSearchParams();
  params.set("t", state.targets.map(({ item, amount }) => (state.isFree ? item : `${item}:${amount}`)).join(","));
  if (state.isFree) params.set("m", "libre");
  const choices = Object.values(state.choices);
  if (choices.length) params.set("c", choices.join(","));
  const ways = Object.entries(state.wayChoices).map(([item, key]) => `${key}@${item}`);
  if (ways.length) params.set("d", ways.join(","));
  if (state.supplied.size) params.set("s", [...state.supplied].join(","));
  if (!state.useFoundry) params.set("f", "0");
  const query = params.toString().replaceAll("%3A", ":").replaceAll("%2C", ",").replaceAll("%40", "@");
  window.history.replaceState(null, "", `?${query}${window.location.hash}`);
}

// --- Calcul ---

const getFoundry = () => {
  const { foundry } = loadPlayerData();
  return state.useFoundry && isFilled(foundry) ? foundry : null;
};
/** Vrai dès qu'une amélioration ou un déblocage est renseigné. */
const isFilled = (foundry) => factory.upgrades.some((field) => foundry[field.key] > 0);

/** Place et équipement permis : ceux du profil, sinon le maximum du jeu. */
const getLimits = (foundry) =>
  Object.fromEntries(factory.upgrades.map(({ key, base = 0, max }) => [key, foundry ? foundry[key] || base : max]));

const getOptions = (foundry) => ({
  book,
  rules,
  targets: state.targets,
  choices: state.choices,
  wayChoices: state.wayChoices,
  supplied: state.supplied,
  foundry,
  limits: getLimits(foundry),
  free: state.isFree,
});
/** Noms des machines du plan que le joueur n'a pas débloquées. */
const getLocked = (plan) => plan.machines.filter((entry) => entry.locked).map(({ machine }) => machineName(machine));
const formatAmount = (amount) => `${formatNumber(amount)}/min`;

function update({ keepTargets = false } = {}) {
  writeState();
  // Sans objet choisi, la page demande d'abord quoi fabriquer.
  const isEmpty = !state.targets.length;
  $("ask").hidden = !isEmpty;
  $("results").hidden = isEmpty;
  if (isEmpty) {
    renderItems($("ask-list"), $("ask-search").value, (item) => {
      $("ask-search").value = "";
      pick(item);
      window.scrollTo({ top: 0 });
      $("targets").querySelector("input").focus({ preventScroll: true });
    });
    return;
  }
  const foundry = getFoundry();
  const plan = createPlan(getOptions(foundry));
  const layers = createLayers(plan);
  renderMode();
  if (!keepTargets) renderTargets();
  renderChoices(plan);
  renderSupplied();
  renderFoundry(foundry);
  renderSummary(plan, foundry);
  renderMachines(plan, foundry);
  renderRaws(plan);
  renderSteps(plan);
  renderFactory(plan, foundry);
  renderChain($("chain"), layers, { createCard: createChainCard, formatAmount: state.isFree ? null : formatAmount });
}

// --- Réglages ---

function renderMode() {
  for (const button of document.querySelectorAll("[data-rate-mode]"))
    button.setAttribute("aria-pressed", String((button.dataset.rateMode === "free") === state.isFree));
  $("mode-help").textContent = state.isFree
    ? "Tout est produit, une machine par objet. Les aiguillages partagent les ingrédients : les objets les plus longs à fabriquer sortent lentement."
    : "L’usine a assez de machines pour tenir chaque quantité demandée.";
  $("add-all").hidden = state.targets.length >= book.size;
  $("clear").hidden = state.targets.length < 2;
}

function renderTargets() {
  $("targets").classList.toggle("is-compact", state.isFree);
  $("targets").replaceChildren(
    ...state.targets.map((target) => {
      const input = el("input", {
        type: "number", min: MIN_AMOUNT, max: MAX_AMOUNT, step: "any", inputmode: "decimal",
        value: target.amount, "aria-label": `Quantité de ${itemName(target.item)} par minute`,
      });
      const set = (value) => {
        target.amount = clampAmount(value);
        input.value = target.amount;
        update({ keepTargets: true });
      };
      input.addEventListener("change", () => set(input.value));
      // Sous 1 par minute, on avance par dixième.
      const getNext = (delta) => {
        const { amount } = target;
        if (delta > 0) return amount < 1 ? amount + 0.1 : amount + 1;
        return amount > 1 ? Math.max(1, amount - 1) : Math.max(MIN_AMOUNT, amount - 0.1);
      };
      const step = (delta, label) =>
        el("button", {
          type: "button", class: "gen-step",
          "aria-label": `${label} la quantité de ${itemName(target.item)}`,
          onclick: () => set(getNext(delta)),
        }, delta > 0 ? "+" : "−");
      return el("li", { class: "gen-target" },
        el("button", {
          type: "button", class: "gen-target-item",
          "aria-label": `Remplacer ${itemName(target.item)}`,
          onclick: () => openPicker(target),
        }, sprite(target.item, state.isFree ? 32 : 48), el("span", {}, itemName(target.item), !state.isFree && el("small", {}, "Changer"))),
        !state.isFree && el("div", { class: "gen-stepper" }, step(-1, "Baisser"), input, step(1, "Augmenter"), el("span", { class: "gen-per" }, "/min")),
        el("button", {
          type: "button", class: "gen-remove", "aria-label": `Retirer ${itemName(target.item)}`,
          onclick: () => {
            state.targets.splice(state.targets.indexOf(target), 1);
            update();
            $(state.targets.length ? "add-target" : "ask-search").focus();
          },
        }, el("span", { class: "icon icon-close", "aria-hidden": "true" })),
      );
    }),
  );
}

function renderChoices(plan) {
  const used = new Set(
    plan.nodes.flatMap((node) => (node.ingredients || []).map((entry) => entry.family).filter(Boolean)),
  );
  // Objets que l'on peut fabriquer avec plusieurs débris différents.
  const flexible = plan.nodes.filter((node) => node.kind === "craft" && book.get(node.item).ways.length > 1);
  const root = $("choices");
  const signature = [
    ...[...used].map((family) => `${family}=${state.choices[family]}`),
    ...flexible.map((node) => `${node.item}=${node.wayKey}`),
  ].join();
  $("choices-block").hidden = !used.size && !flexible.length;
  if (root.dataset.signature === signature) return; // évite de fermer une liste ouverte
  root.dataset.signature = signature;
  const createField = (label, options, current, onPick) => {
    const select = el("select", { "aria-label": `${label} : ${itemName(current)}` },
      ...options.map((item) => el("option", { value: item, selected: item === current }, itemName(item))),
    );
    select.addEventListener("change", () => {
      onPick(select.value);
      update();
    });
    return el("div", { class: "gen-field" }, el("span", {}, label),
      el("div", { class: "gen-choice" }, sprite(current, 40), select));
  };
  root.replaceChildren(
    ...[...used].map((family) => {
      const options = families.get(family);
      return createField(catalog.wildcard_ingredients[family] || family, options,
        state.choices[family] || options[0], (item) => (state.choices[family] = item));
    }),
    ...flexible.map((node) =>
      createField(`Débris pour ${itemName(node.item)}`, book.get(node.item).ways.map(getWayKey),
        node.wayKey, (key) => (state.wayChoices[node.item] = key))),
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
  const filled = isFilled(saved);
  for (const button of document.querySelectorAll("[data-foundry-mode]")) {
    const isProfile = button.dataset.foundryMode === "profile";
    button.disabled = isProfile && !filled;
    button.setAttribute("aria-pressed", String(isProfile === Boolean(foundry)));
  }
  const { size, chutes, lifts, bridges, sorter } = getLimits(foundry);
  const place = `${size} × ${size} cases, ${chutes} goulottes et ${lifts} monte-charges au plus`;
  $("foundry-status").textContent = foundry
    ? `Votre usine : ${place}, ${bridges ? "avec" : "sans"} passerelles, ${sorter ? "avec" : "sans"} trieuse. Vitesse +${foundry.speedLevel * rules.speedPercent} %, rendement +${foundry.yieldLevel * rules.yieldPercent} %.`
    : `${filled ? "" : "Votre fonderie n’est pas encore renseignée. "}Usine la plus grande du jeu : ${place}. Vitesse et rendement sans amélioration.`;
}

// --- Résultats ---

const stat = (label, value, note) =>
  el("article", { class: "gen-stat" }, el("span", {}, label), el("strong", {}, value), note && el("small", {}, note));

function renderSummary(plan, foundry) {
  const machines = plan.machines.reduce((sum, entry) => sum + entry.needed, 0);
  const missing = plan.ports.reduce((sum, entry) => sum + entry.missing, 0);
  const locked = getLocked(plan);
  const raws = plan.raws.reduce((sum, node) => sum + node.amount, 0);
  $("summary").replaceChildren(
    stat("Machines nécessaires", formatNumber(machines),
      locked.length ? `À débloquer : ${locked.join(", ")}`
        : missing ? "Il manque des goulottes ou des monte-charges"
          : foundry && "Vous avez tout débloqué"),
    stat("Étapes de fabrication", formatNumber(plan.nodes.filter((node) => node.kind === "craft").length)),
    stat("Ressources à apporter", state.isFree ? formatNumber(plan.raws.length) : formatAmount(raws)),
    state.isFree ? stat("Objets produits", formatNumber(state.targets.length)) : stat("Usage moyen des machines", `${formatNumber(Math.round(
      (100 * plan.nodes.reduce((sum, node) => sum + (node.exactMachines || 0), 0)) / machines))} %`),
  );
}

function renderMachines(plan, foundry) {
  const ports = plan.ports.filter((port) => port.needed).map(({ kind, needed, limit, missing }) => {
    const name = factory.buildings[kind].label;
    return el("li", { class: "gen-machine-card" },
      el("div", { class: "gen-machine-stage" }, machineSprite(kind)),
      el("div", {}, el("h4", {}, name), el("p", {}, el("b", {}, `× ${formatNumber(needed)}`)),
        el("small", { class: missing ? "is-missing" : foundry ? "is-ok" : null },
          foundry || missing ? `${formatNumber(limit)} autorisé${limit > 1 ? "s" : ""}${missing ? `, il en manque ${formatNumber(missing)}` : ""}` : "")));
  });
  $("machines").replaceChildren(
    ...plan.machines
      .sort((a, b) => machineInfo[a.machine].rank - machineInfo[b.machine].rank)
      .map(({ machine, needed, locked }) =>
        el("li", { class: "gen-machine-card" },
          el("div", { class: "gen-machine-stage" }, machineSprite(machine)),
          el("div", {},
            el("h4", {}, machineName(machine)),
            el("p", {}, el("b", {}, `× ${formatNumber(needed)}`)),
            foundry && el("small", { class: locked ? "is-missing" : "is-ok" }, locked ? "À débloquer" : "Disponible"),
            createPrice(machine, needed))),
      ),
    ...ports,
  );
}

/** Prix des machines à acheter : la première de chaque type est offerte. */
function createPrice(machine, needed) {
  const bought = needed - 1;
  if (bought <= 0) return null;
  const price = bought * factory.buildings[machine].ingot_price;
  return el("small", {}, `Après la première, offerte : ${formatNumber(price)} lingots`);
}

function renderRaws(plan) {
  $("raws").replaceChildren(
    ...plan.raws.map((node) =>
      el("li", { class: "gen-raw" }, sprite(node.item, 40),
        el("div", {}, el("h4", {}, itemName(node.item)), !state.isFree && el("p", {}, el("b", {}, formatAmount(node.amount)))),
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
  const steps = plan.nodes.filter((node) => node.kind === "craft").reverse();
  $("steps").replaceChildren(
    ...steps.map((node) => {
      const isTarget = state.targets.some((target) => target.item === node.item);
      return el("li", { class: "gen-stepcard" },
        el("div", { class: "gen-stepcard-head" }, sprite(node.item, 48),
          el("div", {},
            el("h4", {}, el("a", {
              href: `${resolveSiteAsset("wiki/fonderie/crafts/index.html")}?item=${encodeURIComponent(node.item)}`,
            }, itemName(node.item))),
            !state.isFree && el("p", {}, el("b", {}, formatAmount(node.amount))))),
        el("ul", { class: "gen-ingredients" },
          ...(node.ingredients.length
            ? node.ingredients.map((entry) => el("li", {}, sprite(entry.item, 28), `${state.isFree ? `${formatNumber(entry.amount / node.crafts)} ×` : formatAmount(entry.amount)} ${itemName(entry.item)}`))
            : [el("li", {}, "Aucun ingrédient")])),
        el("div", { class: "gen-stepcard-machine" }, machineSprite(node.machine),
          el("div", {},
            el("b", {}, `${formatNumber(node.machines)} × ${machineName(node.machine)}`),
            el("small", {}, `${formatNumber(node.output)} toutes les ${formatNumber(node.seconds)} s par machine`),
            !state.isFree && createLoad(node))),
        node.byproduct && el("p", { class: "gen-byproduct" }, sprite(node.byproduct.item, 28),
          `En plus : ${state.isFree ? "" : `${formatAmount(node.byproduct.amount)} `}${itemName(node.byproduct.item)}`),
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
        !state.isFree && el("p", {}, el("b", {}, formatAmount(block.amount))),
        el("small", {}, block.kind === "shared" ? `Sort avec ${itemName(block.from)}`
          : block.kind === "raw" ? "À apporter" : block.bonus ? "En plus" : "Objectif")));
  return el("article", { class: "is-craft", style: `--machine:${machineInfo[block.machine].accent}` },
    sprite(block.item, 40),
    el("div", {}, el("h4", {}, itemName(block.item)), !state.isFree && el("p", {}, el("b", {}, formatAmount(block.amount)))),
    el("footer", {}, machineSprite(block.machine),
      el("small", {}, `${formatNumber(block.machines)} × ${machineName(block.machine)}`),
      !state.isFree && createLoad(block)));
}

// --- Plan de l'usine ---

const withAmount = ({ item, amount }) => (state.isFree ? itemName(item) : `${itemName(item)} · ${formatAmount(amount)}`);

const view = createFactoryView({
  canvas: $("factory"),
  tooltip: $("tooltip"),
  factory,
  assetUrl,
  itemUrl,
  describe({ building, blocked, routes, type }) {
    if (type === "sorter") return [el("strong", {}, "Trieuse")];
    if (routes) {
      const seen = new Map(routes.map((route) => [`${route.item}>${route.to}`, route]));
      return [el("strong", {}, type === "splitter" ? "Aiguillage" : "Tapis"),
        ...[...seen.values()].slice(0, 6).map((route) =>
          el("span", {}, sprite(route.item, 20), withAmount(route)))];
    }
    const { block } = building;
    if (block.kind !== "craft")
      return [el("strong", {}, block.kind === "raw"
        ? "Goulotte"
        : block.bonus && block.item ? "Monte-charge (en plus)" : "Monte-charge"),
        ...(block.item ? [el("span", {}, sprite(block.item, 20), withAmount(block))]
          : (block.items || []).map((item) => el("span", {}, sprite(item, 20), itemName(item)))),
        blocked && el("span", { class: "is-missing" }, "Dépasse votre limite")].filter(Boolean);
    return [el("strong", {}, machineName(block.machine)),
      el("span", {}, sprite(block.item, 20), itemName(block.item)),
      !state.isFree && el("span", {}, formatAmount(block.amount)),
      blocked && el("span", { class: "is-missing" }, "Il vous manque cette machine")].filter(Boolean);
  },
});

/** Phrase sur les tapis : le convoyeur qu'il faut. */
function describeBelt({ perMinute, cells }) {
  const level = Math.max(...cells.map((cell) => cell.beltLevel));
  const { label } = factory.upgrades.find((field) => field.key === "beltLevel").options
    .find((option) => option.value === level);
  return `${state.isFree ? "" : `Tapis le plus chargé : ${formatNumber(perMinute)}/min. `}Il faut au moins : ${label}.`;
}

const FACTORY_SIZES = factory.upgrades.find((field) => field.key === "size").options.map((option) => option.value);
const LARGEST = getLimits(null);
const beltsFor = (limits) => factory.belts.filter((belt) => belt.level <= limits.beltLevel);
let playable = null; // plan jouable affiché, celui que l'on exporte
let shownTargets = null; // production de ce plan
let worker = null;
let searchKey = "";

/** Calcule l'usine dans un worker ; une demande plus récente annule la précédente. */
function searchFactory(request, onResult) {
  worker?.terminate();
  worker = new Worker(new URL("./factory-worker.js", import.meta.url), { type: "module" });
  const finish = (result) => {
    worker.terminate();
    worker = null;
    onResult(result);
  };
  worker.addEventListener("message", ({ data }) => finish(data));
  worker.addEventListener("error", () => finish(null));
  worker.postMessage(request);
}

/** Ce que le plan demande en plus : machines ajoutées et passerelles. */
function describeExtras({ added, bridges }, foundry) {
  const machines = Object.entries(added).map(([name, count]) =>
    `${formatNumber(count)} × ${name === "input" ? factory.buildings.input.label : machineName(name)}`);
  return [
    machines.length && `Il ajoute ${machines.join(", ")} pour tenir le débit demandé.`,
    bridges && !foundry && "Il utilise des passerelles : débloquez-les avant de l’importer.",
  ].filter(Boolean).join(" ");
}

/** Pourquoi la production demandée ne rentre pas dans l'usine. */
function describeBlocker(blocker, foundry) {
  const limits = getLimits(foundry);
  const owner = foundry ? "votre usine" : "la plus grande usine du jeu";
  const reasons = {
    chutes: () => `il faut ${formatNumber(blocker.needed)} goulottes et ${owner} en permet ${limits.chutes}`,
    lifts: () => `il faut ${formatNumber(blocker.needed)} monte-charges et ${owner} en permet ${limits.lifts}`,
    beltLevel: () => `un tapis devrait porter ${formatNumber(blocker.needed)} objets par minute, c’est trop pour ${foundry ? "votre convoyeur" : "le meilleur convoyeur"}`,
    sorter: () => "il faut une trieuse, que vous n’avez pas débloquée",
    place: () => `les machines et leurs tapis ne tiennent pas dans ${owner}, ${limits.size} × ${limits.size} cases${foundry && !limits.bridges ? " et sans passerelles" : ""}`,
  };
  return reasons[blocker?.kind || "place"]();
}

const listTargets = (targets) =>
  targets.map(({ item, amount }) => (state.isFree ? itemName(item) : `${formatAmount(amount)} ${itemName(item)}`)).join(", ");

/** Message au-dessus du plan quand il ne montre pas exactement la demande. */
function describeDifference({ kind, blocker, targets }, foundry) {
  const list = listTargets(targets);
  if (kind === "exact") return "";
  if (kind === "more") return `Le plan produit un peu plus que demandé : ${list}. À la quantité exacte, les tapis ne trouvent pas de passage.`;
  const reason = describeBlocker(blocker, foundry);
  if (kind === "less") return `La quantité demandée ne rentre pas : ${reason}. Le plan montre le maximum trouvé : ${list}.`;
  if (kind === "larger" && state.isFree) return `Votre usine ne peut pas tout fabriquer : ${reason}. Le plan montre une usine plus grande que la vôtre.`;
  if (kind === "larger") return `Votre usine ne peut pas fabriquer cela, même en petite quantité : ${reason}. Le plan montre une usine plus grande que la vôtre : ${list}.`;
  const several = `Ces objets ne tiennent pas ensemble dans une usine : ${reason}.`;
  const advice = state.isFree ? "" : " Le mode « Peu importe » demande moins de machines.";
  return (kind === "partial" ? `${several} Le plan montre seulement : ${list}.` : `${several} Retirez un objet.`) + advice;
}

const useShown = $("use-shown");
useShown.addEventListener("click", () => {
  state.targets = shownTargets.map((target) => ({ ...target }));
  update();
});

function renderFactory(plan, foundry) {
  const limits = getLimits(foundry);
  const request = {
    planOptions: getOptions(foundry),
    layoutOptions: {
      buildings: factory.buildings,
      belts: beltsFor(limits),
      // En jeu, les goulottes se posent sur les murs : il faut la taille exacte du joueur.
      sizes: foundry ? [limits.size] : FACTORY_SIZES,
      limits,
      chutePerMinute: factory.chute_per_minute,
    },
    largest: foundry && { limits: LARGEST, sizes: FACTORY_SIZES, belts: beltsFor(LARGEST) },
  };
  const key = JSON.stringify([state.isFree, plan.nodes, plan.targets, limits, Boolean(foundry)]);
  if (key === searchKey) return;
  searchKey = key;
  playable = null;
  $("export").disabled = true;
  $("factory-stage").setAttribute("aria-busy", "true");
  searchFactory(request, (result) => {
    $("factory-stage").removeAttribute("aria-busy");
    if (!result) searchKey = ""; // une nouvelle demande relancera le calcul
    showFactory(result, plan, foundry);
  });
}

function showFactory(result, plan, foundry) {
  const { size } = getLimits(foundry);
  const alert = $("factory-alert");
  playable = result?.layout || null;
  shownTargets = result?.targets;
  const difference = result ? describeDifference(result, foundry) : "Le calcul du plan a échoué. Rechargez la page pour réessayer.";
  alert.hidden = !difference;
  $("factory-alert-text").textContent = difference;
  useShown.hidden = !["more", "less"].includes(result?.kind);
  useShown.textContent = result?.targets.length === 1 ? `Produire ${formatAmount(result.targets[0].amount)}` : "Produire ces quantités";
  $("export").disabled = !playable;
  $("export-help").hidden = !playable;
  const note = $("factory-note");
  const locked = getLocked(plan);
  note.classList.toggle("is-missing", Boolean(playable) && locked.length > 0);
  if (!playable) {
    note.textContent = "";
    view.setPlan({ width: size, height: size, buildings: [], cells: [], routes: [] });
    return;
  }
  const isOwn = foundry && !["larger", "partial"].includes(result.kind);
  note.textContent = [
    locked.length && `À débloquer avant d’utiliser ce plan : ${locked.join(", ")}.`,
    `Ce plan est fait pour une usine de ${playable.gridSize} × ${playable.gridSize} cases${isOwn ? ", la vôtre" : ""}.`,
    describeExtras(playable, isOwn),
    describeBelt(playable),
  ].filter(Boolean).join(" ");

  // Les machines pas encore débloquées portent le « ! » du jeu.
  const lockedMachines = new Set(plan.machines.filter((entry) => entry.locked).map((entry) => entry.machine));
  const blocked = new Set(playable.buildings.filter(({ block }) => lockedMachines.has(block.machine)));
  view.setPlan(playable, { blocked });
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

const renderPicker = () => renderItems($("picker-list"), $("picker-search").value, pick);

/** Tous les objets fabricables, rangés par machine. */
function renderItems(root, query, onPick) {
  const search = normalizeKey(query);
  const taken = new Set(state.targets.filter((t) => t !== pickedFor).map((t) => t.item));
  const groups = Object.entries(foundryData.machines).map(([machine, recipes]) => ({
    machine,
    items: Object.values(recipes).map((recipe) => recipe.result.item)
      .filter((item) => !search || normalizeKey(`${itemName(item)} ${itemInfo(item)?.kind || ""}`).includes(search)),
  })).filter((group) => group.items.length);
  root.replaceChildren(
    ...groups.map(({ machine, items }) =>
      el("section", {}, el("h4", {}, machineSprite(machine), machineName(machine)),
        el("div", { class: "gen-picker-grid" },
          ...items.map((item) => el("button", {
            type: "button", disabled: taken.has(item), "aria-pressed": String(pickedFor?.item === item),
            onclick: () => onPick(item),
          }, sprite(item, 48), itemName(item)))))),
    ...(groups.length ? [] : [el("p", { class: "wiki-empty" }, "Aucun objet ne porte ce nom.")]),
  );
}

function pick(item) {
  if (pickedFor) pickedFor.item = item;
  else state.targets.push({ item, amount: 1 });
  pickedFor = null;
  state.supplied.delete(item);
  picker.close();
  update();
}

// --- Actions ---

for (const button of document.querySelectorAll("[data-rate-mode]"))
  button.addEventListener("click", () => {
    state.isFree = button.dataset.rateMode === "free";
    update();
  });
/** Une usine pour tous les objets : les quantités ne peuvent pas compter. */
function makeEverything() {
  const chosen = new Set(state.targets.map(({ item }) => item));
  for (const item of book.keys()) if (!chosen.has(item)) state.targets.push({ item, amount: 1 });
  state.supplied.clear();
  state.isFree = true;
  update();
}
$("add-all").addEventListener("click", makeEverything);
$("ask-all").addEventListener("click", () => {
  makeEverything();
  window.scrollTo({ top: 0 });
});
$("clear").addEventListener("click", () => {
  state.targets = [];
  update();
  $("ask-search").focus();
});

$("add-target").addEventListener("click", () => openPicker(null));
$("picker-search").addEventListener("input", renderPicker);
$("ask-search").addEventListener("input", () => update());
$("picker-close").addEventListener("click", () => picker.close());
// Fermée sans choix, la fenêtre oublie l’objet à remplacer.
picker.addEventListener("close", () => (pickedFor = null));
picker.addEventListener("click", (event) => {
  if (event.target === picker) picker.close();
});
for (const button of document.querySelectorAll("[data-foundry-mode]"))
  button.addEventListener("click", () => {
    state.useFoundry = button.dataset.foundryMode === "profile";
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
    // Les colonnes sont centrées : en haut d'un grand schéma, il n'y a rien à voir.
    const chain = $("chain");
    chain.scrollTop = (chain.scrollHeight - chain.clientHeight) / 2;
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

$("export").addEventListener("click", () => {
  if (!playable) return;
  const name = state.targets.length > 3 ? `Fonderie ${state.targets.length} objets` : itemName(state.targets[0].item);
  const file = createPlanFile(playable, factory.buildings, name);
  const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }));
  el("a", { href: url, download: getPlanFileName(name) }).click();
  URL.revokeObjectURL(url);
});

// Le profil peut changer dans un autre onglet ou avant un retour en arrière.
window.addEventListener("storage", () => update({ keepTargets: true }));
window.addEventListener("pageshow", (event) => event.persisted && update());

update();
$("loading").hidden = true;
$("app").hidden = false;
