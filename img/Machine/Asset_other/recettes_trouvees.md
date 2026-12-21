# Crafts par machine

Ce document regroupe les recettes de craft par machine, d'après les définitions du fichier `chunk-BIKXP1BD`.

## Compilo-Fourneau

| Craft | Coût en ingrédients | Résultat | Steps | Déblocage | Temps (s) |
|---|---|---|---:|---|---:|
| `scrap` | Aucun | 1 x `scrap` | 4 | Aucun | 0.5 |

## Compilo-Fourneau

| Craft | Coût en ingrédients | Résultat | Steps | Déblocage | Temps (s) |
|---|---|---|---:|---|---:|
| `ingot` | 10 × `scrap` | 1 × `ingot` | 32 | Aucun | 4 |

## Alambic

| Craft | Coût en ingrédients | Résultat | Steps | Déblocage | Temps (s) |
|---|---|---|---:|---|---:|
| `alloy-power` | 4 × `affinity-debris` (power) | 1 × `alloy-power` | 48 | Aucun | 6 |
| `alloy-cadence` | 4 × `affinity-debris` (cadence) | 1 × `alloy-cadence` | 48 | Aucun | 6 |
| `alloy-range` | 4 × `affinity-debris` (range) | 1 × `alloy-range` | 48 | Aucun | 6 |
| `alloy-critical` | 4 × `affinity-debris` (critical) | 1 × `alloy-critical` | 48 | Aucun | 6 |
| `alloy-control` | 4 × `affinity-debris` (control) | 1 × `alloy-control` | 48 | Aucun | 6 |
| `alloy-area` | 4 × `affinity-debris` (area) | 1 × `alloy-area` | 48 | Aucun | 6 |

## Banc de Test

| Craft | Coût en ingrédients | Résultat | Steps | Déblocage | Temps (s) |
|---|---|---|---:|---|---:|
| `report` | 1 × `core-dump` + 5 × `ingot` | 1 × `report` | 160 | `unlock-test-bench` | 20 |

## Presse

| Craft | Coût en ingrédients | Résultat | Steps | Déblocage | Temps (s) |
|---|---|---|---:|---|---:|
| `shards-legacy-code` | 1 × `core-legacy-code` | 5 × `shards-legacy-code` | 240 | `unlock-press` | 30 |
| `shards-spaghetti-code` | 1 × `core-spaghetti-code` | 5 × `shards-spaghetti-code` | 240 | `unlock-press` | 30 |
| `shards-blue-screen` | 1 × `core-blue-screen` | 5 × `shards-blue-screen` | 240 | `unlock-press` | 30 |
| `shards-zero-day` | 1 × `core-zero-day` | 5 × `shards-zero-day` | 240 | `unlock-press` | 30 |
| `shards-backlog-queen` | 1 × `core-backlog-queen` | 5 × `shards-backlog-queen` | 240 | `unlock-press` | 30 |
| `shards-end-of-life` | 1 × `core-end-of-life` | 5 × `shards-end-of-life` | 240 | `unlock-press` | 30 |

## Etabli

