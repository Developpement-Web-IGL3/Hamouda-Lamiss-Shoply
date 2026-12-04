package tn.shoply.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/**
 * Corps des requêtes. Les types « objets » (Integer, Double, Boolean…) valent null quand le champ est absent :
 * pour un PUT, un champ absent conserve sa valeur actuelle.
 */
public final class Requests {
    private Requests() {}

    public record Register(
            @Schema(example = "Ben Ali") String nom,
            @Schema(example = "Sarra") String prenom,
            @Schema(example = "22") Integer age,
            @Schema(example = "sarra@example.tn") String email,
            @Schema(example = "22123456") Long telephone,
            @Schema(example = "secret123", description = "6 caractères minimum") String password) {}

    public record Login(
            @Schema(example = "admin@shoply.com") String email,
            @Schema(example = "admin123") String password) {}

    public record Profile(String nom, String prenom, Integer age, Long telephone) {}

    public record PasswordChange(String oldPassword, String newPassword) {}

    public record Shop(
            @Schema(example = "Nouvelle boutique") String nom,
            @Schema(example = "Mode et accessoires") String description,
            @Schema(example = "Mode") String categorie,
            @Schema(example = "https://exemple.tn/boutique.jpg", description = "URL http(s) ou chemin assets/…") String image,
            @Schema(example = "Tunis") String ville,
            @Schema(example = "true") Boolean actif) {}

    public record Product(
            @Schema(example = "Écharpe") String name,
            @Schema(example = "Écharpe en laine") String description,
            @Schema(example = "Accessoires") String category,
            @Schema(example = "29.9", description = "Strictement positif") Double price,
            @Schema(example = "https://exemple.tn/echarpe.jpg") String image,
            @Schema(example = "[\"Unique\"]", description = "Vide = « Unique »") List<String> sizes,
            @Schema(example = "1") Long shopId) {}

    public record OrderItem(@Schema(example = "1") Long productId, @Schema(example = "M") String taille,
                            @Schema(example = "2", description = "Entre 1 et 10") Integer qte) {}

    public record OrderLivraison(@Schema(example = "Sarra Ben Ali") String nom,
                                 @Schema(example = "12 rue de la Liberté") String adresse,
                                 @Schema(example = "Tunis") String ville,
                                 @Schema(example = "22123456") String telephone) {}

    public record Order(List<OrderItem> articles, OrderLivraison livraison,
                        @Schema(example = "livraison", description = "livraison ou carte") String mode) {}

    public record Status(@Schema(example = "Expédiée", description = "Confirmée, Expédiée, Livrée ou Annulée") String statut) {}
}
