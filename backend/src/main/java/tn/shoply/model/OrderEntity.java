package tn.shoply.model;

import jakarta.persistence.*;

/** Commande : les articles sont conservés en JSON (copie figée du produit au moment de l'achat). */
@Entity
@Table(name = "orders")
public class OrderEntity {
    @Id
    public String id;
    @Column(name = "user_id", nullable = false)
    public Long userId;
    @Column(name = "user_email", nullable = false)
    public String userEmail;
    @Column(nullable = false)
    public String client;
    @Column(name = "order_date", nullable = false)
    public String orderDate;
    @Column(nullable = false)
    public double total;
    @Column(nullable = false)
    public String statut;
    @Column(name = "order_mode", nullable = false)
    public String orderMode;
    @Column(nullable = false, length = 4000)
    public String livraison;
    @Column(nullable = false, length = 100000)
    public String articles;
}
