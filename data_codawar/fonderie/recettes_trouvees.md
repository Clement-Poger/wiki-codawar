# Crafts par machine

Ce document regroupe les recettes de craft par machine, d'après les définitions du fichier `chunk-BIKXP1BD`.

## Compilo-Fourneau

| Craft | Coût en ingrédients | Résultat | Steps | Déblocage |
|---|---|---|---:|---|
| `ingot` | 10 × `scrap` | 1 × `ingot` | 32 | Aucun |

## Alambic

| Craft | Coût en ingrédients | Résultat | Steps | Déblocage |
|---|---|---|---:|---|
| `alloy-power` | 4 × `affinity-debris` (power) | 1 × `alloy-power` | 48 | Aucun |
| `alloy-cadence` | 4 × `affinity-debris` (cadence) | 1 × `alloy-cadence` | 48 | Aucun |
| `alloy-range` | 4 × `affinity-debris` (range) | 1 × `alloy-range` | 48 | Aucun |
| `alloy-critical` | 4 × `affinity-debris` (critical) | 1 × `alloy-critical` | 48 | Aucun |
| `alloy-control` | 4 × `affinity-debris` (control) | 1 × `alloy-control` | 48 | Aucun |
| `alloy-area` | 4 × `affinity-debris` (area) | 1 × `alloy-area` | 48 | Aucun |

## Banc de Test

| Craft | Coût en ingrédients | Résultat | Steps | Déblocage |
|---|---|---|---:|---|
| `report` | 1 × `core-dump` + 5 × `ingot` | 1 × `report` | 160 | `unlock-test-bench` |

## Presse

| Craft | Coût en ingrédients | Résultat | Steps | Déblocage |
|---|---|---|---:|---|
| `shards-legacy-code` | 1 × `core-legacy-code` | 5 × `shards-legacy-code` | 240 | `unlock-press` |
| `shards-spaghetti-code` | 1 × `core-spaghetti-code` | 5 × `shards-spaghetti-code` | 240 | `unlock-press` |
| `shards-blue-screen` | 1 × `core-blue-screen` | 5 × `shards-blue-screen` | 240 | `unlock-press` |
| `shards-zero-day` | 1 × `core-zero-day` | 5 × `shards-zero-day` | 240 | `unlock-press` |
| `shards-backlog-queen` | 1 × `core-backlog-queen` | 5 × `shards-backlog-queen` | 240 | `unlock-press` |
| `shards-end-of-life` | 1 × `core-end-of-life` | 5 × `shards-end-of-life` | 240 | `unlock-press` |

## Etabli

| Craft | Coût en ingrédients | Résultat | Steps | Déblocage |
|---|---|---|---:|---|
| `flux` | 4 × `ingot` + 2 × `alloy-*` au choix parmi les 6 alloys | 1 × `flux` | 64 | `unlock-workbench` |
| `rivet` | 1 × `report` + 2 × `flux` | 1 × `rivet` | 120 | `unlock-workbench` |
| `master-rivet` | 1 × `rivet` + 2 × `shards-*` au choix parmi les 6 types | 1 × `master-rivet` | 200 | `unlock-workbench` |
| `patch` | 2 × `ingot` + 1 × `alloy-power` | 1 × `patch` | 48 | `unlock-workbench` |
| `script` | 2 × `ingot` + 1 × `alloy-cadence` + 1 × `alloy-range` | 1 × `script` | 64 | `unlock-workbench` |
| `library` | 3 × `ingot` + 2 × `refined-alloy-*` au choix parmi les 6 sorties raffinées | 1 × `library` | 120 | `unlock-workbench` |
| `microservice` | 1 × `library` + 1 × `report` + 2 × `alloy-control` | 1 × `microservice` | 200 | `unlock-workbench` |
| `release-candidate` | 1 × `microservice` + 1 × `library` + 2 × `shards-*` au choix parmi les 6 types | 1 × `release-candidate` | 320 | `unlock-workbench` |
| `template-ricochet` | 3 × `shards-*` au choix parmi les 6 types + 1 × `master-rivet` | 1 × `template-ricochet` | 200 | `unlock-workbench` |
| `template-overcharge` | 3 × `shards-*` au choix parmi les 6 types + 1 × `master-rivet` | 1 × `template-overcharge` | 200 | `unlock-workbench` |
| `template-burn` | 3 × `shards-*` au choix parmi les 6 types + 1 × `master-rivet` | 1 × `template-burn` | 200 | `unlock-workbench` |
| `template-echo` | 3 × `shards-*` au choix parmi les 6 types + 1 × `master-rivet` | 1 × `template-echo` | 200 | `unlock-workbench` |
| `template-momentum` | 3 × `shards-*` au choix parmi les 6 types + 1 × `master-rivet` | 1 × `template-momentum` | 200 | `unlock-workbench` |
| `template-freeze` | 3 × `shards-*` au choix parmi les 6 types + 1 × `master-rivet` | 1 × `template-freeze` | 200 | `unlock-workbench` |
| `template-fracture` | 3 × `shards-*` au choix parmi les 6 types + 1 × `master-rivet` | 1 × `template-fracture` | 200 | `unlock-workbench` |
| `template-plunder` | 3 × `shards-*` au choix parmi les 6 types + 1 × `master-rivet` | 1 × `template-plunder` | 200 | `unlock-workbench` |

Aucune idée de la valeur de steps, donc encore en recherche.