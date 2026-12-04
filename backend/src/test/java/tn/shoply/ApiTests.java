package tn.shoply;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/** Tests d'intégration : on envoie de vraies requêtes HTTP (simulées) à l'API, avec une base H2 en mémoire. */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:shoply-test;DB_CLOSE_DELAY=-1",
        "shoply.jwt.secret=secret-de-test"
})
@AutoConfigureMockMvc
class ApiTests {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    private String login(String email, String password) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("token").asText();
    }

    private String register(String email) throws Exception {
        String body = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nom\":\"Ben\",\"prenom\":\"Sami\",\"email\":\"" + email + "\",\"password\":\"secret1\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("token").asText();
    }

    @Test
    void healthRepondOk() throws Exception {
        mvc.perform(get("/api/health")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ok"));
    }

    @Test
    void listeLesBoutiquesEtProduitsDeDemonstration() throws Exception {
        mvc.perform(get("/api/shops")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(5));
        mvc.perform(get("/api/products")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(org.hamcrest.Matchers.greaterThanOrEqualTo(15)));
        mvc.perform(get("/api/products?shopId=5")).andExpect(status().isOk()).andExpect(jsonPath("$[0].shopId").value(5));
    }

    @Test
    void refuseUnMauvaisMotDePasse() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@shoply.com\",\"password\":\"faux\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void lAdministrateurSeConnecteEtLeProfilNeContientPasLeMotDePasse() throws Exception {
        String token = login("admin@shoply.com", "admin123");
        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("admin"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void refuseUnEmailDejaUtiliseEtDesDonneesInvalides() throws Exception {
        register("doublon@test.tn");
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nom\":\"Ben\",\"prenom\":\"Sami\",\"email\":\"doublon@test.tn\",\"password\":\"secret1\"}"))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nom\":\"X\",\"email\":\"pasUnEmail\",\"password\":\"1\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors").isArray());
    }

    @Test
    void seulLAdminPeutCreerUnProduit() throws Exception {
        String produit = "{\"name\":\"Écharpe\",\"category\":\"Accessoires\",\"price\":29.9,\"image\":\"assets/x.webp\",\"shopId\":1}";
        mvc.perform(post("/api/products").contentType(MediaType.APPLICATION_JSON).content(produit))
                .andExpect(status().isUnauthorized());
        String client = register("client-produit@test.tn");
        mvc.perform(post("/api/products").header("Authorization", "Bearer " + client)
                        .contentType(MediaType.APPLICATION_JSON).content(produit))
                .andExpect(status().isForbidden());
        String admin = login("admin@shoply.com", "admin123");
        mvc.perform(post("/api/products").header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON).content(produit))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sizes[0]").value("Unique"));
    }

    @Test
    void leTotalDeLaCommandeEstCalculeParLeServeur() throws Exception {
        String token = register("client-commande@test.tn");
        String commande = "{\"articles\":[{\"productId\":1,\"taille\":\"M\",\"qte\":2},{\"productId\":2,\"taille\":\"40\",\"qte\":1}],"
                + "\"livraison\":{\"nom\":\"Sami Ben\",\"adresse\":\"1 rue X\",\"ville\":\"Tunis\",\"telephone\":\"22123456\"},\"mode\":\"livraison\"}";
        String body = mvc.perform(post("/api/orders").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(commande))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.total").value(140.0))   // 2 x 35 + 70
                .andExpect(jsonPath("$.statut").value("Confirmée"))
                .andReturn().getResponse().getContentAsString();
        JsonNode order = json.readTree(body);
        // Un autre client ne voit pas cette commande
        String autre = register("autre-client@test.tn");
        mvc.perform(get("/api/orders/" + order.get("id").asText()).header("Authorization", "Bearer " + autre))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/orders").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void refuseUneTailleInconnue() throws Exception {
        String token = register("client-taille@test.tn");
        String commande = "{\"articles\":[{\"productId\":1,\"taille\":\"ZZ\",\"qte\":1}],"
                + "\"livraison\":{\"nom\":\"Sami\",\"adresse\":\"1 rue X\",\"ville\":\"Tunis\",\"telephone\":\"22123456\"}}";
        mvc.perform(post("/api/orders").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(commande))
                .andExpect(status().isBadRequest());
    }

    @Test
    void laDocumentationOpenApiEstServie() throws Exception {
        mvc.perform(get("/openapi.json")).andExpect(status().isOk()).andExpect(jsonPath("$.paths['/api/products']").exists());
    }
}