| Craft | Coût en ingrédients | Résultat | Steps | Déblocage | Temps (s) |
|---|---|---|---:|---|---:|
| `flux` | 4 × `ingot` + 2 × `alloy-*` au choix parmi les 6 alloys | 1 × `flux` | 64 | `unlock-workbench` | 8 |
| `rivet` | 1 × `report` + 2 × `flux` | 1 × `rivet` | 120 | `unlock-workbench` | 15 |
| `master-rivet` | 1 × `rivet` + 2 × `shards-*` au choix parmi les 6 types | 1 × `master-rivet` | 200 | `unlock-workbench` | 25 |
| `patch` | 2 × `ingot` + 1 × `alloy-power` | 1 × `patch` | 48 | `unlock-workbench` | 6 |
| `script` | 2 × `ingot` + 1 × `alloy-cadence` + 1 × `alloy-range` | 1 × `script` | 64 | `unlock-workbench` | 8 |
| `library` | 3 × `ingot` + 2 × `refined-alloy-*` au choix parmi les 6 sorties raffinées | 1 × `library` | 120 | `unlock-workbench` | 15 |
| `microservice` | 1 × `library` + 1 × `report` + 2 × `alloy-control` | 1 × `microservice` | 200 | `unlock-workbench` | 25 |
| `release-candidate` | 1 × `microservice` + 1 × `library` + 2 × `shards-*` au choix parmi les 6 types | 1 × `release-candidate` | 320 | `unlock-workbench` | 40 |
| `template-ricochet` | 3 × `shards-*` au choix parmi les 6 types + 1 × `master-rivet` | 1 × `template-ricochet` | 200 | `unlock-workbench` | 25 |
| `template-overcharge` | 3 × `shards-*` au choix parmi les 6 types + 1 × `master-rivet` | 1 × `template-overcharge` | 200 | `unlock-workbench` | 25 |
| `template-burn` | 3 × `shards-*` au choix parmi les 6 types + 1 × `master-rivet` | 1 × `template-burn` | 200 | `unlock-workbench` | 25 |
| `template-echo` | 3 × `shards-*` au choix parmi les 6 types + 1 × `master-rivet` | 1 × `template-echo` | 200 | `unlock-workbench` | 25 |
| `template-momentum` | 3 × `shards-*` au choix parmi les 6 types + 1 × `master-rivet` | 1 × `template-momentum` | 200 | `unlock-workbench` | 25 |
| `template-freeze` | 3 × `shards-*` au choix parmi les 6 types + 1 × `master-rivet` | 1 × `template-freeze` | 200 | `unlock-workbench` | 25 |
| `template-fracture` | 3 × `shards-*` au choix parmi les 6 types + 1 × `master-rivet` | 1 × `template-fracture` | 200 | `unlock-workbench` | 25 |
| `template-plunder` | 3 × `shards-*` au choix parmi les 6 types + 1 × `master-rivet` | 1 × `template-plunder` | 200 | `unlock-workbench` | 25 |

## 
0.125 s = 1 step. Le temps est calculé après déblocage.

### Palette de couleurs

| Nom | Couleur | Utilisation |
|---|---|---|
| `bg_main` | #141110 | Basalte très sombre (fond principal) |
| `bg_panel` | #1E1917 | Roche volcanique (panneaux latéraux / barre haute) |
| `bg_card` | #2A221F | Métal chauffé (encarts et contrôles) |
| `bg_canvas` | #181413 | Fond de la zone de diagramme |
| `lava_primary` | #FF5722 | Lave vive (bordures actives, accents) |
| `lava_glow` | #FF8A50 | Lueur de braise (survol) |
| `ember_gold` | #FFB300 | Métal en fusion (chiffres clés, titres) |
| `text_main` | #F5EFEA | Blanc chaud (lecture principale) |
| `text_muted` | #B8ABA2 | Gris cendre (labels secondaires) |
| `border` | #3E322E | Séparateurs métalliques |
| `grid_line` | #241E1C | Grille discrète du diagramme |

### Objets craftables

- `ingot`
- `alloy-power`
- `alloy-cadence`
- `alloy-range`
- `alloy-critical`
- `alloy-control`
- `alloy-area`
- `refined-alloy-power`
- `refined-alloy-cadence`
- `refined-alloy-range`
- `refined-alloy-critical`
- `refined-alloy-control`
- `refined-alloy-area`
- `report`
- `shards-legacy-code`
- `shards-spaghetti-code`
- `shards-blue-screen`
- `shards-zero-day`
- `shards-backlog-queen`
- `shards-end-of-life`
- `flux`
- `rivet`
- `master-rivet`
- `patch`
- `script`
- `library`
- `microservice`
- `release-candidate`
- `template-ricochet`
- `template-overcharge`
- `template-burn`
- `template-echo`
- `template-momentum`
- `template-freeze`
- `template-fracture`
- `template-plunder`