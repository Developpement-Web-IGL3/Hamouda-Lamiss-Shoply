package tn.shoply.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import tn.shoply.dto.Requests;
import tn.shoply.dto.Views;
import tn.shoply.dto.Views.SessionView;
import tn.shoply.dto.Views.UserView;
import tn.shoply.model.UserRepository;
import tn.shoply.model.UserEntity;
import tn.shoply.security.Access;
import tn.shoply.security.JwtService;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Auth", description = "Inscription, connexion et profil")
public class AuthController {
    private final UserRepository users;
    private final JwtService jwt;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final int maxFailures;
    private final long windowMs;
    /** Anti force-brute : échecs de connexion par (IP, e-mail) sur une fenêtre glissante. */
    private final Map<String, List<Long>> failures = new ConcurrentHashMap<>();

    public AuthController(UserRepository users, JwtService jwt,
                          @Value("${shoply.login.max-failures}") int maxFailures,
                          @Value("${shoply.login.window-ms}") long windowMs) {
        this.users = users;
        this.jwt = jwt;
        this.maxFailures = maxFailures;
        this.windowMs = windowMs;
    }

    private SessionView session(UserEntity u) {
        return new SessionView(jwt.sign(u.id, u.role), Views.of(u));
    }

    /** Valide nom, prénom, âge et téléphone (communs à l'inscription et à la modification du profil). */
    private void profile(Check c, UserEntity target, Requests.Profile p, boolean required) {
        target.nom = c.text("nom", p.nom(), required, 0, 60, target.nom);
        target.prenom = c.text("prenom", p.prenom(), required, 0, 60, target.prenom);
        if (p.age() != null) {
            if (p.age() < 5 || p.age() > 120) c.add("age", "Âge entier entre 5 et 120.");
            else target.age = p.age();
        }
        if (p.telephone() != null) {
            if (p.telephone() < 1_000_000L || p.telephone() > 999_999_999_999_999L) c.add("telephone", "Numéro de 7 à 15 chiffres.");
            else target.telephone = p.telephone();
        }
    }

    @PostMapping("/register")
    @Operation(summary = "Créer un compte client", description = "Crée un compte avec le rôle `client` et renvoie directement un jeton de session.")
    @ApiResponse(responseCode = "201", description = "Compte créé.")
    @ApiResponse(responseCode = "400", description = "Données invalides (le champ `errors` liste chaque champ).")
    @ApiResponse(responseCode = "409", description = "Adresse e-mail déjà utilisée.")
    public ResponseEntity<SessionView> register(@RequestBody Requests.Register body) {
        Check c = new Check();
        String email = c.text("email", body.email(), true, 0, 120, null);
        if (email != null) {
            email = email.toLowerCase();
            if (!Check.EMAIL.matcher(email).matches()) c.add("email", "Adresse e-mail invalide.");
        }
        String password = body.password() == null ? "" : body.password();
        if (password.length() < 6) c.add("password", "Au moins 6 caractères.");
        if (password.length() > 72) c.add("password", "72 caractères maximum.");
        UserEntity u = new UserEntity();
        profile(c, u, new Requests.Profile(body.nom(), body.prenom(), body.age(), body.telephone()), true);
        c.done();
        if (users.findByEmail(email).isPresent()) throw new ApiException(409, "Cette adresse e-mail possède déjà un compte.");
        u.email = email;
        u.role = "client";
        u.passwordHash = encoder.encode(password);
        return ResponseEntity.status(201).body(session(users.save(u)));
    }

    @PostMapping("/login")
    @Operation(summary = "Se connecter", description = "Renvoie un jeton JWT à placer dans l'en-tête `Authorization: Bearer <jeton>`.")
    @ApiResponse(responseCode = "200", description = "Connexion réussie.")
    @ApiResponse(responseCode = "400", description = "E-mail ou mot de passe manquant.")
    @ApiResponse(responseCode = "401", description = "Identifiants incorrects.")
    @ApiResponse(responseCode = "429", description = "Trop de tentatives échouées.")
    public SessionView login(@RequestBody Requests.Login body, HttpServletRequest request) {
        if (body.email() == null || body.password() == null) throw new ApiException(400, "E-mail et mot de passe obligatoires.");
        String email = body.email().trim().toLowerCase();
        String key = request.getRemoteAddr() + "|" + email;
        if (recent(key).size() >= maxFailures) throw new ApiException(429, "Trop de tentatives. Réessayez dans quelques minutes.");
        UserEntity user = users.findByEmail(email).orElse(null);
        if (user == null || !encoder.matches(body.password(), user.passwordHash)) {
            List<Long> list = new ArrayList<>(recent(key));
            list.add(System.currentTimeMillis());
            failures.put(key, list);
            throw new ApiException(401, "E-mail ou mot de passe incorrect.");
        }
        failures.remove(key);
        return session(user);
    }

    private List<Long> recent(String key) {
        long now = System.currentTimeMillis();
        return failures.getOrDefault(key, List.of()).stream().filter(t -> now - t < windowMs).toList();
    }

    @GetMapping("/me")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Profil du compte connecté")
    @ApiResponse(responseCode = "200", description = "Profil.")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré.")
    public UserView me(HttpServletRequest request) {
        return Views.of(Access.user(request));
    }

    @PutMapping("/me")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Modifier mon profil", description = "Les champs absents conservent leur valeur actuelle.")
    @ApiResponse(responseCode = "200", description = "Profil mis à jour.")
    @ApiResponse(responseCode = "400", description = "Données invalides.")
    @ApiResponse(responseCode = "401", description = "Authentification requise.")
    public UserView updateMe(@RequestBody Requests.Profile body, HttpServletRequest request) {
        UserEntity u = Access.user(request);
        Check c = new Check();
        profile(c, u, body, false);
        c.done();
        return Views.of(users.save(u));
    }

    @PutMapping("/password")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Changer mon mot de passe")
    @ApiResponse(responseCode = "204", description = "Mot de passe modifié.")
    @ApiResponse(responseCode = "400", description = "Ancien mot de passe incorrect ou nouveau trop court.")
    @ApiResponse(responseCode = "401", description = "Authentification requise.")
    public ResponseEntity<Void> changePassword(@RequestBody Requests.PasswordChange body, HttpServletRequest request) {
        UserEntity u = Access.user(request);
        Check c = new Check();
        if (body.oldPassword() == null || body.oldPassword().isEmpty()) c.add("oldPassword", "Champ obligatoire.");
        if (body.newPassword() == null || body.newPassword().length() < 6) c.add("newPassword", "Au moins 6 caractères.");
        else if (body.newPassword().length() > 72) c.add("newPassword", "72 caractères maximum.");
        c.done();
        // 400 et non 401 : le client ne doit pas être déconnecté pour une simple faute de frappe.
        if (!encoder.matches(body.oldPassword(), u.passwordHash)) throw new ApiException(400, "Le mot de passe actuel est incorrect.");
        u.passwordHash = encoder.encode(body.newPassword());
        users.save(u);
        return ResponseEntity.noContent().build();
    }
}
