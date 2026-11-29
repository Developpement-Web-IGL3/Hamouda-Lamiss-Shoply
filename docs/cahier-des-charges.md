# Cahier des charges – Shoply

## 1. Contexte et objectif
Shoply est une place de marché de mode : plusieurs boutiques (Tunis, Sousse, Monastir…) y publient leurs produits. L'application permet de découvrir, comparer et commander, et fournit un espace d'administration.

## 2. Acteurs
| Acteur | Droits |
|---|---|
| Visiteur | Parcourir accueil, boutiques, catalogue, fiches produit ; gérer panier et favoris ; s'inscrire / se connecter |
| Client | Visiteur + passer commande, consulter/annuler ses commandes, modifier son profil et son mot de passe |
| Administrateur | Client + gérer boutiques (CRUD, activation), produits (CRUD), statuts de toutes les commandes, tableau de bord |

## 3. Exigences fonctionnelles
- **F1** Catalogue : recherche, tri, filtres par catégorie et boutique.
- **F2** Fiche produit : choix de taille et quantité (1–10), produits similaires.
- **F3** Panier : lignes fusionnées par produit+taille, total en direct, persistance navigateur.
- **F4** Favoris : ajout/retrait, compteur dans l'en-tête.
- **F5** Compte : inscription, connexion, profil, changement de mot de passe, déconnexion.
- **F6** Commande : adresse de livraison, mode (livraison / carte simulée), confirmation, numéro `CMD-…`.
- **F7** Suivi : le client voit ses commandes et peut annuler une commande « Confirmée ».
- **F8** Administration : tableau de bord (CA, commandes), CRUD produits et boutiques, statuts de commande.
- **F9** Une boutique désactivée masque ses produits aux clients ; une boutique non vide ne peut pas être supprimée.

## 4. Exigences non fonctionnelles
- Sécurité : authentification JWT, mots de passe hachés, contrôle des rôles côté serveur, validation des entrées.
- Documentation : API décrite en OpenAPI 3, Swagger UI sur `/swagger`.
- Déploiement : `docker compose up --build`, aucun secret dans le dépôt.
- Qualité : composants réutilisables, services testés, accessibilité de base (focus, lien d'évitement, `aria-*`), responsive.
- Fiabilité : l'API est la source de vérité ; les prix des commandes sont recalculés côté serveur.

## 5. Couverture des principes Angular
Voir le tableau du [README](../README.md#principes-angular-mis-en-œuvre).
