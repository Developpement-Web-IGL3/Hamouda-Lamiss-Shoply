package tn.shoply.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Informations générales de la documentation Swagger + schéma d'authentification JWT (bouton « Authorize »). */
@Configuration
public class OpenApiConfig {
    @Bean
    public OpenAPI shoplyOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Shoply API")
                        .version("1.0.0")
                        .description("API REST de la place de marché Shoply (boutiques, produits, commandes, comptes).\n\n"
                                + "**Authentification** : `POST /api/auth/login` renvoie un jeton JWT. "
                                + "Cliquez sur **Authorize** et collez-le (sans « Bearer »).\n\n"
                                + "Compte administrateur de démonstration : `admin@shoply.com` / `admin123`."))
                .components(new Components().addSecuritySchemes("bearerAuth",
                        new SecurityScheme().type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")));
    }
}
