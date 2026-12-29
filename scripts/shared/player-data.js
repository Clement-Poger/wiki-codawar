export const PLAYER_STORAGE_KEY = "codawar-wiki:player-data:v1";
export const PLAYER_DATA_VERSION = 1;
export const MIN_TOWER_LEVEL = 1;
export const MAX_TOWER_LEVEL = 50;
export const MIN_TOWER_STARS = 0;
export const MAX_TOWER_STARS = 5;

// [dégâts par tir, tirs/s, portée (null = toute la carte), critique %] niveau 1, 0★
export const OFFENSIVE_TOWERS = {
  curl:                [84,   5.208333, 3,    3],
  proxy:               [240,  2.604167, 3,    8],
  timeout:             [336,  1.302083, 3,    5],
  broadcast:           [269,  2.604167, 3,    3],
  hotfix:              [883,  1.302083, 3,    18],
  antivirus:           [600,  2.604167, 3.3,  15],
  "garbage-collector": [600,  2.604167, 3.2,  8],
  mutex:               [840,  1.302083, 3,    5],
  "ci-cd-pipeline":    [960,  2.604167, 3.6,  8],
  rollback:            [2016, 0.868056, 3.1,  5],
  scanner:             [1632, 1.302083, 4.4,  10],
  cluster:             [897,  5.208333, 3.4,  4],
  "rm-rf":             [6084, 0.868056, 3.8,  10],
  oracle:              [2760, 2.604167, null, 20],
  kernel:              [3328, 3.90625,  3.9,  12]
};

export const CRIT_DAMAGE_BASE = {
  curl: 300, timeout: 300, broadcast: 300, mutex: 300, rollback: 300, cluster: 300,
  proxy: 250, "garbage-collector": 250, "ci-cd-pipeline": 250, scanner: 250, "rm-rf": 250, kernel: 250,
  hotfix: 200, antivirus: 200, oracle: 200
};

export const SUPPORT_TOWERS = {
  "rubber-duck": {
    portee: 6.1,
    etoilesActives: true,
    bonusPuissanceBase: (niveau) => 20 + 5 * (niveau - 1),
    multEtoiles: (etoiles = 0) => (255 + 19 * etoiles) / 255,
    bonusPuissance: (niveau, etoiles = 0) =>
      Math.floor((20 + 5 * (niveau - 1)) * (255 + 19 * etoiles) / 255)
  },
  nightly: {
    portee: 6.1,
    etoilesActives: false,
    bonusCadence: 20,
    risquePlantage: (niveau) => Math.round(100 - (niveau - 1) * 80 / 49) / 10
  }
};

export const TOWER_STAT_ALIASES = {
  garbage_collector: "garbage-collector",
  ci_cd: "ci-cd-pipeline",
  rm_rf: "rm-rf",
  mulex: "mutex",
  rubber_duck: "rubber-duck"
};

