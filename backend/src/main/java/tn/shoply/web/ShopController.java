package tn.shoply.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.shoply.dto.Requests;
import tn.shoply.dto.Views;
import tn.shoply.dto.Views.ShopView;
import tn.shoply.model.ProductRepository;
import tn.shoply.model.ShopRepository;
import tn.shoply.model.ShopEntity;
import tn.shoply.security.Access;

@RestController
@RequestMapping("/api/shops")
@Tag(name = "Boutiques", description = "CRUD des boutiques")
public class ShopController {
    private final ShopRepository shops;
    private final ProductRepository products;

    public ShopController(ShopRepository shops, ProductRepository products) {
        this.shops = shops;
        this.products = products;
    }

    private ShopEntity find(Long id) {
        return shops.findById(id).orElseThrow(() -> new ApiException(404, "Boutique introuvable."));
    }

    /** Valide le corps et le recopie dans la boutique (champs absents : valeur actuelle conservée). */
    private void fill(ShopEntity s, Requests.Shop b) {
        Check c = new Check();
        s.nom = c.text("nom", b.nom(), true, 2, 80, s.nom);
        s.description = c.text("description", b.description(), false, 0, 600, s.description == null ? "" : s.description);
        s.categorie = c.text("categorie", b.categorie(), true, 0, 60, s.categorie);
        s.image = c.image("image", b.image(), s.image);
        s.ville = c.text("ville", b.ville(), true, 0, 60, s.ville);
        if (b.actif() != null) s.actif = b.actif();
        c.done();
    }

    @GetMapping
    @Operation(summary = "Lister les boutiques")
    @ApiResponse(responseCode = "200", description = "Liste des boutiques (actives et désactivées).")
    public List<ShopView> list() {
        return shops.findAllByOrderByIdAsc().stream().map(Views::of).toList();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Détail d'une boutique")
    @ApiResponse(responseCode = "200", description = "Boutique.")
    @ApiResponse(responseCode = "404", description = "Boutique introuvable.")
    public ShopView get(@PathVariable Long id) {
        return Views.of(find(id));
    }

    @PostMapping
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Créer une boutique (admin)")
    @ApiResponse(responseCode = "201", description = "Boutique créée.")
    @ApiResponse(responseCode = "400", description = "Données invalides.")
    @ApiResponse(responseCode = "401", description = "Authentification requise.")
    @ApiResponse(responseCode = "403", description = "Réservé aux administrateurs.")
    public ResponseEntity<ShopView> create(@RequestBody Requests.Shop body, HttpServletRequest request) {
        Access.admin(request);
        ShopEntity s = new ShopEntity();
        fill(s, body);
        return ResponseEntity.status(201).body(Views.of(shops.save(s)));
    }

    @PutMapping("/{id}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Modifier une boutique (admin)",
            description = "Les champs absents conservent leur valeur. `actif: false` masque la boutique et ses produits aux clients.")
    @ApiResponse(responseCode = "200", description = "Boutique modifiée.")
    @ApiResponse(responseCode = "400", description = "Données invalides.")
    @ApiResponse(responseCode = "401", description = "Authentification requise.")
    @ApiResponse(responseCode = "403", description = "Réservé aux administrateurs.")
    @ApiResponse(responseCode = "404", description = "Boutique introuvable.")
    public ShopView update(@PathVariable Long id, @RequestBody Requests.Shop body, HttpServletRequest request) {
        Access.admin(request);
        ShopEntity s = find(id);
        fill(s, body);
        return Views.of(shops.save(s));
    }

    @DeleteMapping("/{id}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Supprimer une boutique (admin)", description = "Refusé (409) si la boutique contient encore des produits.")
    @ApiResponse(responseCode = "204", description = "Boutique supprimée.")
    @ApiResponse(responseCode = "401", description = "Authentification requise.")
    @ApiResponse(responseCode = "403", description = "Réservé aux administrateurs.")
    @ApiResponse(responseCode = "404", description = "Boutique introuvable.")
    @ApiResponse(responseCode = "409", description = "La boutique contient des produits.")
    public ResponseEntity<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        Access.admin(request);
        ShopEntity s = find(id);
        long n = products.countByShopId(s.id);
        if (n > 0) throw new ApiException(409, "Cette boutique contient " + n + " produit(s) : supprimez-les ou désactivez la boutique.");
        shops.delete(s);
        return ResponseEntity.noContent().build();
    }
}
