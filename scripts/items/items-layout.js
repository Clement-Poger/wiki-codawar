// Barre de progression par rareté, fixée en bas de la page Items.
const RARITIES = [
  ["common", "Commun"], ["uncommon", "Peu Commun"], ["rare", "Rare"], ["epic", "Épique"],
  ["legendary", "Légendaire"], ["mythic", "Mythique"], ["secret", "Secrète"], ["limited", "Limité"], ["time-skip", "Time Skip"]
];
const bar = document.querySelector("[data-rarity-bar]");
const list = document.querySelector("[data-items-list]");
const sort = document.querySelector("[data-items-sort]");
const sectionFor = (key) => list.querySelector(`.items-category[data-rarity="${key}"]`);
const isRaritySort = () => sort.value.startsWith("rarity");
let current = null;

const buttons = RARITIES.map(([key, label]) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  const stepColor = key === "time-skip"
    ? "var(--item-rarity-time-skip, #ffe554)"
    : `var(--color-rarity-${key})`;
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
