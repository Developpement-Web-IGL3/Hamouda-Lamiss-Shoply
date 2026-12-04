package tn.shoply.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.shoply.dto.Requests;
import tn.shoply.dto.Views;
import tn.shoply.dto.Views.ArticleView;
import tn.shoply.dto.Views.Livraison;
import tn.shoply.dto.Views.OrderView;
import tn.shoply.dto.Views.ProductView;
import tn.shoply.model.OrderEntity;
import tn.shoply.model.ProductEntity;
import tn.shoply.model.OrderRepository;
import tn.shoply.model.ProductRepository;
import tn.shoply.model.ShopRepository;
import tn.shoply.model.ShopEntity;
import tn.shoply.model.UserEntity;
import tn.shoply.security.Access;

@RestController
@RequestMapping("/api/orders")
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Commandes", description = "Création, suivi et gestion des commandes")
public class OrderController {
    static final List<String> STATUTS = List.of("Confirmée", "Expédiée", "Livrée", "Annulée");
    static final int QTE_MAX = 10;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final OrderRepository orders;
    private final ProductRepository products;
    private final ShopRepository shops;

    public OrderController(OrderRepository orders, ProductRepository products, ShopRepository shops) {
        this.orders = orders;
        this.products = products;
        this.shops = shops;
    }

    /** Un client ne voit que ses commandes (404 plutôt que 403 : on ne révèle rien). */
    private OrderEntity findFor(String id, UserEntity user) {
        OrderEntity o = orders.findById(id).orElse(null);
        if (o == null || (!"admin".equals(user.role) && !o.userId.equals(user.id))) throw new ApiException(404, "Commande introuvable.");
        return o;
    }

