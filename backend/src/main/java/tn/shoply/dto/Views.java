package tn.shoply.dto;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import tn.shoply.model.*;

/** Objets exposés par l'API (JSON identique à celui attendu par le frontend Angular) + conversions depuis les entités. */
public final class Views {
    private Views() {}
    private static final ObjectMapper JSON = new ObjectMapper();

    public record UserView(Long id, String nom, String prenom, Integer age, String email, Long telephone, String role) {}
    public record ShopView(Long id, String nom, String description, String categorie, String image, String ville, boolean actif) {}
    public record ProductView(Long id, String name, String description, String category, double price, String image,
                              List<String> sizes, Long shopId) {}
    public record Livraison(String nom, String adresse, String ville, String telephone) {}
    public record ArticleView(ProductView product, String taille, int qte) {}
    public record OrderView(String id, String date, List<ArticleView> articles, double total, String statut,
                            String client, String userEmail, Livraison livraison, String mode) {}
    public record SessionView(String token, UserView user) {}

    public static UserView of(UserEntity u) {
        return new UserView(u.id, u.nom, u.prenom, u.age, u.email, u.telephone, u.role);
    }

    public static ShopView of(ShopEntity s) {
        return new ShopView(s.id, s.nom, s.description == null ? "" : s.description, s.categorie, s.image, s.ville, s.actif);
    }

    public static ProductView of(ProductEntity p) {
        return new ProductView(p.id, p.name, p.description == null ? "" : p.description, p.category, p.price, p.image,
                readList(p.sizes), p.shopId);
    }

    public static OrderView of(OrderEntity o) {
        try {
            List<ArticleView> articles = JSON.readValue(o.articles, new TypeReference<List<ArticleView>>() {});
            Livraison livraison = JSON.readValue(o.livraison, Livraison.class);
            return new OrderView(o.id, o.orderDate, articles, o.total, o.statut, o.client, o.userEmail, livraison, o.orderMode);
        } catch (Exception e) {
            throw new IllegalStateException("Commande illisible : " + o.id, e);
        }
    }

    public static String toJson(Object value) {
        try {
            return JSON.writeValueAsString(value);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    public static List<String> readList(String json) {
        try {
            return JSON.readValue(json, new TypeReference<List<String>>() {});
        } catch (Exception e) {
            return List.of("Unique");
        }
    }
}
