// Coût des améliorations de la Fonderie, commun à « Blocs et améliorations » et à « Mon profil ».
import { loadGameData } from "./game-data.js";
import { el, format, loadItems } from "./guide.js";

const [data, items] = await Promise.all([loadGameData("data/foundry-upgrades.json"), loadItems()]);

export const upgradesData = data;
export const costName = (item) => data.wildcards[item]?.name || items.name(item);
export const costSprite = (item, size) => items.sprite(data.wildcards[item]?.image_item || item, size);

export const getCosts = (upgrade, level) =>
  upgrade.costs.map(({ item, base, power }) => ({ item, amount: base * level ** power }));

/** Additionne les prix des niveaux « from » + 1 à « to ». */
export function addCosts(total, upgrade, from, to) {
  for (let level = from + 1; level <= to; level += 1)
    for (const { item, amount } of getCosts(upgrade, level)) total.set(item, (total.get(item) || 0) + amount);
  return total;
}

export const toCosts = (total) => [...total].map(([item, amount]) => ({ item, amount }));

/** Niveau déjà acheté d'après la fonderie de « Mon profil ». */
export function getProfileLevel(upgrade, foundry) {
  if (upgrade.profile_machine) return foundry.machines?.[upgrade.profile_machine]?.count > 0 ? 1 : 0;
  const value = foundry[upgrade.profile_key] || 0;
  if (upgrade.max_level === 1) return upgrade.profile_from && value >= upgrade.profile_from ? 1 : 0;
  let level = value;
  if (upgrade.level_values) level = upgrade.level_values.indexOf(value);
  else if (!upgrade.profile_is_level) level = (value - upgrade.first_value) / upgrade.step_value;
  return Math.min(upgrade.max_level, Math.max(0, Math.floor(level)));
}

/** Une liste de prix. En petit, le nom de la ressource passe en infobulle. */
export const createCosts = (costs, size = 40) =>
  costs.length
    ? el("span", { class: "guide-costs" }, ...costs.map(({ item, amount }) =>
        el("span", { title: costName(item) }, costSprite(item, size), el("b", {}, format(amount)),
          el("span", { class: size < 40 ? "sr-only" : null }, costName(item)))))
    : el("span", {}, "Rien à payer");
