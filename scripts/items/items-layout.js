import { ITEM_CATEGORIES, RARITIES } from "../shared/rarities.js";

// Barre de progression par rareté, fixée en bas de la page Items.
const STEPS = [
  ...RARITIES,
  ...ITEM_CATEGORIES.filter((category) => category.bar_label)
];
const bar = document.querySelector("[data-rarity-bar]");
const list = document.querySelector("[data-items-list]");
const sort = document.querySelector("[data-items-sort]");
const sectionFor = (key) => list.querySelector(`.items-category[data-rarity="${key}"]`);
const isRaritySort = () => sort.value.startsWith("rarity");
let current = null;

const buttons = STEPS.map(({ key, bar_label: label, color }) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  const stepColor = RARITIES.some((rarity) => rarity.key === key)
    ? `var(--color-rarity-${key}, ${color})`
    : `var(--item-rarity-${key}, ${color})`;
  button.style.setProperty("--step", stepColor);
  button.addEventListener("click", () => {
    // La navigation par rareté suppose un tri par rareté.
    if (!isRaritySort()) {
      sort.value = "rarity-asc";
      sort.dispatchEvent(new Event("change"));
    }
    sectionFor(key)?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  bar.append(button);
  return [key, button];
});

function update() {
  let active = null;
  let activeTop = -Infinity;
  for (const [key, button] of buttons) {
    const section = sectionFor(key);
    const top = section?.getBoundingClientRect().top ?? Infinity;
    const reached = top < window.innerHeight * 0.4;
    button.disabled = isRaritySort() && !section;
    button.classList.toggle("is-reached", reached);
    if (reached && top > activeTop) {
      active = button;
      activeTop = top;
    }
  }
  buttons.forEach(([, button]) => button.toggleAttribute("aria-current", button === active));
  if (active && active !== current) {
    bar.scrollTo({ left: active.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2, behavior: "smooth" });
  }
  current = active;
}

window.addEventListener("scroll", update, { passive: true });
window.addEventListener("resize", update);
new MutationObserver(update).observe(list, { childList: true });
update();
