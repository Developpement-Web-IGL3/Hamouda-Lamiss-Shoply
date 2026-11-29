# Conception – Shoply

## Architecture
![Architecture](img/architecture.png)

- **Frontend** : Angular 17 (NgModule), Signals, formulaires réactifs, `HttpClient` avec intercepteurs fonctionnels.
- **API** : Node.js 22 sans framework (routeur maison de ~60 lignes) ; une seule dépendance (`swagger-ui-dist`). Choix assumé : surface d'attaque réduite, démarrage rapide, code entièrement lisible et testable sans mock.
- **Base** : SQLite via le module natif `node:sqlite` (aucune compilation, pas de conteneur supplémentaire), schéma créé et rempli au démarrage.
- **Nginx** : sert l'application et fait office de proxy inverse → une seule origine côté navigateur.

## Modèle de données
![Modèle de données](img/erd.png)

Points clés : identifiants `AUTOINCREMENT` (jamais réattribués) ; clé étrangère `RESTRICT` entre produit et boutique ; une commande stocke une **copie figée** des produits (prix, nom) pour que l'historique survive à la modification ou suppression d'un produit.

## Routes Angular
![Routes](img/routes.png)

## Flux : passer une commande
![Séquence de commande](img/sequence-commande.png)

## Gestion d'état
Chaque service possède un `signal` privé exposé en lecture seule ; les vues dérivent leurs données avec `computed` :
`ProductService.catalog` = produits dont la boutique est active → le panier (`OrderService.panier`) et les favoris en dérivent à leur tour. Supprimer un produit ou désactiver une boutique met donc à jour toutes les pages sans rechargement. Les écritures passent par l'API et ne modifient le signal qu'après succès.

## Sécurité
| Menace | Parade |
|---|---|
| Vol de mots de passe | scrypt + sel aléatoire, jamais renvoyés par l'API |
| Falsification de jeton | HMAC-SHA256 vérifié en temps constant, expiration 8 h, utilisateur relu en base à chaque requête |
| Élévation de privilège | rôle contrôlé par le routeur (`auth: 'admin'`), jamais lu depuis le client |
| Prix modifiés côté client | total calculé par le serveur à partir de la base |
| Injection SQL | requêtes préparées uniquement |
| Force brute | blocage 15 min après 10 échecs (IP + e-mail) |
| Corps géants / JSON invalide | limite 100 Ko (413), 400 explicite |
| Fuite d'existence de commandes | un client reçoit 404 sur la commande d'autrui |

## Codes de réponse
200/201/204 succès · 400 validation (détail par champ) · 401 non authentifié · 403 rôle insuffisant · 404 introuvable · 409 conflit (e-mail déjà pris, boutique non vide, annulation impossible) · 429 trop de tentatives.
