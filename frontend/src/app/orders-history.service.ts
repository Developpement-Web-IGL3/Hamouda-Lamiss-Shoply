import { Injectable, computed } from '@angular/core';
import { ArticlePanier } from './order.service';
import { persisted } from './storage.util';

export const ORDER_STATUSES = ['Confirmée', 'Expédiée', 'Livrée', 'Annulée'] as const;
export type OrderStatus = typeof ORDER_STATUSES[number];

export interface ShoplyOrder {
  id: string;
  date: string;
  articles: ArticlePanier[];
  total: number;
  statut: string;
  /** Nom affiché du client (conservé pour les anciennes commandes). */
  client: string;
  /** E-mail du compte : sert à rattacher la commande à son propriétaire. */
  userEmail?: string;
  livraison?: { nom: string; adresse: string; ville: string; telephone: string };
  mode?: 'livraison' | 'carte';
}

@Injectable({ providedIn: 'root' })
export class OrdersHistoryService {
  private readonly store = persisted<ShoplyOrder[]>('shoply_orders', [], raw => Array.isArray(raw) ? raw as ShoplyOrder[] : []);

  readonly orders = this.store.value;
  readonly count = computed(() => this.store.value().length);
  /** Chiffre d'affaires hors commandes annulées. */
  readonly revenue = computed(() => this.store.value().filter(o => o.statut !== 'Annulée').reduce((s, o) => s + o.total, 0));

  add(order: ShoplyOrder): void { this.store.update(all => [order, ...all]); }

  updateStatus(id: string, statut: string): void {
    this.store.update(all => all.map(o => o.id === id ? { ...o, statut } : o));
  }

  /** Commandes d'un utilisateur (rattachement par e-mail, ou par nom pour les anciennes commandes). */
  ordersFor(user: { email: string; prenom: string; nom: string } | null): ShoplyOrder[] {
    if (!user) return [];
    const fullName = `${user.prenom} ${user.nom}`;
    return this.store.value().filter(o => o.userEmail ? o.userEmail === user.email : o.client === fullName);
  }
}
