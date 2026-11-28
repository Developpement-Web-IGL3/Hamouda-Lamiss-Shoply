# Shoply V3 : améliorations

Remplacer le dossier `src` du projet par celui de cette archive (après sauvegarde), puis `ng serve`.
Aucune dépendance ajoutée. Compatible Angular 16+ (NgModule, signals).

## Correctifs
- **Erreur de compilation** : `Math.max(...)` utilisé dans le template de `product-detail` (propriété inexistante).
- Page boutique / produit qui ne se mettait pas à jour en passant d'un id à l'autre (`/shops/1` → `/shops/2`).
- Commandes d'un invité visibles par tous ; rattachement par nom (fragile) remplacé par l'e-mail.
- Session qui stockait le mot de passe en clair ; identifiant produit réattribué après suppression.
- Formulaire de contact sans retour visuel ; `<main>` imbriqués ; spec `AppComponent` périmée.

## Synchronisation des interfaces
- Tous les services (produits, boutiques, panier, favoris, commandes, session) reposent sur des **signals** persistés
  dans `localStorage` (`storage.util.ts`) et se resynchronisent entre **onglets** via l'événement `storage`.
- Le panier ne copie plus les produits : il garde `productId/taille/qte` et affiche toujours le prix et les infos à jour.
  Produit supprimé ou boutique désactivée → il disparaît du catalogue, du panier et des favoris, sans rechargement.
- Compteurs du header (panier, favoris) en direct ; statut de commande modifié par l'admin visible côté client.
- Les anciennes données `localStorage` sont migrées automatiquement.

## Design et mise en page
- Design system global (`styles.css`) : variables, boutons, formulaires, cartes, badges, tableaux, accessibilité (focus, lien d'évitement, `prefers-reduced-motion`).
- Header : menu burger mobile, icônes favoris/panier avec badges, menu utilisateur, lien Administration pour les admins.
- Composant **carte produit** unique (accueil, catalogue, boutique, favoris, produits similaires), pipe `dt` pour les prix,
  image de secours automatique, notifications (toasts), page 404.
- Accueil (CTA, catégories, boutiques, produits), catalogue (recherche, tri, filtre catégorie/boutique, URL `?category=&shop=&q=`),
  fiche produit (fil d'Ariane, boutique, produits similaires), panier et paiement en deux colonnes.

## Fonctionnalités
- Guards `authGuard` / `adminGuard`, retour automatique vers la page demandée après connexion.
- Profil modifiable + changement de mot de passe ; annulation d'une commande « Confirmée ».
- Admin : tableau de bord (CA, commandes, produits, boutiques), gestion des statuts de commande, tailles éditables,
  aperçu d'image, activation/désactivation des boutiques, suppression d'une boutique non vide refusée.

## Vérifications effectuées
Build de développement et de production sans erreur (templates en mode strict) ; 27 tests unitaires Karma ;
parcours E2E sous Chromium (panier, favoris, inscription, commande, gardes, synchro entre deux onglets, mobile 390 px).

## Limites
- Données en `localStorage` : à relier à l'API REST. Sécurité (auth, rôle admin) à refaire côté serveur.
- Panier et favoris sont partagés par navigateur, pas par compte.
- Le zip d'origine n'avait ni `package.json` ni `angular.json` : le projet a été vérifié dans un projet Angular 17 de test.
