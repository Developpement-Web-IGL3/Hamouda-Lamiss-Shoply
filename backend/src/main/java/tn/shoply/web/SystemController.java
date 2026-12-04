package tn.shoply.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Hidden;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import tn.shoply.model.UserRepository;

@RestController
@Tag(name = "Système", description = "Santé de l'API")
public class SystemController {
    private final UserRepository users;

    public SystemController(UserRepository users) {
        this.users = users;
    }

    @GetMapping("/api/health")
    @Operation(summary = "Vérifier que l'API et la base répondent")
    @ApiResponse(responseCode = "200", description = "API disponible.")
    public Map<String, String> health() {
        users.count(); // échoue (500) si la base est inaccessible
        return Map.of("status", "ok");
    }

    /** Raccourci : /api-docs ouvre la documentation interactive. */
    @Hidden
    @GetMapping("/api-docs")
    public ResponseEntity<Void> docs() {
        return ResponseEntity.status(302).header(HttpHeaders.LOCATION, "/swagger").build();
    }
}