export const BONUS_GROUPS = [
  {
    id: "alliance",
    title: "Boosts de l’alliance",
    subtitle: "Actifs tant que vous êtes membre de votre alliance (plafonds max enregistrés).",
    accent: "var(--color-rarity-legendary)",
    fields: [
      { key: "allianceTowerPowerPct", label: "Puissance des tourelles", unit: "%", sign: "+", step: 0.1, max: 5, placeholder: "5" },
      { key: "allianceTdYieldPct", label: "Rendement du Tower Defense", unit: "%", sign: "+", step: 0.1, max: 5, placeholder: "5" },
      { key: "alliancePassiveCreditsPct", label: "Gain passif de crédits", unit: "%", sign: "+", step: 0.1, max: 5, placeholder: "5" },
      { key: "alliancePassiveCreditsCap", label: "Plafond du gain passif de crédits", unit: "crédits", sign: "+", step: 1, max: 50, placeholder: "50" },
      { key: "allianceEpicLuckPts", label: "Chance vers Épique et au-dessus", unit: "pts", sign: "+", step: 0.1, max: 5, placeholder: "5" },
      { key: "allianceYieldWindowMin", label: "Fenêtre du rendement", unit: "min", sign: "+", step: 1, max: 60, placeholder: "60" },
      { key: "allianceSlots", label: "Places dans l’alliance", unit: "places", sign: "+", step: 1, max: 15, placeholder: "15" }
    ]
  },
  {
    id: "towers",
    title: "Talents : tourelles",
    subtitle: "Bonus permanents sur vos tourelles et leurs coûts.",
    accent: "var(--color-rarity-uncommon)",
    fields: [
      { key: "towerDamagePct", label: "Puissance / dégâts des tourelles", unit: "%", sign: "+", step: 0.1, placeholder: "0" },
      { key: "towerAttackSpeedPct", label: "Vitesse d’attaque des tourelles", unit: "%", sign: "+", step: 0.1, placeholder: "0,9" },
      { key: "towerRangePct", label: "Portée des tourelles", unit: "%", sign: "+", step: 0.1, placeholder: "4,5" },
      { key: "towerCritChancePct", label: "Chances de coup critique", unit: "pts", sign: "+", step: 0.1, placeholder: "0" },
      { key: "towerCritDamagePct", label: "Dégâts des coups critiques", unit: "%", sign: "+", step: 0.1, placeholder: "1,5" },
      { key: "towerAoeZonePct", label: "Zone des tourelles AoE (Broadcast, Rm-rf)", unit: "%", sign: "+", step: 0.1, placeholder: "4" },
      { key: "towerUpgradeDiscountPct", label: "Remise sur les améliorations", unit: "%", sign: "−", step: 0.1, placeholder: "0,2" },
      { key: "towerMergeDiscountPct", label: "Remise sur les fusions", unit: "%", sign: "−", step: 0.1, placeholder: "0,2" },
      { key: "towerSlotPriceDiscountPct", label: "Prix des slots du Tower Defense", unit: "%", sign: "−", step: 0.1, placeholder: "6" }
    ]
  },
  {
    id: "bugs",
    title: "Talents : Bugs",
    subtitle: "Bonus permanents contre les vagues et les boss.",
    accent: "var(--color-rarity-mythic)",
    fields: [
      { key: "bossDamagePct", label: "Dégâts des tourelles contre les boss", unit: "%", sign: "+", step: 0.1, placeholder: "3" },
      { key: "bugSpeedReductionPct", label: "Vitesse des Bugs (hors boss et escorte)", unit: "%", sign: "−", step: 0.1, placeholder: "2" }
    ]
  },
  {
    id: "gains",
    title: "Talents : gains",
    subtitle: "Bonus permanents sur les bits, crédits et rendement.",
    accent: "var(--accent)",
    fields: [
      { key: "tdHourlyYieldPct", label: "Rendement horaire du Tower Defense", unit: "%", sign: "+", step: 0.1, placeholder: "0,8" },
      { key: "tdYieldWindowMin", label: "Fenêtre du rendement du Tower Defense", unit: "min", sign: "+", step: 1, placeholder: "30" },
      { key: "bitsPerBugPct", label: "Bits par Bug vaincu", unit: "%", sign: "+", step: 0.1, placeholder: "0,6" },
      { key: "bugBitsDailyCap", label: "Plafond du jour des bits des Bugs", unit: "bits", sign: "+", step: 1, placeholder: "5" },
      { key: "passiveCreditsRatePct", label: "Rythme du gain passif de crédits", unit: "%", sign: "+", step: 0.1, placeholder: "0,3" },
      { key: "passiveCreditsGainPct", label: "Crédits gagnés par le gain passif", unit: "%", sign: "+", step: 0.1, placeholder: "2,4" },
      { key: "passiveCreditsCap", label: "Plafond du gain passif de crédits", unit: "crédits", sign: "+", step: 1, placeholder: "10" }
    ]
  },
  {
    id: "loot",
    title: "Talents : coffres et lootboxes",
    subtitle: "Bonus permanents sur les tirages de coffres.",
    accent: "var(--color-rarity-rare)",
    fields: [
      { key: "lootboxEpicLuckPts", label: "Chance lootboxes achetées (Épique+)", unit: "pts", sign: "+", step: 0.1, placeholder: "0,2" },
      { key: "lootboxConsolationPct", label: "Lot de consolation des lootboxes", unit: "%", sign: "+", step: 0.1, placeholder: "0,6" },
      { key: "chestUpgradeChancePts", label: "Chance de montée au coffre suivant", unit: "pts", sign: "+", step: 0.1, placeholder: "2" },
      { key: "freeChestBitsPct", label: "Bits des coffres gratuits", unit: "%", sign: "+", step: 0.1, placeholder: "10" },
      { key: "timeSkipChancePct", label: "Fréquence des Sauts dans le temps tirés", unit: "%", sign: "+", step: 0.1, placeholder: "20" }
    ]
  },
  {
    id: "canvas",
    title: "Talents : canvas",
    subtitle: "Bonus permanents sur la défense de vos pixels.",
    accent: "var(--color-rarity-epic)",
    fields: [
      { key: "canvasToolResistancePct", label: "Résistance aux outils (niveaux perdus en moins)", unit: "%", sign: "−", step: 0.1, placeholder: "1" },
      { key: "canvasProtectionBoostPct", label: "Protection renforcée (chance d’un niveau en plus)", unit: "%", sign: "+", step: 0.1, placeholder: "5" }
    ]
  },
  {
    id: "allianceTalents",
    title: "Talents : alliance",
    subtitle: "Bonus permanents de contribution d’alliance.",
    accent: "var(--color-rarity-limited)",
    fields: [
      { key: "allianceXpPct", label: "Expérience apportée à votre alliance", unit: "%", sign: "+", step: 0.1, placeholder: "3" },
      { key: "allianceMissionCommitsPct", label: "Commits de vos missions d’alliance", unit: "%", sign: "+", step: 0.1, placeholder: "1" }
    ]
  },
  {
    id: "specialties",
    title: "Talents : spécialités des tours",
    subtitle: "Saisissez la valeur affichée dans l’arbre (laisser vide si non acquis). Proxy, Curl et Rubber Duck s’appliquent à l’aperçu DPS/portée.",
    accent: "var(--color-rarity-uncommon)",
    collapsible: true,
    fields: [
      { key: "specProxyDamagePct", label: "Proxy : dégâts totaux (ex. 110 %)", unit: "%", sign: "", step: 1, placeholder: "110" },
      { key: "specCurlDamagePct", label: "Curl : dégâts totaux (ex. 110 %)", unit: "%", sign: "", step: 1, placeholder: "110" },
      { key: "specDuckRange", label: "Rubber Duck : entraide (portée)", unit: "tuiles", sign: "", step: 0.1, placeholder: "6,5" },
      { key: "specClusterOverheatSec", label: "Cluster : tir avant surchauffe", unit: "s", sign: "", step: 0.1, placeholder: "4" },
      { key: "specClusterRecoverySec", label: "Cluster : durée de panne", unit: "s", sign: "", step: 0.1, placeholder: "2" },
      { key: "specTimeoutSleepSec", label: "Timeout : durée de sommeil", unit: "s", sign: "", step: 0.1, placeholder: "2" },
      { key: "specMutexLockSec", label: "Mutex : durée de verrouillage", unit: "s", sign: "", step: 0.1, placeholder: "2" },
      { key: "specHotfixFrontMult", label: "Hotfix : multiplicateur Bug le plus avancé", unit: "", sign: "×", step: 0.05, placeholder: "1,5" },
      { key: "specBroadcastWavePct", label: "Broadcast : puissance de l’onde", unit: "%", sign: "", step: 1, placeholder: "60" },
      { key: "specCollectorExecutePct", label: "Garbage Collector : seuil d’exécution", unit: "% PV", sign: "", step: 0.5, placeholder: "15" },
      { key: "specAntivirusIsolatedMult", label: "Antivirus : multiplicateur Bug isolé", unit: "", sign: "×", step: 0.05, placeholder: "1,5" },
      { key: "specScannerMarkSec", label: "Scanner : durée de la marque", unit: "s", sign: "", step: 0.1, placeholder: "5" },
      { key: "specPipelineToughMult", label: "CI/CD Pipeline : multiplicateur Résistants", unit: "", sign: "×", step: 0.05, placeholder: "1,5" },
      { key: "specRollbackPeriodSec", label: "Rollback : intervalle de recul", unit: "s", sign: "", step: 0.1, placeholder: "4" },
      { key: "specErasePeriodSec", label: "Rm -rf : intervalle de frappe", unit: "s", sign: "", step: 0.1, placeholder: "3" },
      { key: "specOracleToughMult", label: "Oracle : multiplicateur Résistants", unit: "", sign: "×", step: 0.05, placeholder: "1,5" }
    ]
  },
  {
    id: "weaknesses",
    title: "Talents : faiblesses des Bugs",
    subtitle: "Saisissez la valeur affichée dans l’arbre (laisser vide si non acquis).",
    accent: "var(--color-rarity-mythic)",
    collapsible: true,
    fields: [
      { key: "weakHordeCount", label: "Horde : Bugs par lot", unit: "Bugs", sign: "", step: 1, placeholder: "8" },
      { key: "weakHeisenbugPhaseSec", label: "Heisenbug : durée de déphasage", unit: "s", sign: "", step: 0.1, placeholder: "1,5" },
      { key: "weakEncryptedHits", label: "Chiffré : coups absorbés par le bouclier", unit: "coups", sign: "", step: 1, placeholder: "3" },
      { key: "weakDaemonRegenPct", label: "Daemon : régénération", unit: "%/s", sign: "", step: 0.1, placeholder: "2" },
      { key: "weakMemoryLeakGrowthPct", label: "Memory Leak : croissance", unit: "%/s", sign: "", step: 0.1, placeholder: "2" },
      { key: "weakRaceConditionSpeedPct", label: "Race Condition : vitesse de l’aura", unit: "%", sign: "", step: 1, placeholder: "115" },
      { key: "weakMonkeyPatchHealPct", label: "Monkey Patch : soin des voisins", unit: "%/s", sign: "", step: 0.1, placeholder: "2" },
      { key: "weakSpamMaxLarvae", label: "Spam : Larves pondues max", unit: "Larves", sign: "", step: 1, placeholder: "3" },
      { key: "weakSegfaultDisableSec", label: "Segfault : coupure des tourelles proches", unit: "s", sign: "", step: 0.1, placeholder: "2" },
      { key: "weakRootkitDetectRange", label: "Rootkit : distance de détection", unit: "tuiles", sign: "", step: 0.1, placeholder: "3" },
      { key: "weakForkFragmentHpPct", label: "Fork : PV des Fragments", unit: "%", sign: "", step: 1, placeholder: "40" }
    ]
  },
  {
    id: "rules",
    title: "Talents : règles, compétences et cadenas",
    subtitle: "Cadenas de tourelle, règles passives et compétences actives du Tower Defense.",
    accent: "var(--color-rarity-legendary)",
    collapsible: true,
    fields: [
      { key: "turretLocks", label: "Cadenas de tourelle (total, 1 offert)", unit: "cadenas", sign: "", step: 1, max: 3, placeholder: "1" },
      { key: "ruleRiposteLevel", label: "Riposte (niveau 0 à 2)", unit: "niv.", sign: "", step: 1, max: 2, placeholder: "1" },
      { key: "ruleExtraHeartsLevel", label: "Cœurs en plus (niveaux acquis)", unit: "cœurs", sign: "+", step: 1, max: 5, placeholder: "1" },
      { key: "ruleUndo", label: "Ctrl+Z — rend 1 cœur perdu (1×/vague)", type: "boolean" },
      { key: "ruleOverclocking", label: "Overclocking — +25 % vitesse & dégâts 3 s, pause 5 s", type: "boolean" },
      { key: "ruleSigkill", label: "kill -9 — achève les Bugs visables sous 15 % PV", type: "boolean" },
      { key: "ruleRefactorMemory", label: "Mémoire du refactor — garde la note de refactor", type: "boolean" },
      { key: "ruleNightWatch", label: "Veille de nuit — +12 h à la fenêtre du rendement", type: "boolean" },
      { key: "rulePermanentExtension", label: "Extension permanente — +10 bits au plafond des Bugs", type: "boolean" },
      { key: "ruleHeadStart", label: "Départ lancé — 30 crédits sur chaque nouveau canvas", type: "boolean" },
      { key: "ruleGenerousChest", label: "Coffre généreux — +1 objet dans le coffre du jour", type: "boolean" },
      { key: "ruleDailyReroll", label: "Changement supplémentaire — 2e changement de défi/jour", type: "boolean" },
      { key: "ruleAssiduity", label: "Assiduité — +1 token par défi de la semaine", type: "boolean" },
      { key: "ruleSpecialCharges", label: "Charges en plus — 12 charges par pixel spécial", type: "boolean" },
      { key: "ruleFreeSlot", label: "Slot offert — 1 slot TD offert par saison", type: "boolean" },
      { key: "ruleKeptSpeed", label: "Vitesse retrouvée — Vitesse ×2 / ×3 gardée", type: "boolean" },
      { key: "ruleDoubledPurse", label: "Bourse doublée — 60 crédits au lieu de 50", type: "boolean" },
      { key: "ruleEnchantment", label: "Enchantement des tourelles (à venir — +1 emplacement)", type: "boolean" }
    ]
  },
  {
    id: "canvasTools",
    title: "Talents : outils Canvas",
    subtitle: "Indiquez le palier atteint (0 à 3) sur chaque piste et les signatures débloquées.",
    accent: "var(--color-rarity-epic)",
    collapsible: true,
    fullWidth: true,
    sections: [
      {
        title: "Pioche",
        fields: [
          { key: "toolPickaxePower", label: "Puissance", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolPickaxeZone", label: "Zone", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolPickaxeEconomy", label: "Économie", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolPickaxeLoot", label: "Butin", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolPickaxeSignature", label: "Coup double (signature)", type: "boolean" }
        ]
      },
      {
        title: "Dynamite",
        fields: [
          { key: "toolDynamitePower", label: "Puissance", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolDynamiteZone", label: "Zone", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolDynamiteEconomy", label: "Économie", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolDynamiteLoot", label: "Butin", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolDynamiteSignature", label: "Double détonation (signature)", type: "boolean" }
        ]
      },
      {
        title: "Bombe",
        fields: [
          { key: "toolBombPower", label: "Puissance", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolBombZone", label: "Zone", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolBombEconomy", label: "Économie", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolBombLoot", label: "Butin", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolBombSignature", label: "Fragmentation (signature)", type: "boolean" }
        ]
      },
      {
        title: "Napalm",
        fields: [
          { key: "toolNapalmPower", label: "Puissance", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolNapalmZone", label: "Zone", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolNapalmEconomy", label: "Économie", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolNapalmLoot", label: "Butin", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolNapalmSignature", label: "Nappe dense (signature)", type: "boolean" }
        ]
      },
      {
        title: "Nuke",
        fields: [
          { key: "toolNukePower", label: "Puissance", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolNukeZone", label: "Zone", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolNukeEconomy", label: "Économie", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolNukeLoot", label: "Butin", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolNukeSignature", label: "Onde de choc (signature)", type: "boolean" }
        ]
      },
      {
        title: "Jeu de la mort",
        fields: [
          { key: "toolGodPower", label: "Puissance", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolGodZone", label: "Zone", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolGodEconomy", label: "Économie", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolGodLoot", label: "Butin", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolGodSignature", label: "Immunité alliés (signature)", type: "boolean" }
        ]
      },
      {
        title: "Barricade",
        fields: [
          { key: "toolBarricadePower", label: "Puissance", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolBarricadeZone", label: "Zone", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolBarricadeEconomy", label: "Économie", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolBarricadeFortify", label: "Fortification", unit: "palier", sign: "", step: 1, max: 3, placeholder: "0" },
          { key: "toolBarricadeLock", label: "Verrou (+2 h verrouillage)", type: "boolean" },
          { key: "toolBarricadeSignature", label: "Solidarité (+5 niv. alliés)", type: "boolean" }
        ]
      }
    ]
  }
];

export function getGroupFields(group) {
  if (Array.isArray(group.sections)) {
    return group.sections.flatMap((section) =>
      section.fields.map((field) => ({ ...field, sectionTitle: section.title }))
    );
  }
  return group.fields || [];
}

export const ALL_BONUS_FIELDS = BONUS_GROUPS.flatMap((group) =>
  getGroupFields(group).map((field) => ({
    ...field,
    groupId: group.id,
    groupTitle: group.title
  }))
);

const BONUS_FIELDS_BY_KEY = new Map(ALL_BONUS_FIELDS.map((field) => [field.key, field]));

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

export function createDefaultPlayerData() {
  return {
    version: PLAYER_DATA_VERSION,
    updatedAt: null,
    bonuses: createDefaultBonuses(),
    inventory: []
  };
}

export function getStatKey(id) {
  return TOWER_STAT_ALIASES[id] || id;
}

export function getSupportConfig(id) {
  return SUPPORT_TOWERS[getStatKey(id)] || null;
}

export function towerSupportsStars(id) {
  const support = getSupportConfig(id);
  return support ? Boolean(support.etoilesActives) : true;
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

export function parseBonusNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? Math.max(0, Math.abs(value)) : 0;
  }
  if (typeof value !== "string") return 0;
  const cleaned = value.trim().replace(",", ".").replace(/[^\d.-]/g, "");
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
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `tw-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function normalizeInventoryEntry(entry) {
  if (!isPlainObject(entry) || typeof entry.towerId !== "string" || !entry.towerId.trim()) {
    return null;
  }
  const towerId = entry.towerId.trim();
  const level = clampLevel(entry.level, MIN_TOWER_LEVEL);
  const stars = towerSupportsStars(towerId) ? clampStars(entry.stars, MIN_TOWER_STARS) : 0;
  const note = typeof entry.note === "string" ? entry.note.trim().slice(0, 60) : "";
  const uid = typeof entry.uid === "string" && entry.uid.trim() ? entry.uid.trim() : createEntryUid();
  const createdAt = Number.isFinite(entry.createdAt) ? entry.createdAt : Date.now();
  return { uid, towerId, level, stars, note, createdAt };
}

export function normalizePlayerData(raw) {
  const base = createDefaultPlayerData();
  if (!isPlainObject(raw)) return base;

  if (isPlainObject(raw.bonuses)) {
    for (const field of ALL_BONUS_FIELDS) {
      base.bonuses[field.key] = parseBonusFieldValue(field, raw.bonuses[field.key]);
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

export function addInventoryTowers(towerId, level = 1, stars = 0, quantity = 1, note = "") {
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
      createdAt: now + i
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

  const updated = normalizeInventoryEntry({ ...data.inventory[index], ...patch, uid });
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
    createdAt: Date.now()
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
  return {
    totalTowerPowerPct: +(b.allianceTowerPowerPct + b.towerDamagePct).toFixed(2),
    towerAttackSpeedPct: b.towerAttackSpeedPct,
    towerRangePct: b.towerRangePct,
    towerCritChancePct: b.towerCritChancePct,
    towerCritDamagePct: b.towerCritDamagePct,
    totalTdYieldPct: +(b.allianceTdYieldPct + b.tdHourlyYieldPct).toFixed(2),
    totalYieldWindowMin: Math.round(b.allianceYieldWindowMin + b.tdYieldWindowMin + (b.ruleNightWatch ? 720 : 0)),
    totalBugBitsDailyCap: Math.round(b.bugBitsDailyCap + (b.rulePermanentExtension ? 10 : 0)),
    totalPassiveCreditsPct: +(b.alliancePassiveCreditsPct + b.passiveCreditsGainPct).toFixed(2),
    totalPassiveCreditsCap: Math.round(b.alliancePassiveCreditsCap + b.passiveCreditsCap),
    totalEpicLuckPts: +(b.allianceEpicLuckPts + b.lootboxEpicLuckPts).toFixed(2),
    specDuckRange: b.specDuckRange,
    specProxyDamagePct: b.specProxyDamagePct,
    specCurlDamagePct: b.specCurlDamagePct
  };
}

/**
 * Calcule les stats d'une tour (offensive ou support).
 * Si `bonuses` est passé, les multiplicateurs joueur et spécialités applicables
 * (Proxy, Curl, Rubber Duck) sont appliqués APRÈS niveau & étoiles.
 */
export function computeTowerStats(towerId, level = 1, stars = 0, bonuses = null) {
  const statKey = getStatKey(towerId);
  const lvl = clampLevel(level, MIN_TOWER_LEVEL);
  const activeStars = towerSupportsStars(towerId) ? clampStars(stars, MIN_TOWER_STARS) : 0;
  const combined = bonuses ? getCombinedBonuses(bonuses) : null;

  const supportConfig = SUPPORT_TOWERS[statKey];
  if (supportConfig) {
    const basePortee =
      statKey === "rubber-duck" && combined && combined.specDuckRange > 0
        ? combined.specDuckRange
        : supportConfig.portee;
    const rangeMult = combined ? 1 + combined.towerRangePct / 100 : 1;
    const portee = +(basePortee * rangeMult).toFixed(2);

    if (statKey === "rubber-duck") {
      const bonusBase = supportConfig.bonusPuissanceBase(lvl);
      const multEtoiles = supportConfig.multEtoiles(activeStars);
      const bonusPuissance = supportConfig.bonusPuissance(lvl, activeStars);
      return {
        role: "support",
        key: statKey,
        portee,
        bonusBase,
        multEtoiles,
        bonusPuissance,
        dpsMoyenExact: 0
      };
    }

    if (statKey === "nightly") {
      return {
        role: "support",
        key: statKey,
        portee,
        bonusCadence: supportConfig.bonusCadence,
        risquePlantage: supportConfig.risquePlantage(lvl),
        dpsMoyenExact: 0
      };
    }
  }

  const baseSpec = OFFENSIVE_TOWERS[statKey];
  if (!baseSpec) return null;

  const [degats, cadence, porteeBase, critiqueBase] = baseSpec;
  const degatsCritiquesBase = CRIT_DAMAGE_BASE[statKey] ?? 200;

  const multNiveau = 1 + 0.08 * (lvl - 1);
  const multEtoilesDegats = (7 / 6) ** activeStars;
  const bonusEtoiles = 1 + 0.04 * activeStars;

  let degatsParTirExact = degats * multNiveau * multEtoilesDegats;
  let tirsParSecondeExact = cadence * bonusEtoiles;
  let porteeExact = porteeBase === null ? null : porteeBase * bonusEtoiles;
  let critique = critiqueBase;
  let degatsCritiques = degatsCritiquesBase;

  if (combined) {
    degatsParTirExact *= 1 + combined.totalTowerPowerPct / 100;
    if (statKey === "proxy" && combined.specProxyDamagePct > 0) {
      degatsParTirExact *= combined.specProxyDamagePct / 100;
    } else if (statKey === "curl" && combined.specCurlDamagePct > 0) {
      degatsParTirExact *= combined.specCurlDamagePct / 100;
    }
    tirsParSecondeExact *= 1 + combined.towerAttackSpeedPct / 100;
    if (porteeExact !== null) {
      porteeExact *= 1 + combined.towerRangePct / 100;
    }
    critique = Math.min(100, +(critiqueBase + combined.towerCritChancePct).toFixed(2));
    degatsCritiques = +(degatsCritiquesBase * (1 + combined.towerCritDamagePct / 100)).toFixed(2);
  }

  const dpsBaseExact = degatsParTirExact * tirsParSecondeExact;
  const critMult = degatsCritiques / 100;
  const multCritMoyen = 1 + (critique / 100) * (critMult - 1);
  const dpsMoyenExact = dpsBaseExact * multCritMoyen;

  return {
    role: "dps",
    key: statKey,
    degatsParTir: Math.round(degatsParTirExact),
    tirsParSeconde: +tirsParSecondeExact.toFixed(2),
    portee: porteeExact === null ? null : +porteeExact.toFixed(2),
    critique,
    degatsCritiques,
    dps: Math.round(dpsBaseExact),
    dpsMoyen: Math.round(dpsMoyenExact),
    dpsMoyenExact
  };
}