# Shoply API — version Spring Boot

Même API REST que la version Node.js (mêmes routes, mêmes réponses JSON : le frontend Angular fonctionne sans modification), réécrite avec **Spring Boot 3.3 / Java 17**.

| Élément | Choix |
|---|---|
| Framework web | Spring Boot (`@RestController`, `@RequestMapping`) |
| Accès aux données | Spring Data JPA + Hibernate, base **H2** (fichier) |
| Documentation | **springdoc-openapi** : Swagger UI générée à partir des annotations `@Operation`, `@ApiResponse`, `@Tag` |
| Authentification | JWT HS256 (`JwtService`), contrôle des rôles dans `Access` |
| Mots de passe | BCrypt (`spring-security-crypto`) |
| Tests | JUnit 5 + MockMvc (`src/test/java/tn/shoply/ApiTests.java`) |

## Lancer

```bash
# Avec Docker (depuis la racine du dépôt)
docker compose -f docker-compose.springboot.yml up --build

# Ou en local (JDK 17+ et Maven)
cd backend-springboot
mvn spring-boot:run
```

- Swagger UI : http://localhost:5000/swagger
- Spécification OpenAPI : http://localhost:5000/openapi.json
- Compte admin de démonstration : `admin@shoply.com` / `admin123`

## Tests

```bash
cd backend-springboot
mvn test
```

## Structure

```
src/main/java/tn/shoply/
├── ShoplyApplication.java     point d'entrée
├── SeedRunner.java            admin + données de démonstration au 1er démarrage
├── config/                    CORS, intercepteur, métadonnées Swagger
├── security/                  JwtService, AuthInterceptor, Access (401/403)
├── model/                     entités JPA + repositories
├── dto/                       Requests (entrées) et Views (sorties JSON)
└── web/                       contrôleurs REST, validation (Check), gestion d'erreurs
```

## Où est la documentation Swagger ?

Dans les annotations des contrôleurs (`@Tag`, `@Operation(summary = …)`, `@ApiResponse(responseCode = …)`, `@SecurityRequirement`) et dans `@Schema(example = …)` des objets de `Requests`. springdoc les lit au démarrage et produit `/openapi.json`, affiché par Swagger UI sur `/swagger`.
