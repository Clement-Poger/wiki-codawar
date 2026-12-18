const fs = require('fs');
const path = require('path');

// Chargement des données
const dataDirectory = path.join(__dirname, '../../data/talents');
const talents = JSON.parse(fs.readFileSync(path.join(dataDirectory, 'talents.json'), 'utf8'));
const names = JSON.parse(fs.readFileSync(path.join(dataDirectory, 'talents-X.json'), 'utf8'));
const descriptions = JSON.parse(fs.readFileSync(path.join(dataDirectory, 'talents-Y.json'), 'utf8'));

// Dictionnaire associant chaque bonus à sa catégorie
const CATEGORIES = {
  // Tourelles
  towerPower: 'Tourelles',
  towerCadence: 'Tourelles',
  towerCritical: 'Tourelles',
  criticalDamage: 'Tourelles',
  bossDamage: 'Tourelles',
  // Spécialités
  towerRange: 'Spécialités',
  towerZone: 'Spécialités',
  // Ennemis
  bugSlow: 'Ennemis',
  // Rendement
  bitRate: 'Rendement',
  idleWindow: 'Rendement',
  // Bugs
  bitsPerBug: 'Bugs',
  killCap: 'Bugs',
  // Canvas
  creditRate: 'Canvas',
  creditAmount: 'Canvas',
  creditCapacity: 'Canvas',
  protectionBoost: 'Canvas',
  toolResistance: 'Canvas',
  // Chance / Shop
  luck: 'Chance',
  upgradeChance: 'Chance',
  freeChestBits: 'Chance',
  timeSkipChance: 'Chance',
  consolation: 'Chance / Shop',
  // Atelier
  upgradeDiscount: 'Atelier',
  fusionDiscount: 'Atelier',
  slotDiscount: 'Atelier',
  // Alliance
  allianceXp: 'Alliance',
  missionCommits: 'Alliance'
};

/**
 * Extrait la valeur numérique réelle depuis la description max de talents-Y.json
 */
function extractRealMaxValue(talentId, maxLevel) {
  const descObj = descriptions[talentId];
  if (!descObj || !descObj[maxLevel]) return null;

  const text = descObj[maxLevel];
  const match = text.match(/([+−-])\s*(\d+(?:,\d+)?)\s*([^\d:]*)/);
  if (!match) return null;

  const sign = match[1] === '+' ? 1 : -1;
  const value = parseFloat(match[2].replace(',', '.')) * sign;
  const unit = match[3].trim();

  return { value, unit };
}

/**
 * Agrège toutes les statistiques du jeu
 */
function analyzeTree() {
  const stats = {};
  let totalLevels = 0;

  for (const node of talents) {
    if (node.kind === 'root' || node.kind === 'hub') continue;
    totalLevels += node.maxLevel;

    if (node.effect?.kind === 'bonus') {
      const key = node.effect.bonus;
      const real = extractRealMaxValue(node.id, node.maxLevel);

      if (!stats[key]) {
        stats[key] = {
          id: key,
          category: CATEGORIES[key] || 'Autre',
          label: names[node.id] || key,
          nodesCount: 0,
          totalLevels: 0,
          totalValue: 0,
          unit: real ? real.unit : '',
          currencies: new Set()
        };
      }

      stats[key].nodesCount += 1;
      stats[key].totalLevels += node.maxLevel;
      if (real) {
        stats[key].totalValue = Math.round((stats[key].totalValue + real.value) * 1000) / 1000;
      }
      node.currencies.forEach(c => stats[key].currencies.add(c));
    }
  }

  return { stats, totalLevels };
}

/**
 * Affiche les stats regroupées par catégorie.
 * Peut filtrer par noms de catégories ET/OU par clés de bonus spécifiques.
 * @param {Object} options
 * @param {string[]} [options.categories] - Ex: ['Tourelles', 'Canvas']
 * @param {string[]} [options.bonuses] - Ex: ['towerCritical', 'bitRate']
 */
function displayByCategory({ categories = [], bonuses = [] } = {}) {
  const { stats, totalLevels } = analyzeTree();
  const grouped = {};
  let subsetLevels = 0;
  let displayedCount = 0;

  for (const s of Object.values(stats)) {
    const matchCat = categories.length === 0 || categories.includes(s.category);
    const matchBonus = bonuses.length === 0 || bonuses.includes(s.id);

    // Si les deux filtres sont renseignés, on prend ce qui correspond à l'un ou l'autre
    const shouldInclude = (categories.length > 0 && bonuses.length > 0)
      ? (categories.includes(s.category) || bonuses.includes(s.id))
      : (matchCat && matchBonus);

    if (!shouldInclude) continue;

    if (!grouped[s.category]) grouped[s.category] = [];
    grouped[s.category].push(s);
    subsetLevels += s.totalLevels;
    displayedCount++;
  }

  console.log(`=== RÉSULTAT PAR CATÉGORIE (${displayedCount} stat(s)) ===\n`);

  for (const [catName, items] of Object.entries(grouped)) {
    const catLevels = items.reduce((acc, item) => acc + item.totalLevels, 0);
    console.log(`📁 [${catName.toUpperCase()}] (${catLevels} niveaux au total)`);
    
    for (const s of items) {
      const sign = s.totalValue > 0 ? '+' : '';
      console.log(
        `   • ${s.label} (${s.id}) : ${sign}${s.totalValue} ${s.unit}` +
        ` | ${s.nodesCount} nœuds (${s.totalLevels} niv.) | [${[...s.currencies].join(', ')}]`
      );
    }
    console.log('');
  }

  console.log(`Niveaux cumulés pour cette sélection : ${subsetLevels} / ${totalLevels} niveaux totaux du jeu.`);
}

// ==========================================
// EXEMPLES D'UTILISATION
// ==========================================

// 1. Afficher uniquement les catégories "Tourelles" et "Spécialités" :
displayByCategory({ categories: ['Tourelles', 'Spécialités'] });

// 2. Afficher toute la catégorie "Canvas" + une stat précise d'une autre catégorie :
// displayByCategory({ categories: ['Canvas'], bonuses: ['bitRate'] });

// 3. Tout afficher regroupé par catégorie :
// displayByCategory();