package tn.shoply.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.shoply.dto.Requests;
import tn.shoply.dto.Views;
import tn.shoply.dto.Views.ProductView;
import tn.shoply.model.ProductEntity;
import tn.shoply.model.ProductRepository;
import tn.shoply.model.ShopRepository;
import tn.shoply.security.Access;

@RestController
@RequestMapping("/api/products")
@Tag(name = "Produits", description = "CRUD des produits")
public class ProductController {
    private final ProductRepository products;
    private final ShopRepository shops;

    public ProductController(ProductRepository products, ShopRepository shops) {
        this.products = products;
        this.shops = shops;
    }

    private ProductEntity find(Long id) {
        return products.findById(id).orElseThrow(() -> new ApiException(404, "Produit introuvable."));
    }

    /** Valide le corps et le recopie dans le produit (champs absents : valeur actuelle conservée). */
    private void fill(ProductEntity p, Requests.Product b) {
        boolean isNew = p.id == null;
        Check c = new Check();
        p.name = c.text("name", b.name(), true, 2, 80, p.name);
        p.description = c.text("description", b.description(), false, 0, 1000, p.description == null ? "" : p.description);
        p.category = c.text("category", b.category(), true, 0, 60, p.category);
        p.image = c.image("image", b.image(), p.image);
        if (b.price() != null || isNew) {
            Double price = b.price();
            if (price == null || !Double.isFinite(price) || price <= 0 || price > 1_000_000) c.add("price", "Prix strictement positif attendu.");
            else p.price = Math.round(price * 100) / 100.0;
        }
        if (b.sizes() != null) {
            boolean bad = b.sizes().size() > 20 || b.sizes().stream().anyMatch(s -> s == null || s.isBlank() || s.length() > 20);
            if (bad) c.add("sizes", "Liste de 20 tailles maximum (textes non vides).");
            else {
                List<String> sizes = b.sizes().isEmpty() ? List.of("Unique")
                        : List.copyOf(new LinkedHashSet<>(b.sizes().stream().map(String::trim).toList()));
                p.sizes = Views.toJson(sizes);
            }
        } else if (isNew) {
            p.sizes = Views.toJson(List.of("Unique"));
        }
        if (b.shopId() != null || isNew) {
            if (b.shopId() == null || b.shopId() < 1) c.add("shopId", "Identifiant de boutique invalide.");
            else if (!shops.existsById(b.shopId())) c.add("shopId", "Cette boutique n'existe pas.");
            else p.shopId = b.shopId();
        }
        c.done();
    }

    @GetMapping
    @Operation(summary = "Lister les produits", description = "Filtres facultatifs combinables : boutique, catégorie, recherche texte.")
    @ApiResponse(responseCode = "200", description = "Liste des produits.")
    public List<ProductView> list(
            @Parameter(description = "Filtrer par boutique") @RequestParam(required = false) Long shopId,
            @Parameter(description = "Filtrer par catégorie exacte") @RequestParam(required = false) String category,
            @Parameter(description = "Recherche dans le nom et la description") @RequestParam(required = false) String q) {
        String needle = q == null || q.isBlank() ? null : q.toLowerCase(Locale.ROOT);
        return products.findAllByOrderByIdAsc().stream()
                .filter(p -> shopId == null || p.shopId.equals(shopId))
                .filter(p -> category == null || category.isEmpty() || p.category.equals(category))
                .filter(p -> needle == null || p.name.toLowerCase(Locale.ROOT).contains(needle)
                        || (p.description != null && p.description.toLowerCase(Locale.ROOT).contains(needle)))
                .map(Views::of)
                .toList();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Détail d'un produit")
    @ApiResponse(responseCode = "200", description = "Produit.")
    @ApiResponse(responseCode = "404", description = "Produit introuvable.")
    public ProductView get(@PathVariable Long id) {
        return Views.of(find(id));
    }

    @PostMapping
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Créer un produit (admin)")
    @ApiResponse(responseCode = "201", description = "Produit créé.")
    @ApiResponse(responseCode = "400", description = "Données invalides.")
    @ApiResponse(responseCode = "401", description = "Authentification requise.")
    @ApiResponse(responseCode = "403", description = "Réservé aux administrateurs.")
    public ResponseEntity<ProductView> create(@RequestBody Requests.Product body, HttpServletRequest request) {
        Access.admin(request);
        ProductEntity p = new ProductEntity();
        fill(p, body);
        return ResponseEntity.status(201).body(Views.of(products.save(p)));
    }

    @PutMapping("/{id}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Modifier un produit (admin)", description = "Les champs absents conservent leur valeur actuelle.")
    @ApiResponse(responseCode = "200", description = "Produit modifié.")
    @ApiResponse(responseCode = "400", description = "Données invalides.")
    @ApiResponse(responseCode = "401", description = "Authentification requise.")
    @ApiResponse(responseCode = "403", description = "Réservé aux administrateurs.")
    @ApiResponse(responseCode = "404", description = "Produit introuvable.")
    public ProductView update(@PathVariable Long id, @RequestBody Requests.Product body, HttpServletRequest request) {
        Access.admin(request);
        ProductEntity p = find(id);
        fill(p, body);
        return Views.of(products.save(p));
    }

    @DeleteMapping("/{id}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Supprimer un produit (admin)", description = "Les commandes passées gardent une copie du produit : l'historique n'est pas cassé.")
    @ApiResponse(responseCode = "204", description = "Produit supprimé.")
    @ApiResponse(responseCode = "401", description = "Authentification requise.")
    @ApiResponse(responseCode = "403", description = "Réservé aux administrateurs.")
    @ApiResponse(responseCode = "404", description = "Produit introuvable.")
    public ResponseEntity<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        Access.admin(request);
        products.delete(find(id));
        return ResponseEntity.noContent().build();
    }
}
