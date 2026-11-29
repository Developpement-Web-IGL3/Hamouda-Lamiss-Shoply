#!/usr/bin/env bash
# Crée les issues du Kanban et le projet GitHub « Suivi du projet - Shoply ».
# Prérequis : GitHub CLI (`gh auth login`, puis `gh auth refresh -s project`), à lancer depuis le dossier du dépôt.
# Usage : DATE_LIMITE=2026-12-20 ./docs/scripts/create-issues.sh
set -euo pipefail
DATE_LIMITE="${DATE_LIMITE:-2026-12-20}"
OWNER="$(gh repo view --json owner -q .owner.login)"

PROJECT_URL="$(gh project create --owner "$OWNER" --title "Suivi du projet - Shoply" --format json -q .url)"
PROJECT_NUM="${PROJECT_URL##*/}"
echo "Projet créé : $PROJECT_URL"
echo "→ Renommez les options du champ « Status » en : 📌 Backlog, 📝 À faire, 🔄 En cours, 👀 En revue, ✅ Terminé (Project → ⋯ → Settings → Status)."

for label in documentation conception backend frontend test devops; do gh label create "$label" --force >/dev/null; done

create() { # titre | étiquette | description
  local url
  url="$(gh issue create --title "$1" --label "$2" --assignee "@me" \
    --body "$3

**Responsable** : @me
**Date limite** : $DATE_LIMITE
**État** : 📌 Backlog")"
  gh project item-add "$PROJECT_NUM" --owner "$OWNER" --url "$url" >/dev/null
  echo "$url"
}

create "Rédiger le cahier des charges" documentation "Acteurs, exigences fonctionnelles et non fonctionnelles (docs/cahier-des-charges.md)."
create "Réaliser les maquettes des écrans" conception "Maquettes des pages principales (accueil, catalogue, fiche produit, panier, administration)."
create "Concevoir l'architecture et le modèle de données" conception "Architecture 3 conteneurs, modèle de données, routes, sécurité (docs/conception.md)."
create "API : socle HTTP, configuration et base SQLite" backend "Routeur, lecture JSON, erreurs typées, schéma SQLite et jeu de données initial."
create "API : authentification JWT et rôles" backend "Inscription, connexion, profil, mot de passe, scrypt, JWT, rôles admin/client."
create "API : CRUD boutiques et produits" backend "CRUD complet avec validation, filtres produits, règles de suppression."
create "API : commandes (création, droits, statuts)" backend "Création avec prix recalculés, visibilité par rôle, statuts, annulation client."
create "API : documentation OpenAPI et Swagger UI" backend "Spécification OpenAPI 3 complète servie sur /swagger."
create "API : tests d'intégration" test "Tests node:test couvrant auth, CRUD, droits et cas d'erreur."
create "Frontend : services HttpClient et état par Signals" frontend "ProductService, ShopService, OrdersHistoryService branchés sur l'API."
create "Frontend : connexion, inscription, profil via l'API" frontend "AuthService basé sur l'API, session JWT."
create "Frontend : guards et interceptors" frontend "authGuard, adminGuard, intercepteur de jeton et d'erreurs."
create "Frontend : administration (produits, boutiques, commandes)" frontend "CRUD via l'API avec messages d'erreur du serveur."
create "Frontend : paiement et commandes via l'API" frontend "Création de commande côté serveur, annulation, suivi."
create "Frontend : tests unitaires" test "Specs des services, composants, pipe, validateur et intercepteurs."
create "Conteneurisation : Dockerfiles, compose, .env.example" devops "Build multi-étapes Node→Nginx, API, compose, healthchecks, volume."
create "README avec capture Swagger UI" documentation "Prérequis, commande de lancement, URLs, capture Swagger."
create "Rapport (PDF)" documentation "Rapport final dans rapport/."
create "Support de présentation et préparation de la soutenance" documentation "Slides dans presentation/ et démonstration."
