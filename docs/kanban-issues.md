# Suivi du projet – Kanban et issues

Projet GitHub : **Suivi du projet - Shoply** (onglet *Projects* du dépôt).
Colonnes (options du champ *Status*) : 📌 Backlog · 📝 À faire · 🔄 En cours · 👀 En revue · ✅ Terminé.

Chaque issue contient : responsable (assignee), description, date limite (champ *Date limite* du projet) et état (colonne). Le script `docs/scripts/create-issues.sh` crée toutes les issues ci-dessous et les ajoute au projet.

| # | Issue | Branche | Étiquette |
|---|---|---|---|
| 1 | Rédiger le cahier des charges | docs/cahier-des-charges | documentation |
| 2 | Réaliser les maquettes des écrans | docs/maquettes | conception |
| 3 | Concevoir l'architecture et le modèle de données | docs/conception | conception |
| 4 | API : socle HTTP, configuration et base SQLite | feature/api-base | backend |
| 5 | API : authentification JWT et rôles | feature/api-auth | backend |
| 6 | API : CRUD boutiques et produits | feature/api-shops-products | backend |
| 7 | API : commandes (création, droits, statuts) | feature/api-orders | backend |
| 8 | API : documentation OpenAPI et Swagger UI | feature/swagger | backend |
| 9 | API : tests d'intégration | feature/api-tests | test |
| 10 | Frontend : services HttpClient et état par Signals | feature/frontend-services-api | frontend |
| 11 | Frontend : connexion, inscription, profil via l'API | feature/auth-integration | frontend |
| 12 | Frontend : guards et interceptors | feature/interceptors | frontend |
| 13 | Frontend : administration (produits, boutiques, commandes) | feature/admin-crud | frontend |
| 14 | Frontend : paiement et commandes via l'API | feature/commande-api | frontend |
| 15 | Frontend : tests unitaires | feature/tests-frontend | test |
| 16 | Conteneurisation : Dockerfiles, compose, .env.example | feature/docker | devops |
| 17 | README avec capture Swagger UI | docs/readme | documentation |
| 18 | Rapport (PDF) | docs/rapport | documentation |
| 19 | Support de présentation et préparation de la soutenance | docs/soutenance | documentation |
