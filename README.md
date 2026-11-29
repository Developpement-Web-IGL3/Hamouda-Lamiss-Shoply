# Shoply – place de marché de mode multi-boutiques

Projet Angular individuel : application web complète (Angular 17 + API REST Node.js documentée par Swagger UI + base SQLite), conteneurisée avec Docker.

> **Sujet** : plusieurs boutiques proposent leurs vêtements, chaussures et accessoires. Les clients parcourent le catalogue, ajoutent au panier et aux favoris, puis passent commande. Un administrateur gère boutiques, produits et statuts de commande.

## Prérequis

- [Docker](https://docs.docker.com/get-docker/) avec Docker Compose v2 (rien d'autre à installer)
- Ports **4200** et **5000** libres (modifiables dans `.env`)

## Lancement (une seule commande)

```bash
docker compose up --build
```

Facultatif : `cp .env.example .env` pour changer le secret JWT, les ports ou le compte administrateur. Sans `.env`, des valeurs de démonstration sont utilisées.

| Service | URL |
|---|---|
| Application Angular | http://localhost:4200 |
| API REST | http://localhost:5000/api |
| **Swagger UI** | http://localhost:5000/swagger (aussi http://localhost:4200/swagger) |
| Spécification OpenAPI | http://localhost:5000/openapi.json |

Arrêt : `Ctrl+C` puis `docker compose down` (ajouter `-v` pour supprimer aussi la base de données).

**Compte administrateur de démonstration** : `admin@shoply.com` / `admin123`. Les clients se créent via la page *Inscription*.
Au premier démarrage, la base est remplie avec 5 boutiques et 15 produits.

## Swagger UI

![Swagger UI de l'API Shoply](docs/swagger-ui.png)

<!-- À FAIRE avant la remise : lancer le projet, ouvrir http://localhost:5000/swagger, prendre une capture et l'enregistrer sous docs/swagger-ui.png -->

Chaque endpoint est documenté (description, paramètres, corps de requête, codes de réponse, exemples). Pour tester les routes protégées : `POST /api/auth/login`, copier le `token`, cliquer sur **Authorize**.

## Architecture

![Architecture](docs/img/architecture.png)

```
nom-prenom-projet-angular/
├── README.md
├── docker-compose.yml
├── .env.example
├── frontend/      Angular 17 + Dockerfile (build Node → Nginx) + nginx.conf
├── backend/       API Node.js 22 + SQLite + Dockerfile + tests
├── docs/          cahier des charges, conception, workflow Git, issues Kanban, diagrammes
├── rapport/       rapport (PDF + source)
└── presentation/  support de soutenance (PDF + source)
```

Le conteneur `frontend` sert l'application avec Nginx et relaie `/api` et `/swagger` vers le conteneur `api` : le navigateur ne parle qu'à une origine (pas de CORS). La base SQLite est stockée dans le volume Docker `api-data` et survit aux redémarrages.

## Principes Angular mis en œuvre

| Principe | Où le voir |
|---|---|
| Composants réutilisables, `@Input` / `@Output` | `product-card` (`@Input product`, `showShop`), `product-editor` (`@Input product/shops`, `@Output save/cancel`) |
| Directives et pipes | `*ngIf`, `*ngFor` partout ; directive `ImgFallbackDirective` ; **pipe personnalisé** `dt` (`35 DT`) |
| Services et injection de dépendances | `ProductService`, `ShopService`, `AuthService`, `OrderService` (panier), `OrdersHistoryService`, `FavoriteService`, `ToastService` ; clients REST dans `app/api/` |
| Routage et paramètres | `app-routing.module.ts` : `shops/:id`, `products/:id`, `?category=&shop=&q=` ; `**` → 404 |
| Formulaires réactifs + validateur personnalisé | `product-editor` ; validateur `imageUrlValidator` |
| HttpClient, CRUD complet | `api/product-api.service.ts`, `shop-api.service.ts`, `order-api.service.ts` ; auth dans `auth.service.ts` |
| Gestion d'état (services + Signals) | `signal`, `computed` dans les services ; panier/favoris persistés (`storage.util.ts`) |
| Tests unitaires | 21 fichiers `*.spec.ts` (services, composants, pipe, validateur, intercepteurs) |
| **Bonus** Guards | `guards.ts` : `authGuard`, `adminGuard` |
| **Bonus** Interceptors | `interceptors.ts` : jeton `Bearer` + gestion centralisée des erreurs |

## API REST

Deux entités avec CRUD complet (**boutiques**, **produits**) + authentification et commandes.

| Ressource | Endpoints | Accès |
|---|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/auth/me`, `PUT /api/auth/password` | public / connecté |
| Boutiques | `GET /api/shops`, `GET /api/shops/{id}` · `POST`, `PUT`, `DELETE` | lecture publique, écriture admin |
| Produits | `GET /api/products?shopId&category&q`, `GET /{id}` · `POST`, `PUT`, `DELETE` | lecture publique, écriture admin |
| Commandes | `GET/POST /api/orders`, `GET/DELETE /api/orders/{id}`, `PATCH /api/orders/{id}/status` | connecté (admin : tout) |
| Système | `GET /api/health` | public |

Sécurité : mots de passe hachés (scrypt + sel), jetons JWT HS256 de 8 h, rôles vérifiés **côté serveur**, prix des commandes recalculés par le serveur, validation de toutes les entrées, limitation des tentatives de connexion, requêtes SQL préparées.

## Développement et tests

```bash
# API (Node ≥ 22.13)
cd backend && npm install && npm start          # http://localhost:5000
npm test                                         # 33 tests d'intégration (node:test)

# Frontend (Node ≥ 20)
cd frontend && npm install
npm start                                        # http://localhost:4200 (proxy vers l'API :5000)
npm test                                         # tests unitaires Karma/Jasmine
npm run test:ci                                  # idem, Chrome sans interface
```

## Organisation du projet

- Dépôt : nomenclature `nom-prenom-projet-angular`, une branche par fonctionnalité, Pull Requests ([docs/git-workflow.md](docs/git-workflow.md)).
- Kanban GitHub Projects « Suivi du projet - Shoply » et issues ([docs/kanban-issues.md](docs/kanban-issues.md)).
- Conception : [docs/conception.md](docs/conception.md) · Besoins : [docs/cahier-des-charges.md](docs/cahier-des-charges.md).

## Limites connues

- Paiement simulé (aucune donnée bancaire stockée ni transmise).
- Panier et favoris sont conservés dans le navigateur (`localStorage`), pas par compte.
- SQLite convient à une démonstration ; pour une montée en charge, passer à PostgreSQL (la couche d'accès est isolée dans `backend/src/db.js` et `routes/`).
