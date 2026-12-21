const DEFAULT_RUNES_URL = "../../data/RunesCodawars.json";
const BIG_ITEM_IMAGE_BASE = "../../assets/img/Machine/Asset_items/Asset_big_item/";
const CRAFTS_PAGE_URL = "./crafts.html";

const numberFormatter = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 2,
});

const RARITY_META = {
  common: { label: "Commune", rank: 1 },
  rare: { label: "Rare", rank: 2 },
  epic: { label: "Épique", rank: 3 },
};

// Correspondance exacte avec les gabarits de crafts.html / foundry-stats.json
const RUNE_TEMPLATE_MAP = {
  ricochet: {
    templateId: "template-ricochet",
    templateName: "Gabarit Ricochet",
    spriteFile: "big_gabarit_1_sprite.png",
  },
  overcharge: {
    templateId: "template-overcharge",
    templateName: "Gabarit Surcharge",
    spriteFile: "big_gabarit_2_sprite.png",
  },
  burn: {
    templateId: "template-burn",
    templateName: "Gabarit Brûlure",
    spriteFile: "big_gabarit_3_sprite.png",
  },
  echo: {
    templateId: "template-echo",
    templateName: "Gabarit Écho",
    spriteFile: "big_gabarit_4_sprite.png",
  },
  momentum: {
    templateId: "template-momentum",
    templateName: "Gabarit Élan",
    spriteFile: "big_gabarit_5_sprite.png",
  },
  freeze: {
    templateId: "template-freeze",
    templateName: "Gabarit Gel",
    spriteFile: "big_gabarit_6_sprite.png",
  },
  fracture: {
    templateId: "template-fracture",
    templateName: "Gabarit Fracture",
    spriteFile: "big_gabarit_7_sprite.png",
  },
  plunder: {
    templateId: "template-plunder",
    templateName: "Gabarit Pillage",
    spriteFile: "big_gabarit_8_sprite.png",
  },
};

