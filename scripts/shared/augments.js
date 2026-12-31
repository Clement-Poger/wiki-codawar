// Augments de la Forge équipables sur une tour : runes, gravures et résonances.
// Elles partagent les mêmes emplacements ; les valeurs viennent de RunesCodawars.json.
import { loadGameData } from "./game-data.js";
import { RARITIES, getRarity } from "./rarities.js";
import { buildBigItemImageUrl } from "./utils.js";
import { describeRune, fillText, formatStatValue } from "./augment-texts.js";

export const AUGMENT_KINDS = [
  { id: "rune", label: "Rune", plural: "Runes" },
  { id: "engraving", label: "Gravure", plural: "Gravures" },
  { id: "resonance", label: "Résonance", plural: "Résonances" },
];

export const getSlotCount = (rarityKey) =>
  (getRarity(rarityKey) || RARITIES[0]).augment_slots;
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
      stat: source.stat || "",
      effect,
      values,
      maxLevel: values.length,
      rarity: source.rarity || "",
      imageUrl:
        kind === "rune"
          ? buildBigItemImageUrl(source.template?.image)
          : "",
      format: (level) => formatStatValue(values[level - 1], effect.unit),
    });
  };
  for (const rune of data.runes || [])
    add(
      "rune",
      rune,
      rune.name_fr || rune.name,
      describeRune(rune).explanation,
      rune.effect,
    );
  // La liste des résonances contient aussi les règles de moulage, sans identifiant.
  for (const [kind, list] of [
    ["engraving", data.engravings],
    ["resonance", data.resonances],
  ])
    for (const item of list || [])
      if (item.id)
        add(
          kind,
          item,
          item.name_fr || item.name,
          fillText(item.effect_fr || item.effect, item),
          item,
        );
  return catalog;
}

export async function loadAugmentCatalog() {
  return buildAugmentCatalog(await loadGameData("data/RunesCodawars.json"));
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
  for (const { value, spec } of resolved) {
    // Le champ « stat » du JSON indique quelle stat l'augment modifie.
    const { stat, effect } = spec;
    if (!(stat in effects)) continue;
    if (stat === "overchargeMult") {
      effects.overchargeMult = value;
      effects.overchargeInterval = effect.trigger_interval_seconds;
    } else if (effect.bounce_damage_percent) {
      // Rebonds : nombre × dégâts par rebond, répartis sur les tirs du cycle.
      effects[stat] +=
        (value * effect.bounce_damage_percent) / effect.trigger_every_n_shots;
    } else {
      effects[stat] += value;
    }
  }
  return effects;
}
