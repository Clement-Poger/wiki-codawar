// Onglet « Ma fonderie » du profil : machines possédées et améliorations.
import { loadGameData } from "../shared/game-data.js";
import { resolveSiteAsset } from "../shared/site.js";
import {
  FOUNDRY_MACHINES,
  FOUNDRY_MACHINE_FIELDS,
  FOUNDRY_UPGRADES,
  clearFoundry,
  updateFoundry,
} from "../shared/player-data.js";

const { machine_info: machineInfo, factory } = await loadGameData(
  "data/foundry-stats.json",
);

const assetUrl = (path) => resolveSiteAsset(path.replace(/^(\.\.\/)+/, ""));

function createField(field, describedBy) {
  const label = document.createElement("label");
  label.className = "player-field";
  const text = document.createElement("span");
  text.textContent = field.label;
  const input = document.createElement("input");
  input.type = "number";
  input.min = "0";
  input.max = String(field.max);
  input.step = String(field.step);
  input.placeholder = "0";
  input.inputMode = field.step < 1 ? "decimal" : "numeric";
  if (describedBy) input.setAttribute("aria-describedby", describedBy);
  label.append(text, input);
  return { label, input };
}

export function createFoundryPanel({ getFoundry, onSave }) {
  const badge = document.querySelector("[data-tab-foundry-count]");
  const inputs = [];

  const upgradesRoot = document.querySelector("[data-foundry-upgrades]");
  for (const field of FOUNDRY_UPGRADES) {
    const helpId = `foundry-help-${field.key}`;
    const { label, input } = createField(field, helpId);
    const help = document.createElement("small");
    help.id = helpId;
    help.textContent = field.help;
    const wrap = document.createElement("div");
    wrap.className = "player-foundry-upgrade";
    wrap.append(label, help);
    upgradesRoot.append(wrap);
    inputs.push({
      input,
      read: (foundry) => foundry[field.key],
      write: (foundry, value) => (foundry[field.key] = value),
    });
  }

  const machinesRoot = document.querySelector("[data-foundry-machines]");
  for (const machine of FOUNDRY_MACHINES) {
    const card = document.createElement("fieldset");
    card.className = "player-foundry-machine";
    const legend = document.createElement("legend");
    legend.textContent = machineInfo[machine].label;
    const image = document.createElement("img");
    image.src = assetUrl(factory.buildings[machine].preview);
    image.alt = "";
    image.loading = "lazy";
    card.append(legend, image);
    for (const field of FOUNDRY_MACHINE_FIELDS) {
      const { label, input } = createField(field);
      card.append(label);
      inputs.push({
        input,
        read: (foundry) => foundry.machines[machine][field.key],
        write: (foundry, value) => (foundry.machines[machine][field.key] = value),
      });
    }
    machinesRoot.append(card);
  }

  const render = () => {
    const foundry = getFoundry();
    for (const { input, read } of inputs) input.value = read(foundry) || "";
    const total = FOUNDRY_MACHINES.reduce(
      (sum, machine) => sum + foundry.machines[machine].count,
      0,
    );
    badge.textContent = total.toLocaleString("fr-FR");
  };

  for (const { input, write } of inputs)
    input.addEventListener("change", () => {
      const foundry = structuredClone(getFoundry());
      write(foundry, input.value);
      onSave(updateFoundry(foundry), "Fonderie enregistrée");
      render();
    });

  document
    .querySelector("[data-clear-foundry-btn]")
    .addEventListener("click", () => {
      if (!window.confirm("Remettre votre fonderie à zéro ?")) return;
      onSave(clearFoundry(), "Fonderie réinitialisée");
      render();
    });

  return { render };
}