// Traductions françaises précises des runes (valeurs tirées dynamiquement du JSON)
const RUNE_FR_DESCRIPTIONS = {
  burn: (rune) => ({
    summary: "Chaque coup inflige des dégâts de brûlure supplémentaires sur 3 secondes.",
    explanation:
      "Lorsqu'un projectile touche un Bug, la rune applique une brûlure qui inflige un pourcentage des dégâts du coup déclencheur, réparti progressivement sur une durée de 3 secondes.",
    mechanics: [
      { label: "Déclenchement", value: "À chaque coup" },
      { label: "Durée de brûlure", value: "3 s" },
      { label: "Base de calcul", value: "Dégâts du coup déclencheur" },
      { label: "Niveau max", value: `Niv. ${rune.max_level}` },
    ],
  }),
  momentum: (rune) => {
    const perSec = rune.effect.increase_per_second ?? 2;
    const maxVal = rune.effect.value_by_level.at(-1) ?? 30;
    const secondsToCap = perSec > 0 ? numberFormatter.format(maxVal / perSec) : "—";
    return {
      summary: "La vitesse d'attaque augmente tant que la tour tire en continu.",
      explanation: `Tant que la tour ne cesse pas de tirer, elle gagne +${perSec} % de vitesse d'attaque par seconde de tir ininterrompu, jusqu'au bonus maximal déterminé par le niveau de la rune.`,
      mechanics: [
        { label: "Montée en cadence", value: `+${perSec} % / seconde` },
        { label: "Condition", value: "Tir continu" },
        { label: "Temps max (Niv. 5)", value: `${secondsToCap} s` },
        { label: "Niveau max", value: `Niv. ${rune.max_level}` },
      ],
    };
  },
  plunder: (rune) => ({
    summary: "Chaque Bug éliminé a une chance de générer un tirage de limaille bonus.",
    explanation:
      "Lorsqu'un Bug est vaincu par la tour équipée, cette rune offre la probabilité indiquée de déclencher un tirage supplémentaire de limaille.",
    mechanics: [
      { label: "Déclenchement", value: "À l'élimination d'un Bug" },
      { label: "Récompense", value: "+1 tirage de limaille" },
      { label: "Rôle", value: "Économie / Farm" },
      { label: "Niveau max", value: `Niv. ${rune.max_level}` },
    ],
  }),
  ricochet: (rune) => {
    const everyN = rune.effect.trigger_every_n_shots ?? 5;
    const bounceDmg = rune.effect.bounce_damage_percent ?? 50;
    return {
      summary: `Un tir sur ${everyN} rebondit sur d'autres Bugs à portée.`,
      explanation: `Tous les ${everyN} tirs, le projectile rebondit le nombre de fois indiqué vers d'autres Bugs situés dans la portée. Chaque rebond inflige ${bounceDmg} % des dégâts du projectile initial.`,
      mechanics: [
        { label: "Cadence d'activation", value: `Tous les ${everyN} tirs` },
        { label: "Dégâts par rebond", value: `${bounceDmg} % du tir` },
        { label: "Cibles", value: "Autres Bugs à portée" },
        { label: "Niveau max", value: `Niv. ${rune.max_level}` },
      ],
    };
  },
  echo: (rune) => ({
    summary: "Chaque tir a une chance d'être immédiatement répété.",
    explanation:
      "À chaque tir effectué par la tour, cette rune accorde la probabilité indiquée de tirer instantanément un second projectile gratuit.",
    mechanics: [
      { label: "Déclenchement", value: "À chaque tir" },
      { label: "Effet", value: "Second tir immédiat" },
      { label: "Rôle", value: "DPS / Fréquence" },
      { label: "Niveau max", value: `Niv. ${rune.max_level}` },
    ],
  }),
  freeze: (rune) => {
    const duration = numberFormatter.format(rune.effect.freeze_duration_seconds ?? 0.5);
    const affectsBosses = rune.effect.affects_bosses ? "Oui" : "Non (immunisés)";
    return {
      summary: `Chaque coup a une chance de geler le Bug touché pendant ${duration} s.`,
      explanation: `À l'impact, la rune donne la probabilité indiquée de geler complètement le Bug ciblé pendant ${duration} seconde. Cet effet ne s'applique jamais aux boss.`,
      mechanics: [
        { label: "Durée du gel", value: `${duration} s` },
        { label: "Affecte les boss", value: affectsBosses },
        { label: "Déclenchement", value: "À l'impact" },
        { label: "Niveau max", value: `Niv. ${rune.max_level}` },
      ],
    };
  },
  overcharge: (rune) => {
    const interval = rune.effect.trigger_interval_seconds ?? 10;
    return {
      summary: `Toutes les ${interval} secondes, le prochain tir inflige des dégâts multipliés.`,
      explanation: `Toutes les ${interval} secondes, la tour charge son tir suivant afin de lui appliquer le multiplicateur de dégâts indiqué par le niveau de la rune.`,
      mechanics: [
        { label: "Recharge", value: `Toutes les ${interval} s` },
        { label: "Type de bonus", value: "Multiplicateur de dégâts" },
        { label: "Rôle", value: "Burst / Cibles résistantes" },
        { label: "Niveau max", value: `Niv. ${rune.max_level}` },
      ],
    };
  },
  fracture: (rune) => {
    const perHit = rune.effect.increase_per_hit_percent ?? 2;
    const maxVal = rune.effect.value_by_level.at(-1) ?? 50;
    const hitsToCap = perHit > 0 ? Math.ceil(maxVal / perHit) : "—";
    return {
      summary: "Les coups répétés sur un même Bug amplifient les dégâts suivants.",
      explanation: `Chaque coup porté contre la même cible augmente les dégâts suivants sur ce Bug de +${perHit} %, cumulable jusqu'au bonus maximal correspondant au niveau de la rune.`,
      mechanics: [
        { label: "Bonus par coup", value: `+${perHit} % / coup` },
        { label: "Condition", value: "Même cible" },
        { label: "Coups pour max (Niv. 5)", value: `${hitsToCap} coups` },
        { label: "Niveau max", value: `Niv. ${rune.max_level}` },
      ],
    };
  },
};

const ENGRAVING_FR = {
  damage: {
    name: "Dégâts",
    effect: "Augmente les dégâts infligés par la tour enchantée.",
  },
  "boss-damage": {
    name: "Dégâts contre les boss",
    effect: "Augmente les dégâts infligés par la tour enchantée contre les boss.",
  },
  "attack-speed": {
    name: "Vitesse d'attaque",
    effect: "Augmente la vitesse d'attaque de la tour enchantée.",
  },
  "projectile-speed": {
    name: "Vitesse des projectiles",
    effect: "Augmente la vitesse de déplacement des projectiles de la tour.",
  },
  range: {
    name: "Portée",
    effect: "Augmente la portée de la tour enchantée (4 niveaux définis).",
  },
  pierce: {
    name: "Perforation",
    effect: "Chance pour le projectile de toucher un second Bug derrière la première cible.",
  },
  "critical-chance": {
    name: "Chance de critique",
    effect: "Ajoute des points à la chance de coup critique de la tour.",
  },
  "critical-damage": {
    name: "Dégâts critiques",
    effect: "Augmente les dégâts infligés lors des coups critiques.",
  },
  "slow-on-hit": {
    name: "Ralentissement à l'impact",
    effect: (eng) =>
      `Chance de ralentir un Bug touché de ${eng.slow_percent ?? 30} % pendant ${eng.slow_duration_seconds ?? 1} s (sans effet sur les boss).`,
  },
  "damage-vs-slowed": {
    name: "Dégâts contre cibles ralenties",
    effect: "Augmente les dégâts infligés aux Bugs ralentis ou gelés.",
  },
  splash: {
    name: "Dégâts de zone",
    effect: (eng) =>
      `Inflige des dégâts de zone équivalents au pourcentage indiqué dans un rayon de ${numberFormatter.format(eng.radius_tiles ?? 0.75)} case.`,
  },
  "damage-vs-swarms": {
    name: "Dégâts contre les essaims",
    effect: "Augmente les dégâts infligés aux Hordes et aux Fragments.",
  },
  harvest: {
    name: "Récolte",
    effect: "Chance d'obtenir un tirage de limaille supplémentaire.",
  },
};

