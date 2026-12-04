package tn.shoply.web;

import java.util.List;
import java.util.Map;

/** Erreur « métier » convertie en réponse JSON { message, errors? } par ApiExceptionHandler. */
public class ApiException extends RuntimeException {
    private final int status;
    private final List<Map<String, String>> errors;

    public ApiException(int status, String message) {
        this(status, message, null);
    }

    public ApiException(int status, String message, List<Map<String, String>> errors) {
        super(message);
        this.status = status;
        this.errors = errors;
    }

    public int status() { return status; }
    public List<Map<String, String>> errors() { return errors; }
}
