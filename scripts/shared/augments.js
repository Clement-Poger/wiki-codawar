// Augments de la Forge équipables sur une tour : runes, gravures et résonances.
// Elles partagent les mêmes emplacements ; les valeurs viennent de RunesCodawars.json.
import { resolveSiteAsset } from "./site.js";
import { buildBigItemImageUrl } from "./utils.js";
import {
  RUNE_TEMPLATE_MAP,
  RUNE_FR_DESCRIPTIONS,
  ENGRAVING_FR,
  RESONANCE_FR,
  formatStatValue,
} from "./augment-texts.js";

export const AUGMENT_KINDS = [
  { id: "rune", label: "Rune", plural: "Runes" },
  { id: "engraving", label: "Gravure", plural: "Gravures" },
  { id: "resonance", label: "Résonance", plural: "Résonances" },
];

const SLOTS_BY_RARITY = {
  common: 2,
  uncommon: 2,
  limited: 2,
  rare: 3,
  epic: 3,
  legendary: 4,
  mythic: 4,
  secret: 4,
};

export const getSlotCount = (rarityKey) => SLOTS_BY_RARITY[rarityKey] ?? 2;
export const augmentKey = ({ kind, id }) => `${kind}:${id}`;

export function buildAugmentCatalog(data) {
  const catalog = new Map();
  const add = (kind, source, name, description, effect) => {
    const values = effect.value_by_level;
    catalog.set(`${kind}:${source.id}`, {
      kind,
      id: source.id,
      name,
      description,
      effect,
      values,
      maxLevel: values.length,
      rarity: source.rarity || "",
      imageUrl:
        kind === "rune"
          ? buildBigItemImageUrl(RUNE_TEMPLATE_MAP[source.id]?.spriteFile)
          : "",
      format: (level) => formatStatValue(values[level - 1], effect.unit),
    });
  };
  const translated = (kind, source, dictionary) => {
    const fr = dictionary[source.id];
    const text = typeof fr?.effect === "function" ? fr.effect(source) : fr?.effect;
    add(kind, source, fr?.name || source.name, text || source.effect, source);
  };

  for (const rune of data.runes || []) {
    const fr = RUNE_FR_DESCRIPTIONS[rune.id]?.(rune);
    add(
      "rune",
      rune,
      rune.name_fr || rune.name,
      fr?.explanation || rune.effect.explanation,
      rune.effect,
    );
  }
  for (const item of data.engravings || [])
    if (item.id) translated("engraving", item, ENGRAVING_FR);
  // La liste des résonances contient aussi les règles de moulage, sans identifiant.
  for (const item of data.resonances || [])
    if (item.id) translated("resonance", item, RESONANCE_FR);
  return catalog;
}

export async function loadAugmentCatalog() {
  const response = await fetch(resolveSiteAsset("data/RunesCodawars.json"));
  if (!response.ok)
    throw new Error(`Impossible de charger les runes : ${response.status}`);
  return buildAugmentCatalog(await response.json());
}

/** Augments réellement actifs : connus, dans la limite des places de la tour. */
export function resolveAugments(augments, catalog, slotCount) {
  return (augments || [])
    .filter((item) => catalog.has(augmentKey(item)))
    .slice(0, slotCount)
    .map((item) => {
      const spec = catalog.get(augmentKey(item));
      const level = Math.min(spec.maxLevel, Math.max(1, item.level));
      return { ...item, level, spec, value: spec.values[level - 1] };
    });
}

/** Additionne les effets ; les identiques s'ajoutent (tour + résonances du board). */
export function getAugmentEffects(resolved) {
  const effects = {
    damagePct: 0,
    attackSpeedPct: 0,
    rangePct: 0,
    critChancePts: 0,
    critDamagePct: 0,
    burnPct: 0,
    echoPct: 0,
    fracturePct: 0,
    overchargeMult: 1,
    overchargeInterval: 10,
    bossDamagePct: 0,
    swarmDamagePct: 0,
    slowedDamagePct: 0,
    multiTargetPct: 0,
  };
  for (const { kind, id, value, spec } of resolved) {
    const { effect } = spec;
    if (kind === "rune") {
      if (id === "burn") effects.burnPct += value;
      else if (id === "momentum") effects.attackSpeedPct += value;
      else if (id === "echo") effects.echoPct += value;
      else if (id === "fracture") effects.fracturePct += value;
      else if (id === "overcharge") {
        effects.overchargeMult = value;
        effects.overchargeInterval = effect.trigger_interval_seconds ?? 10;
      } else if (id === "ricochet") {
        effects.multiTargetPct +=
          (value * (effect.bounce_damage_percent ?? 50)) /
          (effect.trigger_every_n_shots ?? 5);
      }
      continue;
    }
    // Gravures et résonances ont les mêmes identifiants pour les mêmes stats.
    if (id === "damage") effects.damagePct += value;
    else if (id === "attack-speed") effects.attackSpeedPct += value;
    else if (id === "range") effects.rangePct += value;
    else if (id === "critical-chance") effects.critChancePts += value;
    else if (id === "critical-damage") effects.critDamagePct += value;
    else if (id === "boss-damage") effects.bossDamagePct += value;
    else if (id === "damage-vs-swarms") effects.swarmDamagePct += value;
    else if (id === "damage-vs-slowed") effects.slowedDamagePct += value;
    else if (id === "pierce" || id === "splash")
      effects.multiTargetPct += value;
  }
  return effects;
}
