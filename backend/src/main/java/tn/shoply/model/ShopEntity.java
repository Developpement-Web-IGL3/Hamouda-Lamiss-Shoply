package tn.shoply.model;

import jakarta.persistence.*;

@Entity
@Table(name = "shops")
public class ShopEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(nullable = false)
    public String nom;
    @Column(length = 1000)
    public String description;
    @Column(nullable = false)
    public String categorie;
    @Column(nullable = false, length = 1000)
    public String image;
    @Column(nullable = false)
    public String ville;
    @Column(nullable = false)
    public boolean actif = true;
}
