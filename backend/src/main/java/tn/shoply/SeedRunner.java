package tn.shoply;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.InputStream;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;
import tn.shoply.dto.Views;
import tn.shoply.model.*;

/** Au démarrage : crée le compte admin et les données de démonstration si la base est vide. */
@Component
public class SeedRunner implements CommandLineRunner {
    private final UserRepository users;
    private final ShopRepository shops;
    private final ProductRepository products;
    private final String adminEmail;
    private final String adminPassword;

    public SeedRunner(UserRepository users, ShopRepository shops, ProductRepository products,
                      @Value("${shoply.admin.email}") String adminEmail,
                      @Value("${shoply.admin.password}") String adminPassword) {
        this.users = users;
        this.shops = shops;
        this.products = products;
        this.adminEmail = adminEmail.toLowerCase();
        this.adminPassword = adminPassword;
    }

    @Override
    public void run(String... args) throws Exception {
        if (users.findByEmail(adminEmail).isEmpty()) {
            UserEntity admin = new UserEntity();
            admin.email = adminEmail;
            admin.nom = "Admin";
            admin.prenom = "Shoply";
            admin.role = "admin";
            admin.passwordHash = new BCryptPasswordEncoder().encode(adminPassword);
            users.save(admin);
        }
        if (shops.count() == 0) {
            try (InputStream in = new ClassPathResource("seed.json").getInputStream()) {
                JsonNode seed = new ObjectMapper().readTree(in);
                // Insertion dans l'ordre : les identifiants générés valent 1, 2, 3… comme dans seed.json.
                for (JsonNode n : seed.get("shops")) {
                    ShopEntity s = new ShopEntity();
                    s.nom = n.get("nom").asText();
                    s.description = n.get("description").asText();
                    s.categorie = n.get("categorie").asText();
                    s.image = n.get("image").asText();
                    s.ville = n.get("ville").asText();
                    s.actif = true;
                    shops.save(s);
                }
                for (JsonNode n : seed.get("products")) {
                    ProductEntity p = new ProductEntity();
                    p.name = n.get("name").asText();
                    p.description = n.get("description").asText();
                    p.category = n.get("category").asText();
                    p.price = n.get("price").asDouble();
                    p.image = n.get("image").asText();
                    p.sizes = Views.toJson(n.get("sizes"));
                    p.shopId = n.get("shopId").asLong();
                    products.save(p);
                }
            }
        }
    }
}
