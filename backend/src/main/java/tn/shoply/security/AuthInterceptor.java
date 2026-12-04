package tn.shoply.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import tn.shoply.model.UserRepository;

/**
 * Identifie l'appelant à partir de « Authorization: Bearer <jeton> ».
 * L'utilisateur est relu en base : un compte supprimé ou rétrogradé perd immédiatement ses droits.
 * Ce filtre ne refuse rien : ce sont les contrôleurs qui exigent un utilisateur (voir Access).
 */
@Component
public class AuthInterceptor implements HandlerInterceptor {
    private final JwtService jwt;
    private final UserRepository users;

    public AuthInterceptor(JwtService jwt, UserRepository users) {
        this.jwt = jwt;
        this.users = users;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            jwt.verify(header.substring(7))
                    .flatMap(users::findById)
                    .ifPresent(user -> request.setAttribute(Access.ATTRIBUTE, user));
        }
        return true;
    }
}
