// Remplace les symboles d'un élément par des icônes SVG (assets/img/icons/).
const ICONS = { "→": "arrow-right", "←": "arrow-left", "↗": "arrow-up-right", "↓": "arrow-down", "× ": "close" };

export function setIcons(element) {
  const parts = element.textContent.split(/(→|←|↗|↓|^× )/);
  element.replaceChildren(...parts.filter(Boolean).map((part) => {
    if (!ICONS[part]) return document.createTextNode(part);
    const icon = document.createElement("span");
    icon.className = `icon icon-${ICONS[part]}`;
    icon.setAttribute("aria-hidden", "true");
    return icon;
  }));
}
