package tn.shoply.web;

import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

/** Petit moteur de validation : accumule les erreurs par champ puis lève une 400. */
final class Check {
    static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private final List<Map<String, String>> errors = new ArrayList<>();

    void add(String field, String message) {
        errors.add(Map.of("field", field, "message", message));
    }

    void done() {
        if (!errors.isEmpty()) throw new ApiException(400, "Données invalides.", errors);
    }

    /** Texte : espaces retirés ; absent ou vide => valeur de repli (ou erreur si obligatoire sans repli). */
    String text(String field, String value, boolean required, int min, int max, String fallback) {
        String v = value == null ? null : value.trim();
        if (v == null || v.isEmpty()) {
            if (required && fallback == null) add(field, "Champ obligatoire.");
            return fallback;
        }
        if (v.length() < min) add(field, "Au moins " + min + " caractères.");
        if (v.length() > max) add(field, max + " caractères maximum.");
        return v;
    }

    /** Image : URL http(s) ou chemin d'asset local (« assets/… »). */
    String image(String field, String value, String fallback) {
        String v = text(field, value, true, 0, 1000, fallback);
        if (value == null || value.trim().isEmpty()) return v;
        if (v.startsWith("assets/") || v.startsWith("/assets/")) return v;
        try {
            String scheme = URI.create(v).toURL().getProtocol();
            if (scheme.equals("http") || scheme.equals("https")) return v;
        } catch (Exception ignored) {
            // invalide : erreur ajoutée ci-dessous
        }
        add(field, "URL http(s) ou chemin « assets/… » attendu.");
        return v;
    }
}
