import { loadGameData } from "./game-data.js";
import { RARITIES } from "./rarities.js";
import {
  RULES,
  DIFFICULTIES,
  TOTAL_WAVES,
  getTowerSpec,
  levelDamageMult,
  starDamageMult,
  starSpeedRangeMult,
  supportPowerBase,
  supportStarMult,
  supportPower,
  supportCrashRisk,
} from "./tower-data.js";

export { TOTAL_WAVES };

const foundryData = await loadGameData("data/foundry-stats.json");
const bonusData = await loadGameData("data/player-bonuses.json");
const allianceRules = await loadGameData("data/alliances.json");
const contractRules = await loadGameData("data/contracts.json");
const VALID_WAVE_DIFFICULTIES = new Set(DIFFICULTIES.map((d) => d.key));

export const PLAYER_STORAGE_KEY = "codawar-wiki:player-data:v1";
export const PLAYER_DATA_VERSION = 1;
export const MIN_TOWER_LEVEL = RULES.levels.min;
export const MAX_TOWER_LEVEL = RULES.levels.max;
export const MIN_TOWER_STARS = RULES.stars.min;
export const MAX_TOWER_STARS = RULES.stars.max;
export const MAX_AUGMENT_SLOTS = Math.max(
  ...RARITIES.map((rarity) => rarity.augment_slots),
);

const VALID_AUGMENT_KINDS = new Set(["rune", "engraving", "resonance"]);

export const BONUS_GROUPS = bonusData.groups;

export function getGroupFields(group) {
  if (Array.isArray(group.sections)) {
    return group.sections.flatMap((section) =>
      section.fields.map((field) => ({
        ...field,
        sectionTitle: section.title,
      })),
    );
  }
  return group.fields || [];
}

export const ALL_BONUS_FIELDS = BONUS_GROUPS.flatMap((group) =>
  getGroupFields(group).map((field) => ({
    ...field,
    groupId: group.id,
    groupTitle: group.title,
  })),
);

const BONUS_FIELDS_BY_KEY = new Map(
  ALL_BONUS_FIELDS.map((field) => [field.key, field]),
);

export function isBonusFieldActive(field, value) {
  if (field.type === "boolean") return Boolean(value);
  return typeof value === "number" && value > 0;
}

export function createDefaultBonuses() {
  const bonuses = {};
  for (const field of ALL_BONUS_FIELDS) {
    bonuses[field.key] = field.type === "boolean" ? false : 0;
  }
  return bonuses;
}

export function createDefaultWaveProgress() {
  return {
    difficulty: DIFFICULTIES[0].key,
    currentWave: 1,
  };
}

// Fonderie du joueur : machines possédées et améliorations (champs dans foundry-stats.json).
export const FOUNDRY_UPGRADES = foundryData.factory.upgrades;
export const FOUNDRY_MACHINES = Object.keys(foundryData.machines);
export const FOUNDRY_MACHINE_FIELDS = foundryData.factory.machine_fields;

export function createDefaultFoundry() {
  const zeros = (fields) =>
    Object.fromEntries(fields.map((field) => [field.key, 0]));
  return {
    ...zeros(FOUNDRY_UPGRADES),
    machines: Object.fromEntries(
      FOUNDRY_MACHINES.map((machine) => [
        machine,
        zeros(FOUNDRY_MACHINE_FIELDS),
      ]),
    ),
  };
}

export function normalizeFoundry(raw) {
  const base = createDefaultFoundry();
  if (!isPlainObject(raw)) return base;
  for (const field of FOUNDRY_UPGRADES)
    base[field.key] = parseBonusFieldValue(field, raw[field.key]);
  for (const machine of FOUNDRY_MACHINES)
    for (const field of FOUNDRY_MACHINE_FIELDS)
      base.machines[machine][field.key] = parseBonusFieldValue(
        field,
        raw.machines?.[machine]?.[field.key],
      );
  return base;
}

// Niveaux du joueur hors Tower Defense : alliance, sa boutique et réputation des contrats.
export const PROGRESS_FIELDS = [
  { key: "allianceLevel", min: 1, max: allianceRules.level.max },
  {
    key: "allianceShopSlots",
    min: allianceRules.shop.default_slots,
    max: allianceRules.shop.max_slots,
  },
  { key: "reputationLevel", min: 1, max: contractRules.reputation.max_level },
];

