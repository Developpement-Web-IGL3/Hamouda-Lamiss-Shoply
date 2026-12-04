package tn.shoply.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/** Jetons JWT HS256 (en-tête.charge.signature) : signature HMAC-SHA256 avec un secret du serveur. */
@Service
public class JwtService {
    private static final Logger LOG = LoggerFactory.getLogger(JwtService.class);
    private static final Base64.Encoder B64 = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64D = Base64.getUrlDecoder();
    private final ObjectMapper json = new ObjectMapper();
    private final byte[] secret;
    private final long ttlSeconds;

    public JwtService(@Value("${shoply.jwt.secret}") String secret, @Value("${shoply.jwt.ttl-seconds}") long ttlSeconds) {
        if (secret == null || secret.isBlank()) {
            byte[] random = new byte[32];
            new SecureRandom().nextBytes(random);
            secret = HexFormat.of().formatHex(random);
            LOG.warn("JWT_SECRET non défini : secret aléatoire généré (les sessions sont perdues à chaque redémarrage).");
        }
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
        this.ttlSeconds = ttlSeconds;
    }

    public String sign(long userId, String role) {
        try {
            long now = System.currentTimeMillis() / 1000;
            Map<String, Object> claims = new LinkedHashMap<>();
            claims.put("sub", userId);
            claims.put("role", role);
            claims.put("iat", now);
            claims.put("exp", now + ttlSeconds);
            String head = B64.encodeToString("{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));
            String body = B64.encodeToString(json.writeValueAsBytes(claims));
            return head + "." + body + "." + signature(head + "." + body);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    /** Retourne l'identifiant de l'utilisateur si le jeton est authentique et non expiré. */
    public Optional<Long> verify(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) return Optional.empty();
            byte[] expected = signature(parts[0] + "." + parts[1]).getBytes(StandardCharsets.UTF_8);
            if (!MessageDigest.isEqual(expected, parts[2].getBytes(StandardCharsets.UTF_8))) return Optional.empty();
            JsonNode claims = json.readTree(B64D.decode(parts[1]));
            if (claims.path("exp").asLong(0) <= System.currentTimeMillis() / 1000) return Optional.empty();
            return Optional.of(claims.path("sub").asLong());
        } catch (Exception e) {
            return Optional.empty();
        }
    }

    private String signature(String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret, "HmacSHA256"));
        return B64.encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
    }
}
