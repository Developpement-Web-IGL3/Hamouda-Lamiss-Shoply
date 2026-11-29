import { Injectable, computed } from '@angular/core';
import { persisted } from './storage.util';

export type Role = 'admin' | 'client';

export interface ShoplyUser {
  nom: string;
  prenom: string;
  age?: number | null;
  email: string;
  /** Empreinte SHA-256 salée (e-mail + mot de passe). */
  passwordHash?: string;
  /** Ancien format (clair) : migré automatiquement vers passwordHash à la prochaine connexion. */
  password?: string;
  telephone?: number | null;
  role?: Role;
}

/** Utilisateur exposé à l'interface : jamais de mot de passe. */
export type PublicUser = Omit<ShoplyUser, 'password' | 'passwordHash'>;

export type NewUser = Omit<ShoplyUser, 'passwordHash' | 'password' | 'role'> & { password: string };
export interface AuthResult { success: boolean; message: string; }

/** Compte administrateur de démonstration : admin@shoply.com / admin123 (hash = sha256("shoply:<email>:<mot de passe>")). */
const ADMIN_SEED: ShoplyUser = {
  nom: 'Admin', prenom: 'Shoply', email: 'admin@shoply.com', role: 'admin', age: null, telephone: null,
  passwordHash: 'sha256:389930c6cec7dbceee2de29db193abf22161cc01fda7d8f0436d86ebd2b66a6d'
};

const publicUser = ({ password, passwordHash, ...rest }: ShoplyUser): PublicUser => rest;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly users = persisted<ShoplyUser[]>('shoply_users', [], raw => Array.isArray(raw) ? raw as ShoplyUser[] : []);
  /** La session ne contient que l'e-mail (l'ancien format stockait tout le profil, mot de passe compris). */
  private readonly session = persisted<{ email: string } | null>('shoply_current_user', null,
    raw => raw && typeof raw === 'object' && typeof (raw as any).email === 'string' ? { email: (raw as any).email } : null);

  readonly currentUser = computed<PublicUser | null>(() => {
    const s = this.session.value();
    const user = s ? this.users.value().find(u => u.email === s.email) : undefined;
    return user ? publicUser(user) : null;
  });
  readonly isLoggedIn = computed(() => this.currentUser() !== null);
  readonly isAdmin = computed(() => this.currentUser()?.role === 'admin');

  constructor() {
    if (!this.users.value().some(u => u.email === ADMIN_SEED.email)) {
      this.users.update(list => [...list, ADMIN_SEED]);
    }
    // Réécrit l'éventuelle ancienne session pour en retirer le mot de passe.
    if (this.session.value()) this.session.set(this.session.value());
  }

  async register(input: NewUser): Promise<AuthResult> {
    const email = input.email.trim().toLowerCase();
    if (this.users.value().some(u => u.email === email)) {
      return { success: false, message: 'Cette adresse e-mail possède déjà un compte.' };
    }
    const { password, ...profile } = input;
    const user: ShoplyUser = { ...profile, email, role: 'client', passwordHash: await this.hash(email, password) };
    this.users.update(list => [...list, user]);
    this.session.set({ email });
    return { success: true, message: 'Compte créé avec succès !' };
  }

  async login(emailInput: string, password: string): Promise<AuthResult> {
    const email = emailInput.trim().toLowerCase();
    const user = this.users.value().find(u => u.email === email);
    if (!user || !(await this.matches(user, password))) {
      return { success: false, message: 'E-mail ou mot de passe incorrect.' };
    }
    if (user.password !== undefined) {
      // Migration d'un compte créé avant le hachage.
      const migrated: ShoplyUser = { ...user, passwordHash: await this.hash(email, password) };
      delete migrated.password;
      this.users.update(list => list.map(u => u.email === email ? migrated : u));
    }
    this.session.set({ email });
    return { success: true, message: 'Connexion réussie.' };
  }

  logout(): void { this.session.set(null); }

  updateProfile(patch: Partial<Pick<PublicUser, 'nom' | 'prenom' | 'age' | 'telephone'>>): void {
    const current = this.session.value();
    if (!current) return;
    this.users.update(list => list.map(u => u.email === current.email ? { ...u, ...patch } : u));
  }

  async changePassword(oldPassword: string, newPassword: string): Promise<AuthResult> {
    const current = this.session.value();
    const user = current ? this.users.value().find(u => u.email === current.email) : undefined;
    if (!user || !(await this.matches(user, oldPassword))) {
      return { success: false, message: 'Le mot de passe actuel est incorrect.' };
    }
    const passwordHash = await this.hash(user.email, newPassword);
    this.users.update(list => list.map(u => {
      if (u.email !== user.email) return u;
      const { password, ...rest } = u;
      return { ...rest, passwordHash };
    }));
    return { success: true, message: 'Mot de passe modifié.' };
  }

  private async matches(user: ShoplyUser, password: string): Promise<boolean> {
    if (user.passwordHash) return user.passwordHash === await this.hash(user.email, password);
    return user.password === password;
  }

  private async hash(email: string, password: string): Promise<string> {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) return 'plain:' + password; // contexte non sécurisé (http hors localhost)
    const bytes = new TextEncoder().encode(`shoply:${email.toLowerCase()}:${password}`);
    const digest = await subtle.digest('SHA-256', bytes);
    return 'sha256:' + Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
}
