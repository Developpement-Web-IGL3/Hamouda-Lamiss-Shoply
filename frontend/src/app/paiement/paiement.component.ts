import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ArticlePanier, OrderService } from '../order.service';
import { OrdersHistoryService } from '../orders-history.service';
import { AuthService } from '../auth.service';
import { ToastService } from '../toast.service';
import { apiMessage } from '../api/api-error';

interface Confirmation {
  numero: string;
  articles: ArticlePanier[];
  total: number;
  adresse: string;
  mode: 'livraison' | 'carte';
}

@Component({
  selector: 'app-paiement',
  templateUrl: './paiement.component.html',
  styleUrls: ['./paiement.component.css']
})
export class PaiementComponent {
  confirmation = signal<Confirmation | null>(null);
  busy = false;
  mode: 'livraison' | 'carte' = 'livraison';
  nom = '';
  adresse = '';
  ville = '';
  telephone = '';
  // Démonstration seulement : aucune donnée bancaire n'est stockée ni transmise.
  carte = '';
  expiration = '';
  cvv = '';

  constructor(public orderService: OrderService, private router: Router, private history: OrdersHistoryService, private auth: AuthService, private toast: ToastService) {
    if (!this.orderService.panier().length) {
      this.router.navigate(['/panier']);
      return;
    }
    // Pré-remplit le formulaire avec le profil du client connecté.
    const user = this.auth.currentUser();
    if (user) {
      this.nom = `${user.prenom} ${user.nom}`;
      this.telephone = user.telephone ? String(user.telephone) : '';
    }
  }

  valider(): void {
    const articles = this.orderService.panier();
    if (!articles.length || this.busy) return;
    this.busy = true;
    const adresse = `${this.adresse.trim()}, ${this.ville.trim()}`;

    // Le serveur recalcule les prix à partir du catalogue : on n'envoie que produit, taille et quantité.
    this.history.add({
      articles: articles.map(a => ({ productId: a.product.id, taille: a.taille, qte: a.qte })),
      livraison: { nom: this.nom.trim(), adresse: this.adresse.trim(), ville: this.ville.trim(), telephone: this.telephone.trim() },
      mode: this.mode
    }).subscribe({
      next: order => {
        this.confirmation.set({ numero: order.id, articles: order.articles, total: order.total, adresse, mode: this.mode });
        this.orderService.vider();
        this.busy = false;
        window.scrollTo({ top: 0 });
      },
      error: e => {
        this.busy = false;
        this.toast.show(apiMessage(e, 'La commande n\'a pas pu être enregistrée.'), 'error', 5000);
      }
    });
  }
}
