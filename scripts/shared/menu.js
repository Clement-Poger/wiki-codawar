// Adapte l'en-tête, la navigation et le thème sur chaque partie du site.
const menuScriptUrl = document.currentScript?.src;
const sortIconUrls = {
  asc: menuScriptUrl ? new URL("../../assets/img/icons/sort_up.svg", menuScriptUrl).href : "",
  desc: menuScriptUrl ? new URL("../../assets/img/icons/sort_down.svg", menuScriptUrl).href : ""
};

document.querySelectorAll(".site-header").forEach((header) => {
  const nav = header.querySelector(".site-nav");
  if (!nav) {
    return;
  }

  // Normalise les chemins afin que l'accueil soit reconnu comme sa page index.
  const normalizePath = path => path.endsWith("/") ? `${path}index.html` : path;
  const currentPath = normalizePath(window.location.pathname);

  // Marque le lien correspondant à la page actuellement consultée.
  header.querySelectorAll("a[href]").forEach(link => {
    const linkPath = normalizePath(new URL(link.href).pathname);
    const isCurrentPage = linkPath === currentPath
      || (link.closest(".site-nav") && currentPath.startsWith(linkPath.replace(/index\.html$/, "")));
    link.classList.toggle("active", isCurrentPage);

    if (isCurrentPage) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  // Crée le bouton mobile séparé du conteneur de navigation.
  const button = document.createElement("button");
  button.className = "menu-toggle";
  button.type = "button";
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-label", "Ouvrir le menu");

  const icon = document.createElement("span");
  icon.className = "menu-toggle-icon";
  icon.setAttribute("aria-hidden", "true");
  button.appendChild(icon);
  header.insertBefore(button, nav);

  // Synchronise l'ouverture du menu avec ses attributs d'accessibilité.
  const setOpen = (open) => {
    header.classList.toggle("menu-open", open);
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
  };

  button.addEventListener("click", () => {
    setOpen(!header.classList.contains("menu-open"));
  });

  // Ferme le menu après la sélection d'une destination.
  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  // Un clic extérieur referme le menu sur les petits écrans.
  document.addEventListener("click", (event) => {
    if (!header.contains(event.target)) {
      setOpen(false);
    }
  });

  // Échap permet aussi de refermer le menu depuis le clavier.
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setOpen(false);
      button.focus();
    }
  });

  // Évite qu'un menu mobile reste ouvert après passage sur ordinateur.
  window.addEventListener("resize", () => {
    if (getComputedStyle(button).display === "none") setOpen(false);
  });
});

function enhanceSelect(select) {
  if (select.dataset.customSelect === "ready") {
    return;
  }

  select.dataset.customSelect = "ready";
  select.hidden = true;

  const wrapper = document.createElement("div");
  wrapper.className = "custom-select";
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "custom-select-trigger";
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");
  const list = document.createElement("div");
  list.className = "custom-select-list";
  list.setAttribute("role", "listbox");
  list.hidden = true;

  const getDirection = option => {
    if (!/\b(?:croissant|d[ée]croissant)/i.test(option.textContent)) return "";
    return option.value.endsWith("-asc") ? "asc" : "desc";
  };

  const setOptionLabel = (element, option) => {
    const direction = getDirection(option);
    const label = option.textContent
      .replace(/\s*\(?\b(?:croissant(?:e|s|es)?|décroissant(?:e|s|es)?|decroissant(?:e|s|es)?)\b\)?/gi, "")
      .trim();
    element.replaceChildren();
    element.append(document.createTextNode(label));
    if (direction && sortIconUrls[direction]) {
      const icon = document.createElement("span");
      icon.className = "custom-select-sort-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.style.setProperty("--sort-icon", `url("${sortIconUrls[direction]}")`);
      element.append(icon);
    }
  };

  const close = () => {
    list.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
  };

  const update = () => {
    const selected = select.options[select.selectedIndex];
    if (selected) setOptionLabel(trigger, selected);
    else trigger.replaceChildren();
    trigger.setAttribute("aria-label", select.getAttribute("aria-label") || selected?.textContent || "");
    list.replaceChildren();

    [...select.options].forEach((option, index) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "custom-select-option";
      item.dataset.value = option.value;
      setOptionLabel(item, option);
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", String(index === select.selectedIndex));
      item.tabIndex = index === select.selectedIndex ? 0 : -1;
      item.addEventListener("click", () => {
        select.value = option.value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
        update();
        close();
        trigger.focus();
      });
      list.append(item);
    });
  };

  trigger.addEventListener("click", () => {
    const opening = list.hidden;
    list.hidden = !opening;
    trigger.setAttribute("aria-expanded", String(opening));
    if (opening) {
      list.querySelector('[aria-selected="true"]')?.focus();
    }
  });

  trigger.addEventListener("keydown", event => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      list.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      const selected = list.querySelector('[aria-selected="true"]');
      (selected || list.querySelector(".custom-select-option"))?.focus();
    }
  });

  list.addEventListener("keydown", event => {
    const options = [...list.querySelectorAll(".custom-select-option")];
    const currentIndex = options.indexOf(document.activeElement);
    let nextIndex = currentIndex;
    if (event.key === "ArrowDown") nextIndex = Math.min(options.length - 1, currentIndex + 1);
    else if (event.key === "ArrowUp") nextIndex = Math.max(0, currentIndex - 1);
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = options.length - 1;
    else if (event.key === "Escape") {
      event.preventDefault();
      close();
      trigger.focus();
      return;
    } else {
      return;
    }
    event.preventDefault();
    options[nextIndex]?.focus();
  });

  select.addEventListener("change", update);
  select.after(wrapper);
  wrapper.append(trigger, list);
  update();

  const observer = new MutationObserver(update);
  observer.observe(select, { childList: true, subtree: true });

  document.addEventListener("click", event => {
    if (!wrapper.contains(event.target)) {
      close();
    }
  });
}

document.querySelectorAll("select").forEach(enhanceSelect);

const selectObserver = new MutationObserver(records => {
  records.forEach(record => {
    record.addedNodes.forEach(node => {
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      if (node.matches?.("select")) enhanceSelect(node);
      node.querySelectorAll?.("select").forEach(enhanceSelect);
    });
  });
});
selectObserver.observe(document.body, { childList: true, subtree: true });

// La carte qui ouvre une fenêtre garde son contour de couleur jusqu'à la fermeture.
document.addEventListener("click", (event) => {
  const opener = event.target.closest?.("button, a, [role='button']");
  if (!opener || opener.closest("dialog") || document.querySelector("dialog[open]")) return;
  setTimeout(() => {
    const dialog = document.querySelector("dialog[open]");
    if (!dialog) return;
    opener.classList.add("is-open");
    dialog.addEventListener("close", () => opener.classList.remove("is-open"), { once: true });
  });
}, true);
