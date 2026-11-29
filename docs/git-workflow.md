# Organisation Git

## Dépôt
- Nom : `nom-prenom-projet-angular` dans l'organisation du cours (`Angluar-ICE4`) ; l'enseignant est ajouté comme collaborateur.
- Branche `main` : toujours fonctionnelle (`docker compose up --build` doit marcher). Aucun commit direct : tout passe par Pull Request.

## Branches (une par fonctionnalité)
`feature/api-base` · `feature/api-auth` · `feature/api-shops-products` · `feature/api-orders` · `feature/swagger` · `feature/frontend-services-api` · `feature/auth-integration` · `feature/interceptors` · `feature/admin-crud` · `feature/commande-api` · `feature/tests-frontend` · `feature/docker` · `docs/readme` · `docs/rapport`

## Messages de commit
Format : `type(portée): résumé à l'impératif`, avec les types `feat`, `fix`, `test`, `docs`, `refactor`, `chore`, `ci`.
Exemples : `feat(api): ajoute l'authentification JWT`, `test(api): couvre les droits sur les commandes`, `fix(front): efface le panier après commande`.

## Pull Requests
1. `git switch -c feature/xxx` depuis `main` à jour.
2. Commits courts et fréquents (au moins un par session de travail).
3. `git push -u origin feature/xxx` puis PR liée à l'issue (`Closes #12`) avec description + captures si interface.
4. Relecture (au minimum une auto-relecture sur la page *Files changed*), tests verts, puis *Squash and merge* ou *Merge*.
5. Suppression de la branche ; l'issue passe en « Terminé » dans le Kanban.

## Règles
- Pas de commit massif la veille de la remise.
- Jamais de secret : `.env` est ignoré, seul `.env.example` est versionné.
