// Écrit dans la page les limites du jeu définies dans data/td-rules.json :
//   <input data-limit-max="level">        → attribut max
//   <span data-limit="wave">…</span>      → texte
//   <a data-limit-wave-link href="…">     → lien vers la dernière vague
import { RULES } from "./tower-data.js";

const LIMITS = { level: RULES.levels.max, wave: RULES.total_waves };

for (const input of document.querySelectorAll("[data-limit-max]")) {
  input.max = LIMITS[input.dataset.limitMax];
}
for (const element of document.querySelectorAll("[data-limit]")) {
  element.textContent = LIMITS[element.dataset.limit];
}
for (const link of document.querySelectorAll("[data-limit-wave-link]")) {
  const url = new URL(link.href);
  url.searchParams.set("wave", LIMITS.wave);
  link.href = url.href;
}
