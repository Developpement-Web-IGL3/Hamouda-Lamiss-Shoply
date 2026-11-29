import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Validateur personnalisé : accepte une URL HTTP(S) ou un chemin d'image local. */
export const imageUrlValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = String(control.value ?? '').trim();
  if (!value) return null; // Validators.required gère le champ vide.
  if (value.startsWith('/assets/') || value.startsWith('assets/')) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? null : { imageUrl: true };
  } catch {
    return { imageUrl: true };
  }
};