export function normalizeProgress(raw) {
  return Object.fromEntries(
    PROGRESS_FIELDS.map(({ key, min, max }) => [
      key,
      Math.min(max, Math.max(min, Math.floor(Number(raw?.[key])) || min)),
    ]),
  );
}

export function createDefaultPlayerData() {
  return {
    version: PLAYER_DATA_VERSION,
    updatedAt: null,
    bonuses: createDefaultBonuses(),
    inventory: [],
    waveProgress: createDefaultWaveProgress(),
    foundry: createDefaultFoundry(),
    progress: normalizeProgress(null),
  };
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

const getTowerId = (towerOrId) =>
  isPlainObject(towerOrId) ? towerOrId.id || towerOrId.towerId : towerOrId;

export function towerSupportsStars(towerOrId) {
  const support = getTowerSpec(getTowerId(towerOrId))?.support;
  return support ? Boolean(support.stars_active) : true;
}

export function clampLevel(value, fallback = MIN_TOWER_LEVEL) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(MAX_TOWER_LEVEL, Math.max(MIN_TOWER_LEVEL, parsed));
}

export function clampStars(value, fallback = MIN_TOWER_STARS) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(MAX_TOWER_STARS, Math.max(MIN_TOWER_STARS, parsed));
}

export function clampWave(value, fallback = 1) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(TOTAL_WAVES, Math.max(1, parsed));
}

export function parseBonusNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? Math.max(0, Math.abs(value)) : 0;
  }
  if (typeof value !== "string") return 0;
  const cleaned = value
    .trim()
    .replace(",", ".")
    .replace(/[^\d.-]/g, "");
  if (!cleaned) return 0;
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? Math.max(0, Math.abs(num)) : 0;
}

export function parseBonusFieldValue(field, value) {
  if (field.type === "boolean") {
    return value === true || value === "true" || value === 1 || value === "1";
  }
  let num = parseBonusNumber(value);
  if (field.step === 1) {
    num = Math.round(num);
  }
  if (typeof field.max === "number" && Number.isFinite(field.max)) {
    num = Math.min(field.max, num);
  }
  return num;
}

export function createEntryUid() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `tw-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function normalizeWaveProgress(raw) {
  const base = createDefaultWaveProgress();
  if (!isPlainObject(raw)) return base;

  if (
    typeof raw.difficulty === "string" &&
    VALID_WAVE_DIFFICULTIES.has(raw.difficulty)
  ) {
    base.difficulty = raw.difficulty;
  }
  base.currentWave = clampWave(raw.currentWave, 1);
  return base;
}

// Augments de la Forge posés sur une tour : [{ kind, id, level }], sans doublon.
// Le nombre de places selon la rareté est appliqué dans augments.js.
export function normalizeAugments(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const augments = [];
  for (const item of raw) {
    if (
      !isPlainObject(item) ||
      !VALID_AUGMENT_KINDS.has(item.kind) ||
      typeof item.id !== "string" ||
      !item.id.trim()
    ) {
      continue;
    }
    const id = item.id.trim();
    const key = `${item.kind}:${id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const level = Number.parseInt(item.level, 10) || 1;
    augments.push({
      kind: item.kind,
      id,
      level: Math.max(1, level),
    });
  }
  return augments.slice(0, MAX_AUGMENT_SLOTS);
}

export function normalizeInventoryEntry(entry) {
  if (
    !isPlainObject(entry) ||
    typeof entry.towerId !== "string" ||
    !entry.towerId.trim()
  ) {
    return null;
  }
  const towerId = entry.towerId.trim();
  const level = clampLevel(entry.level, MIN_TOWER_LEVEL);
  const stars = towerSupportsStars(towerId)
    ? clampStars(entry.stars, MIN_TOWER_STARS)
    : 0;
  const note =
    typeof entry.note === "string" ? entry.note.trim().slice(0, 60) : "";
  const uid =
    typeof entry.uid === "string" && entry.uid.trim()
      ? entry.uid.trim()
      : createEntryUid();
  const createdAt = Number.isFinite(entry.createdAt)
    ? entry.createdAt
    : Date.now();
  const augments = normalizeAugments(entry.augments);
  return { uid, towerId, level, stars, note, augments, createdAt };
}

