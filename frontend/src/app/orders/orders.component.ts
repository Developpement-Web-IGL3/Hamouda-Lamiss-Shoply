import { Component, computed } from '@angular/core';
import { OrdersHistoryService } from '../orders-history.service';
import { AuthService } from '../auth.service';
import { ToastService } from '../toast.service';
import { apiMessage } from '../api/api-error';

@Component({ selector: 'app-orders', templateUrl: './orders.component.html', styleUrls: ['./orders.component.css'] })
export class OrdersComponent {
  /** Uniquement les commandes du compte connecté ; se met à jour dès que l'administration change un statut. */
  readonly orders = computed(() => this.history.ordersFor(this.auth.currentUser()));

  constructor(private history: OrdersHistoryService, private auth: AuthService, private toast: ToastService) {
    this.history.load();
  }

  badge(statut: string): string {
    switch (statut) {
      case 'Livrée': return 'badge badge-ok';
      case 'Annulée': return 'badge badge-danger';
      case 'Expédiée': return 'badge badge-info';
      default: return 'badge';
    }
  }

  cancel(id: string): void {
    if (!confirm('Annuler cette commande ?')) return;
    this.history.updateStatus(id, 'Annulée').subscribe({
      next: () => this.toast.show('Commande annulée', 'info'),
      error: e => this.toast.show(apiMessage(e, 'Annulation impossible.'), 'error')
    });
  }
}