const RESONANCE_FR = {
  damage: {
    name: "Dégâts globaux",
    effect: "Augmente les dégâts de toutes les tours placées.",
  },
  "boss-damage": {
    name: "Dégâts globaux vs boss",
    effect: "Augmente les dégâts de toutes les tours placées contre les boss.",
  },
  "attack-speed": {
    name: "Vitesse d'attaque globale",
    effect: "Augmente la vitesse d'attaque de toutes les tours placées.",
  },
  range: {
    name: "Portée globale",
    effect: "Augmente la portée de toutes les tours placées.",
  },
  "critical-chance": {
    name: "Chance de critique globale",
    effect: "Ajoute des points de chance de coup critique à toutes les tours placées.",
  },
  "critical-damage": {
    name: "Dégâts critiques globaux",
    effect: "Augmente les dégâts critiques de toutes les tours placées.",
  },
  "control-duration": {
    name: "Durée de contrôle",
    effect: "Augmente la durée des effets de contrôle (ralentissement, gel…).",
  },
  "zone-radius": {
    name: "Rayon de zone",
    effect: "Augmente le rayon des zones d'effet.",
  },
  harvest: {
    name: "Récolte de vague",
    effect: "Chance d'obtenir un tirage de limaille supplémentaire sur les débris de vague.",
  },
};

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function getInitials(name) {
  const words = String(name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function buildSpriteUrl(fileName) {
  if (!fileName) return "";
  return `${BIG_ITEM_IMAGE_BASE}${encodeURIComponent(fileName)}`;
}

function buildTemplateCraftUrl(templateId) {
  if (!templateId) return CRAFTS_PAGE_URL;
  return `${CRAFTS_PAGE_URL}?item=${encodeURIComponent(templateId)}`;
}

function formatStatValue(val, unit = "") {
  if (val === undefined || val === null) return "—";
  const formatted = numberFormatter.format(val);
  if (unit.includes("multiplier")) return `×${formatted}`;
  if (unit === "number_of_bounces") {
    return `${formatted} rebond${val > 1 ? "s" : ""}`;
  }
  if (unit === "points") {
    return `+${formatted} pt${val > 1 ? "s" : ""}`;
  }
  if (unit === "splash_damage_percent" || unit.startsWith("chance_percent")) {
    return `${formatted} %`;
  }
  return `+${formatted} %`;
}

function formatShortTileValue(val, unit = "") {
  if (val === undefined || val === null) return "";
  const formatted = numberFormatter.format(val);
  if (unit.includes("multiplier")) return `×${formatted}`;
  if (unit === "number_of_bounces") return `${formatted} reb.`;
  return `${formatted}%`;
}

function getRuneDetails(rune) {
  const rarityInfo = RARITY_META[rune.rarity] || {
    label: rune.rarity || "Rune",
    rank: 99,
  };
  const template = RUNE_TEMPLATE_MAP[rune.id] || {
    templateId: `template-${rune.id}`,
    templateName: `Gabarit ${rune.name_fr || rune.name}`,
    spriteFile: "",
  };
  const builder = RUNE_FR_DESCRIPTIONS[rune.id];
  const fr = builder
    ? builder(rune)
    : {
        summary: rune.effect?.summary || "",
        explanation: rune.effect?.explanation || "",
        mechanics: [{ label: "Niveau max", value: `Niv. ${rune.max_level || 5}` }],
      };

  return {
    ...rune,
    displayName: rune.name_fr || rune.name,
    rarityLabel: rarityInfo.label,
    rarityRank: rarityInfo.rank,
    templateId: template.templateId,
    templateName: template.templateName,
    spriteUrl: buildSpriteUrl(template.spriteFile),
    craftUrl: buildTemplateCraftUrl(template.templateId),
    summaryFr: fr.summary,
    explanationFr: fr.explanation,
    mechanics: fr.mechanics,
  };
}

function createMediaBox(spriteUrl, name, boxClass, fallbackClass) {
  const wrap = document.createElement("div");
  wrap.className = boxClass;

  const showFallback = () => {
    wrap.replaceChildren();
    const span = document.createElement("span");
    span.className = fallbackClass;
    span.setAttribute("aria-hidden", "true");
    span.textContent = getInitials(name);
    wrap.append(span);
  };

  if (spriteUrl) {
    const img = document.createElement("img");
    img.src = spriteUrl;
    img.alt = name;
    img.loading = "lazy";
    img.decoding = "async";
    img.addEventListener("error", showFallback, { once: true });
    wrap.append(img);
  } else {
    showFallback();
  }

  return wrap;
}

function createRuneTile(rune, onOpen) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "rune-tile";
  btn.dataset.rarity = rune.rarity;
  btn.setAttribute("aria-label", `Voir la description de la rune ${rune.displayName}`);

  const top = document.createElement("div");
  top.className = "rune-tile-top";

  const rarityBadge = document.createElement("span");
  rarityBadge.className = "rune-tile-rarity";
  rarityBadge.textContent = rune.rarityLabel;

  const maxBadge = document.createElement("span");
  maxBadge.className = "rune-tile-max";
  const maxVal = rune.effect?.value_by_level?.at(-1);
  maxBadge.textContent = formatShortTileValue(maxVal, rune.effect?.unit);

  top.append(rarityBadge, maxBadge);

  const art = createMediaBox(
    rune.spriteUrl,
    rune.displayName,
    "rune-tile-art",
    "rune-tile-fallback",
  );

  const name = document.createElement("h3");
  name.className = "rune-tile-name";
  name.textContent = rune.displayName;

  btn.append(top, art, name);
  btn.addEventListener("click", () => onOpen(rune));
  return btn;
}

function renderRuneModal(modalBody, modalPanel, rune, onSimulateRarity) {
  modalPanel.dataset.rarity = rune.rarity;
  modalBody.replaceChildren();

  const header = document.createElement("header");
  header.className = "item-modal-header";

  const media = createMediaBox(
    rune.spriteUrl,
    rune.displayName,
    "item-media",
    "item-media-fallback",
  );
  const mediaImg = media.querySelector("img");
  if (mediaImg) mediaImg.className = "item-media-img";

  const titleWrap = document.createElement("div");
  titleWrap.className = "item-modal-title-wrap";

  const title = document.createElement("h3");
  title.id = "rune-modal-title";
  title.className = "item-modal-title";
  title.textContent = rune.displayName;

  if (rune.name && normalizeText(rune.name) !== normalizeText(rune.displayName)) {
    const enSpan = document.createElement("span");
    enSpan.className = "rune-modal-en";
    enSpan.textContent = ` (${rune.name})`;
    title.append(enSpan);
  }

  const badges = document.createElement("div");
  badges.className = "item-modal-badges";

  const rarityBadge = document.createElement("span");
  rarityBadge.className = "item-rarity-badge";
  rarityBadge.dataset.rarity = rune.rarity;
  rarityBadge.textContent = rune.rarityLabel;

  const category = document.createElement("span");
  category.className = "item-modal-category";
  category.textContent = `Rune · Niv. 1 à ${rune.max_level || 5}`;

  badges.append(rarityBadge, category);
  titleWrap.append(title, badges);
  header.append(media, titleWrap);
  modalBody.append(header);

  // Résumé + explication précise
  const summary = document.createElement("p");
  summary.className = "rune-modal-summary";
  summary.textContent = rune.summaryFr;

  const explanation = document.createElement("p");
  explanation.className = "rune-modal-explanation";
  explanation.textContent = rune.explanationFr;

  modalBody.append(summary, explanation);

  // Valeurs par niveau
  const levelsTitle = document.createElement("h4");
  levelsTitle.className = "item-modal-section-title";
  levelsTitle.textContent = "Valeurs par niveau";
  modalBody.append(levelsTitle);

  const levelsList = document.createElement("ul");
  levelsList.className = "rune-levels-grid";

  const values = Array.isArray(rune.effect?.value_by_level)
    ? rune.effect.value_by_level
    : [];
  values.forEach((val, index) => {
    const li = document.createElement("li");
    li.className = "rune-level-pill";

    const lvlLabel = document.createElement("span");
    lvlLabel.textContent = `Niv. ${index + 1}`;

    const lvlValue = document.createElement("strong");
    lvlValue.textContent = formatStatValue(val, rune.effect?.unit);

    li.append(lvlLabel, lvlValue);
    levelsList.append(li);
  });
  modalBody.append(levelsList);

  // Caractéristiques précises
  if (rune.mechanics.length > 0) {
    const metaGrid = document.createElement("dl");
    metaGrid.className = "item-meta-grid";

    for (const entry of rune.mechanics) {
      const item = document.createElement("div");
      item.className = "item-meta-item";

      const dt = document.createElement("dt");
      dt.textContent = entry.label;

      const dd = document.createElement("dd");
      dd.textContent = entry.value;

      item.append(dt, dd);
      metaGrid.append(item);
    }

    modalBody.append(metaGrid);
  }

  // Actions : lien direct vers le craft du gabarit dans crafts.html + simulation de moulage
  const actions = document.createElement("div");
  actions.className = "rune-modal-actions";

  const craftLink = document.createElement("a");
  craftLink.className = "rune-craft-link";
  craftLink.href = rune.craftUrl;

  const thumb = document.createElement("span");
  thumb.className = "item-ingredient-thumb";
  if (rune.spriteUrl) {
    const img = document.createElement("img");
    img.src = rune.spriteUrl;
    img.alt = "";
    img.loading = "lazy";
    thumb.append(img);
  } else {
    thumb.textContent = getInitials(rune.templateName);
  }

  const info = document.createElement("span");
  info.className = "rune-craft-link-info";

  const eyebrow = document.createElement("span");
  eyebrow.className = "rune-craft-link-eyebrow";
  eyebrow.textContent = "Recette Fonderie · Établi";

  const linkTitle = document.createElement("span");
  linkTitle.className = "rune-craft-link-title";
  linkTitle.textContent = `Voir le craft : ${rune.templateName}`;

  info.append(eyebrow, linkTitle);

  const arrow = document.createElement("span");
  arrow.className = "rune-craft-link-arrow";
  arrow.textContent = "Fonderie →";

  craftLink.append(thumb, info, arrow);
  actions.append(craftLink);

  if (typeof onSimulateRarity === "function") {
    const simBtn = document.createElement("button");
    simBtn.type = "button";
    simBtn.className = "rune-simulate-btn";
    simBtn.textContent = `Simuler le moulage (${rune.rarityLabel}) ↓`;
    simBtn.addEventListener("click", () => onSimulateRarity(rune.rarity));
    actions.append(simBtn);
  }

  modalBody.append(actions);
  modalPanel.scrollTop = 0;
}

function renderStatsTableRows(tbody, entries, frDictionary, levelCount) {
  tbody.replaceChildren();
  const fragment = document.createDocumentFragment();

  for (const entry of entries) {
    const tr = document.createElement("tr");
    const trFr = frDictionary[entry.id];
    const displayName = trFr?.name || entry.name;
    const displayEffect =
      typeof trFr?.effect === "function"
        ? trFr.effect(entry)
        : trFr?.effect || entry.effect;

    const nameTd = document.createElement("td");
    nameTd.className = "forge-table-name";
    nameTd.textContent = displayName;
    if (entry.name && normalizeText(entry.name) !== normalizeText(displayName)) {
      const enSmall = document.createElement("span");
      enSmall.className = "forge-table-en";
      enSmall.textContent = entry.name;
      nameTd.append(enSmall);
    }

    const effectTd = document.createElement("td");
    effectTd.className = "forge-table-effect";
    effectTd.textContent = displayEffect;

    tr.append(nameTd, effectTd);

    for (let i = 0; i < levelCount; i += 1) {
      const td = document.createElement("td");
      const val = entry.value_by_level?.[i];
      const badge = document.createElement("span");
      badge.className = "forge-level-val";
      if (val === undefined || val === null) {
        badge.classList.add("is-empty");
        badge.textContent = "—";
      } else {
        badge.textContent = formatStatValue(val, entry.unit);
      }
      td.append(badge);
      tr.append(td);
    }

    fragment.append(tr);
  }

  tbody.append(fragment);
}

function computeMoldChance(mold, rarity, level, totalCasts) {
  const base = Number(mold.baseSuccessChance?.[rarity]) || 0;
  const penaltyPerLevel = Number(mold.levelPenalty) || 8;
  const castsPerPoint = Number(mold.expertise?.castsPerPoint) || 10;
  const maxBonus = Number(mold.expertise?.maximumBonus) || 15;
  const minChance = Number(mold.minimumSuccessChance) || 5;

  const casts = Math.max(0, Math.floor(Number(totalCasts) || 0));
  const penalty = penaltyPerLevel * (level - 1);
  const expertiseBonus = Math.min(maxBonus, Math.floor(casts / castsPerPoint));
  const raw = base - penalty + expertiseBonus;
  const finalChance = Math.min(100, Math.max(minChance, raw));

  return {
    base,
    penalty,
    expertiseBonus,
    maxBonus,
    minChance,
    raw,
    finalChance,
    isClampedMin: raw < minChance,
  };
}

function renderMoldSection(container, mold) {
  if (!container || !mold) return null;
  container.replaceChildren();

  const state = {
    rarity: "common",
    level: 1,
    casts: 0,
  };

  // --- Panneau gauche : Calculateur interactif ---
  const calcPanel = document.createElement("div");
  calcPanel.className = "mold-panel";

  const calcTitle = document.createElement("h3");
  calcTitle.className = "mold-panel-title";
  calcTitle.textContent = "Calculateur de probabilité";
  calcPanel.append(calcTitle);

  // Sélecteur de rareté
  const rarityGroup = document.createElement("div");
  rarityGroup.className = "mold-calc-group";

  const rarityLabel = document.createElement("div");
  rarityLabel.className = "mold-calc-label";
  const rarityLabelText = document.createElement("span");
  rarityLabelText.textContent = "Rareté de la rune visée";
  const rarityBaseOut = document.createElement("strong");
  rarityLabel.append(rarityLabelText, rarityBaseOut);

  const raritySeg = document.createElement("div");
  raritySeg.className = "mold-segmented";

  const rarityButtons = new Map();
  for (const key of ["common", "rare", "epic"]) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mold-seg-btn";
    btn.dataset.rarity = key;
    btn.textContent = `${RARITY_META[key].label} (${mold.baseSuccessChance[key]} %)`;
    btn.addEventListener("click", () => {
      state.rarity = key;
      updateCalc();
    });
    rarityButtons.set(key, btn);
    raritySeg.append(btn);
  }
  rarityGroup.append(rarityLabel, raritySeg);

  // Sélecteur de niveau visé (1 à 5)
  const levelGroup = document.createElement("div");
  levelGroup.className = "mold-calc-group";

  const levelLabel = document.createElement("div");
  levelLabel.className = "mold-calc-label";
  const levelLabelText = document.createElement("span");
  levelLabelText.textContent = "Niveau visé";
  const levelPenaltyOut = document.createElement("strong");
  levelLabel.append(levelLabelText, levelPenaltyOut);

  const levelSeg = document.createElement("div");
  levelSeg.className = "mold-segmented";

  const levelButtons = new Map();
  for (let lvl = 1; lvl <= 5; lvl += 1) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mold-seg-btn";
    btn.textContent = `Niv. ${lvl}`;
    btn.addEventListener("click", () => {
      state.level = lvl;
      updateCalc();
    });
    levelButtons.set(lvl, btn);
    levelSeg.append(btn);
  }
  levelGroup.append(levelLabel, levelSeg);

  // Nombre total de moulages effectués (expertise)
  const castsGroup = document.createElement("div");
  castsGroup.className = "mold-calc-group";

  const castsLabel = document.createElement("div");
  castsLabel.className = "mold-calc-label";
  const castsLabelText = document.createElement("label");
  castsLabelText.htmlFor = "mold-casts-number";
  castsLabelText.textContent = "Moulages déjà effectués (expertise)";
  const expertiseOut = document.createElement("strong");
  castsLabel.append(castsLabelText, expertiseOut);

  const castsRow = document.createElement("div");
  castsRow.className = "mold-casts-row";

  const maxUsefulCasts =
    (mold.expertise?.maximumBonus ?? 15) * (mold.expertise?.castsPerPoint ?? 10);

  const castsSlider = document.createElement("input");
  castsSlider.type = "range";
  castsSlider.className = "mold-casts-slider";
  castsSlider.min = "0";
  castsSlider.max = String(maxUsefulCasts);
  castsSlider.step = "1";
  castsSlider.value = "0";
  castsSlider.setAttribute("aria-label", "Nombre de moulages effectués");

  const castsNumber = document.createElement("input");
  castsNumber.id = "mold-casts-number";
  castsNumber.type = "number";
  castsNumber.className = "mold-casts-input";
  castsNumber.min = "0";
  castsNumber.max = "9999";
  castsNumber.value = "0";

  castsSlider.addEventListener("input", () => {
    state.casts = Number(castsSlider.value) || 0;
    castsNumber.value = String(state.casts);
    updateCalc();
  });

  castsNumber.addEventListener("input", () => {
    const parsed = Math.max(0, Math.floor(Number(castsNumber.value) || 0));
    state.casts = parsed;
    castsSlider.value = String(Math.min(maxUsefulCasts, parsed));
    updateCalc();
  });

  castsRow.append(castsSlider, castsNumber);
  castsGroup.append(castsLabel, castsRow);

  // Résultat en direct
  const resultBox = document.createElement("div");
  resultBox.className = "mold-result-box";

  const resultHead = document.createElement("div");
  resultHead.className = "mold-result-head";

  const resultEyebrow = document.createElement("p");
  resultEyebrow.className = "mold-result-eyebrow";
  resultEyebrow.textContent = "Chance de réussite";

  const resultValue = document.createElement("p");
  resultValue.className = "mold-result-value";

  resultHead.append(resultEyebrow, resultValue);

  const track = document.createElement("div");
  track.className = "mold-result-track";
  const fill = document.createElement("div");
  fill.className = "mold-result-fill";
  track.append(fill);

  const breakdown = document.createElement("p");
  breakdown.className = "mold-result-breakdown";

  const miniTable = document.createElement("div");
  miniTable.className = "mold-mini-table";

  resultBox.append(resultHead, track, breakdown, miniTable);
  calcPanel.append(rarityGroup, levelGroup, castsGroup, resultBox);

  // --- Panneau droit : Règles & Formules ---
  const rulesPanel = document.createElement("div");
  rulesPanel.className = "mold-panel";

  const rulesTitle = document.createElement("h3");
  rulesTitle.className = "mold-panel-title";
  rulesTitle.textContent = "Règles & formules";
  rulesPanel.append(rulesTitle);

  const statsGrid = document.createElement("div");
  statsGrid.className = "mold-rules-grid";

  const ruleBoxes = [
    {
      label: "Base Commune",
      value: `${mold.baseSuccessChance.common} %`,
    },
    {
      label: "Base Rare",
      value: `${mold.baseSuccessChance.rare} %`,
    },
    {
      label: "Base Épique",
      value: `${mold.baseSuccessChance.epic} %`,
    },
    {
      label: "Pénalité par niveau",
      value: `-${mold.levelPenalty} % / niv.`,
    },
    {
      label: "Chance minimale",
      value: `${mold.minimumSuccessChance} %`,
    },
    {
      label: "Bonus d'expertise",
      value: `+1 % / ${mold.expertise.castsPerPoint} crafts (max +${mold.expertise.maximumBonus} %)`,
    },
  ];

  for (const box of ruleBoxes) {
    const el = document.createElement("div");
    el.className = "mold-stat-box";
    const lbl = document.createElement("span");
    lbl.textContent = box.label;
    const val = document.createElement("strong");
    val.textContent = box.value;
    el.append(lbl, val);
    statsGrid.append(el);
  }
  rulesPanel.append(statsGrid);

  const formula1 = document.createElement("p");
  formula1.className = "mold-formula";
  const f1Label = document.createElement("strong");
  f1Label.textContent = "Probabilité finale :";
  const f1Code = document.createElement("code");
  f1Code.textContent = `max(${mold.minimumSuccessChance}, base − ${mold.levelPenalty} × (niveau − 1) + expertise)`;
  formula1.append(f1Label, document.createElement("br"), f1Code);

  const formula2 = document.createElement("p");
  formula2.className = "mold-formula";
  const f2Label = document.createElement("strong");
  f2Label.textContent = "Bonus d'expertise :";
  const f2Code = document.createElement("code");
  f2Code.textContent = `min(${mold.expertise.maximumBonus}, floor(totalMoulages / ${mold.expertise.castsPerPoint}))`;
  formula2.append(f2Label, document.createElement("br"), f2Code);

  const note = document.createElement("p");
  note.className = "mold-note";
  note.textContent =
    "Ces valeurs correspondent aux probabilités de réussite du moulage ciblé à l'aide d'un Gabarit de rune. Elles ne représentent pas les taux d'obtention aléatoires classiques de la Forge.";

  rulesPanel.append(formula1, formula2, note);
  container.append(calcPanel, rulesPanel);

  const updateCalc = () => {
    for (const [key, btn] of rarityButtons) {
      const active = key === state.rarity;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    }

    for (const [lvl, btn] of levelButtons) {
      const active = lvl === state.level;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    }

    const res = computeMoldChance(mold, state.rarity, state.level, state.casts);
    rarityBaseOut.textContent = `Base : ${res.base} %`;
    levelPenaltyOut.textContent =
      res.penalty > 0 ? `Pénalité : -${res.penalty} %` : "Aucune pénalité";
    expertiseOut.textContent =
      res.expertiseBonus >= res.maxBonus
        ? `+${res.expertiseBonus} % (max atteint)`
        : `+${res.expertiseBonus} %`;

    resultValue.textContent = `${res.finalChance} %`;
    fill.style.width = `${res.finalChance}%`;

    breakdown.replaceChildren();
    const parts = [
      `Base ${res.base} %`,
      `− Pénalité ${res.penalty} %`,
      `+ Expertise ${res.expertiseBonus} %`,
    ];
    breakdown.append(document.createTextNode(`${parts.join(" ")} = `));
    const finalStrong = document.createElement("strong");
    finalStrong.textContent = `${res.finalChance} %`;
    breakdown.append(finalStrong);
    if (res.isClampedMin) {
      breakdown.append(
        document.createTextNode(` (plancher minimum de ${res.minChance} % appliqué)`),
      );
    }

    // Aperçu des 5 niveaux pour la rareté et l'expertise courantes
    miniTable.replaceChildren();
    for (let lvl = 1; lvl <= 5; lvl += 1) {
      const lvlRes = computeMoldChance(mold, state.rarity, lvl, state.casts);
      const cell = document.createElement("div");
      cell.className = "mold-mini-cell";
      if (lvl === state.level) cell.classList.add("is-current");

      const lbl = document.createElement("span");
      lbl.textContent = `Niv. ${lvl}`;
      const val = document.createElement("strong");
      val.textContent = `${lvlRes.finalChance} %`;

      cell.append(lbl, val);
      miniTable.append(cell);
    }
  };

  updateCalc();

  return {
    selectRarity(rarityKey) {
      if (rarityButtons.has(rarityKey)) {
        state.rarity = rarityKey;
        updateCalc();
      }
    },
  };
}