    @GetMapping
    @Operation(summary = "Lister les commandes", description = "Client : ses commandes. Administrateur : toutes les commandes. Plus récentes d'abord.")
    @ApiResponse(responseCode = "200", description = "Liste des commandes.")
    @ApiResponse(responseCode = "401", description = "Authentification requise.")
    public List<OrderView> list(HttpServletRequest request) {
        UserEntity user = Access.user(request);
        List<OrderEntity> list = "admin".equals(user.role)
                ? orders.findAllByOrderByOrderDateDesc()
                : orders.findByUserIdOrderByOrderDateDesc(user.id);
        return list.stream().map(Views::of).toList();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Détail d'une commande")
    @ApiResponse(responseCode = "200", description = "Commande.")
    @ApiResponse(responseCode = "401", description = "Authentification requise.")
    @ApiResponse(responseCode = "404", description = "Commande introuvable (ou appartenant à un autre client).")
    public OrderView get(@PathVariable String id, HttpServletRequest request) {
        return Views.of(findFor(id, Access.user(request)));
    }

    @PostMapping
    @Operation(summary = "Passer une commande",
            description = "Le total est recalculé côté serveur à partir des prix en base : le client ne peut pas le choisir. Statut initial : `Confirmée`.")
    @ApiResponse(responseCode = "201", description = "Commande créée.")
    @ApiResponse(responseCode = "400", description = "Commande invalide (taille inconnue, quantité hors bornes, produit indisponible…).")
    @ApiResponse(responseCode = "401", description = "Authentification requise.")
    public ResponseEntity<OrderView> create(@RequestBody Requests.Order body, HttpServletRequest request) {
        UserEntity user = Access.user(request);
        Check c = new Check();
        if (body.articles() == null || body.articles().isEmpty()) c.add("articles", "Au moins un article est requis.");
        else if (body.articles().size() > 50) c.add("articles", "50 articles maximum.");
        String mode = body.mode() == null ? "livraison" : body.mode();
        if (!mode.equals("livraison") && !mode.equals("carte")) c.add("mode", "« livraison » ou « carte ».");
        Requests.OrderLivraison l = body.livraison() == null ? new Requests.OrderLivraison(null, null, null, null) : body.livraison();
        Livraison livraison = new Livraison(
                c.text("nom", l.nom(), true, 0, 120, null),
                c.text("adresse", l.adresse(), true, 0, 200, null),
                c.text("ville", l.ville(), true, 0, 80, null),
                c.text("telephone", l.telephone(), true, 0, 30, null));
        List<ArticleView> articles = new ArrayList<>();
        double total = 0;
        if (body.articles() != null) {
            for (int i = 0; i < body.articles().size() && i < 50; i++) {
                Requests.OrderItem item = body.articles().get(i);
                String at = "articles[" + i + "]";
                if (item == null || item.productId() == null || item.productId() < 1) { c.add(at + ".productId", "Identifiant produit invalide."); continue; }
                String taille = item.taille() == null ? "" : item.taille().trim();
                if (taille.isEmpty()) c.add(at + ".taille", "Taille obligatoire.");
                Integer qte = item.qte();
                if (qte == null || qte < 1 || qte > QTE_MAX) c.add(at + ".qte", "Quantité entre 1 et " + QTE_MAX + ".");
                ProductEntity p = products.findById(item.productId()).orElse(null);
                ShopEntity shop = p == null ? null : shops.findById(p.shopId).orElse(null);
                if (p == null || shop == null || !shop.actif) { c.add(at + ".productId", "Produit indisponible."); continue; }
                ProductView view = Views.of(p);
                if (!taille.isEmpty() && !view.sizes().contains(taille)) {
                    c.add(at + ".taille", "Taille indisponible (" + String.join(", ", view.sizes()) + ").");
                    continue;
                }
                if (qte == null || qte < 1 || qte > QTE_MAX) continue;
                // Le prix vient toujours de la base : jamais du client.
                total += view.price() * qte;
                articles.add(new ArticleView(view, taille, qte));
            }
        }
        c.done();

        OrderEntity o = new OrderEntity();
        byte[] rnd = new byte[2];
        RANDOM.nextBytes(rnd);
        o.id = "CMD-" + Long.toString(System.currentTimeMillis(), 36).toUpperCase() + HexFormat.of().withUpperCase().formatHex(rnd);
        o.userId = user.id;
        o.userEmail = user.email;
        o.client = user.prenom + " " + user.nom;
        o.orderDate = Instant.now().toString();
        o.total = Math.round(total * 100) / 100.0;
        o.statut = "Confirmée";
        o.orderMode = mode;
        o.livraison = Views.toJson(livraison);
        o.articles = Views.toJson(articles);
        return ResponseEntity.status(201).body(Views.of(orders.save(o)));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Changer le statut d'une commande",
            description = "Administrateur : n'importe quel statut. Client : uniquement `Annulée`, et seulement si la commande est encore `Confirmée`.")
    @ApiResponse(responseCode = "200", description = "Commande mise à jour.")
    @ApiResponse(responseCode = "400", description = "Statut inconnu.")
    @ApiResponse(responseCode = "401", description = "Authentification requise.")
    @ApiResponse(responseCode = "403", description = "Un client ne peut qu'annuler sa commande.")
    @ApiResponse(responseCode = "404", description = "Commande introuvable.")
    @ApiResponse(responseCode = "409", description = "La commande ne peut plus être annulée.")
    public OrderView updateStatus(@PathVariable String id, @RequestBody Requests.Status body, HttpServletRequest request) {
        UserEntity user = Access.user(request);
        if (body.statut() == null || !STATUTS.contains(body.statut())) {
            throw new ApiException(400, "Données invalides.",
                    List.of(java.util.Map.of("field", "statut", "message", "Valeurs possibles : " + String.join(", ", STATUTS) + ".")));
        }
        OrderEntity o = findFor(id, user);
        if (!"admin".equals(user.role)) {
            if (!body.statut().equals("Annulée")) throw new ApiException(403, "Vous pouvez uniquement annuler votre commande.");
            if (!o.statut.equals("Confirmée")) throw new ApiException(409, "Cette commande ne peut plus être annulée.");
        }
        o.statut = body.statut();
        return Views.of(orders.save(o));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Supprimer une commande (admin)")
    @ApiResponse(responseCode = "204", description = "Commande supprimée.")
    @ApiResponse(responseCode = "401", description = "Authentification requise.")
    @ApiResponse(responseCode = "403", description = "Réservé aux administrateurs.")
    @ApiResponse(responseCode = "404", description = "Commande introuvable.")
    public ResponseEntity<Void> delete(@PathVariable String id, HttpServletRequest request) {
        UserEntity admin = Access.admin(request);
        orders.delete(findFor(id, admin));
        return ResponseEntity.noContent().build();
    }
}
