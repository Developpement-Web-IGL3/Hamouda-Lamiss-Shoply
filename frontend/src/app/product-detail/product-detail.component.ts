import { Component, computed } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { ProductService } from '../product.service';
import { OrderService, QTE_MAX } from '../order.service';
import { FavoriteService } from '../favorite.service';
import { ShopService } from '../shop.service';

@Component({ selector: 'app-product-detail', templateUrl: './product-detail.component.html', styleUrls: ['./product-detail.component.css'] })
export class ProductDetailComponent {
  readonly maxQte = QTE_MAX;
  size = '';
  quantity = 1;

  private readonly id = toSignal(this.route.paramMap.pipe(map(p => Number(p.get('id')))), { initialValue: NaN });
  readonly loaded = this.products.loaded;
  readonly product = computed(() => this.products.getById(this.id()));
  readonly shop = computed(() => { const p = this.product(); return p?.shopId != null ? this.shops.getById(p.shopId) : undefined; });
  readonly related = computed(() => { const p = this.product(); return p ? this.products.getRelated(p) : []; });

  constructor(private route: ActivatedRoute, private products: ProductService, private shops: ShopService,
              public favorites: FavoriteService, private cart: OrderService) {
    // Nouvelle fiche produit : on repart d'une sélection vierge (taille unique présélectionnée).
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe(() => {
      this.quantity = 1;
      const p = this.product();
      this.size = p && p.sizes.length === 1 ? p.sizes[0] : '';
    });
  }

  changeQty(delta: number): void { this.quantity = Math.min(QTE_MAX, Math.max(1, this.quantity + delta)); }

  addToCart(): void {
    const p = this.product();
    if (!p || !this.size) return;
    this.cart.ajouter(p, this.size, this.quantity);
    this.quantity = 1;
  }
}
