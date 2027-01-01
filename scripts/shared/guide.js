// Outils communs aux pages Alliances, Contrats, Défis et Améliorations.
import { loadGameData } from "./game-data.js";
import { resolveSiteAsset } from "./site.js";
import { buildBigItemImageUrl, formatSlugName } from "./utils.js";

const numbers = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
export const format = (value) => numbers.format(value);
export const $ = (id) => document.getElementById(id);

/** Petit utilitaire de création : el("div", { class: "x" }, enfant, "texte"). */
export function el(tag, attributes = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(attributes)) {
    if (value === false || value == null) continue;
    if (key.startsWith("on")) element.addEventListener(key.slice(2), value);
    else element.setAttribute(key, value === true ? "" : value);
  }
  element.append(...children.filter((child) => child != null && child !== false));
  return element;
}

/** Lignes d'un tableau : la première cellule sert de titre à la ligne. */
export const fillRows = (id, rows) =>
  $(id).replaceChildren(
    ...rows.map((cells) =>
      el("tr", {}, ...cells.map((cell, index) =>
        index ? el("td", {}, cell) : el("th", { scope: "row" }, cell))),
    ),
  );

/** Encarts de résultat : [titre, valeur, précision]. */
export const fillStats = (id, stats) =>
  $(id).replaceChildren(
    ...stats.map(([label, value, note]) =>
      el("div", { class: "guide-stat" }, el("span", {}, label), el("strong", {}, value), note && el("small", {}, note))),
  );

export const fillRules = (id, rules) =>
  $(id).replaceChildren(
    ...rules.map(({ title, items }) =>
      el("li", {}, el("h3", {}, title), el("ul", {}, ...items.map((item) => el("li", {}, item))))),
  );

export const readNumber = (input, min, max) =>
  Math.min(max, Math.max(min, Math.floor(Number(input.value)) || min));

export function showApp() {
  document.querySelector("[data-app]").hidden = false;
}

/** Nom et image des objets de la Fonderie, d'après item-catalog.json. */
export async function loadItems() {
  const catalog = await loadGameData("data/item-catalog.json");
  const find = (id) => catalog.foundry_items[id] || catalog.mob_drops[id];
  return {
    name: (id) => find(id)?.name || formatSlugName(id),
    sprite: (id, size = 32) =>
      el("img", { src: buildBigItemImageUrl(find(id)?.file), alt: "", width: size, height: size, class: "guide-sprite" }),
  };
}

export const assetUrl = (path) => resolveSiteAsset(path);

/** Image d'une carte, dans son cadre sombre. */
export const media = (path) =>
  el("span", { class: "guide-media" }, el("img", { src: assetUrl(path), alt: "", loading: "lazy" }));

/** Prix avec son icône : bit, commit ou token. */
export const coin = (kind, text) =>
  el("span", { class: "guide-coin" }, el("img", { src: assetUrl(`assets/img/Alliances/${kind}.svg`), alt: "" }), text);

/** Bloc dépliant : l'image, le titre, le texte et la valeur restent visibles une fois fermé. */
export const createFold = ({ image, title, text, value }, ...body) =>
  el("details", { class: "fold" },
    el("summary", {}, media(image),
      el("span", { class: "guide-fold-text" }, el("strong", {}, title), el("span", {}, text), value)),
    el("div", {}, ...body));
