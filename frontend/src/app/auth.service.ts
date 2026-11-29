import { Injectable, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { persisted } from './storage.util';
import { apiMessage } from './api/api-error';
import { environment } from '../environments/environment';

export type Role = 'admin' | 'client';

/** Utilisateur exposé à l'interface : jamais de mot de passe. */
export interface PublicUser {
  id?: number;
  nom: string;
  prenom: string;
  age?: number | null;
  email: string;
  telephone?: number | null;
  role?: Role;
}

export type NewUser = Omit<PublicUser, 'id' | 'role'> & { password: string };
export interface AuthResult { success: boolean; message: string; }

interface Session { token: string; user: PublicUser; }

/**
 * Authentification via l'API REST (/api/auth).
 * La session (jeton JWT + profil) est un Signal persisté dans localStorage ; le jeton est
 * ajouté aux requêtes par `authInterceptor`. Les mots de passe sont hachés côté serveur (scrypt).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/auth`;

  private readonly session = persisted<Session | null>('shoply_session', null, raw => {
    const s = raw as Session | null;
    return s && typeof s.token === 'string' && s.user && typeof s.user.email === 'string' ? s : null;
  });

  readonly token = computed(() => this.session.value()?.token ?? null);
  readonly currentUser = computed<PublicUser | null>(() => this.session.value()?.user ?? null);
  readonly isLoggedIn = computed(() => this.currentUser() !== null);
  readonly isAdmin = computed(() => this.currentUser()?.role === 'admin');

  constructor() {
    // Anciennes données de la version 100 % localStorage (comptes et sessions) : on les supprime.
    try { localStorage.removeItem('shoply_users'); localStorage.removeItem('shoply_current_user'); } catch { /* indisponible */ }
  }

  /** Relit le profil depuis le serveur (rôle à jour). Une session expirée est gérée par `errorInterceptor`. */
  refresh(): void {
    const s = this.session.value();
    if (!s) return;
    this.http.get<PublicUser>(`${this.url}/me`).subscribe({
      next: user => this.session.set({ token: s.token, user }),
      error: () => { /* 401 : déconnexion faite par l'intercepteur ; réseau : on garde la session locale */ }
    });
  }

  async register(input: NewUser): Promise<AuthResult> {
    return this.authenticate('register', { ...input, email: input.email.trim().toLowerCase() }, 'Compte créé avec succès !');
  }

  async login(emailInput: string, password: string): Promise<AuthResult> {
    return this.authenticate('login', { email: emailInput.trim().toLowerCase(), password }, 'Connexion réussie.');
  }

  logout(): void { this.session.set(null); }

  async updateProfile(patch: Partial<Pick<PublicUser, 'nom' | 'prenom' | 'age' | 'telephone'>>): Promise<AuthResult> {
    const s = this.session.value();
    if (!s) return { success: false, message: 'Vous devez être connecté.' };
    try {
      const user = await firstValueFrom(this.http.put<PublicUser>(`${this.url}/me`, patch));
      this.session.set({ token: s.token, user });
      return { success: true, message: 'Profil mis à jour' };
    } catch (e) {
      return { success: false, message: apiMessage(e, 'Mise à jour impossible.') };
    }
  }

  async changePassword(oldPassword: string, newPassword: string): Promise<AuthResult> {
    try {
      await firstValueFrom(this.http.put<void>(`${this.url}/password`, { oldPassword, newPassword }));
      return { success: true, message: 'Mot de passe modifié.' };
    } catch (e) {
      return { success: false, message: apiMessage(e, 'Changement de mot de passe impossible.') };
    }
  }

  private async authenticate(action: 'login' | 'register', body: object, okMessage: string): Promise<AuthResult> {
    try {
      const res = await firstValueFrom(this.http.post<Session>(`${this.url}/${action}`, body));
      this.session.set({ token: res.token, user: res.user });
      return { success: true, message: okMessage };
    } catch (e) {
      return { success: false, message: apiMessage(e, 'Authentification impossible.') };
    }
  }
}