export function normalizePlayerData(raw) {
  const base = createDefaultPlayerData();
  if (!isPlainObject(raw)) return base;

  if (isPlainObject(raw.bonuses)) {
    for (const field of ALL_BONUS_FIELDS) {
      base.bonuses[field.key] = parseBonusFieldValue(
        field,
        raw.bonuses[field.key],
      );
    }
  }

  if (Array.isArray(raw.inventory)) {
    const seen = new Set();
    base.inventory = raw.inventory
      .map(normalizeInventoryEntry)
      .filter(Boolean)
      .map((item) => {
        if (seen.has(item.uid)) {
          return { ...item, uid: createEntryUid() };
        }
        seen.add(item.uid);
        return item;
      });
  }

  base.waveProgress = normalizeWaveProgress(raw.waveProgress);
  base.foundry = normalizeFoundry(raw.foundry);
  base.progress = normalizeProgress(raw.progress);

  if (typeof raw.updatedAt === "string") {
    base.updatedAt = raw.updatedAt;
  }

  return base;
}

export function isStorageAvailable() {
  try {
    const testKey = "__codawar_storage_test__";
    localStorage.setItem(testKey, "1");
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

export function loadPlayerData() {
  try {
    const raw = localStorage.getItem(PLAYER_STORAGE_KEY);
    if (!raw) return createDefaultPlayerData();
    return normalizePlayerData(JSON.parse(raw));
  } catch {
    return createDefaultPlayerData();
  }
}

export function savePlayerData(data) {
  const normalized = normalizePlayerData(data);
  normalized.updatedAt = new Date().toISOString();
  try {
    localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(normalized));
    return { ok: true, data: normalized };
  } catch {
    return { ok: false, data: normalized };
  }
}

export function updatePlayerBonuses(partialBonuses) {
  const data = loadPlayerData();
  for (const [key, value] of Object.entries(partialBonuses)) {
    const field = BONUS_FIELDS_BY_KEY.get(key);
    if (field) {
      data.bonuses[key] = parseBonusFieldValue(field, value);
    }
  }
  return savePlayerData(data);
}

export function updateWaveProgress(patch) {
  const data = loadPlayerData();
  data.waveProgress = normalizeWaveProgress({
    ...data.waveProgress,
    ...(isPlainObject(patch) ? patch : {}),
  });
  return savePlayerData(data);
}

export function clearWaveProgress() {
  const data = loadPlayerData();
  data.waveProgress = createDefaultWaveProgress();
  return savePlayerData(data);
}

export function updateProgress(patch) {
  const data = loadPlayerData();
  data.progress = normalizeProgress({ ...data.progress, ...patch });
  return savePlayerData(data);
}

export function updateFoundry(foundry) {
  const data = loadPlayerData();
  data.foundry = normalizeFoundry(foundry);
  return savePlayerData(data);
}

export function clearFoundry() {
  return updateFoundry(null);
}

export function addInventoryTowers(
  towerId,
  level = 1,
  stars = 0,
  quantity = 1,
  note = "",
) {
  const data = loadPlayerData();
  const count = Math.min(20, Math.max(1, Number.parseInt(quantity, 10) || 1));
  const now = Date.now();
  const added = [];

  for (let i = 0; i < count; i += 1) {
    const entry = normalizeInventoryEntry({
      uid: createEntryUid(),
      towerId,
      level,
      stars,
      note,
      createdAt: now + i,
    });
    if (entry) {
      data.inventory.push(entry);
      added.push(entry);
    }
  }

  const saved = savePlayerData(data);
  return { ...saved, added };
}

export function updateInventoryTower(uid, patch) {
  const data = loadPlayerData();
  const index = data.inventory.findIndex((item) => item.uid === uid);
  if (index === -1) return { ok: false, data };

  const updated = normalizeInventoryEntry({
    ...data.inventory[index],
    ...patch,
    uid,
  });
  if (!updated) return { ok: false, data };
  data.inventory[index] = updated;
  return savePlayerData(data);
}

export function duplicateInventoryTower(uid) {
  const data = loadPlayerData();
  const source = data.inventory.find((item) => item.uid === uid);
  if (!source) return { ok: false, data };

  const copy = normalizeInventoryEntry({
    ...source,
    uid: createEntryUid(),
    createdAt: Date.now(),
  });
  const index = data.inventory.findIndex((item) => item.uid === uid);
  data.inventory.splice(index + 1, 0, copy);
  return savePlayerData(data);
}

export function removeInventoryTower(uid) {
  const data = loadPlayerData();
  data.inventory = data.inventory.filter((item) => item.uid !== uid);
  return savePlayerData(data);
}

export function clearPlayerBonuses() {
  const data = loadPlayerData();
  data.bonuses = createDefaultBonuses();
  return savePlayerData(data);
}

export function clearPlayerInventory() {
  const data = loadPlayerData();
  data.inventory = [];
  return savePlayerData(data);
}

export function resetPlayerData() {
  const fresh = createDefaultPlayerData();
  try {
    localStorage.removeItem(PLAYER_STORAGE_KEY);
    return { ok: true, data: fresh };
  } catch {
    return { ok: false, data: fresh };
  }
}

export function getCombinedBonuses(bonuses = createDefaultBonuses()) {
  const b = { ...createDefaultBonuses(), ...bonuses };
  // Règle active : ajoute la valeur « grants » définie dans player-bonuses.json.
  const granted = (key) => (b[key] ? BONUS_FIELDS_BY_KEY.get(key).grants : 0);
  return {
    totalTowerPowerPct: +(b.allianceTowerPowerPct + b.towerDamagePct).toFixed(
      2,
    ),
    towerAttackSpeedPct: b.towerAttackSpeedPct,
    towerRangePct: b.towerRangePct,
    towerCritChancePct: b.towerCritChancePct,
    towerCritDamagePct: b.towerCritDamagePct,
    totalTdYieldPct: +(b.allianceTdYieldPct + b.tdHourlyYieldPct).toFixed(2),
    totalYieldWindowMin: Math.round(
      b.allianceYieldWindowMin +
        b.tdYieldWindowMin +
        granted("ruleNightWatch"),
    ),
    totalBugBitsDailyCap: Math.round(
      b.bugBitsDailyCap + granted("rulePermanentExtension"),
    ),
    totalPassiveCreditsPct: +(
      b.alliancePassiveCreditsPct + b.passiveCreditsGainPct
    ).toFixed(2),
    totalPassiveCreditsCap: Math.round(
      b.alliancePassiveCreditsCap + b.passiveCreditsCap,
    ),
    totalEpicLuckPts: +(b.allianceEpicLuckPts + b.lootboxEpicLuckPts).toFixed(
      2,
    ),
  };
}

/**
 * Calcule les stats d'une tour (offensive ou support).
 * Accepte un objet tour (`{ id, ... }`) ou directement son identifiant.
 * Si `bonuses` est passé, les multiplicateurs joueur et spécialités applicables
 * (champ « specialty » de towers.json) sont appliqués APRÈS niveau & étoiles.
 * `effects` (voir getAugmentEffects dans augments.js) ajoute ensuite les augments.
 */
export function computeTowerStats(
  towerOrId,
  level = 1,
  stars = 0,
  bonuses = null,
  effects = null,
) {
  const spec = getTowerSpec(getTowerId(towerOrId));
  if (!spec) return null;
  const lvl = clampLevel(level, MIN_TOWER_LEVEL);
  const activeStars = towerSupportsStars(spec.id)
    ? clampStars(stars, MIN_TOWER_STARS)
    : 0;
  const combined = bonuses ? getCombinedBonuses(bonuses) : null;
  const specialtyValue = (effect) =>
    combined && spec.specialty?.effect === effect
      ? bonuses[spec.specialty.bonus] || 0
      : 0;

  const { support } = spec;
  if (support) {
    const basePortee = specialtyValue("range") || support.portee;
    const rangeMult = combined ? 1 + combined.towerRangePct / 100 : 1;
    const augmentRangeMult = 1 + (effects?.rangePct ?? 0) / 100;
    const common = {
      role: "support",
      supportType: support.type,
      key: spec.id,
      portee: +(basePortee * rangeMult * augmentRangeMult).toFixed(2),
      dpsMoyenExact: 0,
    };
    return support.type === "power"
      ? {
          ...common,
          bonusBase: supportPowerBase(support, lvl),
          multEtoiles: supportStarMult(support, activeStars),
          bonusPuissance: supportPower(support, lvl, activeStars),
        }
      : {
          ...common,
          bonusCadence: support.speed_bonus_pct,
          risquePlantage: supportCrashRisk(support, lvl),
        };
  }

  if (!spec.offensive) return null;
  const {
    degats,
    cadence,
    portee: porteeBase,
    critique: critiqueBase,
    degatsCritiques: degatsCritiquesBase,
  } = spec.offensive;
  const bonusEtoiles = starSpeedRangeMult(activeStars);

  let degatsParTirExact =
    degats * levelDamageMult(lvl) * starDamageMult(activeStars);
  let tirsParSecondeExact = cadence * bonusEtoiles;
  let porteeExact = porteeBase === null ? null : porteeBase * bonusEtoiles;
  let critique = critiqueBase;
  let degatsCritiques = degatsCritiquesBase;

  if (combined) {
    degatsParTirExact *= 1 + combined.totalTowerPowerPct / 100;
    const specialtyDamage = specialtyValue("damage");
    if (specialtyDamage > 0) degatsParTirExact *= specialtyDamage / 100;
    tirsParSecondeExact *= 1 + combined.towerAttackSpeedPct / 100;
    if (porteeExact !== null) {
      porteeExact *= 1 + combined.towerRangePct / 100;
    }
    critique = Math.min(
      100,
      +(critiqueBase + combined.towerCritChancePct).toFixed(2),
    );
    degatsCritiques = +(
      degatsCritiquesBase *
      (1 + combined.towerCritDamagePct / 100)
    ).toFixed(2);
  }

  if (effects) {
    degatsParTirExact *= 1 + effects.damagePct / 100;
    tirsParSecondeExact *= 1 + effects.attackSpeedPct / 100;
    if (porteeExact !== null) porteeExact *= 1 + effects.rangePct / 100;
    critique = Math.min(100, +(critique + effects.critChancePts).toFixed(2));
    degatsCritiques = +(
      degatsCritiques *
      (1 + effects.critDamagePct / 100)
    ).toFixed(2);
  }

  const dpsBaseExact = degatsParTirExact * tirsParSecondeExact;
  const critMult = degatsCritiques / 100;
  const multCritMoyen = 1 + (critique / 100) * (critMult - 1);
  let dpsMoyenExact = dpsBaseExact * multCritMoyen;
  // Part due à la Surcharge, qui part à intervalle fixe quelle que soit la cadence.
  let dpsSurchargeExact = 0;
  if (effects) {
    // Moyenne en combat continu des runes qui se déclenchent pendant le tir.
    dpsMoyenExact *=
      (1 + effects.burnPct / 100) *
      (1 + effects.echoPct / 100) *
      (1 + effects.fracturePct / 100);
    if (effects.overchargeMult > 1) {
      const tirsParCharge = Math.max(
        1,
        tirsParSecondeExact * effects.overchargeInterval,
      );
      dpsSurchargeExact =
        (dpsMoyenExact * (effects.overchargeMult - 1)) / tirsParCharge;
      dpsMoyenExact += dpsSurchargeExact;
    }
  }

  const situations = effects
    ? {
        boss: effects.bossDamagePct
          ? dpsMoyenExact *
            (1 + effects.bossDamagePct / 100) *
            (1 + (bonuses?.bossDamagePct || 0) / 100)
          : null,
        essaims: effects.swarmDamagePct
          ? dpsMoyenExact * (1 + effects.swarmDamagePct / 100)
          : null,
        ralentis: effects.slowedDamagePct
          ? dpsMoyenExact * (1 + effects.slowedDamagePct / 100)
          : null,
        groupe: effects.multiTargetPct
          ? dpsMoyenExact * (1 + effects.multiTargetPct / 100)
          : null,
      }
    : null;

  return {
    role: "dps",
    key: spec.id,
    degatsParTir: Math.round(degatsParTirExact),
    tirsParSeconde: +tirsParSecondeExact.toFixed(2),
    portee: porteeExact === null ? null : +porteeExact.toFixed(2),
    critique,
    degatsCritiques,
    dps: Math.round(dpsBaseExact),
    dpsMoyen: Math.round(dpsMoyenExact),
    dpsMoyenExact,
    dpsSurchargeExact,
    situations,
  };
}

/** Fusions et ordre d'affichage du récapitulatif des bonus. */
export const MERGED_BONUS_RULES = bonusData.merged;
export const BONUS_SUMMARY_ORDER = bonusData.summary_order;
