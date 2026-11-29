import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ArticlePanier } from './order.service';
import { OrderApiService } from './api/order-api.service';
import { AuthService } from './auth.service';

export const ORDER_STATUSES = ['Confirmée', 'Expédiée', 'Livrée', 'Annulée'] as const;
export type OrderStatus = typeof ORDER_STATUSES[number];

export interface ShoplyOrder {
  id: string;
  date: string;
  /** Copie des produits au moment de la commande (prix figés). */
  articles: ArticlePanier[];
  total: number;
  statut: string;
  client: string;
  userEmail?: string;
  livraison?: { nom: string; adresse: string; ville: string; telephone: string };
  mode?: 'livraison' | 'carte';
}

/** Corps d'une commande : le serveur recalcule les prix à partir du catalogue. */
export interface NewOrder {
  articles: { productId: number; taille: string; qte: number }[];
  livraison: { nom: string; adresse: string; ville: string; telephone: string };
  mode: 'livraison' | 'carte';
}

/**
 * Commandes de l'utilisateur connecté (ou de tous les clients pour un administrateur).
 * Les données sont rattachées à l'e-mail pour lequel elles ont été chargées : après une
 * déconnexion ou un changement de compte, la liste est vide jusqu'au prochain `load()`.
 */
@Injectable({ providedIn: 'root' })
export class OrdersHistoryService {
  private readonly api = inject(OrderApiService);
  private readonly auth = inject(AuthService);
  private readonly raw = signal<ShoplyOrder[]>([]);
  private readonly loadedFor = signal<string | null>(null);

  readonly orders = computed(() => this.loadedFor() !== null && this.loadedFor() === this.auth.currentUser()?.email ? this.raw() : []);
  readonly count = computed(() => this.orders().length);
  /** Chiffre d'affaires hors commandes annulées. */
  readonly revenue = computed(() => this.orders().filter(o => o.statut !== 'Annulée').reduce((s, o) => s + o.total, 0));

  /** Charge les commandes depuis l'API (sans effet si personne n'est connecté). */
  load(): void {
    const email = this.auth.currentUser()?.email;
    if (!email) return;
    this.api.getAll().subscribe({
      next: list => { this.raw.set(list); this.loadedFor.set(email); }
    });
  }

  add(order: NewOrder): Observable<ShoplyOrder> {
    return this.api.create(order).pipe(tap(created => {
      this.raw.update(all => [created, ...(this.loadedFor() === created.userEmail ? all : [])]);
      this.loadedFor.set(created.userEmail ?? null);
    }));
  }

  updateStatus(id: string, statut: string): Observable<ShoplyOrder> {
    return this.api.updateStatus(id, statut).pipe(tap(saved => this.raw.update(all => all.map(o => o.id === saved.id ? saved : o))));
  }

  /** Commandes d'un utilisateur (rattachement par e-mail : un admin voit toutes les commandes dans `orders`). */
  ordersFor(user: { email: string } | null): ShoplyOrder[] {
    return user ? this.orders().filter(o => o.userEmail === user.email) : [];
  }
}
