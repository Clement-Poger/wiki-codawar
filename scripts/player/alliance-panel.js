// Onglet « Mon alliance » du profil : niveau, boosts achetés et boutique.
import {
  allianceData,
  countOpen,
  getBonus,
  getPrice,
  getTotalXp,
  sumPrices,
} from "../shared/alliance-boosts.js";
import { $, coin, el, fillStats, format, media, readNumber } from "../shared/guide.js";
import {
  BONUS_GROUPS,
  PROGRESS_FIELDS,
  getGroupFields,
  updatePlayerBonuses,
  updateProgress,
} from "../shared/player-data.js";

const findBoost = (id) => allianceData.boosts.find((boost) => boost.id === id);
const BOOSTS = BONUS_GROUPS.filter((group) => group.tab === "alliance")
  .flatMap(getGroupFields)
  .map((field) => ({ key: field.key, boost: findBoost(field.boost) }));

/** Le profil garde la valeur du bonus (ex. 2,5 %) : le niveau s'en déduit. */
const getLevel = ({ key, boost }, bonuses) =>
  Math.min(boost.required_levels.length, Math.round(bonuses[key] / boost.per_level));
const toValue = (boost, level) => Math.round(boost.per_level * level * 100) / 100;

/** Relie un champ de niveau à « progress » (niveau d'alliance, réputation…). */
export function bindProgress(id, key, { getData, onSave, label }) {
  const { min, max } = PROGRESS_FIELDS.find((field) => field.key === key);
  const input = $(id);
  Object.assign(input, { min, max });
  input.addEventListener("change", () =>
    onSave(updateProgress({ [key]: readNumber(input, min, max) }), label));
  return () => (input.value = getData().progress[key]);
}

export function createAlliancePanel({ getData, onSave }) {
  const renderLevel = bindProgress("alliance-level", "allianceLevel", { getData, onSave, label: "Niveau d’alliance enregistré" });
  const renderSlots = bindProgress("alliance-slots", "allianceShopSlots", { getData, onSave, label: "Boutique d’alliance enregistrée" });
  const badge = document.querySelector("[data-tab-alliance-count]");

  const cards = BOOSTS.map((entry) => {
    const { key, boost } = entry;
    const max = boost.required_levels.length;
    const input = el("input", { type: "number", min: 0, max, inputmode: "numeric", "aria-label": `Niveau du boost ${boost.name}` });
    const gain = el("strong", { class: "guide-value" });
    const next = el("p", {});
    const save = (level) =>
      onSave(updatePlayerBonuses({ [key]: toValue(boost, Math.min(max, Math.max(0, level))) }), `${boost.name} mis à jour`);
    const step = (delta, sign, label) =>
      el("button", {
        type: "button", class: "player-step-btn", "aria-label": `${label} le niveau de ${boost.name}`,
        onclick: () => save(getLevel(entry, getData().bonuses) + delta),
      }, sign);
    input.addEventListener("change", () => save(readNumber(input, 0, max)));
    const card = el("li", { class: "guide-card guide-tile" }, media(boost.image),
      el("div", {}, el("h3", {}, boost.name), gain,
        el("div", { class: "player-level-row" }, step(-1, "−", "Baisser"), input, step(1, "+", "Monter"), el("span", {}, `/ ${max}`)), next));

    const render = ({ bonuses, progress }) => {
      const level = getLevel(entry, bonuses);
      input.value = level;
      gain.textContent = getBonus(boost, level);
      card.classList.toggle("is-locked", level === 0);
      if (level === max) next.replaceChildren("Niveau maximal atteint");
      else if (level < countOpen(boost, progress.allianceLevel))
        next.replaceChildren("Suivant : ", coin("bit", format(getPrice(boost, level + 1))));
      else next.replaceChildren(`Suivant au niveau d’alliance ${boost.required_levels[level]}`);
    };
    return { card, render };
  });
  $("alliance-boosts").replaceChildren(...cards.map(({ card }) => card));

  $("alliance-fill").addEventListener("click", () => {
    const { bonuses, progress: { allianceLevel } } = getData();
    // Un boost déjà plus haut n'est jamais baissé.
    onSave(
      updatePlayerBonuses(Object.fromEntries(BOOSTS.map((entry) =>
        [entry.key, toValue(entry.boost, Math.max(getLevel(entry, bonuses), countOpen(entry.boost, allianceLevel)))]))),
      `Boosts réglés sur le niveau d’alliance ${allianceLevel}`);
  });
  document.querySelector("[data-clear-alliance-btn]").addEventListener("click", () => {
    if (!window.confirm("Remettre votre alliance et ses boosts à zéro ?")) return;
    updateProgress({ allianceLevel: 0, allianceShopSlots: 0 });
    onSave(updatePlayerBonuses(Object.fromEntries(BOOSTS.map(({ key }) => [key, 0]))), "Alliance réinitialisée");
  });

  const render = () => {
    const data = getData();
    const level = data.progress.allianceLevel;
    const isMax = level === allianceData.level.max;
    renderLevel();
    renderSlots();
    for (const card of cards) card.render(data);

    const levels = BOOSTS.map((entry) => ({ ...entry, level: getLevel(entry, data.bonuses) }));
    const owned = levels.reduce((sum, entry) => sum + entry.level, 0);
    const total = levels.reduce((sum, { boost }) => sum + boost.required_levels.length, 0);
    const price = (getTarget) =>
      levels.reduce((sum, { boost, level: from }) => sum + sumPrices(boost, from, getTarget(boost)), 0);
    fillStats("alliance-stats", [
      ["Boosts achetés", `${owned} / ${total}`, "Tous niveaux confondus"],
      ["Achetables maintenant", `${format(price((boost) => countOpen(boost, level)))} bits`, `Ouverts au niveau ${level}`],
      ["Pour tout acheter", `${format(price((boost) => boost.required_levels.length))} bits`, "Jusqu’au dernier niveau"],
      ["Niveau suivant", isMax ? "—" : `${format(getTotalXp(level + 1) - getTotalXp(level))} XP`,
        isMax ? "Niveau maximal" : `Du niveau ${level} au ${level + 1}`],
    ]);
    badge.textContent = `Niv. ${level}`;
  };

  return { render };
}
