// Onglet « Ma fonderie » du profil : améliorations, machines possédées et contrats.
import { loadGameData } from "../shared/game-data.js";
import { resolveSiteAsset } from "../shared/site.js";
import { $, el, fillStats, format, media } from "../shared/guide.js";
import {
  addCosts,
  createCosts,
  getCosts,
  getProfileLevel,
  toCosts,
  upgradesData,
} from "../shared/foundry-costs.js";
import {
  FOUNDRY_MACHINES,
  FOUNDRY_MACHINE_FIELDS,
  FOUNDRY_UPGRADES,
  clearFoundry,
  updateFoundry,
  updateProgress,
} from "../shared/player-data.js";
import { bindProgress } from "./alliance-panel.js";

const [{ machine_info: machineInfo, factory }, contracts] = await Promise.all([
  loadGameData("data/foundry-stats.json"),
  loadGameData("data/contracts.json"),
]);

const assetUrl = (path) => resolveSiteAsset(path.replace(/^(\.\.\/)+/, ""));
const { upgrades } = upgradesData;

/** Part des améliorations déjà achetées, en niveaux. */
export function getFoundryProgress(foundry) {
  const sum = (getLevel) => upgrades.reduce((total, upgrade) => total + getLevel(upgrade), 0);
  return {
    owned: sum((upgrade) => getProfileLevel(upgrade, foundry)),
    total: sum((upgrade) => upgrade.max_level),
  };
}

function createInput(field) {
  if (field.options)
    return el("select", {}, el("option", { value: "" }, "Non renseigné"),
      ...field.options.map(({ value, label }) => el("option", { value }, label)));
  return el("input", {
    type: "number", min: 0, max: field.max, step: field.step,
    placeholder: field.base || 0, inputmode: "numeric",
  });
}

export function createFoundryPanel({ getData, onSave }) {
  const badge = document.querySelector("[data-tab-foundry-count]");
  const inputs = [];
  const nextCosts = [];
  const renderReputation = bindProgress("reputation-level", "reputationLevel", {
    getData, onSave, label: "Réputation enregistrée",
  });

  const createUpgradeCard = (field) => {
    const linked = upgrades.filter((upgrade) => upgrade.profile_key === field.key);
    const input = createInput(field);
    const next = el("div", { class: "player-next-cost" });
    inputs.push({
      input,
      read: (foundry) => foundry[field.key],
      write: (foundry, value) => (foundry[field.key] = value),
    });
    nextCosts.push((foundry) => {
      const upgrade = linked.find((entry) => getProfileLevel(entry, foundry) < entry.max_level);
      next.replaceChildren(...(upgrade
        ? [el("span", {}, "Suivant :"), createCosts(getCosts(upgrade, getProfileLevel(upgrade, foundry) + 1), 24)]
        : ["Maximum atteint"]));
    });
    return el("li", { class: "guide-card guide-tile" }, media(linked.at(-1).image),
      el("div", {}, el("h3", {}, field.label), el("p", {}, field.help),
        el("label", { class: "player-field" }, el("span", { class: "sr-only" }, field.label), input), next));
  };
  $("foundry-upgrades").replaceChildren(...FOUNDRY_UPGRADES.map(createUpgradeCard));

  const createMachineCard = (machine) => {
    const { label } = machineInfo[machine];
    return el("li", { class: "guide-card guide-tile" },
      el("span", { class: "guide-media player-machine-media" },
        el("img", { src: assetUrl(factory.buildings[machine].preview), alt: "", loading: "lazy" })),
      el("div", {}, el("h3", {}, label), ...FOUNDRY_MACHINE_FIELDS.map((field) => {
        const input = createInput(field);
        inputs.push({
          input,
          read: (foundry) => foundry.machines[machine][field.key],
          write: (foundry, value) => (foundry.machines[machine][field.key] = value),
        });
        return el("label", { class: "player-field" }, el("span", {}, field.label), input);
      })));
  };
  $("foundry-machines").replaceChildren(...FOUNDRY_MACHINES.map(createMachineCard));

  const render = () => {
    const { foundry, progress } = getData();
    for (const { input, read } of inputs) input.value = read(foundry) || "";
    for (const update of nextCosts) update(foundry);
    renderReputation();

    const remaining = new Map();
    for (const upgrade of upgrades)
      addCosts(remaining, upgrade, getProfileLevel(upgrade, foundry), upgrade.max_level);
    $("foundry-remaining").replaceChildren(
      remaining.size ? createCosts(toCosts(remaining)) : "Tout est acheté.");

    const level = progress.reputationLevel;
    const nextSlot = contracts.slots.find((slot) => slot.level > level);
    fillStats("reputation-stats", [
      ["Emplacements ouverts", `${contracts.slots.filter((slot) => slot.level <= level).length} / ${contracts.slots.length}`,
        nextSlot ? `Le ${nextSlot.slot}e s’ouvre au niveau ${nextSlot.level}` : "Tous sont ouverts"],
      ["Niveau suivant", level === contracts.reputation.max_level ? "—" : `${format(contracts.reputation.points_step * level)} points`,
        level === contracts.reputation.max_level ? "Niveau maximal" : `Du niveau ${level} au ${level + 1}`],
    ]);
    badge.textContent = format(
      FOUNDRY_MACHINES.reduce((sum, machine) => sum + foundry.machines[machine].count, 0));
  };

  for (const { input, write } of inputs)
    input.addEventListener("change", () => {
      const foundry = structuredClone(getData().foundry);
      write(foundry, input.value);
      onSave(updateFoundry(foundry), "Fonderie enregistrée");
    });

  document.querySelector("[data-clear-foundry-btn]").addEventListener("click", () => {
    if (!window.confirm("Remettre votre fonderie et votre réputation à zéro ?")) return;
    updateProgress({ reputationLevel: 0 });
    onSave(clearFoundry(), "Fonderie réinitialisée");
  });

  return { render };
}
