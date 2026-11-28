# Authentification Shoply (démonstration Angular)

- L'inscription crée un compte dans `localStorage` (`shoply_users`) et connecte l'utilisateur.
- Les mots de passe sont stockés sous forme d'empreinte SHA-256 salée (e-mail + mot de passe), jamais en clair.
  Les anciens comptes en clair sont convertis automatiquement à leur prochaine connexion.
- La session (`shoply_current_user`) ne contient que l'e-mail ; le profil est relu depuis la liste des comptes.
- Rôles : `client` (par défaut) et `admin`.
- **Compte administrateur de démonstration** : `admin@shoply.com` / `admin123`.
- `/profile`, `/orders` et `/paiement` exigent d'être connecté ; `/admin` exige le rôle admin
  (après connexion, l'utilisateur revient sur la page demandée grâce à `returnUrl`).

**Limite de sécurité :** c'est une démonstration 100 % frontend. Un hachage côté navigateur ne remplace pas
un vrai backend : dans la version finale, l'inscription et la connexion doivent passer par l'API
(mots de passe hachés côté serveur avec sel + token/session sécurisé, rôles vérifiés côté serveur).
