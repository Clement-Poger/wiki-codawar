// Pouvoirs, forces et faiblesses affichés sur les fiches des tours et des Bugs.
import { loadGameData } from "../shared/game-data.js";

const { roles } = await loadGameData("data/td-rules.json");
const multiplierFormatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

/** Multiplicateur de dégâts d’une tour contre un type de Bug : rôle × bonus propre à la tour. */
export function getDamageMultiplier(tower, bugId) {
  const rolePercent = roles[tower.role]?.against[bugId] ?? 100;
  const ownPercent = tower.against?.[bugId] ?? 100;
  return (rolePercent * ownPercent) / 10000;
}

/** Entrées { name, url, multiplier } triées : les plus gros multiplicateurs d’abord. */
export function splitMatchups(entries) {
  const sorted = [...entries].sort((a, b) =>
    b.multiplier - a.multiplier || a.name.localeCompare(b.name, "fr"));
  return {
    strong: sorted.filter(entry => entry.multiplier > 1),
    weak: sorted.filter(entry => entry.multiplier < 1).reverse()
  };
}

function createList(className, texts) {
  const list = document.createElement("ul");
  list.className = className;
  texts.forEach(text => {
    const item = document.createElement("li");
    item.textContent = text;
    list.append(item);
  });
  return list;
}

function createMatchup(title, kind, entries) {
  const block = document.createElement("div");
  block.className = `power-matchup is-${kind}`;
  const heading = document.createElement("h3");
  heading.textContent = title;
  const list = document.createElement("ul");
  entries.forEach(({ name, url, multiplier }) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = url.href;
    const label = document.createElement("span");
    label.textContent = name;
    const value = document.createElement("strong");
    value.textContent = `×${multiplierFormatter.format(multiplier)}`;
    link.append(label, value);
    item.append(link);
    list.append(item);
  });
  block.append(heading, list);
  return block;
}

/** Remplit la section [data-powers] d’une fiche. */
export function renderPowers({ powers, tip, roleId, matchups, strongTitle, weakTitle, note }) {
  const section = document.querySelector("[data-powers]");
  if (!section || !powers?.length) return;

  const content = [createList("power-list", powers)];

  if (tip) {
    const advice = document.createElement("p");
    advice.className = "power-tip";
    const label = document.createElement("strong");
    label.textContent = "Conseil";
    advice.append(label, ` ${tip}`);
    content.push(advice);
  }

  const { strong, weak } = matchups;
  if (strong.length || weak.length) {
    const grid = document.createElement("div");
    grid.className = "power-matchups";
    if (strong.length) grid.append(createMatchup(strongTitle, "strong", strong));
    if (weak.length) grid.append(createMatchup(weakTitle, "weak", weak));
    content.push(grid);
  }

  const details = document.createElement("p");
  details.className = "tower-stat-note";
  const roleText = roles[roleId] ? `Rôle : ${roles[roleId].label}. ` : "";
  details.textContent = `${roleText}${note}`;
  content.push(details);

  section.querySelector("[data-powers-content]").replaceChildren(...content);
  section.hidden = false;
}
