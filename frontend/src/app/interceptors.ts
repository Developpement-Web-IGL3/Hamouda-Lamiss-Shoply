import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';
import { environment } from '../environments/environment';

/** Ajoute `Authorization: Bearer <jeton>` aux requêtes destinées à notre API. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token();
  if (!token || !req.url.startsWith(environment.apiUrl)) return next(req);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};

let lastNetworkToast = 0;

/**
 * Gestion centralisée des erreurs :
 *  - 401 sur une route protégée : session expirée → déconnexion et retour à la page de connexion ;
 *  - réseau coupé (0) et erreurs serveur (5xx) : notification unique ;
 *  - les erreurs « métier » (400, 404, 409…) sont laissées au composant appelant, qui affiche le message de l'API.
 * L'erreur est toujours relancée pour que l'appelant puisse réagir.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const isCredentialCall = /\/auth\/(login|register)$/.test(req.url);
      if (err.status === 401 && !isCredentialCall) {
        if (auth.isLoggedIn()) {
          auth.logout();
          toast.show('Votre session a expiré. Veuillez vous reconnecter.', 'error');
          router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
        }
      } else if ((err.status === 0 || err.status >= 500) && Date.now() - lastNetworkToast > 5000) {
        lastNetworkToast = Date.now();
        toast.show(err.status === 0 ? 'Serveur injoignable. Réessayez dans un instant.' : 'Erreur du serveur. Réessayez plus tard.', 'error');
      }
      return throwError(() => err);
    })
  );
};
