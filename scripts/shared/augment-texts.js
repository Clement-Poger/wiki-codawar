// Textes français et visuels des augments de la Forge (runes, gravures, résonances).
const numberFormatter = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 2,
});

// Correspondance exacte avec les gabarits de crafts.html / foundry-stats.json
export const RUNE_TEMPLATE_MAP = {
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
export const RUNE_FR_DESCRIPTIONS = {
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

export const ENGRAVING_FR = {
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

export const RESONANCE_FR = {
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

export function formatStatValue(val, unit = "") {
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
