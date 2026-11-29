import { Component, computed, signal } from '@angular/core';
import { ShopService } from '../shop.service';
import { ProductService } from '../product.service';

@Component({ selector: 'app-shops', templateUrl: './shops.component.html', styleUrls: ['./shops.component.css'] })
export class ShopsComponent {
  readonly query = signal('');

  /** Boutiques actives avec leur nombre de produits (toujours à jour avec l'administration). */
  readonly shops = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.shopService.active()
      .filter(s => !q || `${s.nom} ${s.categorie} ${s.ville} ${s.description}`.toLowerCase().includes(q))
      .map(s => ({ ...s, count: this.productService.getByShop(s.id).length }));
  });

  constructor(private shopService: ShopService, private productService: ProductService) {}
}
