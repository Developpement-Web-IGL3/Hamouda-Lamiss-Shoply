import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ArticlePanier, OrderService } from '../order.service';
import { OrdersHistoryService } from '../orders-history.service';
import { AuthService } from '../auth.service';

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
  mode: 'livraison' | 'carte' = 'livraison';
  nom = '';
  adresse = '';
  ville = '';
  telephone = '';
  // Démonstration seulement : aucune donnée bancaire n'est stockée ni transmise.
  carte = '';
  expiration = '';
  cvv = '';

  constructor(public orderService: OrderService, private router: Router, private history: OrdersHistoryService, private auth: AuthService) {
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
    if (!articles.length) return;
    const user = this.auth.currentUser();
    const numero = 'CMD-' + Date.now().toString(36).toUpperCase();
    const total = this.orderService.total();
    const adresse = `${this.adresse.trim()}, ${this.ville.trim()}`;

    this.history.add({
      id: numero,
      date: new Date().toISOString(),
      articles: [...articles],
      total,
      statut: 'Confirmée',
      client: user ? `${user.prenom} ${user.nom}` : this.nom,
      userEmail: user?.email,
      livraison: { nom: this.nom.trim(), adresse: this.adresse.trim(), ville: this.ville.trim(), telephone: this.telephone.trim() },
      mode: this.mode
    });
    this.confirmation.set({ numero, articles: [...articles], total, adresse, mode: this.mode });
    this.orderService.vider();
    window.scrollTo({ top: 0 });
  }
}
