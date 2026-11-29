import { HttpErrorResponse } from '@angular/common/http';

/** Extrait un message lisible d'une erreur HTTP de l'API (`{ message, errors? }`). */
export function apiMessage(err: unknown, fallback = 'Une erreur est survenue.'): string {
  if (!(err instanceof HttpErrorResponse)) return fallback;
  if (err.status === 0) return 'Serveur injoignable. Vérifiez votre connexion.';
  const body = err.error as { message?: string; errors?: { field: string; message: string }[] } | null;
  const detail = body?.errors?.[0] ? ` (${body.errors[0].field} : ${body.errors[0].message})` : '';
  return body?.message ? body.message + detail : fallback;
}
