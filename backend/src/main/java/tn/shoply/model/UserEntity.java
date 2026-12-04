package tn.shoply.model;

import jakarta.persistence.*;

/** Compte utilisateur (rôle « client » ou « admin »). Champs publics : entité volontairement minimale. */
@Entity
@Table(name = "users")
public class UserEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(nullable = false, unique = true)
    public String email;
    @Column(nullable = false)
    public String nom;
    @Column(nullable = false)
    public String prenom;
    public Integer age;
    public Long telephone;
    @Column(nullable = false)
    public String role;
    @Column(name = "password_hash", nullable = false)
    public String passwordHash;
}
