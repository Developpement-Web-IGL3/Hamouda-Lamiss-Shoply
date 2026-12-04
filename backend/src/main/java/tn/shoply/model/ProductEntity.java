package tn.shoply.model;

import jakarta.persistence.*;

@Entity
@Table(name = "products")
public class ProductEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(nullable = false)
    public String name;
    @Column(length = 2000)
    public String description;
    @Column(nullable = false)
    public String category;
    @Column(nullable = false)
    public double price;
    @Column(nullable = false, length = 1000)
    public String image;
    /** Tailles au format JSON, ex. ["S","M","L"]. */
    @Column(nullable = false, length = 1000)
    public String sizes;
    @Column(name = "shop_id", nullable = false)
    public Long shopId;
}
