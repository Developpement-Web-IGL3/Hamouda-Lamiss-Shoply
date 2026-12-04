package tn.shoply.security;

import jakarta.servlet.http.HttpServletRequest;
import tn.shoply.model.UserEntity;
import tn.shoply.web.ApiException;

/** Contrôle d'accès : « connecté » ou « administrateur ». */
public final class Access {
    public static final String ATTRIBUTE = "currentUser";
    private Access() {}

    public static UserEntity user(HttpServletRequest request) {
        Object user = request.getAttribute(ATTRIBUTE);
        if (user == null) throw new ApiException(401, "Authentification requise.");
        return (UserEntity) user;
    }

    public static UserEntity admin(HttpServletRequest request) {
        UserEntity user = user(request);
        if (!"admin".equals(user.role)) throw new ApiException(403, "Accès réservé aux administrateurs.");
        return user;
    }
}
