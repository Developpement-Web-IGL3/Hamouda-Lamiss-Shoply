import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { OrderService, QTE_MAX } from '../order.service';
import { ToastService } from '../toast.service';

@Component({
  selector: 'app-panier',
  templateUrl: './panier.component.html',
  styleUrls: ['./panier.component.css']
})
export class PanierComponent {
  readonly maxQte = QTE_MAX;
  constructor(public orderService: OrderService, private router: Router, private toast: ToastService) {}

  augmenter(id: number, taille: string, qte: number): void { this.orderService.changerQuantite(id, taille, qte + 1); }
  diminuer(id: number, taille: string, qte: number): void { this.orderService.changerQuantite(id, taille, qte - 1); }

  retirer(id: number, taille: string, nom: string): void {
    this.orderService.supprimer(id, taille);
    this.toast.show(`${nom} retiré du panier`, 'info');
  }

  commander(): void { if (this.orderService.panier().length) this.router.navigate(['/paiement']); }
}
