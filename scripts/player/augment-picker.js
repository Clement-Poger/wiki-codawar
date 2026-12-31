import { AUGMENT_KINDS, augmentKey } from "../shared/augments.js";

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const kindLabel = (kind) =>
  AUGMENT_KINDS.find((item) => item.id === kind)?.label || "";

const createKindIcon = (kind) => {
  const icon = el("span", `icon icon-${kind}`);
  icon.setAttribute("aria-hidden", "true");
  return icon;
};

/** Image propre à l'augment, sinon l'icône de son type. */
export function createAugmentIcon(spec) {
  const box = el("span", "augment-icon");
  box.dataset.kind = spec.kind;
  box.setAttribute("aria-hidden", "true");
  if (spec.imageUrl) {
    const img = document.createElement("img");
    img.src = spec.imageUrl;
    img.alt = "";
    img.addEventListener("error", () =>
      img.replaceWith(createKindIcon(spec.kind)),
    );
    box.appendChild(img);
  } else {
    box.appendChild(createKindIcon(spec.kind));
  }
  return box;
}

/** Bouton d'un emplacement sur la carte d'une tour. */
export function createSlotButton(item, index, towerName) {
  const btn = el("button", "augment-slot");
  btn.type = "button";
  btn.dataset.augmentSlot = String(index);
  if (!item) {
    btn.classList.add("is-empty");
    btn.textContent = "+";
    btn.setAttribute(
      "aria-label",
      `Emplacement ${index + 1} de ${towerName} : vide, ajouter un augment`,
    );
    return btn;
  }
  const { spec, level } = item;
  btn.dataset.kind = item.kind;
  btn.title = `${kindLabel(item.kind)} ${spec.name} niv. ${level} : ${spec.format(level)}`;
  btn.setAttribute(
    "aria-label",
    `Emplacement ${index + 1} de ${towerName} : ${btn.title}, modifier`,
  );
  btn.append(
    createAugmentIcon(spec),
    el("span", "augment-slot-name", spec.name),
    el("span", "augment-slot-level", `Niv. ${level} · ${spec.format(level)}`),
  );
  return btn;
}

/**
 * Fenêtre de choix, réutilisée pour toutes les tours.
 * open({ title, current, usedKeys, preview, onSave }) : `preview(augment)` renvoie
 * le texte du gain, `onSave(augment | null)` enregistre ou retire l'augment.
 */
export function createAugmentPicker(catalog) {
  const dialog = el("dialog", "augment-dialog");
  dialog.setAttribute("aria-labelledby", "augment-dialog-title");
  const head = el("header", "augment-dialog-head");
  const title = el("h2");
  title.id = "augment-dialog-title";
  const closeBtn = el("button", "player-btn player-btn-ghost", "Fermer");
  closeBtn.type = "button";
  closeBtn.addEventListener("click", () => dialog.close());
  head.append(title, closeBtn);

  const tabs = el("div", "augment-kinds");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Type d’augment");
  const list = el("div", "augment-list");
  const footer = el("footer", "augment-dialog-foot");
  dialog.append(head, tabs, list, footer);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  document.body.appendChild(dialog);

  let context = null;
  let kind = "rune";
  let choice = null;

  const renderTabs = () => {
    tabs.replaceChildren(
      ...AUGMENT_KINDS.map((item) => {
        const btn = el("button", "augment-kind");
        btn.type = "button";
        btn.append(createKindIcon(item.id), item.plural);
        btn.dataset.kind = item.id;
        btn.setAttribute("aria-pressed", String(item.id === kind));
        btn.addEventListener("click", () => {
          kind = item.id;
          renderTabs();
          renderList();
          tabs.querySelector(`[data-kind="${kind}"]`)?.focus();
        });
        return btn;
      }),
    );
  };

  const renderList = () => {
    const specs = [...catalog.values()].filter((spec) => spec.kind === kind);
    list.replaceChildren(
      ...specs.map((spec) => {
        const key = augmentKey(spec);
        const btn = el("button", "augment-option");
        btn.type = "button";
        btn.dataset.key = key;
        btn.dataset.kind = spec.kind;
        const used = context.usedKeys.has(key);
        btn.disabled = used;
        btn.setAttribute(
          "aria-pressed",
          String(Boolean(choice) && augmentKey(choice) === key),
        );
        const text = el("span", "augment-option-text");
        text.append(
          el("strong", "", spec.name),
          el("span", "", used ? "Déjà posée sur cette tour." : spec.description),
        );
        btn.append(createAugmentIcon(spec), text);
        btn.addEventListener("click", () => {
          const level = Math.min(choice?.level ?? 1, spec.maxLevel);
          choice = { kind: spec.kind, id: spec.id, level };
          for (const other of list.children)
            other.setAttribute("aria-pressed", String(other === btn));
          renderFooter();
        });
        return btn;
      }),
    );
  };

  const renderFooter = () => {
    footer.replaceChildren();
    if (choice) {
      const spec = catalog.get(augmentKey(choice));
      const levels = el("div", "augment-levels");
      levels.setAttribute("role", "group");
      levels.setAttribute("aria-label", `Niveau de ${spec.name}`);
      spec.values.forEach((_, i) => {
        const btn = el("button", "augment-level");
        btn.type = "button";
        btn.dataset.level = String(i + 1);
        btn.setAttribute("aria-pressed", String(choice.level === i + 1));
        btn.append(
          el("span", "", `Niv. ${i + 1}`),
          el("strong", "", spec.format(i + 1)),
        );
        btn.addEventListener("click", () => {
          choice = { ...choice, level: i + 1 };
          renderFooter();
          footer.querySelector(`[data-level="${i + 1}"]`)?.focus();
        });
        levels.appendChild(btn);
      });
      const gain = el("p", "augment-gain", context.preview(choice));
      gain.setAttribute("role", "status");
      footer.append(levels, gain);
    } else {
      footer.append(el("p", "augment-gain", "Choisissez un augment."));
    }

    const actions = el("div", "augment-dialog-actions");
    const commit = (value) => {
      const { onSave } = context;
      dialog.close();
      onSave(value);
    };
    if (context.current) {
      const removeBtn = el("button", "player-btn player-btn-danger", "Retirer");
      removeBtn.type = "button";
      removeBtn.addEventListener("click", () => commit(null));
      actions.appendChild(removeBtn);
    }
    const saveBtn = el("button", "wiki-button", "Équiper");
    saveBtn.type = "button";
    saveBtn.disabled = !choice;
    saveBtn.addEventListener("click", () => commit(choice));
    actions.appendChild(saveBtn);
    footer.appendChild(actions);
  };

  return {
    open(next) {
      context = next;
      choice = next.current
        ? { kind: next.current.kind, id: next.current.id, level: next.current.level }
        : null;
      kind = choice?.kind || "rune";
      title.textContent = next.title;
      renderTabs();
      renderList();
      renderFooter();
      dialog.showModal();
    },
  };
}