async function initForgePage() {
  const root = document.querySelector("[data-forge-root]");
  if (!root) return;

  const dataUrl = root.dataset.runesSource || DEFAULT_RUNES_URL;
  const metaEl = document.querySelector("[data-forge-meta]");
  const runesGrid = document.querySelector("[data-runes-grid]");
  const runesEmpty = document.querySelector("[data-runes-empty]");
  const runeSearch = document.querySelector("[data-rune-search]");
  const rarityFilterButtons = document.querySelectorAll("[data-rarity-filter]");
  const engravingsBody = document.querySelector("[data-engravings-body]");
  const engravingsEmpty = document.querySelector("[data-engravings-empty]");
  const engravingSearch = document.querySelector("[data-engraving-search]");
  const resonancesBody = document.querySelector("[data-resonances-body]");
  const moldContainer = document.querySelector("[data-mold-container]");

  const modal = document.querySelector("[data-rune-modal]");
  const modalPanel = document.querySelector("[data-rune-modal-panel]");
  const modalBody = document.querySelector("[data-rune-modal-body]");
  const modalClose = document.querySelector("[data-rune-modal-close]");

  const response = await fetch(dataUrl);
  if (!response.ok) {
    throw new Error(`Impossible de charger ${dataUrl} (${response.status})`);
  }
  const data = await response.json();

  // Extraction des données
  const runes = (Array.isArray(data.runes) ? data.runes : [])
    .map(getRuneDetails)
    .sort((a, b) => a.rarityRank - b.rarityRank);

  const engravings = Array.isArray(data.engravings) ? data.engravings : [];

  const resonances = [];
  let moldCastingData = data.moldCasting || null;
  for (const entry of Array.isArray(data.resonances) ? data.resonances : []) {
    if (entry?.moldCasting) {
      moldCastingData = entry.moldCasting;
    } else if (entry?.id) {
      resonances.push(entry);
    }
  }

  if (metaEl) {
    metaEl.textContent = `${runes.length} runes · ${engravings.length} gravures · ${resonances.length} résonances`;
    metaEl.hidden = false;
  }

  // Section 4 : Moulage + calculateur (initialisé avant la modale pour le bouton "Simuler")
  const moldController = renderMoldSection(moldContainer, moldCastingData);

  // Gestion de la modale de rune
  const closeModal = () => {
    if (!modal) return;
    if (typeof modal.close === "function" && modal.open) {
      modal.close();
    } else {
      modal.removeAttribute("open");
    }
  };

  const openRuneModal = (rune) => {
    if (!modal || !modalPanel || !modalBody || !rune) return;
    renderRuneModal(
      modalBody,
      modalPanel,
      rune,
      moldController
        ? (rarityKey) => {
            closeModal();
            moldController.selectRarity(rarityKey);
            document
              .getElementById("mold-casting")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        : null,
    );

    if (!modal.open) {
      if (typeof modal.showModal === "function") {
        modal.showModal();
      } else {
        modal.setAttribute("open", "");
      }
    }
  };

  modalClose?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });

  // Section 1 : Runes (filtres + petits carrés)
  let selectedRarity = "all";

  const renderRunes = () => {
    const query = normalizeText(runeSearch?.value || "");
    const visibleRunes = runes.filter((rune) => {
      if (selectedRarity !== "all" && rune.rarity !== selectedRarity) {
        return false;
      }
      if (!query) return true;
      const haystack = normalizeText(
        [
          rune.id,
          rune.name,
          rune.displayName,
          rune.rarityLabel,
          rune.templateName,
          rune.summaryFr,
          rune.explanationFr,
        ].join(" "),
      );
      return haystack.includes(query);
    });

    runesGrid.replaceChildren(
      ...visibleRunes.map((rune) => createRuneTile(rune, openRuneModal)),
    );
    if (runesEmpty) {
      runesEmpty.hidden = visibleRunes.length > 0;
    }
  };

  rarityFilterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedRarity = btn.dataset.rarityFilter || "all";
      rarityFilterButtons.forEach((other) => {
        const active = other === btn;
        other.classList.toggle("is-active", active);
        other.setAttribute("aria-pressed", String(active));
      });
      renderRunes();
    });
  });

  runeSearch?.addEventListener("input", renderRunes);
  renderRunes();

  // Section 2 : Gravures (avec recherche)
  const renderEngravings = () => {
    const query = normalizeText(engravingSearch?.value || "");
    const visible = engravings.filter((eng) => {
      if (!query) return true;
      const trFr = ENGRAVING_FR[eng.id];
      const effectFr =
        typeof trFr?.effect === "function"
          ? trFr.effect(eng)
          : trFr?.effect || eng.effect;
      const haystack = normalizeText(
        [eng.id, eng.name, trFr?.name || "", eng.effect, effectFr].join(" "),
      );
      return haystack.includes(query);
    });

    renderStatsTableRows(engravingsBody, visible, ENGRAVING_FR, 5);
    if (engravingsEmpty) {
      engravingsEmpty.hidden = visible.length > 0;
    }
  };

  engravingSearch?.addEventListener("input", renderEngravings);
  renderEngravings();

  // Section 3 : Résonances
  renderStatsTableRows(resonancesBody, resonances, RESONANCE_FR, 3);

  // Ouverture directe via ?rune=<id> si présent dans l'URL
  const requestedRune = new URLSearchParams(window.location.search).get("rune");
  if (requestedRune) {
    const key = normalizeText(requestedRune);
    const match = runes.find(
      (r) =>
        normalizeText(r.id) === key ||
        normalizeText(r.displayName) === key ||
        normalizeText(r.name) === key,
    );
    if (match) openRuneModal(match);
  }
}

initForgePage().catch((error) => {
  console.error(error);
  const empty = document.querySelector("[data-runes-empty]");
  if (empty) {
    empty.textContent = "Impossible de charger les données de la Forge.";
    empty.hidden = false;
  }
});